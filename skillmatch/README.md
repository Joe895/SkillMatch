# SkillMatch 0.9.3 • Windows local pilot

Read UPGRADE.md first for v0.9.3 features, tests and limitations. The older customer workflows below do not apply to private My Jobs.
Use synthetic information and files. The built-in demo accounts have public credentials. Keep this pilot on your computer. It does not transfer money or provide a staffed support service.

## Start on Windows

1. Stop the previous server with Ctrl+C in its terminal. Keep the old folder.
2. Extract this ZIP into its own folder. Open the inner skillmatch folder containing package.json.
3. Double-click start-windows.bat or open the VS Code terminal in that folder and run npm start. Node 24 is suitable. No npm install is needed.
4. Leave the terminal open. Open http://127.0.0.1:3000 on the same PC. Press Ctrl+F5 if you see old styling.
5. Select Admin, Support, Writer or Customer. Sign out before switching. Separate browser profiles let two roles work side by side. Ordinary tabs in the same profile share one session.
6. Stop with Ctrl+C. The data folder holds SQLite data including uploads. Back up the whole data folder while stopped.

Fresh installations start with examples. To test a migration, stop both servers, back up v0.9.2, then copy its entire data folder into a fresh v0.9.3 folder before first launch. Never overwrite a data folder you need. Version 0.9.3 retains the existing database layout; this patch adds Partnership Centre validation and approval reminders. Existing amounts and posted journals keep their old values. The finance percentage labels describe new orders. Use the amounts when viewing mixed historical records. To roll back, start v0.9.2 with its untouched original data.

## Changes in 0.7.0

Read FEATURE_STATUS.md for the comparison with New Features(1).docx and the exact release rules. Use a fresh pilot database for the examples.

- Order creation records original requirements, file fingerprints and initial screening. Staff can inspect the intake record from the order overview.
- Clean order messages go directly to the recipient. Contact-sharing flags prevent approval. Clean plain-text instructions are available to eligible writers after payment. Rich files still require inspection.
- The writer can stage up to ten supporting files and submit one main document. To remove a staged file, open Files before submitting. Only Support or Admin can approve the complete submission. Returning it for changes keeps the rejected version private. Submit all required files again on each revision.
- AOVCE starts on submission. Review local findings, earlier versions and the evidence for any unresolved item. A configured model runs automatically on synthetic tests. Wait for it to finish, then refresh the QA page. An outage locks release. Retry after the service is restored.
- Existing profiles are labelled as reconstructed. Where an earlier version lacks a complete submission record, use Request corrections to get a fresh package before approving.

## Earlier updates

- Available orders open in the main workspace. Use the Available orders button or browser Back to return. Requirements, files, questions and applications share one page.
- The order form uses a grouped subject list with a custom option. The former category field duplicated existing choices and is removed. Humanize AI is an editing service for clarity and natural tone.
- Editing page count fills in 300 words per page. Enter exact words last for a shorter final page. A 650-word job uses three pages. The page limit concerns total word count, not physical layout in the uploaded file. Existing orders keep their original amounts.
- Auto take appears only on qualifying orders. All slots occupied or no entitlement hides the feature. Final submission into QA releases a slot. Regular attachments do not. A return for revision occupies a slot again. Open writer pages check for eligibility changes every eight seconds while visible. Application confirmation always checks current eligibility on the server.

## Using the pilot

- Writer → Available Orders has one Apply action. The mint Auto take label means submitting the application immediately assigns the job. It appears in rows, cards and open briefs. Other applications go to Support and can be withdrawn. The red Urgent label is assigned when the original turnaround is two hours or less. Open a fresh demo soon after first launch to see an urgent example.
- Select Details to inspect instructions, ask Support for clarification and review approved files. A pending question from any writer pauses automatic assignment. Support can answer in the order overview. Reopen the listing for the response. Personal details remain private.
- Auto-Take requires a funded, open order of up to ten pages. If no page count is given, the pilot uses 300 words per page. All workload and writer eligibility checks still apply. An application message is required for both paths. Fees are fixed. No price bids or bypass of final QA.
- Automatic promotions run on completion and every minute for active, verified writers without an active compliance case. Admin → People → Writers → Manage allows a manual change or pause. A demotion pauses automatic promotion until staff clear the pause. No automatic demotions.

