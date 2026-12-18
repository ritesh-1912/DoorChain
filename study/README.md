# Does a joined check help visitors find the right door?

For current software measurements, use the [twelve-case release run](../docs/checks/coverage.txt). The older results below apply only to the original scope.

Archived local tool only. Run `LOCAL_STUDY=1 npm run dev` and open http://127.0.0.1:4310/study.html. Production builds exclude this page.

## Evidence today

No independent participant results are available. The [automated rehearsal](../docs/checks/study-rehearsal.txt) tested both linked directories and study completion. Exclude rehearsal runs from all participant counts. A [production Chrome benchmark](../docs/checks/live-impact.txt) exercised the original four Lincoln Center combinations on 17 December 2026. Each used one approved read per partner. All four results identified the expected lift and listed entrance and disclosed the unresolved crossing. The elevator IDs came from the live MTA feed. The entrances came from Doorchain’s reviewed venue records. This tests the integration against known mappings and cannot establish physical accessibility.

| Direction | Room | Lift | Entrance | Seconds |
| --- | --- | --- | --- | ---: |
| Uptown | Studio | EL237 | Broadway at W 65th | 3.822 |
| Uptown | Lobby | EL237 | Josie Robertson Plaza | 2.835 |
| Downtown | Studio | EL238 | Broadway at W 65th | 2.831 |
| Downtown | Lobby | EL238 | Josie Robertson Plaza | 2.332 |

The median was 2.833 seconds from approval click to result heading. One browser ran the four cases in sequence with a shared cache, one observation each. Typing, initial load, reading and AI requests were excluded. The [expanded benchmark](../docs/checks/coverage.txt) now covers twelve combinations. Repeat with `npm run cloud && node tests/impact.mjs`. Results vary by network, time and upstream availability. No percentage time saving has been established.

## Version 2 study design

Each person gets one randomly selected pair of stations. The first pair uses Griffin Sidewalk Studio at 66 St (0) and Beacon Theatre at 72 St (1). The second uses Thalia at 96 St (2) and Poster House at 23 St (3). Station order, method order and first direction are independently randomized. The second task reverses direction and method. The order of the elevator and entrance options is randomized too.

On the separate transit page, choose the station named in the task. Open each supplied study link directly using the keyboard or a primary click. The page counts distinct link activations in memory. That count cannot establish that someone read a source, and opening a link from a context menu may go uncounted. No names, raw trips, individual event timestamps or browsing histories go into the export.

The timer stops before two optional ratings. Ease ranges from 1 (very difficult) to 5 (very easy), and confidence from 1 (not confident) to 5 (very confident). The participant can decline either rating. The study displays feedback only after both tasks. A participant can choose to copy the two rows. Copying places a separate copy on the device clipboard.

The header is `Doorchain study v2`. After the seven original fields (method, direction, seconds, elevator, entrance, crossing, interruption status) come the scenario number, distinct link count, ease and confidence. A dash indicates an omitted rating. Keep full pairs together. The scorer accepts v1 and v2 separately and rejects mixed formats.

## Protocol for a first pilot

Invite 8–12 adult volunteers who plan step-free transit trips, including people who use accessibility tools. Invite them individually only with permission. Keep developer or facilitator rehearsals separate. This small convenience sample can expose design problems. It cannot estimate population effects.

Suggested invitation

> Would you try two short lookup tasks about a fictional visit to a real New York venue? It takes about five minutes. You may use your usual device and assistive technology. You can stop at any time or keep the results private. Please avoid personal details. No travel is required.

1. Use the same device for both tasks. Do not show a walkthrough beforehand. Let participants use their usual reading aids and zoom. Avoid hints. Ask whether they are comfortable sharing only the two result lines for an aggregate report.
2. The page independently randomizes the starting trip and method. Each person uses both methods once. The separate condition uses Doorchain’s transit and venue pages. The combined condition uses the planner. This compares two presentations of the same sources, not all existing travel tools. Different trips, prior knowledge, learning effects and device speed may influence results.
3. Each clock starts when its task is revealed and stops at submission, including tab switching and answering. Participants can rest between tasks. If someone withdraws, discard their answers. Count starts and noncompletions separately without identifiers. No responses are transmitted by the study page.
4. Ask participants what they would still need to check before leaving and which step was confusing. Record only consented, de-identified themes. Avoid diagnoses, contact details, actual itineraries and raw quotes.
5. Place voluntarily shared pairs in a private text file outside the repository, in task order, one pair per person. Retain no identifiers. Run `node study/score.mjs < /path/to/private-trials.txt`. Delete raw rows after checking aggregates. Share only aggregate results with permission.

## Analysis specified before collection

Primary measure is the paired difference in total seconds, separate minus planner. Positive values favor the planner. Report the median alongside both methods’ perfect-task counts, wrong lift and wrong entrance counts, unsupported crossing assurances and unsure answers. An incorrect “Yes” on the crossing is an unsupported assurance. Never treat “Unsure” as an assurance. A speed advantage with more unsupported assurances warrants investigation before a benefit claim.

Report all starts, incomplete pairs, excluded pairs and method order. Exclude paired times and accuracy totals if either task was interrupted or unavailable. Report unavailability first if both occurred. Then exclude pairs missing an expected study link activation and report them separately. Check for accessibility-related undercounting before interpreting these exclusions. Check whether a single method or trip dominates first position. The scorer cannot detect duplicate volunteers. Ensure each participant contributes once. Do not pool automated runs or builder trials with participant results.

### Secondary outcomes

- Report counts for both methods correct on all three items, planner alone correct, separate alone correct, and neither fully correct. Report the median time difference among pairs where both were perfect alongside the primary analysis. This subset can be selective.
- Report the number of people with both ease ratings and the median paired difference (planner minus separate). Report rating counts with medians for each method. A missing rating never becomes zero.
- Flag a high-confidence error once per task when confidence is 4 or 5 and any answer is wrong. Track unsure answers separately. Inspect unsupported crossing assurances even if speed improves.
- Check the distribution of scenarios and method order before drawing comparisons. Report counts and missing observations, including a null median if no eligible pairs exist. Automated checks are never participant results.
