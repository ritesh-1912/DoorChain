# Does a joined check help visitors find the right door?

[Open the voluntary study](https://doorchain-planner.doorchain-1912.workers.dev/study.html)

## Evidence today

No human observations have been collected. A [production Chrome benchmark](../docs/checks/live-impact.txt) exercised the original four Lincoln Center combinations on 17 December 2026. Each used one approved read per partner. All four results identified the expected lift and listed entrance and disclosed the unresolved crossing. The elevator IDs came from the live MTA feed. The entrances came from Doorchain’s reviewed venue records. This tests the integration against known mappings and cannot establish physical accessibility.

| Direction | Room | Lift | Entrance | Seconds |
| --- | --- | --- | --- | ---: |
| Uptown | Studio | EL237 | Broadway at W 65th | 3.822 |
| Uptown | Lobby | EL237 | Josie Robertson Plaza | 2.835 |
| Downtown | Studio | EL238 | Broadway at W 65th | 2.831 |
| Downtown | Lobby | EL238 | Josie Robertson Plaza | 2.332 |

The median was 2.833 seconds from approval click to result heading. One browser ran the four cases in sequence with a shared cache, one observation each. Typing, initial load, reading and AI requests were excluded. The [expanded benchmark](../docs/checks/coverage.txt) now covers twelve combinations. Repeat with `npm run cloud && node tests/impact.mjs`. Results vary by network, time and upstream availability. No percentage time saving has been established.

## Protocol for a first pilot

Invite 8–12 adult volunteers who plan step-free transit trips, including people who use accessibility tools. Invite them individually only with permission. Keep developer or facilitator rehearsals separate. This small convenience sample can expose design problems. It cannot estimate population effects.

Suggested invitation

> Would you try two short lookup tasks about a fictional visit to a real New York venue? It takes about five minutes. You may use your usual device and assistive technology. You can stop at any time or keep the results private. Please avoid personal details. No travel is required.

1. Use the same device for both tasks. Do not show a walkthrough beforehand. Let participants use their usual reading aids and zoom. Avoid hints. Ask whether they are comfortable sharing only the two result lines for an aggregate report.
2. The page independently randomizes the starting trip and method. Each person uses both methods once. The separate condition uses Doorchain’s transit and venue pages. The combined condition uses the planner. This compares two presentations of the same sources, not all existing travel tools. Different trips, prior knowledge, learning effects and device speed may influence results.
3. Each clock starts when its task is revealed and stops at submission, including tab switching and answering. Participants can rest between tasks. If someone withdraws, discard their answers. Count starts and noncompletions separately without identifiers. No automatic data collection runs on the study page.
4. Ask participants what they would still need to check before leaving and which step was confusing. Record only consented, de-identified themes. Avoid diagnoses, contact details, actual itineraries and raw quotes.
5. Place voluntarily shared pairs in a private text file outside the repository, in task order, one pair per person. Retain no identifiers. Run `node study/score.mjs < /path/to/private-trials.txt`. Delete raw rows after checking aggregates. Share only aggregate results with permission.

## Analysis specified before collection

Primary measure is the paired difference in total seconds, separate minus planner. Positive values favor the planner. Report the median alongside both methods’ perfect-task counts, wrong lift and wrong entrance counts, unsupported crossing assurances and unsure answers. An incorrect “Yes” on the crossing is an unsupported assurance. Never treat “Unsure” as an assurance. A speed advantage with more unsupported assurances warrants investigation before a benefit claim.

Report all starts, incomplete pairs, excluded pairs and method order. Exclude paired times and accuracy totals if either task was interrupted or unavailable. Report unavailability first if both occurred. Check whether a single method or trip dominates first position. The scorer cannot detect duplicate volunteers. Ensure each participant contributes once. Do not pool automated runs or builder trials with participant results.
