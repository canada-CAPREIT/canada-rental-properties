import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin":
    Deno.env.get("SITE_ORIGIN") ?? "https://canada-capreit.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const allowedTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const maxFileBytes = 8 * 1024 * 1024;
const maxFiles = 4;

const text = (v: FormDataEntryValue | null, max = 500) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const form = await req.formData();

    if (text(form.get("website_url"))) {
      return json({ error: "Invalid submission" }, 400);
    }

    const full_name = text(form.get("full_name"), 150);
    const email = text(form.get("email"), 254).toLowerCase();
    const phone = text(form.get("phone"), 40);
    const current_address = text(form.get("current_address"), 500);
    const property_id = text(form.get("property_id"), 80);
    const property_name = text(form.get("property_name"), 180);
    const property_address = text(form.get("property_address"), 300);

    const occupants = Number(text(form.get("occupants"), 3));
    const monthly_budget = Number(text(form.get("monthly_budget"), 20));

    const incomeRaw = text(form.get("monthly_income"), 20);
    const monthly_income = incomeRaw ? Number(incomeRaw) : null;

    if (
      !full_name ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !phone ||
      !current_address ||
      !property_id ||
      !property_name ||
      !property_address ||
      !Number.isInteger(occupants) ||
      occupants < 1 ||
      occupants > 20 ||
      !Number.isFinite(monthly_budget) ||
      monthly_budget < 0 ||
      (monthly_income !== null &&
        (!Number.isFinite(monthly_income) || monthly_income < 0)) ||
      text(form.get("privacy_consent")) !== "true" ||
      text(form.get("declaration")) !== "true"
    ) {
      return json({
        error: "Please check required fields and consent.",
      }, 400);
    }

    const files = form
      .getAll("documents")
      .filter((x): x is File => x instanceof File && x.size > 0);

    if (
      files.length > maxFiles ||
      files.some(
        (f) => f.size > maxFileBytes || !allowedTypes.has(f.type),
      )
    ) {
      return json({
        error: "Only up to 4 PDF, JPG or PNG files of 8 MB each are accepted.",
      }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Server configuration is incomplete.");
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    const reference_number =
      `CAP-${new Date().getUTCFullYear()}-${crypto.randomUUID()
        .slice(0, 8)
        .toUpperCase()}`;

    const insertPayload = {
      reference_number,
      full_name,
      email,
      phone,
      current_address,
      property_id,
      property_name,
      property_address,
      unit_type: text(form.get("unit_type"), 80) || null,
      bedrooms: text(form.get("bedrooms"), 20) || null,
      move_in_date: text(form.get("move_in_date"), 10) || null,
      occupants,
      monthly_budget,
      employment_status:
        text(form.get("employment_status"), 80) || null,
      employer: text(form.get("employer"), 180) || null,
      monthly_income,
      previous_address:
        text(form.get("previous_address"), 500) || null,
      landlord_reference:
        text(form.get("landlord_reference"), 250) || null,
      privacy_consent: true,
      declaration: true,
    };

    const { data: application, error: insertError } =
      await supabase
        .from("rental_applications")
        .insert(insertPayload)
        .select("id,reference_number")
        .single();

    if (insertError) throw insertError;

    const uploaded = [];

    for (const file of files) {
      const safeName = file.name
        .replace(/[^a-zA-Z0-9._-]/g, "_")
        .slice(-100);

      const path =
        `${application.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("rental-documents")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      uploaded.push({
        application_id: application.id,
        file_name: safeName,
        mime_type: file.type,
        file_size: file.size,
        storage_path: path,
      });
    }

    if (uploaded.length) {
      const { error: docsError } = await supabase
        .from("application_documents")
        .insert(uploaded);

      if (docsError) throw docsError;
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const recipient = Deno.env.get("NOTIFICATION_EMAIL");
    const from = Deno.env.get("RESEND_FROM");

    if (resendKey && recipient && from) {
      const response = await fetch(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [recipient],
            subject: `New rental application ${reference_number}`,
            text:
              `A rental application has been submitted.\n` +
              `Reference: ${reference_number}\n` +
              `Property: ${property_name}\n` +
              `Applicant: ${full_name}\n` +
              `Please sign in to the private administrator dashboard to review it.`,
          }),
        },
      );

      if (!response.ok) {
        console.error("Email provider returned", response.status);
      }
    }

    return json({
      success: true,
      reference_number: application.reference_number,
    });
  } catch (error) {
    console.error("Application submission failed", error);

    return json({
      error: "The application could not be submitted. Please try again later.",
    }, 500);
  }
});
