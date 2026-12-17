# Public HTTPS verification • 17 Dec 2026 IST

[Planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Venue](https://doorchain-venue.doorchain-1912.workers.dev/) · [Transit](https://doorchain-transit.doorchain-1912.workers.dev/)

After the Workers AI release, the official [Cognizant checker](https://github.com/cognizant-ai-labs/agentic-web/tree/295c757a81b70408c2fc8dce4f69ebde1fa45461/conformance) returned **Stage 1 PASS** on all three public origins without the local flag. The conformance directory was unchanged between the local checkout at 329ed5c and upstream 295c757. The checker used its scripted model responses and skipped the live Otari request because no provider key was supplied.

| Site | Public file and page checks | Worker version |
| --- | --- | --- |
| Planner | [PASS](checks/public-planner.txt) | 73b0e3db-7b4e-4efc-ba91-94725fedb97e |
| Venue | [PASS](checks/public-venue.txt) | 47a51e52-744d-46a5-9d62-409bec9fa08d |
| Transit | [PASS](checks/public-transit.txt) | 21a974cf-2efe-4e96-8f58-cc7d37def63c |

The [hosted assistant](FINAL_AUDIT.md) passed six live Workers AI questions. This uses a separate binding from the optional Otari router. The current suite has 36 passing tests. See the [NYC benchmark and study protocol](../study/README.md).

Separate Chrome tests followed the real browser bridge across the three public sites. The mobile journey recorded zero evidence calls before approval, two initial reads, four recovery reads and two confirmation reads. Each peer received four reads. The desktop flow checked denial, editing, saving, simulated partner failure and cancellation. Both themes passed automated axe checks under the application root on all three landing pages. Width checks covered 320, 390, 768, 1024 and 1360 pixels. These checks exclude the embedded assistant and do not establish WCAG compliance.

The public transit API returned EL237 and EL238 from the MTA feed. Chrome confirmed EL237 alongside the Broadway studio entrance. These are independent observations. Street continuity and exact outage times remain unverified.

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

Still required for release — independent human review of fixtures, representative user comparisons, full keyboard and screen reader review, production data permissions and time semantics, Otari router smoke test. These local results are not submission approval.

A separate clean copy installed its locked dependencies, passed type checking and 21 tests, built three distinct example HTTPS origins and served each manifest from a separate single-role startup. The container image was not run because the local Docker daemon was unavailable. No public endpoints were created.


## Judge review update • 17 Dec

Rebuilt, type-checked and ran 28 tests plus the two Chrome suites against the updated sites. All three Stage 1 local checks passed again with the same local HTTP warning and provider-key limitation. The local Mistral adapter selected venue_access and website_read_venue and returned the real entrance record with revision 2026-12-16. The Ollama endpoint returned 404 for its optional agent manifest. The inference calls and the venue handoff succeeded.

The 390-pixel mobile test measured two initial evidence requests, four during a changed-policy recovery and two after approval. These are evidence endpoint requests, excluding static assets, manifest fetches and model traffic. No session ID or buffer appeared in transit evidence URLs. The test compared the four-minute and five-minute outcomes without additional evidence requests, invoked the registered comparison action, and verified that preparing a question did not initiate a chat completion. Changing the venue mid-negotiation and receiving an invalid transit offer are covered by unit tests.

The NYC checker highlights reports whose printed calendar dates include the selected date. It does not infer an exact-time outage from those dates. The screenshots under screens are local UI captures. They contain no account credentials or personal trip records.
