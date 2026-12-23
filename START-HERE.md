> **Cloud deployment:** For the v0.9.9 public cloud preview, start with [DEPLOY-FREE.md](DEPLOY-FREE.md). The instructions below describe the original local mode. Do not expose local demo mode online.

# SkillMatch 0.9.3 • Local pilot

## Start on Windows

1. In the old terminal press Ctrl+C and leave the v0.9.2 folder intact.
2. Extract the ZIP into a new folder. The outer folder has a package.json and START-SkillMatch.bat. The inner skillmatch folder contains the application.
3. For a fresh test, skip to step 4. To keep pilot data, first make a separate backup of the stopped v0.9.2 skillmatch/data folder. Copy that whole folder into the new skillmatch folder before starting. Never merge two populated databases. Existing deadlines and financial entries retain their recorded values. Extensions and split clocks apply to new orders. Database backups are stored locally in data once a day while the scheduler runs. Keep independent copies elsewhere.
4. Double-click START-SkillMatch.bat or run npm start from either folder with Node 24 installed. No dependency installation is required. Leave the terminal open. Visit http://127.0.0.1:3000 and press Ctrl+F5.
5. These are local demo accounts. Joe uses admin@skillmatch.demo and Elijah uses elijah@skillmatch.demo. Both use the public test password SkillMatchDemo!2026. Use separate browser profiles for separate sessions. Do not deploy or use real documents, credentials or funds.

## Partnership Centre changes in v0.9.3

- New Partnership Centre IDs must be exactly nine ASCII digits (0–9). Duplicate IDs are rejected across both partners and within a batch. Leading zeros remain part of the ID. Existing legacy IDs remain accessible for corrections; no existing records are deleted or renumbered.
- Page values are parsed as exact integer hundredths in both entry previews and server storage. The save confirmation displays the server-returned page total. Enter 10 to save 10; valid decimals are preserved.
- Paste records accepts a nine-digit ID followed by a space, tab or comma and the page value, or an explicit Order ID and pages line. Any unrecognised data line or duplicate blocks the entire paste rather than dropping it.
- Pending approval reminders appear above the contribution balance, with a red actionable alert for the reviewer and an amber reminder for the requester. Approvals still require the other partner. Existing recorded pages do not change without a correction approval.

## A five-minute test

- Sign in as Joe and enter order 430790001 with 4.5 pages. Elijah should see the same order and cannot duplicate it. Enter 430790002 with 7 pages as Elijah. Refresh both accounts. Elijah leads by 2.5 pages. Enter order 430790003 with another 2.5 pages as Joe to balance the totals.
- New orders count as completed. The page field accepts values such as 10, 4.5 and 10.25. Arrow keys and mouse scrolling cannot increment this text field. Check your total before saving.

## One owner per order

Only the person who entered the order can propose an update. The other partner must approve it. Open Partnership Centre: the red alert and approval table above the balance update within approximately five seconds while the page is visible and no modal is open. The sender sees an amber awaiting-partner reminder. Approve or decline after checking the order ID and the current and proposed totals. View past decisions in Change history.

- Choose Correct total to replace an incorrect value. If 9.97 should be 10, enter 10 and give a reason. Existing records remain unchanged until approved. Do not re-enter the order, and never edit the SQLite file by hand.
- Choose Add pages after completing the extra work. Enter just the increase. Adding 2 to 10 proposes a new total of 12. The original order ID stays the same.
- Choose Status for cancellations, disputes, outsourcing and other status updates. Only completed orders count. Older split entries are excluded for review. The person who entered the order can propose their own completed total. Decline any older pending split request.

Each person enters only Order ID and Pages. Weekly and monthly views are summaries. They never reset the totals. Previous expense, closing and settlement events stay in the old database history and are excluded from the comparison. Corrections require the other partner's approval. Export the register regularly and separately back up the database to another protected device. A local backup on a lost computer cannot recover your records.

## Shared assignments

Use a single running installation and one database. Joe and Elijah have separate sign-ins and share My Jobs, templates, drafts, private notes and writer invoices. Either can post, assign, request revisions or approve the same work. Both get notified when a writer sends a private message or file. Refresh after switching accounts. Two independent installations will not synchronise.

