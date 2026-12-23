# SkillMatch v0.9.7 — Separate partner order registers

The Partnership Centre now shows two separate sections: Joe’s orders and Elijah’s orders. Each partner sees their own section first, followed by the other partner’s. Both partners can see every order ID, date, page count and status. Search, owner, status and date filters remain available. Each section shows its filtered order count, recorded page total and completed page total. The global Excel/CSV exports include the currently filtered records, grouped by owner.

Ownership is determined by the original recorded owner, not by page credit or current status. No data is copied or moved. The shared comparison, exact decimal page counts, globally unique nine-digit new order IDs, existing legacy records and approval workflow are unchanged. Each partner may request changes only to their own orders; the other partner can approve or decline those requests through the existing approval area.

## Update the existing deployment

1. Extract this ZIP into a temporary folder.
2. In GitHub Desktop, select SkillMatch > Repository > Show in Explorer. Copy the extracted contents directly into the existing repository root, replacing matching files. Keep the existing .git directory. Never copy a local data folder, secrets or database into the repository.
3. Commit the changes, e.g. "SkillMatch v0.9.7 - Separate partner order registers", then Push origin. Confirm GitHub Desktop shows Fetch origin.
4. On Render, open the existing SkillMatch service, and if auto-deploy is not already running, choose Manual Deploy > Deploy latest commit. Wait for Live.
5. Open https://skillmatch-dns8.onrender.com and sign in separately as Joe and Elijah. Both should see two separate order lists, with their own list first. Use Refresh register when new remote entries are announced.
6. Check an existing order from each partner, the shared page balance and pending approval banner. Test filters and exports. Do not record duplicate orders to test.

Do not create another Render service or Supabase project, rerun the setup SQL or change existing environment variables or snapshot credentials. The update includes v0.9.6 homepage and account features. Resend-based optional email delivery remains as it was; Brevo integration is deliberately deferred until the Partnership Centre update is complete.

This remains a public preview with simulated financial workflows. Test using non-sensitive records.
