# Doorchain • local test report, 17 Dec 2026 IST

Tested on Node 24.16 and headless Google Chrome. Reference repository revision 329ed5c840fdba845880401ff4c1fe3394a7a8c9. The builder copies the reference engine, labels its changes and tightens the per-turn invocation and elapsed-time budgets. The runtime already caps peer calls at four and calls per peer at one. The two peers cannot delegate further.

| Check | Result |
| --- | --- |
| TypeScript, Vite, Vitest | Build passed. 28 tests passed, including ephemeral HTTP session and revision checks. |
| [Planner](checks/local-4310.txt), [venue](checks/local-4311.txt), [transit](checks/local-4312.txt) | All three official local file and browser checks passed. Local HTTP warning expected. The checker skipped the hosted model request because no key was supplied. |
| Scripted browser calls | No venue requests on denial. Approvals returned studio-east revisions 7 and 8 from an isolated endpoint. |
| Local inference | Native Mistral tool use was inconsistent. With the test adapter, Mistral selected venue_access and website_read_venue, returned studio-east revision 7, then in a separate run returned the actual venue API's studio record, revision 2026-12-16 and Broadway entrance. The test adapter supplies function arguments and chooses one read per network. This is separate from the production provider settings. |
| Public information | Transit server successfully downloaded and matched EL237 to the uptown platform and its listed maintenance. NYC results never assert a complete accessible route. |
| Browser workflow | Denial, missing fields, room change, independent venue cutoff, revised route, earlier offer and approval, save cancellation, persistence, deletion, missing ramp, peer failure and stop checking passed. No horizontal overflow in the tested practice state at widths 320, 390, 768 and 1100. |
| Accessibility | Automated axe WCAG A/AA checks on the planner root found no violations in the three tested states. Keyboard skip link verified. Excludes the reference assistant panel. Does not establish WCAG compliance. |

## Coverage of the acceptance plan

Cases 01–02, 06–08, 10–18 and 24 have evaluator or contract tests. The time-conflict fixture explicitly enables a confirmed zone. Cases 03–05, 09, 19–20 and 22 have browser checks. Case 21 has a malformed-record rejection test and key isolation checks, without a comprehensive adversarial model trial. Case 23 tests concurrent edits, owner checks and stale revisions, without an interrupted-network write trial.

Still required for release — independent human review of fixtures, representative user comparisons, full keyboard and screen reader review, production data permissions and time semantics, hosted-model smoke test and public HTTPS checks. These local results are not submission approval.

A separate clean copy installed its locked dependencies, passed type checking and 21 tests, built three distinct example HTTPS origins and served each manifest from a separate single-role startup. The container image was not run because the local Docker daemon was unavailable. No public endpoints were created.


## Judge review update • 17 Dec

Rebuilt, type-checked and ran 28 tests plus the two Chrome suites against the updated sites. All three Stage 1 local checks passed again with the same local HTTP warning and provider-key limitation. The local Mistral adapter selected venue_access and website_read_venue and returned the real entrance record with revision 2026-12-16. The Ollama endpoint returned 404 for its optional agent manifest. The inference calls and the venue handoff succeeded.

The 390-pixel mobile test measured two initial evidence requests, four during a changed-policy recovery and two after approval. These are evidence endpoint requests, excluding static assets, manifest fetches and model traffic. No session ID or buffer appeared in transit evidence URLs. The test compared the four-minute and five-minute outcomes without additional evidence requests, invoked the registered comparison action, and verified that preparing a question did not initiate a chat completion. Changing the venue mid-negotiation and receiving an invalid transit offer are covered by unit tests.

The NYC checker highlights reports whose printed calendar dates include the selected date. It does not infer an exact-time outage from those dates. The screenshots under screens are local UI captures. They contain no account credentials or personal trip records.
