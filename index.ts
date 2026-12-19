// Optional server-side export endpoint placeholder.
// The included dashboard currently exports the RLS-protected rows visible to the
// signed-in administrator in their browser. Keep this endpoint disabled until a
// server-side export workflow and audit logging are approved.
Deno.serve((_req) => new Response(
  JSON.stringify({ error: "Not configured. Use the authenticated dashboard export." }),
  { status: 501, headers: { "Content-Type": "application/json" } }
));