# SkillMatch v0.9.9 — free public cloud preview

This is the complete application, not just the Partnership Centre. It preserves the existing local functionality and adds a public-entry, single-instance cloud mode with authenticated dashboards. Use this release for controlled testing with synthetic records only, not live customers, sensitive documents, real money, or production operations.

## Architecture
GitHub (source repository) → Render Free (Node.js/Docker site and API) → SQLite working database → Supabase Free (private encrypted snapshots and a PostgreSQL checkpoint pointer).

The entire application shares the same database, including partner approvals, identities, orders, uploaded files, wallet journals and invoices. Each successful API mutation is checkpointed before acknowledgement. A restart restores the latest verified checkpoint. A stale instance or failed checkpoint causes HTTP 503 and a restart rather than allowing conflicting changes. After a failed request, check the record on the recovered site before retrying: a commit can succeed remotely even if the acknowledgement is lost. Two recent encrypted checkpoint versions are retained; they are not an independent backup.

## 1. Upload source into your GitHub repository
1. Install GitHub Desktop if needed and sign in as Joe895. Clone your SkillMatch repository (https://github.com/Joe895/SkillMatch).
2. Extract this archive. Copy the **contents** of the extracted folder into the repository folder: Dockerfile, render.yaml, setup-supabase.sql, package.json, skillmatch/, .gitignore, .dockerignore and documentation. Do not upload the ZIP as the only file, or put everything inside another enclosing directory. Show hidden files if necessary.
3. Do not copy a local data/ directory, a SQLite database, .env file, password, API key or any client documents.
4. In GitHub Desktop, review changes, commit to the default branch (e.g. Prepare SkillMatch v0.9.9 free pilot), then Push origin. Verify the files appear in your repository.

## 2. Set up Supabase Free
1. Sign in at https://supabase.com/dashboard and create a new project on the Free plan, named SkillMatch. Choose a database password and store it securely.
2. In SQL Editor, open a new query. Paste the full contents of setup-supabase.sql and click Run. It creates a restricted checkpoint pointer and does not reset an existing pointer.
3. In Storage, create a **private** bucket named exactly `skillmatch-checkpoints`. Public bucket: OFF. Choose a file-size limit of 50 MB (or at least 32 MB); if the MIME restriction is enabled, permit application/octet-stream. No public-access policies are required.
4. In project settings, find the project URL (https://YOUR_PROJECT_REF.supabase.co) and the server-only **secret key** (sb_secret_...). A legacy service_role JWT is also supported. Never use a publishable/anon key. Never copy the secret into GitHub, the frontend, or chat. Store it securely and enter it only in Render's environment-variable settings.

## 3. Set up Render Free
1. Sign in at https://dashboard.render.com and connect your GitHub account; grant access only to the SkillMatch repository if possible.
2. Choose New → Blueprint and select Joe895/SkillMatch. The root render.yaml requests one Docker web service on the Free plan, with manual deploys and /healthz health checks. Confirm the preview contains only that free web service, no paid database, disk, worker, or other paid resource. If offered a paid upgrade, do not accept it.
3. If using New → Web Service instead: select your repo, Docker runtime, root directory blank, Dockerfile path ./Dockerfile, Docker build context ., Free instance, health check /healthz, and turn automatic deployments off. No custom start or build command is required.
4. Supply these environment variables. Values below are descriptions, not literal secrets.

| Name | Value |
|---|---|
| SKILLMATCH_CLOUD | 1 |
| SUPABASE_URL | Your project HTTPS URL |
| SUPABASE_SECRET_KEY | Supabase server-only secret key |
| SKILLMATCH_JOE_EMAIL | Joe's individual email |
| SKILLMATCH_ELIJAH_EMAIL | Elijah's distinct individual email |
| SKILLMATCH_JOE_PASSWORD | Initial bootstrap password only (at least 16 characters) |
| SKILLMATCH_ELIJAH_PASSWORD | Initial bootstrap password only (at least 16 characters) |
| SKILLMATCH_SNAPSHOT_KEY | Independent random encryption key, at least 32 characters |

Use different secrets for each setting. If upgrading from v0.9.4, keep all existing Supabase and partner settings, especially the snapshot key. Remove the obsolete SKILLMATCH_PILOT_PASSWORD only after v0.9.9 is deployed. A password manager can generate these. To generate a random 32-byte Base64 string on Windows PowerShell, run this separately for each secret:
```powershell
$b=New-Object byte[] 32
$r=[System.Security.Cryptography.RandomNumberGenerator]::Create()
$r.GetBytes($b)
[Convert]::ToBase64String($b)
$r.Dispose()
```
After v0.9.9, existing partner passwords and emails are controlled by the individual account and are no longer overwritten on restart. Keep the initial partner environment values for configuration compatibility; do not use them to reset a partner or enter newly chosen passwords in Render. See UPDATE-v0.9.9.md. Do not deploy an earlier version after changing credentials.

Keep the snapshot key securely backed up. Losing it makes the cloud database unrecoverable; do not arbitrarily change it after the first startup. The application does not send secrets to users. Rotate exposed credentials promptly; encryption key rotation requires a migration procedure.

5. Deploy, wait for the build and health check, then open the HTTPS onrender.com address. The homepage loads without an extra password. Customers and writers can register; existing individual SkillMatch sign-ins still protect dashboards. The local demo accounts are disabled in cloud mode. Create test staff/writers/customers via the existing account screens.

## 4. Verify after deployment
- [ ] Open the URL in a new private browser window. The homepage appears without HTTP Basic authentication; both customer and writer options are offered.
- [ ] Both partners can sign in separately (different browser profiles/devices).
- [ ] Joe records unique 9-digit order IDs with pages 10 and 10.5; display preserves both amounts exactly. Repeating an ID or providing an invalid ID is rejected.
- [ ] Submit a page change request and confirm the recipient sees the top-of-centre pending reminder; approve it in the separate partner session. Check totals and evidence file.
- [ ] Register a synthetic writer and customer, assign a simulated order, exchange messages, upload a test file, review it and complete it. Check wallet entry.
- [ ] Test private jobs, staff access, invoices and simulated payment records.
- [ ] Manually redeploy the same version with the unchanged environment variables. After restart, verify orders, partner approvals, test files and balances still exist.
- [ ] Confirm no paid resources were created; monitor Render and Supabase usage.
- [ ] Do not enter live data. Keep your original local source/database separately backed up.

## 5. Important limitations
- The cloud site is initially a **new** database. Existing local records are NOT automatically transferred. Keep the old local database intact; migration requires a separate verified process.
- Free Render services can sleep after 15 minutes of inactivity; the first visit may take time. Scheduled maintenance only runs while the service is active. Free Render's disk is ephemeral; Supabase provides the persistent checkpoints.
- Supabase Free storage and bandwidth are limited and projects may pause. Because each mutation uploads a compressed database containing files, this design is suitable only for a small pilot. The app caps compressed encrypted checkpoints at 30 MiB and raw databases at 80 MiB. Excessive uploads, activity, or storage exhaustion can stop the pilot. Monitor both dashboards; do not enable billing without deliberate approval.
- Payments and payouts are simulated; third-party AI processing is disabled in cloud mode. PDF text extraction and English OCR are included in the Dockerfile. Production-grade malware scanning, real payment integration, regulatory/compliance checks, independent backups and a high-volume database design are not included.
- The homepage and registration are public. Account authentication and role checks remain; basic in-memory throttling is not comprehensive abuse prevention. Email ownership verification, MFA, and a public-launch security audit remain outstanding; optional email password recovery is available once a verified sender is configured. Use synthetic data only. The application is single-instance; do not add replicas or create a second app pointing at the same checkpoint.
- The automated tests simulate Supabase HTTP endpoints, including outages and empty-disk restarts. Actual Render deployment, Docker build and live Supabase interoperability still need to be verified on your accounts.

Official references:
- https://render.com/docs/free
- https://render.com/docs/blueprint-spec
- https://supabase.com/pricing
- https://supabase.com/docs/guides/api/api-keys
- https://supabase.com/docs/guides/storage/uploads/file-limits
