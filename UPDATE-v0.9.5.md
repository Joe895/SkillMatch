# SkillMatch 0.9.5 — remove pilot authentication

This update is for the existing 0.9.4 Render service. It removes the shared HTTP Basic login (the browser's username/password popup) entirely. The normal homepage, customer/writer registration and individual sign-ins remain. Anonymous users cannot read private APIs; Joe and Elijah's accounts keep their existing privileges. The public homepage and registration are a **test preview**, not approval for real payments or sensitive data.

## Install using GitHub Desktop
1. Download and extract SkillMatch_Public_Access_Update_v0.9.5.zip.
2. Open the existing SkillMatch repository in GitHub Desktop; click Repository > Show in Explorer.
3. Copy the **contents** of the extracted update folder into that existing repository root and replace the nine changed files. Do not copy the ZIP itself into the repo. The update includes this guide; other files are untouched. Do not remove the original repository or its .git folder.
4. Review Changes, commit to main with summary "SkillMatch v0.9.5 - Public homepage access", and Push origin.
5. In Render open your existing skillmatch web service > Manual Deploy > Deploy latest commit. Confirm the commit matches the new GitHub commit. No second service or new database is necessary.
6. Wait for Live. In a new InPrivate/Incognito browser window open https://skillmatch-dns8.onrender.com. The SkillMatch homepage should load directly. Sign in using existing individual accounts or register synthetic writer/customer accounts.
7. After confirming the new version is live, remove the obsolete SKILLMATCH_PILOT_PASSWORD variable from Render Environment if it remains. This is optional; 0.9.5 no longer reads it. If deleting it triggers a deployment, wait for Live again. Do not delete it while 0.9.4 is still running. Never change or remove the current SKILLMATCH_SNAPSHOT_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY, SKILLMATCH_CLOUD or partner emails/passwords for this update.

## Testing and scope
- 15/15 automated tests passed (local process + mock Supabase, not an actual Render deployment).
- Public HTML/CSS/JS and login and registration views; no Basic challenge.
- Anonymous private API requests return 401; regular customers/writers are denied access to partner records and admin operations.
- Existing individual authentication and secure session cookies remain.
- Partner pages, approvals, duplicate prevention, order lifecycle, QA, wallet, and restart recovery tested.
- Basic public API request throttling, bounded authentication input and limited concurrent cloud API requests added.
- No changes to the Supabase checkpoint schema, bucket, encryption format or key. Keep the existing storage configuration. Existing cloud data should restore from the last committed snapshot.
- Actual public deployment, production security audit, MFA, email ownership verification, account recovery, production-grade malware scanning and real payment integration have not been verified or implemented. Free hosting has usage limits; test with synthetic records and documents only. Do not invite public customers to transact with real money or upload sensitive information yet.
