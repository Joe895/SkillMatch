# SkillMatch v0.9.8 — Clickable Partnership Centre summary cards

The Joe, Elijah and Combined page summary cards now open the matching order registers directly. Click Joe to show only Joe's orders; Elijah to show only Elijah's; or Combined to show both separate registers. The shortcuts clear existing search, status and date filters so no records are hidden by an old filter. They select the relevant owner, move focus to the register and scroll to it, without touching unsaved work-entry fields. The projected gap remains informational. Export continues to use the selected records.

All data, order ownership, exact page totals, global duplicate prevention, approval reminders and permissions are unchanged. Brevo remains deferred.

## Deploy to the existing Render service
1. Extract the ZIP and copy its contents into the existing GitHub Desktop SkillMatch repository root, replacing matching files. Keep the .git directory, secrets and existing database settings intact.
2. Commit to main: "SkillMatch v0.9.8 - Clickable partner summary cards".
3. Push origin. Wait for Render auto-deploy or select Manual Deploy > Deploy latest commit.
4. After Live, test as Joe and Elijah. Click each summary card and verify only its intended register(s) appear. Verify owner selection, exports and approval alerts.

Do not rerun Supabase setup, change existing environment variables, or create a new Render service.
