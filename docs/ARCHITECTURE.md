# How Doorchain checks a trip

[Planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Transit](https://doorchain-transit.doorchain-1912.workers.dev/) · [Venue](https://doorchain-venue.doorchain-1912.workers.dev/)

Doorchain operates three independently deployed Cloudflare Workers. Each serves its own page, agent manifest, resolved network, Cognizant browser runtime and registered actions. The agency and venue records are evidence sources. No external agency operates the agents.

| Site | Front agent | What it owns |
| --- | --- | --- |
| Planner | `journey_guide` | Trip review, permissions, local calculations and the proposed change. The visitor controls local saves. |
| Transit | `platform_guide` | Equipment and disruption lookup by station and direction, plus fictional arrival options. |
| Venue | `entrance_guide` | Reviewed venue entries and per-session practice policies. Only its editor can change a practice policy. |

## From request to result

1. The [local parser](../src/request.ts) extracts a supported destination, direction and New York arrival. The form asks for missing fields. An ambiguous or nonexistent clock time requires a different time.
2. The visitor reviews the two origins. The [browser bridge](../src/bridge.ts) fetches an approved site's manifest, checks its network and bridge path, connects to the action frame and checks that the requested action is read-only. A declined site receives no lookup. Each approved check keeps one bridge per partner until completion, cancellation or timeout. Every follow-up requests the catalog again and executes a fresh read. A new approval opens new bridges.
3. For NYC trips, transit gets station and direction, and venue gets the space identifier. Both get the mode. Trip time and the original sentence stay local during these reads. Comparing both platforms uses one venue and two transit reads.
4. [Evidence validation](../src/evidence.ts) checks direction, elevator ID, report equipment, freshness at lookup and outage ranges. The [decision layer](../src/outcome.ts) checks the expected entrance and revision. An unavailable source leaves a partial result. A stale or inconsistent elevator record or outage on the selected date suppresses the street route.
5. With both records available, the [street router](../src/street.ts) searches the bounded graph locally. It applies private exclusions, curb requirements, [city notices](../data/README.md#street-disruptions) and [community evidence](COMMUNITY.md). [GPS guidance](NAVIGATION.md) recalculates from a projected position without transmitting it.

## What runs where

- **Planner Worker** serves city notices from fixed geographic queries. The open result refreshes them every five minutes. A separate SQLite-backed Durable Object distributes expiring community observations by WebSocket with polling fallback. Rehearsal rooms have separate storage.
- **Transit Worker** checks inventory and reports on demand and caches valid results for 60 seconds. Production compares inclusive printed calendar dates. It cannot infer exact outage hours. An elevator snapshot is checked at lookup time. Recheck it before departure.
- **Venue Worker** stores fictional edits in a session-scoped Durable Object. The editor checks ownership and revision. A dropped response triggers a read-back without repeating the write. Practice sessions last up to an hour.
- **Browser** renders the source trail and keeps saved summaries on the device. Saving a replacement requires confirmation, even after the displayed route changes. No trip is booked.

## Negotiation and model boundaries

In practice the venue receives a temporary session identifier and transit receives a platform arrival. The [connection evaluator](../sdk/README.md) computes edge times, inclusive entry cutoffs and the requested buffer. If an earlier service is needed, [recovery](../src/recovery.ts) requests a transit alternative and checks the venue revision again. A changed revision permits one fresh negotiation. Repeated changes stop the offer.

The form uses structured site actions directly. Optional hosted comparisons send the follow-up question, current target and limited structured history to Workers AI. The browser validates the action and asks for permission before new partner reads. A review call selects an allowed next question using evidence flags. Only checked records supply the displayed facts.

On each deployed site, Agent Chat uses the publisher-funded router at `/api/chat/v1/chat/completions`. The Cloudflare Worker checks the origin, network instructions and tool names, rejects credentials, and uses the AI binding to call Llama 3.3 70B. It returns tool proposals or text to Cognizant’s browser runtime. The browser handles permission and execution. Delegated agents use the caller’s router. A visitor-selected provider can override the default.

The Worker limits requests to 32 KiB and sends up to seven recent conversational messages plus the latest tool evidence for a summary. It removes action metadata before summarizing. Each IP has a limit of 24 model requests per minute. A delegated question can use multiple requests. All sites share the account’s Workers AI allowance. Rate limits and provider outages can interrupt chat. The structured trip form remains independent.

## Builds and local differences

[Network generation](../scripts/networks.mjs) copies the [pinned reference runtime](../vendor/README.md) and applies a labelled 12-invocation, 30-second composition budget. The [build](../scripts/build.mjs) fingerprints the runtime directory and uses matching imports for the page and action frame. [Cloud builds](../scripts/cloud.mjs) clear generated site folders first. The [file check](../tests/published.mjs) compares each deployed file with local bytes.

The [Node server](../server/start.mjs) uses memory for practice sessions, a background MTA snapshot and polling for isolated community rehearsals. Cloud inference and public community writes require the deployed services. See [setup](../README.md#run-locally) and [test evidence](VERIFICATION.md).
