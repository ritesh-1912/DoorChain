# Public HTTPS verification

[Planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Venue](https://doorchain-venue.doorchain-1912.workers.dev/) · [Transit](https://doorchain-transit.doorchain-1912.workers.dev/)

## Current deployment · 21 Dec 2026 IST

[Build 873c1d3](https://github.com/ritesh-1912/DoorChain/tree/873c1d3) passed TypeScript and 120 tests in 15 files. The [official checker](https://github.com/cognizant-ai-labs/agentic-web/tree/59efd7299d35fc4b49153d3c8436178a2c523254/conformance) passed Stage 1 on all three public origins. It used scripted turns for behavior checks and received HTTP 200 on the unchanged real model request on each site (P2). No visitor key was supplied. Each origin publishes one agent, which Stage 1 accepts. The checker notes the two-agent example in §6. Only the planner exposes an irreversible action, so P4 is informational on both peers.

| Site | Stage 1 | Files matched | Cloudflare Worker version |
| --- | --- | ---: | --- |
| Planner | [PASS](checks/chat-planner.txt) | 93 | dc12726f-8527-4f6b-b6b4-aa4ae4e89468 |
| Venue | [PASS](checks/chat-venue.txt) | 94 | b7723d6f-a9ef-4336-929e-fe3ff5fb4773 |
| Transit | [PASS](checks/chat-transit.txt) | 94 | da2b74cd-d978-43fd-a825-057d974eb319 |

[Live browser and file checks](checks/chat-browser.txt) · [Chat test](../tests/agent-chat.mjs) · [Judge guide](JUDGE_GUIDE.md)

Fresh Chrome sessions verified venue and transit answers, declined access with no partner traffic, and an approved planner request that obtained venue evidence. All ten model requests went to the calling site without an Authorization header. The answers contained no internal action UUIDs. The separate local bridge test exercised the custom provider path with a scripted router and two changing revisions.

## Earlier deployment · 20 Dec 2026 UTC

[Build 1eb521b](https://github.com/ritesh-1912/DoorChain/tree/1eb521b) passed TypeScript checks and 115 tests across 14 files. The [official Stage 1 checker](https://github.com/cognizant-ai-labs/agentic-web/tree/b33d11b/conformance) exercised public HTTPS sites with scripted model replies. It skipped live provider calls. Doorchain's separate [Workers AI checks](FINAL_AUDIT.md#hosted-inference-evidence) used the hosted model.

| Site | Stage 1 | Files matched | Cloudflare Worker version |
| --- | --- | ---: | --- |
| Planner | [PASS](checks/current-planner.txt) | 93 | b85b02bb-e6de-43ac-ba6e-137c3444c3d0 |
| Venue | [PASS](checks/current-venue.txt) | 94 | 4ea97890-0ffc-4e7e-a565-6756d920a131 |
| Transit | [PASS](checks/current-transit.txt) | 94 | 8390ea06-31f2-4f29-b2c1-86cf7ee8915e |

[Production browser results](checks/current-browser.txt) · [Walkthrough with timestamps](JUDGE_GUIDE.md) · [Source and data limitations](../data/README.md)

- **Earlier arrival.** The previous desktop test twice reached its 18-second limit during recovery. The new browser bundle reuses connections only during one approval. Both desktop and mobile passed with the same test timeout. Three approvals opened six bridges and performed eight fresh reads. No bridge frame remained after confirmation.
- **Multi-turn comparison.** A venue-only request had changed direction in a hosted response. The planner now keeps the approved direction for that request. Chrome verified EL239 for uptown, EL240 after an explicit reversal, and no extra reads for a door follow-up. When a venue failed, its earlier entrance was withheld.
- **Scope.** The [first post-deployment checks](checks/initial-timeouts.txt) for planner and transit failed P1 when no model request appeared within 15 seconds. Both isolated reruns passed without a deployment change. The planner also logged a P2 warning because no model request appeared in the separate real-request visits. No live provider key was configured. Run the commands sequentially. These runs exercise selected paths. Network timing and live evidence can vary. The interface, navigation and community results below describe the builds on which they were measured.

## Interface release · 20 Dec 2026 IST

[Release bee4121](https://github.com/ritesh-1912/DoorChain/tree/bee4121) passed the [Stage 1 checker](https://github.com/cognizant-ai-labs/agentic-web/tree/b33d11b) on all three public origins. The checker used scripted model responses and skipped the optional live Otari request. All 281 public files matched the production build. TypeScript and all 112 local unit tests passed.

| Site | Production file matches | Cloudflare Worker version |
| --- | ---: | --- |
| Planner | 93 | f320706a-c606-4968-a2e7-a6296ffde639 |
| Venue | 94 | c4f9f7b7-2df7-42c9-8b0d-16722271c490 |
| Transit | 94 | 65e12324-7598-444a-82fb-44a8a9bd1859 |

The [layout test](../tests/layout.mjs) passed on the live planner, expanded agent chat, approval screen and Beacon Theatre result in both themes at 320, 375, 441, 600, 761, 820, 920, 961, 1024, 1150 and 1360 CSS pixels. Across these 88 combinations the test measured the alignment of paired controls and panels within one CSS pixel. It also checked page width and which element receives a click at the center of each visible control. The separate [theme checks](../tests/theme.mjs) include the expanded chat on all three sites. The live mobile practice flow made two initial, four recovery and two confirmation reads.

Run `DOORCHAIN_CLOUD=1 node tests/layout.mjs` after `npm run cloud`. These Chrome checks cover selected states and automated accessibility rules. They cannot establish full accessibility or real-world travel conditions.

## Previous release · 18 Dec 2026 IST

For the [release build](https://github.com/ritesh-1912/DoorChain/tree/3c3adf9), the official [Cognizant checker](https://github.com/cognizant-ai-labs/agentic-web/tree/0cd82ff6903be79df42efb6abe1b42741f71594b/conformance) returned **Stage 1 PASS** on all three public origins without the local flag. We ran checker revision 0cd82ff. Its checker and runtime directories are unchanged from the pinned revision 5c4ca2b. The checker used its scripted model responses and skipped the live Otari request because no provider key was supplied.

| Site | Public file and page checks | Worker version |
| --- | --- | --- |
| Planner | [PASS](checks/public-planner.txt) | 7adcdc2a-8391-46c7-a6d5-90dac500a8e4 |
| Venue | [PASS](checks/public-venue.txt) | d8d02799-e9e1-47d6-8b33-ec7735bed0ff |
| Transit | [PASS](checks/public-transit.txt) | c41578c3-db53-4aa4-8418-da9b166f3e58 |

## Release checks

[Release results](checks/release.txt) · [Judging review](FINAL_AUDIT.md) · [Source](https://github.com/ritesh-1912/DoorChain/tree/3c3adf9)

All 281 deployed files matched the production build byte for byte. A clean checkout installed locked dependencies with no reported npm advisories. TypeScript, 110 project tests and 18 upstream deadline and consent-limit tests passed. The three sites load one content-versioned runtime directory. The builder retains the original discovery paths and applies the documented per-turn limits. The local scripted router returned an expected 404 on its optional agent manifest probe. Declining the cross-site action kept the venue untouched and two approved actions returned distinct revisions.

An earlier rollout exposed mixed module versions in Chrome. Subsequent builds version the import paths and start with empty public output folders. During a highly parallel run, the planner missed the checker's model-request deadline and some partner requests failed. The planner withheld missing evidence. With fewer simultaneous suites, the final three official checks and all twelve route combinations passed. This does not establish behavior under sustained load.

Use Chrome, Node 24 and a separate checkout of the linked Cognizant revision outside this repository. Keep ports 4310–4312 free for the local bridge check. Browser checks use isolated profiles. The community rehearsal creates its own temporary board. Practice edits affect disposable sessions only.

~~~sh
npm ci
npm run check
npm test
npm run bridge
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

The invalid-date regression used a browser-only change to a transit reply. Chrome showed the verification warning and no street map. Unit tests cover malformed, impossible and reversed calendar dates. The offline test used a local HTTP listener and a network spy. The planner returned 503 for city notices and neither Node service requested external feed data.

The 320 px keyboard walkthrough covered consent cancellation, the report dialog, Escape, a private detour and a confirmed save with reduced motion enabled. One dropped practice response led to a successful read-back with exactly one write. A simulated closure updated the on-screen route and left the previously saved copy intact until the visitor confirmed replacement.

In the final isolated rehearsal, the third browser changed its GPS route from 158 m to 208 m in 250 ms including the second confirmation interaction. Two later clear reports restored 158 m. This single timing is not a latency guarantee.

## GPS guidance

[Mobile screenshot](screens/navigation.png) · [Browser results](checks/navigation.txt) · [Cross-browser rerouting](checks/navigation-community.txt) · [Method and limitations](NAVIGATION.md)

Chrome used simulated GPS positions on the production Beacon trip. The planner waited for opt-in, previewed right and left turns and rerouted from a point partway along the route. The test moved to an alternate sidewalk, observed pauses for poor accuracy and an out-of-area fix, then recovered to a 75 m remaining path with a West 74th Street crossing preview. The approach warning, permission denial, watch cleanup, both themes, 320 px layout and selected axe checks passed. Two partner reads occurred. The sampled coordinate strings were absent from the monitored page requests.

## Community reporting

[Final isolated rehearsal](checks/navigation-community.txt) · [390 px example](screens/community.png) · [Rules and reproduction](COMMUNITY.md)

Three Chrome contexts watched the same isolated production room over WebSockets. Browser tokens represented different networks. Cancel sent no observation, a duplicate was rejected and one report only warned. The second source changed the station overview from 174 m to 223 m and the GPS route from 158 m to 208 m. The first conflicting observation retained the detour. Two later clear observations restored both routes and emptied the room. There were six initial partner reads and no further ones. No simulated report reached the public board.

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

All six destination previews fit at 320 px in dark mode with no API calls before consent. On a 390 px viewport with the device set to India time, Chrome asked for Beacon Theatre tomorrow, filled in the missing New York time and chose both platforms. The planner made no partner reads before approval. Transit received the station and one direction per read. Venue received the destination once. The raw text and arrival stayed local. Selecting Downtown displayed EL240 and 2124 Broadway without another call. The result retained the street uncertainty. A single-direction request replaced the comparison. Declining transit blocked both lift reads. A browser-only failure of the downtown lookup kept the entrance and uptown evidence while marking the downtown result incomplete.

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

All 12 direction and destination combinations returned the expected lift and entrance and disclosed the unknown street connection. Each received two evidence reads after approval. Median elapsed time from approval to result heading was 2.3185 seconds across a single sequential Chrome run with a shared cache. Other browser suites were running concurrently, so treat this as a point-in-time measurement. These measurements exclude typing, model calls and reading.

The 390 px Chrome trial started at the studio. Declining Beacon generated no partner traffic. Approving it returned EL239 and the Broadway entrance. Asking about the opposite direction retained Beacon and switched to EL240. A follow-up door question reused checked information. Blocking the venue manifest on a Poster House comparison withheld the entrance instead of carrying over Beacon. Ending the conversation restored the original view. The hosted reviewer selected a permitted follow-up on both complete checks.

After building with `npm run cloud`, run `node tests/impact.mjs` and `node tests/conversation.mjs` against production. Run `npm run verify:cloud` for the original flows and themes. Hosted tests share a per-IP limit of ten inference requests per minute. Allow a new window between suites if necessary.

The [hosted assistant](FINAL_AUDIT.md) passed six live Workers AI questions. This uses a separate binding from the optional Otari router. The current suite has 110 passing tests, including New York midnight and both daylight-saving transitions.

Separate Chrome tests followed the real browser bridge across the three public sites. The mobile journey recorded zero evidence calls before approval, two initial reads, four recovery reads and two confirmation reads. Each peer received four reads. The desktop flow checked denial, editing, saving, simulated partner failure and cancellation. Both themes passed automated axe checks under the application root on all three landing pages. Width checks covered 320, 390, 768, 1024 and 1360 pixels. These checks exclude the embedded assistant and do not establish WCAG compliance.

The public transit API returned EL237 and EL238 from the MTA feed. Chrome confirmed EL237 alongside the Broadway studio entrance. These are independent observations. Street continuity and exact outage times remain unverified.

## Scope of these results

The [acceptance plan](ACCEPTANCE.md) includes historical examples and manual checks. These logs document specific automated scenarios. They do not establish independent screen reader usability, safe passage, uptime under load or measured user benefit. Venue hours, current curb conditions and the final approach require independent verification.