- Under My Jobs post a 24-hour private job with 4 pages at KSh 250. The fee should be KSh 1,000. Assign a writer directly or open applications. A shared job creates two independent assignments with separate instructions and fees. Both receive the listed whole-job page count and shared brief. Specify each portion in the instructions. Mark sensitive attachments private. Eligible applicants can see shared instructions before assignment. Private messages and final work bypass customer moderation. The admin must approve the work before earnings are credited. Admin jobs have no 20-day auto approval.
- Try Bulk entry with the downloaded Excel template. Use the first worksheet, plain cells, text IDs and EAT dates in YYYY-MM-DD HH:MM format. Avoid formulas, merged cells and multiline values. Review before confirming. Drafts and templates exclude files. Reloaded forms should be checked for dates, selections and attachments.
- Customer posting uses a two-hour inclusive urgency threshold at order creation. Writer deadlines use 85% from posting, including assignment time. At two hours remaining the countdown turns red independently. Extensions require an in-progress job, a future writer deadline and at least ten hours originally. Each started day earns 60 minutes, across three requests at most. Customer orders retain at least 30 minutes of the reserve when granting extensions. The external deadline stays fixed. Urgent work has no extension. A full-time admin allocation has no reserve. The scheduler checks deadlines each minute while running. Notifications are in the app.

## Writer invoices

1. Open My invoices as the writer. Refresh to see approved earnings during the current cycle. Work awaiting approval stays in Orders. The 5th and 20th at 6 PM EAT close writer invoices only. Approvals after a cutoff go to the following invoice.
2. As either admin open Writer invoices. Check the writer, order IDs, adjustments and total. Private jobs have separate SM-JOB invoices. A ready invoice can be reserved before a transfer. Choose Reserve for payment and confirm your password. The other account can see your name on the processing invoice. Always check who reserved it before taking over.
3. For this pilot use fictional data. After checking the completed payment independently, select Mark as paid, M-Pesa or Bank. Enter its unique reference, exact total and your password. This records the result once. It cannot initiate or verify a bank or M-Pesa transfer. If you are unsure what happened, use Result unknown and investigate before doing anything else.
4. The writer opens My invoices, checks the amount and reference and selects Confirm received, Not received or Amount differs. Both admins receive the response. The invoice stays locked even when the writer reports an issue.
5. For a discrepancy, compare your original receipt and statement. Resolve it separately, then choose Send reconciliation update. Explain the result without sharing private banking details. The writer can check again and confirm. The history retains the original payment and each response. Never use a bonus or a new invoice to retry a possibly successful payment.
6. Review Payment audit and export the current statement and invoice history. For a first look at the receipt controls, choose Confirm receipt in the static HTML preview. The preview uses illustrative data and cannot save changes.

## Safeguards

The 5th and 20th close at 18:00:00 EAT inclusive. A later approval falls in the next cycle. Cutoffs are based on the posted journal timestamp. The scheduler and invoice screen reserve closed-cycle entries. Positive unpaid earnings are held out when the order is frozen. Negative and zero totals carry forward. A released hold can create a supplemental invoice. Existing paid journal IDs are excluded. Revisions reserve and restore the original fee through balancing entries. A restoration is not a second full earning.

Private job invoices are excluded from automatic and simulated payouts. Marketplace simulation is off by default. Enable it under Writer invoices with the demo password to settle new ready batches on payday while the server runs. Missed runs remain available for review. No bank, mobile-money or external account connection is included.

Processing records an intended manual operation. Unknown locks the invoice pending investigation. Verify the external reference independently. Record confirmed payment only when the entire invoice is confirmed. Failed means confirmed unpaid. Return to queue permits a retry. Release unpaid reservation voids a ready or failed batch with an audit note. It is rebuilt from eligible lines. Never clear a reservation for a transfer that could already have succeeded. Simulated and manually recorded payments both settle local balances. A password confirms each action. The pilot cannot detect incorrect information entered about external transfers.

## Limits before operational use

This build is a test environment. It does not authenticate real partners, process live payments, independently verify bank statements, integrate WriterBay, email reports or run when the computer is off. Only basic file checks are available without separately installed malware tools. Customer AOVCE and detector limitations in FEATURE_STATUS.md still apply. Shared accounts and direct file delivery require production access controls and secure scanning before real use.

The partner register offers filters, an Excel export, CSV and browser print to PDF. Automated weekly emails, full historical KSh reporting, custom report scheduling and a complete external accounting reconciliation are still outstanding. The job form has manual uploads, direct messages, downloads and two-way splitting. It does not include a full file version editor, inline Office preview, automatic urgency surcharges or a feasibility model. No extra charges or automatic late fines have been imposed. Confirm rates and assignment suitability manually. Test financial reconciliation against a separate record before operational use.
