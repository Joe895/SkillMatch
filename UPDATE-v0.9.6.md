# SkillMatch 0.9.6 — polished homepage and account access

Applies to the currently deployed 0.9.5. The public homepage remains public, and the requested sentence is removed. The existing site content, registration roles and backend workflows are retained.

## Deploy the update
1. Extract the update ZIP. In GitHub Desktop select SkillMatch > Repository > Show in Explorer.
2. Copy the extracted contents directly into the existing repository root. Replace matching files. Do not replace the .git directory, copy business data into GitHub, run the Supabase setup script again or change any existing cloud secrets.
3. Commit all changed files to main with summary "SkillMatch v0.9.6 - Professional homepage and account access". Push origin and verify the button returns to Fetch origin.
4. Render > existing skillmatch service > Manual Deploy > Deploy latest commit. Check the commit matches the new GitHub commit and wait for Live.
5. Open https://skillmatch-dns8.onrender.com in a private window. Test Show/Hide, Remember me, Create account, and Forgot password.
6. This update is additive; the existing encrypted snapshot format and Supabase settings stay the same. The server automatically creates the password_resets table in its internal SQLite database.

## Remember me
Unchecked: browser session cookie with a maximum server-side life of 12 hours.
Checked: secure HttpOnly persistent cookie and seven-day server-side session. No passwords are stored in browser local storage. Logout revokes the token. Existing sessions from before the update can expire normally.

## Forgot password — activate email delivery
The email reset workflow is implemented, but it is disabled until you configure an email sender. The screen truthfully reports this; it will not pretend to send email. No paid service is provisioned automatically.

Recommended provider: Resend. See https://resend.com/docs and https://resend.com/pricing.
1. Create a free Resend account. For delivery to arbitrary SkillMatch users, you need a domain you own and verify, including the required DNS records. The provider's default test sender is restricted and is not suitable for arbitrary customer addresses. If you do not have a verified domain, stop before buying anything.
2. Make a sending-only API key restricted to the verified sending domain. Keep it out of GitHub and chat.
3. In the EXISTING Render web service Environment tab, add these three variables manually (not in render.yaml):
   - SKILLMATCH_RESEND_API_KEY = your real sending-only Resend API key
   - SKILLMATCH_RESET_FROM = SkillMatch <a verified email from your domain>
   - SKILLMATCH_PUBLIC_URL = https://skillmatch-dns8.onrender.com
4. Save and deploy. Test with your own synthetic customer/writer account. Verify the real mail arrives and its link opens the correct site, then change password, verify old password fails and new password succeeds. Check the provider dashboard if delivery fails; don't share real keys or reset links in screenshots.
5. Reset links expire after 30 minutes and are single-use; only their hashes are stored. A new reset request replaces the previous one. Successful reset invalidates all previous sessions. Reset is available for customer/writer accounts only; Joe and Elijah remain under their protected Render credentials and staff recovery remains administrator-assisted. Email responses do not directly disclose whether an eligible account exists. Registration email verification, MFA, and a production security review are still outstanding.

The free deployment remains a public preview with simulated payments. Use non-sensitive test information for live testing.
