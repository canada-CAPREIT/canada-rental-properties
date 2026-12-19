# CAPREIT rental website package

Repository target: `canada-CAPREIT/canada-rental-properties`  
Hosting: GitHub Pages  
Entry file: `index.html`

## Important deployment status

This is a website and backend integration starter package. It is **not operational for real rental applications until the authorized organization completes the Supabase, email, privacy and security setup and tests it**. The application submit button intentionally remains disabled while `assets/config.js` has `backendConfigured: false`.

The project includes:
- Responsive home page and navigation
- Three Toronto property cards and detail views
- Property-specific APPLY NOW flow
- Multi-step application form and review
- Supabase client integration
- SQL schema with Row Level Security
- Private document bucket
- Edge Function for server-side application submission and email notification
- Administrator login, application search, status updates, notes, private document access and CSV export

## 1. Upload to GitHub

1. Create the public repository `canada-rental-properties` under `canada-CAPREIT`.
2. Upload the contents of this ZIP (upload `index.html`, `assets/`, `supabase/`, and this README to the repository root; do not upload the ZIP itself as the only file).
3. In repository Settings → Pages, select **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
4. Your expected site URL is `https://canada-capreit.github.io/canada-rental-properties/`.

## 2. Configure Supabase (final setup stage)

Create a Supabase project under an organization controlled by the authorized organization. Choose a region based on legal/privacy requirements and organizational policy.

### Database and private storage

1. In Supabase → SQL Editor, run `supabase/migrations/001_initial_schema.sql`.
2. The migration creates the application tables, administrator table, RLS policies, and a **private** `rental-documents` bucket.
3. Do not disable RLS and do not create anonymous SELECT policies.
4. Confirm the bucket remains private.

### Add an administrator

1. In Authentication → Users, create/invite the administrator account. Do not enable public sign-up.
2. Copy the user's UUID.
3. In SQL Editor, run the following after replacing the UUID:
   ```sql
   insert into public.admin_profiles (user_id, is_admin)
   values ('REPLACE-WITH-AUTH-USER-UUID', true)
   on conflict (user_id) do update set is_admin = true;
   ```
4. Use a strong unique password and enable MFA where available.
5. Do not share administrator credentials.

### Configure browser connection

In Project Settings → API, copy the Project URL and publishable key. Edit `assets/config.js`:

```js
window.CAPREIT_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_PUBLISHABLE_KEY",
  backendConfigured: false
};
```

Keep `backendConfigured: false` until the Edge Function and security tests pass. The publishable key is public by design; RLS is the security boundary. Never put a service-role/secret key in this file.

### Configure Edge Function secrets

In Supabase → Edge Functions → Secrets, set:
- `SUPABASE_URL` (Supabase project URL)
- `SUPABASE_SERVICE_ROLE_KEY` (server-side secret only; never commit)
- `SITE_ORIGIN` = `https://canada-capreit.github.io`
- `NOTIFICATION_EMAIL` = `canadacapreit.propertyinvest@gmail.com`
- `RESEND_API_KEY` = secret from the email provider
- `RESEND_FROM` = verified sender, e.g. `Rental Applications <applications@YOUR-VERIFIED-DOMAIN>`

Deploy the function in `supabase/functions/submit-application/`. The Supabase CLI is the recommended deployment method. Follow the current Supabase Edge Functions deployment documentation.

For Resend, verify a domain the organization controls and use a sender address on that verified domain. A Gmail recipient address does not verify a sending domain.

After successful function deployment and tests, update `assets/config.js` to `backendConfigured: true`, commit and push.

## 3. Configure email provider

Create an email-provider account controlled by the authorized organization. Verify the sending domain using its DNS records. Create an API key and add it only as the `RESEND_API_KEY` Edge Function secret. Do not place it in `index.html`, `app.js`, GitHub, or a public issue.

The notification email includes a reference, property and applicant name only. It deliberately does not attach identity documents or sensitive application content.

## 4. Application privacy and legal review

Before real applicants use the portal:
- Have the organization's privacy/legal team approve the privacy notice, collection purposes, retention schedule, consent language and whether each document type is legally necessary.
- Do not request government ID or sensitive supporting documents by default. Request only what is necessary and approved.
- Confirm applicable Canadian federal/provincial privacy and tenancy rules.
- Establish a process for access, correction, retention and deletion requests.
- Ensure the organization controls the Supabase and email-provider accounts.
- Restrict admin accounts, enable MFA, and review access regularly.

## 5. Required tests before launch

Use fictional test data only:
1. Submit with all required fields and no files.
2. Confirm a database row and unique reference are created.
3. Submit allowed PDF/JPG/PNG files and confirm objects are in the private bucket.
4. Confirm unsupported file types and files over 8 MB are rejected.
5. Confirm an anonymous browser cannot SELECT application rows, notes, document metadata or storage objects.
6. Confirm a non-admin authenticated account cannot access the dashboard data.
7. Confirm an authorized admin can search, open, update status, add notes, open a short-lived signed document URL and export records.
8. Confirm the notification reaches the designated mailbox.
9. Confirm a failed submission shows an error and never a success screen.
10. Confirm no secret key appears in GitHub source, page source, browser storage or network responses.

**Do not declare the system operational until all tests pass.** The current package has not been connected to a live Supabase project or tested against live credentials.

## 6. Current property data

The three property prices and addresses were supplied in the project instructions and cross-checked against public property pages at the time this package was prepared. Public availability and prices can change; confirm with the rental offices before publishing.

- Strada — 555 College Street, Toronto, ON, M6G 0B1
- Yonge Eglinton Apartments — Orchard View — 33 Orchard View Boulevard, Toronto, ON, M4R 2E9
- McCowan Apartments — 370 McCowan Road, Scarborough, ON, M1J 1J3

The rental collection links open the corresponding CAPREIT rental search filters on the reference website. This package does not claim to contain every CAPREIT property or a live inventory feed.

## 7. Images and brand assets

Property photographs are linked from CAPREIT's public website. Confirm that the organization has the required rights/approval for reuse before publishing. The included SVG is a simplified project mark, not a downloaded official master logo. Replace it with the approved official logo asset if the organization supplies one.

## 8. Social links

The social links open CAPREIT's public profile destinations for @caprent. Mobile operating systems may open the installed app or a browser depending on device settings.

## Helpful official documentation

- Supabase API keys: https://supabase.com/docs/guides/getting-started/api-keys
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage security: https://supabase.com/docs/guides/storage/security/access-control
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
- Resend docs: https://resend.com/docs
- GitHub Pages: https://docs.github.com/pages
