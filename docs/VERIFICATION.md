# Public HTTPS verification • 18 Dec 2026 IST

[Planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Venue](https://doorchain-venue.doorchain-1912.workers.dev/) · [Transit](https://doorchain-transit.doorchain-1912.workers.dev/)

For the [release build](https://github.com/ritesh-1912/DoorChain/tree/62451f3), the official [Cognizant checker](https://github.com/cognizant-ai-labs/agentic-web/tree/5c4ca2b2295d9edef817e68b077b84189480ce5b/conformance) returned **Stage 1 PASS** on all three public origins without the local flag. The checker and vendored runtime come from the same upstream revision, 5c4ca2b. The checker used its scripted model responses and skipped the live Otari request because no provider key was supplied.

| Site | Public file and page checks | Worker version |
| --- | --- | --- |
| Planner | [PASS](checks/public-planner.txt) | 74672dcf-50d9-4b34-82e4-0225340e8bcc |
| Venue | [PASS](checks/public-venue.txt) | 241986d6-4c78-4cfe-8478-e36321b979a8 |
| Transit | [PASS](checks/public-transit.txt) | 65542207-9c99-471f-a7d1-b0f0a0eda484 |

## Release checks

[Release results](checks/release.txt) · [Judging review](FINAL_AUDIT.md) · [Source](https://github.com/ritesh-1912/DoorChain/tree/62451f3)

All 281 deployed files matched the production build byte for byte. The obsolete bundle returned HTTP 404 on each origin. A clean checkout installed locked dependencies with no reported npm advisories. TypeScript, 106 project tests and 18 upstream deadline and consent-limit tests passed. The three sites load one content-versioned runtime directory. The builder retains the original discovery paths and applies the documented per-turn limits. The local scripted router returned an expected 404 on its optional agent manifest probe. Declining the cross-site action kept the venue untouched and two approved actions returned distinct revisions.

The first rollout exposed mixed module versions in Chrome. Subsequent builds version the import paths and start with empty public output folders. During a highly parallel run, the planner missed the checker's model-request deadline and some partner requests failed. The planner withheld missing evidence. With fewer simultaneous suites, the final three official checks and all twelve route combinations passed. This does not establish behavior under sustained load.

To reproduce, run the following with Chrome, Node 24 and a checkout of the linked Cognizant revision. Browser checks use isolated profiles. The community rehearsal creates its own temporary board. Practice edits affect disposable sessions only.

~~~sh
npm ci
npm run check
npm test
npm run cloud
node tests/published.mjs
AGENTIC_WEB=/path/to/agentic-web npm run conformance:cloud
npm run verify:cloud
export DOORCHAIN_CLOUD=1
for test in quick natural activity disruption works streets navigation keyboard; do
  node "tests/$test.mjs" || exit 1
done
GPS_TEST=1 node tests/community.mjs
~~~

The 320 px keyboard walkthrough covered consent cancellation, the report dialog, Escape, a private detour and a confirmed save with reduced motion enabled. One dropped practice response led to a successful read-back with exactly one write. A simulated closure updated the on-screen route and left the previously saved copy intact until the visitor confirmed replacement.

In the final isolated rehearsal, the third browser changed its GPS route from 158 m to 208 m in 285 ms including the second confirmation interaction. Two later clear reports restored 158 m. This single timing is not a latency guarantee.

## GPS guidance

[Mobile screenshot](screens/navigation.png) · [Browser results](checks/navigation.txt) · [Cross-browser rerouting](checks/navigation-community.txt) · [Method and limitations](NAVIGATION.md)

Chrome used simulated GPS positions on the production Beacon trip. The planner waited for opt-in, previewed right and left turns and rerouted from a point partway along the route. The test moved to an alternate sidewalk, observed pauses for poor accuracy and an out-of-area fix, then recovered to a 75 m remaining path with a West 74th Street crossing preview. The approach warning, permission denial, watch cleanup, both themes, 320 px layout and selected axe checks passed. Two partner reads occurred. The sampled coordinate strings were absent from the monitored page requests.

In the earlier GPS release rehearsal, a stationary simulated user had 158 m remaining. Two blockage observations changed that to 208 m. The station overview changed from 174 m to 223 m. Both updates appeared within **392 ms** of starting the second confirmation interaction in one run. Two clear observations restored both routes without new partner reads. No test reports went to the public board. Network independence was simulated. This was a software test with no physical walk or door inspection.

On the first combined production attempt one browser could not find the GPS button. Two fresh runs passed, with the second measuring 344 ms. The local polling rehearsal also passed after refreshing the stationary location regularly to avoid expiry during the slower polling cycle.

## Community reporting

[Browser results](checks/community.txt) · [Street regression checks](checks/community-streets.txt) · [390 px rehearsal](screens/community.png) · [Rules and reproduction](COMMUNITY.md)

In the previous release, three independent Chrome contexts connected over live WebSockets on the production planner. A unique rehearsal object used browser tokens to simulate separate networks. No test observation reached the public board. The public feed was read separately. Physical network independence and actual sidewalk conditions were untested.

Cancel sent no observation. One report warned, a duplicate was rejected and the next source triggered a detour. The third browser changed the Beacon approach from 174 m to 223 m in **349 ms** from the start of the second confirmation interaction in one run. The panel passed the selected axe checks and the mobile page fit. One conflicting observation left the detour in place. A second clear observation restored 174 m and emptied the room. All three trips together used six initial partner reads and zero further reads.

## Sidewalk notices and detours

[Production checks](checks/works.txt) · [Live permit list](screens/notices.png) · [Detour](screens/detour.png) · [Coverage and freshness](../data/README.md#street-disruptions)

**Live records from the prior street release.** The planner returned five matched permits and 17 open 311 records in the broader query area. Three advisory permits matched Beacon and two matched Poster House. No report or conditional permission triggered an automatic exclusion on the twelve checks. Chrome displayed all three Beacon permit IDs. Avoiding the entire affected final block left no mapped path. Clearing that preference and excluding the first crossing changed the Beacon approach from 174 m to 223 m, with one curb evidence gap.

**Browser-only scenario.** The city response was replaced in one Chrome session, while both partner sites remained live. Simulating the five-minute timer applied a conditional closure on Broadway between 73rd and 74th streets and changed the path to 244 m. A failed refresh retained that detour. A final-block closure withheld the line. A later fresh response restored the 174 m path. Only two partner evidence reads occurred. This exercises the reaction to new records without asserting an actual closure.

Run `npm run cloud` then `DOORCHAIN_CLOUD=1 node tests/works.mjs` to reproduce the simulated changes. The live records vary. The delayed-venue activity check passed during the parallel community release run.

## Street routing

[Production route checks](checks/streets.txt) · [Graph sources and attribution](../data/README.md) · [Desktop](screens/street.png) · [Mobile](screens/street-mobile.png)

The browser runs Dijkstra’s algorithm across 830 pedestrian edges in four local graphs. Distance is measured along the selected edges. The cost favours mapped curb pairs and signals, penalises unmarked crossings and takes nearby ramp observations into account. The optional filter excludes crossings with missing curb tags or unmarked crossings. It cannot certify a path. A failure to find a path applies only to the bounded graph.

| Uptown trip | Default mapped approach | With curb filter |
| --- | --- | --- |
| Beacon Theatre | 174 m across 73rd and 74th streets | Same path |
| Geffen Hall lobby | 210 m with a curb evidence gap | 366 m with five crossings |
| Poster House | 718 m with missing curb tags at Sixth Avenue | No qualifying path |

The path requires both approved records and disappears for stale or conflicting evidence, an outage on the selected date, or a declined or missing source. Chrome checked the map at 320, 390 and 1300 pixels, including dark mode, axe and changes without new reads. Saving the filtered lobby detour preserved its distance and uncertainty. The disruption suite withheld the path during a browser-only outage. The conversation suite checked the Beacon distance in the agent response.

Run `npm run cloud` followed by `DOORCHAIN_CLOUD=1 node tests/streets.mjs`. Elevator feeds can change. The numerical cases assume usable records. No field inspection was performed.

## Natural-language planning

[Browser checks](checks/natural.txt) · [Mobile comparison](screens/platforms.png) · [Request tests](../tests/request.test.ts)

On a 390 px viewport with the device set to India time, Chrome asked for Beacon Theatre tomorrow, filled in the missing New York time and chose both platforms. The planner made no partner reads before approval. Transit received the station and one direction per read. Venue received the destination once. The raw text and arrival stayed local. Selecting Downtown displayed EL240 and 2124 Broadway without another call. The result retained the street uncertainty. A single-direction request replaced the comparison. Declining transit blocked both lift reads. A browser-only failure of the downtown lookup kept the entrance and uptown evidence while marking the downtown result incomplete.

Run `npm run cloud` and `DOORCHAIN_CLOUD=1 node tests/natural.mjs`. This checks a bounded English grammar against known mappings. It cannot verify the actual accessibility of a journey.

## Partner privacy

The NYC planner checks restrict the fields sent to each partner. Trip dates and times stay local during evidence reads. The [six hosted prompts](checks/hosted.txt) exercise a separate opt-in service.

## Live exchange, disruption and recovery

[Production browser results](checks/recovery.txt) · [Agent activity screenshot](screens/exchange.png)

- Chrome held a venue response while the real transit reply arrived. The map showed both states concurrently. Moving backward and forward in the completed history made zero new requests. A skipped venue generated no read. Automated axe checks passed on the map and it fit a 320 px viewport.
- The practice test edited the public venue twice within a disposable session. While the planner was confirming the first offer, the second edit removed ramp confirmation. The planner discarded the offer, recalculated the cutoff, asked again and reconfirmed revision 3 in six reads for that recheck. A conflicting, older or repeatedly changing revision fails closed in unit tests.
- The NYC test used a browser-only maintenance fixture on a production transit response. It covered the inclusive last day of the listing, cancellation without reads, and fresh consent for the later date. It did not change a public record or assert an actual outage.
- The [mobile shortcut check](checks/quick.txt) verified that the public study assets return 404. Cancel retained the selected direction and destination without evidence traffic. Chrome blocked the venue manifest, restored access and checked that an approved retry fetched both records. Practice also completed with session storage disabled.

After `npm run cloud`, run `DOORCHAIN_CLOUD=1 node tests/quick.mjs`, `DOORCHAIN_CLOUD=1 node tests/activity.mjs` and `DOORCHAIN_CLOUD=1 node tests/disruption.mjs`. The disruption check creates isolated practice edits.

## Four stations and conversational comparisons

[Final public matrix](checks/coverage.txt) · [Mobile conversation checks](checks/conversation.txt) · [Source mapping](../README.md#nyc-coverage)

All 12 direction and destination combinations returned the expected lift and entrance and disclosed the unknown street connection. Each received two evidence reads after approval. Median elapsed time from approval to result heading was 2.832 seconds across a single sequential Chrome run with a shared cache. Other browser suites were running concurrently, so treat this as a point-in-time measurement. These measurements exclude typing, model calls and reading.

The 390 px Chrome trial started at the studio. Declining Beacon generated no partner traffic. Approving it returned EL239 and the Broadway entrance. Asking about the opposite direction retained Beacon and switched to EL240. A follow-up door question reused checked information. Blocking the venue manifest on a Poster House comparison withheld the entrance instead of carrying over Beacon. Ending the conversation restored the original view. The hosted reviewer selected a permitted follow-up on both complete checks.

After building with `npm run cloud`, run `node tests/impact.mjs` and `node tests/conversation.mjs` against production. Run `npm run verify:cloud` for the original flows and themes. Hosted tests share a per-IP limit of ten inference requests per minute. Allow a new window between suites if necessary.

The [hosted assistant](FINAL_AUDIT.md) passed six live Workers AI questions. This uses a separate binding from the optional Otari router. The current suite has 106 passing tests, including New York midnight and both daylight-saving transitions.

Separate Chrome tests followed the real browser bridge across the three public sites. The mobile journey recorded zero evidence calls before approval, two initial reads, four recovery reads and two confirmation reads. Each peer received four reads. The desktop flow checked denial, editing, saving, simulated partner failure and cancellation. Both themes passed automated axe checks under the application root on all three landing pages. Width checks covered 320, 390, 768, 1024 and 1360 pixels. These checks exclude the embedded assistant and do not establish WCAG compliance.

The public transit API returned EL237 and EL238 from the MTA feed. Chrome confirmed EL237 alongside the Broadway studio entrance. These are independent observations. Street continuity and exact outage times remain unverified.

## Historical local test report, 17 Dec 2026 IST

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

That earlier run excluded real Otari inference, field review and assistive technology testing. See the release checks above for current coverage.

A separate clean copy installed its locked dependencies, passed type checking and 21 tests, built three distinct example HTTPS origins and served each manifest from a separate single-role startup. The container image was not run because the local Docker daemon was unavailable. No public endpoints were created.


## Judge review update • 17 Dec

Rebuilt, type-checked and ran 28 tests plus the two Chrome suites against the updated sites. All three Stage 1 local checks passed again with the same local HTTP warning and provider-key limitation. The local Mistral adapter selected venue_access and website_read_venue and returned the real entrance record with revision 2026-12-16. The Ollama endpoint returned 404 for its optional agent manifest. The inference calls and the venue handoff succeeded.

The 390-pixel mobile test measured two initial evidence requests, four during a changed-policy recovery and two after approval. These are evidence endpoint requests, excluding static assets, manifest fetches and model traffic. No session ID or buffer appeared in transit evidence URLs. The test compared the four-minute and five-minute outcomes without additional evidence requests, invoked the registered comparison action, and verified that preparing a question did not initiate a chat completion. Changing the venue mid-negotiation and receiving an invalid transit offer are covered by unit tests.

The NYC checker highlights reports whose printed calendar dates include the selected date. It does not infer an exact-time outage from those dates. The screenshots under screens are local UI captures. They contain no account credentials or personal trip records.