| Level | Completed | On time | First QA pass | Rating after 5 reviews | Maximum concurrent Auto-Takes |
| --- | ---: | ---: | ---: | ---: | ---: |
| New | 0 | — | — | — | 0 |
| Verified | 5 | 85% | 70% | 4.2 | 0 |
| Skilled | 20 | 90% | 80% | 4.5 | 1 |
| Senior | 50 | 95% | 90% | 4.7 | 2 |
| Elite | 100 | 97% | 95% | 4.8 | 3 |

The existing pilot recommendation criteria now trigger promotions. Five reviewed completions are required. Ratings remain optional.

- Order chat uses local pattern checks and a small Naive Bayes classifier trained on synthetic phrases. Recognised low-risk messages can be delivered automatically. Flagged messages cannot be released. Support reviews uncertain messages and may reject flagged ones. Clean messages can pass even while a blocked message is queued. Private Support chats remain separate. Screening can miss disguised contacts and flag legitimate messages. It has limited English vocabulary and has not been validated for real traffic. Test before deployment, including multilingual and multi-message cases.
- Writing from scratch is the first service. Choose document type separately. Formatting includes APA, MLA, legal, medical, technical and regional citation styles. Select Other to enter a specific institutional guide. These are order instructions, not automated formatters.

## Earlier features

- The writer dashboard uses a compact summary strip. The score and percent sign share one centred SVG text element.
- Available Orders includes All, My applications and Saved. Search by keyword or order ID. Filter by subject, service, deadline and minimum fee. Sort, switch views or save one search. Saved orders and the search stay in this browser per account.
- Select the title or Details to inspect an order. You can download only approved instruction files while it is open. Pending files appear as a count. Other writers cannot read application messages.
- Apply requires a message of up to 1,500 characters. Do not include contact information. Reopen an applied order to read your message or withdraw it while open. Withdrawn applications can be submitted again. Applications from 0.3.0 are preserved without invented messages.
- Support can open All orders → Finding a Writer → View to compare application messages. Refresh after changes. The old internal status value remains for compatibility.
- Auto-Take appears only for eligible opportunities. No separate Auto-Take page is needed. My Orders → View → Files keeps documents with the correct order.
- Performance groups scores, standing and fines. Wallet & payments groups balance, earnings history and payouts. Staff can switch tabs within People, Compliance, Finance and Quality & moderation.
- The preview HTML contains static examples. Use its top selector to switch between views. Run the server to test forms.

## Try these routes

- **Writer → Available Orders**. Open a reference, enter at least three words, confirm the three statements if shown and select Apply. Auto-Take goes directly to In Progress. A stale offer or competing claim fails. Other open writer listings refresh within about eight seconds. The second writer is writer2@skillmatch.demo with demo password SkillMatchDemo!2026.
- **Customer → Post an order**. Choose a service, enter scope and deadline, attach the brief and choose zero to five detectors. Review the price, create the order and complete simulated payment. The paid order enters Available Orders. Verified writers can apply while files await checks.
- **Support → Quality & moderation → File verification**. Review unresolved customer attachments before assignment. Open All orders → Finding a Writer → View → Assign writer. Applicants appear first with an Applied label. Manually assigned writers still accept or decline. Use Workload and WPTS when selecting a writer.
- **Messages**. Choose a specific order and open the Writer or Customer tab. Review a pending message from the staff queue. The sender sees one tick until the recipient views the released message. Private Support messages use a separate channel. Only the writer receives the final delivery confirmation. Presence expires after 75 seconds without a heartbeat.
- **Admin or Support → Quality & moderation → AOVCE & Quality**. A fresh database has a sample awaiting review under SM-1051. Examine the evidence, request corrections, escalate or record external results and a human decision. Use Print / PDF and select Save as PDF. Reopen prior versions from Report history.
- **Customer → My orders → View → Request refund**. A paid unassigned order is cancelled immediately. Later requests go to Refunds. Enter zero to decline. Before work starts only a full refund is allowed. Refunds during work and after completion require a decision. Scope changes should go to Support. An active hold, dispute or revision reserve must be resolved before a refund.
- **Admin → Finance → Finance overview**. Review release allocations, the ledger and expenses. The customer sees net billing with refunds on the invoice. Writers see their own earnings. New orders allocate 25% to the writer rounded to the nearest cent and the remainder to SkillMatch. No extra platform deduction is applied. Full reversals remove any rounding residual. The 20-day expiry, revision reserve and combined simulated payouts on the 5th and 20th remain in place. The scheduler runs while the server is on. Manual demo payout bypasses the calendar for testing.
- **Admin → Compliance → Account Standing**. Record verified evidence and a decision. Writers can appeal. A termination record blocks new assignments. Access deactivation is a separate account decision. Use Writers → Manage for level changes and suspension. Fines & appeals is separate. No score automatically imposes a fine.
- **Support → People → Customers or Writers → Identity**. A reason is required and logged. Account lists use codes. Avoid entering personal information in free text or files. Human moderators must inspect names, metadata and concealed contacts. The local pattern checks do not cover every possible disclosure.

