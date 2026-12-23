See UPGRADE.md for the v0.9.2 changes. This historical checklist covers customer orders in the v0.7.0 pilot.
# SkillMatch 0.7.0 | New Features review

This checklist compares the local pilot with New Features(1).docx and the later instructions. It covers the major requirements and separates tested workflows from targets that still need evidence.

## What reaches the recipient

| Item | Automatic action | When staff need to act |
| --- | --- | --- |
| Customer and writer messages | The local classifier and pattern checks screen each message. Clean messages go through. A second tick requires recipient viewing. | Suspected contact sharing blocks delivery. Staff can reject it. Uncertain text requires review. Private Support conversations remain separate. |
| Order text | The title, instructions, subject and formatting details are screened before publishing. Contact flags require correction. | Review ambiguities and incomplete material in the intake profile. |
| Customer instructions | Readable, clean TXT, Markdown and qualifying CSV files can clear automatically. Payment and user access rules still apply. | Check rich documents, images, unusual or unreadable content and possible spreadsheet formulas. A contact flag prevents approval. Request a clean replacement. |
| Writer supporting documents | Stored privately for the current submission. Writers can remove a staged item before final submission. | Inspect them in the same review as the main document. Uploading an attachment cannot deliver work separately. |
| Writer final submission | AOVCE creates a report and alerts staff. The customer cannot download any part of that package. | Support or Admin approves and releases the complete package, or requests corrections. QA and operations may assist with investigation. |
| Revision | A new report links to the previous review and records changed word count and whether the main file changed. | Repeat the checks on the replacement package. Previously delivered versions remain in the order history. |

## Requirements by area

| Area | Implemented in this pilot | Remaining work |
| --- | --- | --- |
| Allocation and writer performance | Available orders, application messages, withdrawals, writer-initiated Auto take, level caps of 0, 0, 1, 2 and 3, trust score, restrictions, manual level changes and automatic promotions. | Independently validate qualification matching, capacity thresholds, distribution fairness and confidence scoring. Full qualification and portfolio verification are outstanding. |
| Discipline | Staff-recorded cases, restrictions, notices, fines and appeals. | Validate the policy, reviewer separation and appeals process before operational use. |
| AOVCE intake | Timestamped original order snapshot, content fingerprints, input file list and readiness findings. Later instruction files are listed separately. | Original data from older versions cannot be recreated exactly. Their snapshots are marked reconstructed. Full semantic conflict detection is outstanding. |
| Analysis | Extracted text, candidate passages, rule checks, selected detector fields, rubric rows and a suggested correction draft. Optional model integration links findings to submitted excerpts. | The bundled classifier is small and trained on synthetic data. No general-purpose model weights or live detector licences are included. Coverage varies by format and language. |
| Rubric and final checks | Reviewer-entered marks must exceed 95% overall where rubric rows were extracted. Similarity must be below 5%. Every selected detector must be below 7%. Missing packages, flagged finals, unresolved disputes and model outages block delivery. | Staff must confirm the real rubric and inspect any criteria missed by extraction. No automated grade guarantee. Manual evidence is required for technical, factual, formatting and citation checks. |
| Specialist review | Escalation, resolution notes, decision records, per-order report history, processing duration and queue counts. Print / PDF uses the browser's Save as PDF option. | Independent research, technical execution environments, universal document understanding, comparison across complex workbooks and reliable independent verification remain open. |
| Reliability | Local transactions, audit records, version fingerprints, model retries and recovery on restart. | The 5–10 minute target, 30 minute escalation threshold and greater than 95% accuracy have not been demonstrated. A production queue, encrypted backups, restoration tests, performance monitoring, false-decision benchmarks and supervised calibration remain outstanding. |
| Financial controls | Simulated 75/25 allocation, access-specific amounts, support identity lookup with audit, refund decisions, proportional reversals, negative revision reserves and combined payout simulation. | No live payment provider, settlement reconciliation, tax determination or real payouts. Validate staff access, disputes and cancellation policies before launch. |

## Check the workflow on your computer

1. Use a new extracted folder. Run npm start in the folder containing package.json. Use the demo accounts and fictional information only.
2. Open Support or Admin, then Quality & moderation and AOVCE & Quality. A fresh database contains example SM-1051. Review instructions, findings, evidence and the weighted rubric. Use Print / PDF to inspect the report.
3. In Customer, post a test order and attach a plain text brief. Pay with simulated funds. In Writer, open the funded order and apply. Use Support to assign a normal application. Accept it from Writer.
4. Send an ordinary message, then try a fictional contact address such as test@example.invalid. Only the ordinary message should reach the other account. View the blocked item in Message review.
5. In Writer, add supporting material in Files and submit the final document. Check that Customer has no download for the new package. Open the report in Support.
6. Inspect the originals. Use Request corrections if any required item fails. For a satisfactory synthetic example, record the review evidence, required scores and resolutions, then approve. Verify that the customer can now download the package and that only the writer gets the delivery confirmation.

## Limits of this release

Only use synthetic data. Local screening can miss obfuscated contact sharing and can flag legitimate content, including URLs and long numbers. It is not malware protection. File extraction has length limits and does not guarantee that hidden content, metadata, complex tables or image text were examined. Staff must inspect originals. Keep the external model disabled unless testing in a separate synthetic environment. See README.md for configuration and dependencies.