## Performance and eligibility

WPTS weights are QA 25%, on-time submissions 20%, instruction compliance 15%, eligible revisions 10%, completion 10%, ratings 10% and policy standing 10%. Missing samples are excluded. The dashboard shows the weights and the report shows component results. Score changes are sampled on reads. These are pilot heuristics, including late in-progress work as a completion proxy. Review the history and sample size before any decision. Customer scope changes should be handled separately and not accepted as writer corrections.

Concurrent Auto-Take limits are New 0, Verified 0, Skilled 1, Senior 2 and Elite 3. Personal capacity, current assignments, online activity, restrictions, experience, service, technical specialities, preferred writer, readable approved instructions, length and time remaining can lower availability. An eligible writer with limited history or a conditional score is capped at one. Scores under 70 require review. Work in QA or customer review frees capacity. The hours and length limits in listing() are provisional. Support assignment remains available for individual assessment.

## Verification limits

AOVCE runs local text extraction and rule checks at submission. It compares format, word count, requested quantity, document availability and sample passages. It recognises simple lines with percentage or mark weights and computes attainment from reviewer-entered marks. Split criteria across lines. Confirm the rubric against the source. The first 60 checklist items and bounded excerpts are aids only. High-risk or unclear work needs human review. QA can request a specialist and document the resolution. The original findings and later decisions remain available. Word count is measured on the main file. Matching passages can come from supporting files. Review each file in its original format.

Plain text, CSV and Markdown work directly. Office text extraction needs Python 3 on PATH (python on Windows, python3 elsewhere). PDF text needs pdftotext. PNG and JPEG text extraction can use Tesseract on PATH. Scanned PDFs and images require human review. There is no execution of uploaded code, comprehensive technical validation, factual verification, complete cross-file reasoning or independently benchmarked accuracy is included. The 95% accuracy and above-95% rubric targets are goals. No grade is guaranteed.

The optional AI connector is disabled by default. For synthetic tests only, set SKILLMATCH_AI_ALLOW_TEST_DOCUMENTS=1, SKILLMATCH_AI_URL to a compatible chat-completions endpoint, SKILLMATCH_AI_MODEL and optionally SKILLMATCH_AI_TOKEN in the server environment. Use an isolated synthetic database. Restarting with those variables enables automatic transmission of extracted text to that endpoint on final submission and recovery of unfinished checks. Do not include real information. No external model or live detector key is supplied. The 30 detector choices record preferences. Reviewers enter results only for the selected detectors. AI must be below 7% per selection and similarity below 5%. Neither is proof of misconduct.

## Verification and production work

Run npm test from the project directory. Tests use disposable SQLite databases and a mock model endpoint. A Node rendering test exercises the menu pages against a running server. Browser layout, print output, Windows installation and real vendors still need live testing.

Before public use, replace demo authentication, add strong account recovery and staff MFA, harden file isolation, malware scanning, permissions and personal-data handling, validate pricing and the full financial lifecycle with a qualified local team, integrate payment providers and reconciliation, and establish backups, monitoring, model evaluation, detector licences and staffed support. The single-process local server and sample accounts are for testing.

The separate HTML preview contains static screens from the same templates. Use its top selector to compare screens. Run the Node application for functional controls.
