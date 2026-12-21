# Doorchain

**Can I still make the show if the accessible entrance closes early?** Doorchain checks the connection from a subway platform to a venue, shows which parts remain uncertain and asks for a different arrival when a door cutoff makes the original plan fail.

[Open the planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Transit site](https://doorchain-transit.doorchain-1912.workers.dev/) · [Venue site](https://doorchain-venue.doorchain-1912.workers.dev/)

[Doorchain on Devpost](https://devpost.com/software/doorchain-jnbx1m) · [Judge walkthrough](docs/JUDGE_GUIDE.md) · [Release checks](docs/VERIFICATION.md) · [Architecture](docs/ARCHITECTURE.md) · [Reusable evaluator](sdk/README.md)

## Start here

| What you want to see | First action | What to look for |
| --- | --- | --- |
| Three websites renegotiate a timed trip | Under **How your trip is checked**, choose **Try a door closing early** | A change on the venue site leads to an earlier arrival offer. |
| A real NYC evidence check | Choose **Try Uptown to Beacon Theatre** | Look for EL239, the Broadway entrance and the crossing evidence. |
| The effect of incomplete curb data | Enter **Uptown to Poster House in 40 minutes** | Requiring curb evidence can leave no matching route. |
| How the software works | [Run locally](#run-locally) or [inspect the SDK](sdk/README.md) | Repeat the timing example without a model key. |

The structured planner works without an account or API key. The New York pilot covers four stations and six destinations. Live records can change. The practice theatre and timetable are fictional. Doorchain cannot certify step-free access, guarantee elevator operation or book a trip.

Start with **Try Uptown to Beacon Theatre** for a quick preview. After you approve the checks, **Recheck** and **Save summary** sit beside the verdict. Use **Map and crossings** to inspect the route. **Sources** opens the evidence section. To replay the agent exchange, use the arrows on the result.

![Doorchain planner with the NYC form and practice shortcut](docs/screens/planner.png)

## Try a disruption

Choose **Try a door closing early**. This starts a fresh fictional theatre session. Approve both sites. The 18:40 arrival originally reaches the room at 18:50. Open **Edit venue policy**, review the suggested 18:45 cutoff and confirm. Return to the planner and recheck.

The east entrance is now two minutes out of reach. The west path leaves four minutes when you asked for five. Doorchain calculates that you need to reach the platform by 18:39. Only then does it ask the transit site for another option. The 18:30 offer is checked against a fresh venue revision before it appears. You can accept or keep the original time.

[See the mobile offer](docs/screens/offer.png) · [Judge walkthrough](docs/JUDGE_GUIDE.md) · [Verification and limitations](docs/VERIFICATION.md)

Open the coordination details to inspect the steps. Change the buffer from five to four minutes to see why West becomes possible. This preview runs locally on the last checked evidence. Applying a different buffer requires a new check. The optional model can call the same calculation through website_compare_buffer. Form actions and route decisions remain deterministic.

## Reroute around a disruption

Try **Uptown to Beacon Theatre in 40 minutes**. After approving both sources, expand **NYC updates** to see nearby permits, reports and publication times. Selected closure permissions and reported blockages automatically exclude affected links. Other work is advisory. To skip an obstruction you see, open a crossing and choose **Avoid this crossing**. Use the path segments list for sidewalk work. You can undo your local choices.

**GPS guidance** is available for today’s New York trips. Start outdoors near a mapped path to see the next turn, crossing evidence and remaining distance. The route updates from your position as disruptions arrive. Guidance ends at the mapped venue approach. [Usage, privacy and limits](docs/NAVIGATION.md).

**Community reports** let you share a blockage separately. One observation warns other visitors. Two active observations from different browsers and networks can reroute open trips automatically. [How reports expire, how to withdraw and how to test privately](docs/COMMUNITY.md).

![Beacon approach after excluding the original crossing](docs/screens/detour.png)

The planner refreshes public notices every five minutes while the result is open. NYC feeds can lag a day or more. Check the [coverage and exclusion rules](data/README.md#street-disruptions). A detour may introduce new curb evidence gaps. If no path qualifies, Doorchain withholds the line and explains why.

## Inspect the street route

Try **Uptown to Beacon Theatre in 40 minutes** and approve both agents. If the elevator and entrance checks return usable records, the planner traces a candidate path from the street exit to the venue approach. Expand each crossing for curb tags, nearby survey dates and links to the mapped geometry.

![A mapped approach to the Beacon with two numbered crossings](docs/screens/street.png)

For **Uptown to David Geffen Hall lobby**, require mapped lowered or flush curbs at both ends. The detour adds distance. For **Poster House**, missing curb details at Sixth Avenue prevent a matching route with this filter. Clearing the filter shows the original path and its evidence gaps. Neither action contacts another site.

The [routing engine](src/street.ts) uses a [local pedestrian graph](data/README.md) derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), MTA exits and NYC DOT surveys. It can identify mapped paths and flag unknowns. Verify the station-house connection, slopes, curb conditions, construction and the final entrance approach before travelling. Map distances exclude endpoint gaps.

## Describe your trip

Type **I need a step-free entrance at Beacon Theatre tomorrow at 7 pm** and choose **Plan trip**. If you know your arriving train direction, include it. Otherwise choose **Check both**. Confirm the New York platform arrival, then approve the sites. Doorchain asks for the entrance once and checks each selected platform through the browser bridge. Switch between Uptown and Downtown without repeating the requests.

| Try this | What happens |
| --- | --- |
| Downtown to Poster House tomorrow at noon | Review the 23 St approach on the 6 train. |
| Both directions to Thalia at Symphony Space in 40 minutes | Compare two 96 St elevators and one entrance. |
| Uptown to Beacon Theatre tomorrow | Supply the missing arrival time. |
| Symphony Space at 6 pm | Specify Peter Jay Sharp or Thalia. |

The [English interpreter](src/request.ts) runs locally using the six-destination catalog and New York time. It supports today, tomorrow, weekdays, ISO dates, clocks, noon, midnight and relative minutes or hours. A clock alone uses its next occurrence. With no date or time, review the suggested time. The check starts at the supported station platform. It cannot plan travel from an arbitrary address, guarantee elevator operation or verify a continuous street route. Use the form for unsupported wording.

## Check an entrance

Choose **Try Uptown to Beacon Theatre** to preview an upcoming trip, or pick your own destination and direction. Doorchain suggests a New York arrival at least 30 minutes ahead, rounded up to the next quarter hour. Change it to match your plans. This is a planning time, not a train prediction.

Review the station, entrance request and time before approving the sites. For Beacon Theatre heading uptown, look for EL239 and 2124 Broadway. If a selected elevator has a missing, impossible or reversed outage date range, the planner withholds the route and asks you to verify the dates. If a source fails, use **Recheck** next to the message. Your selections stay in place and you choose which sites to contact again.

## Follow the live exchange

Choose **Try a door closing early** on the [planner](https://doorchain-planner.doorchain-1912.workers.dev/) and approve the sources. The lines between transit, planner and venue follow actual browser requests. After a check, use the arrow buttons under **Agent exchange** to inspect each event without calling the sites again. The event count includes local decisions. The read count tracks attempted partner actions, including failed reads. A reply still has to pass validation.

![Transit has replied while the venue is still reading](docs/screens/exchange.png)

If the venue changes its policy mid-search, the planner discards the earlier offer and can repeat the search once under the original deadline and permissions. Conflicting revisions or another change stop the offer. In NYC mode, a dated outage listing can prompt a review of a different day within the next week. Check the proposed date and approve a fresh lookup. Absence of a listing does not establish service.

[Production checks](docs/VERIFICATION.md)

## Compare trips in conversation

1. On the [planner](https://doorchain-planner.doorchain-1912.workers.dev/), check Uptown to Griffin Sidewalk Studio. Approve the evidence reads. Under **Ask about this result**, choose **Compare trips**.
2. Select **Compare Beacon Theatre** and press **Ask**. Review the two sites and lookup fields before choosing **Check both sites**. For this direction, look for EL239 and 2124 Broadway.
3. Ask “What about the other direction?” and approve the new check. The elevator changes to EL240. Ask “Which door there?” to reuse the checked entrance. End the comparison to return to the original trip.

Workers AI interprets each comparison question using the current destination and direction and up to three prior structured choices. The planner keeps your direction when you compare a different venue. Asking for the other direction keeps the venue and reverses the platform. The browser checks the proposed action against an allowlist. On approval the Cognizant browser bridge requests the venue code from the venue site and station and direction from transit. Neither receives the chat transcript. The planner checks the replies against the catalog and uses the original trip date locally. Llama reviews the previous and current targets and evidence flags to select a permitted next check. If review fails, the interface labels its fallback. Only the browser supplies the displayed elevator and entrance facts. No bookings, date changes or automatic edits occur. Six recent turns remain visible until the comparison ends.

## NYC coverage

| Station | Uptown / downtown | Destination and venue source |
| --- | --- | --- |
| 66 St–Lincoln Center · 1 | EL237 / EL238 | [David Geffen Hall](https://www.lincolncenter.org/venue/david-geffen-hall/info/accessibility-david-geffen-hall) · Griffin Sidewalk Studio or lobby |
| 72 St · 1/2/3 | EL239 / EL240 | [Beacon Theatre](https://www.msg.com/beacon-theatre/accessibility-services) |
| 96 St · 1/2/3 | EL146 / EL145 | [Symphony Space](https://www.symphonyspace.org/your-visit/accessibility) · main or Thalia entrance |
| 23 St · 6 | EL298 / EL299 | [Poster House](https://posterhouse.org/accessibility/) · [location](https://www.posterhouse.org/hours-admission-location/) |

The [MTA equipment feed](https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fnyct_ene_equipments.json) is matched by active equipment ID, GTFS stop and direction. Reviewed venue records are static. The transit and venue agents are operated by Doorchain. The selected station is a supported lookup, with no claim that it is the closest or best accessible route. Check crossing conditions, opening hours and elevator operation independently.

## Try the hosted assistant

On the [public planner](https://doorchain-planner.doorchain-1912.workers.dev/), select Uptown and Griffin Sidewalk Studio, check the trip and approve both sources. Under **Ask about this result**, choose **Use example** and **Ask**. Try “Which lift serves my platform?” or “Is the crossing confirmed?” For a practice trip, try “Would 4 minutes to spare work?”

No account or key is needed for this feature. Cloudflare Workers AI classifies the submitted question. The browser uses checked evidence and the local evaluator to answer. Do not include personal information. If inference is unavailable, the original result remains usable. The separate **Agent Chat** also uses Workers AI by default on all three public sites.

[Judging audit](docs/FINAL_AUDIT.md) · [Reusable connection evaluator](sdk/README.md)

## Recover without guessing

The practice venue reads back the policy revision and settings even if the edit response is lost. It never resends the edit automatically. If the read also fails, **Check latest settings** is a read-only recovery action. On the planner, a changed summary flags a saved copy as outdated. Replacing that copy requires a fresh confirmation.

## Run locally

Use Node 24 and npm. No API key is needed for the structured planner.

```sh
npm ci
npm run dev
```

If Node cannot verify the MTA feed certificate on a Mac, start the built sites with `node --use-system-ca --experimental-strip-types server/start.mjs` to include trusted system certificates. Keep TLS verification enabled.

Open [the planner](http://127.0.0.1:4310), [venue](http://127.0.0.1:4311) or [transit](http://127.0.0.1:4312). Use the exact origins. Each site has its own browser network, agent manifest, action registry and UI. The local command builds once. Restart after source changes. The transit feed can take a few seconds to populate. For a local practice run, use `OFFLINE=1 npm run dev`. This disables the Node server’s MTA downloads and city notices. It does not block user-initiated links or external model requests. Public community writes, WebSocket delivery and Workers AI require the Cloudflare deployment.

1. Select a direction and space. Approve the sources you want to check. The form uses Cognizant’s ActionBridgeClient to read structured evidence across origins. No LLM interprets the timing constraints.
2. Try **Practice** at 18:40 with zero buffer. Open the independent venue editor, confirm the 18:45 east cutoff and recheck in the original tab. West arrives at 18:56. Set the buffer to five minutes to see the earlier offer. Select it and approve the recheck to reach Studio A at 18:40.
3. **Agent Chat** runs the published agent network in your browser. On the public planner, open **Agent Chat**, select “Ask the venue for the studio entrance.” and press **Send**. Review the permission card. Allowing the request should return Broadway at the south side of West 65th Street. Declining leaves the venue untouched. No key is required. Leave out personal details and check the source before travelling. A custom model profile is optional on the public sites and required for chat on the standalone Node build. Custom providers may charge for usage.

[Project plan](PLAN.md) · [Architecture](docs/ARCHITECTURE.md) · [Data evidence and terms](docs/FEASIBILITY.md) · [Reusable evaluator](sdk/README.md) · [Verification](docs/VERIFICATION.md)

## Verification commands

[Current results](docs/VERIFICATION.md) and [reproduction commands](docs/VERIFICATION.md#release-checks) cover the production sites. Run browser suites sequentially to avoid resource contention. Use only the isolated room test for simulated reports.

- Run `npm run check` and `npm test` for type, rule and server tests.
- With sites running, run `npm run browser` for Chrome and axe tests. Run `npm run model` with local Ollama as configured below to query the running venue.
- With a checkout of [agentic-web](https://github.com/cognizant-ai-labs/agentic-web), run `AGENTIC_WEB=/path/to/agentic-web npm run conformance`. This checks the origins from the last build. Keep provider secrets out of the repository.
- With sites stopped, use the isolated bridge test below.

## Cloudflare Workers deployment

The three public sites use the same build with different manifests and entry points. All three origins use the AI binding for chat. The planner also uses Workers AI for optional questions and a SQLite-backed Durable Object for expiring community reports. Each origin serves its own network and browser runtime. The venue uses a SQLite-backed Durable Object for anonymous practice edits with a one-hour session lifetime. The transit Worker fetches MTA inventory and outages on demand and caches validated results for 60 seconds. A failed refresh shows missing evidence. Each site follows the system theme until you select light or dark mode on that origin.

After installing dependencies, use the following commands to verify the live sites. The cloud build writes to `dist/public` independently of localhost. The browser tests create isolated practice sessions.

```sh
npm run cloud
node tests/published.mjs
node tests/agent-chat.mjs
npm run verify:cloud
DOORCHAIN_CLOUD=1 node tests/layout.mjs
AGENTIC_WEB=/path/to/agentic-web npm run conformance:cloud
```

To publish from the authorized account, build first with `npm run cloud`, then deploy the peers before the planner. For a fork, review the origins in `scripts/cloud.mjs`, the cache keys in `cloud/worker.js`, the verification allowlist in `tests/published.mjs` and the account-specific bindings. The public file comparison targets the deployed build. Run it after deploying any changed assets.

```sh
for role in venue transit planner; do
  npx wrangler@4.175.0 deploy --config "dist/$role.json" || exit 1
done
```

[Dark mode preview](docs/screens/dark.png) · [Public verification](docs/VERIFICATION.md)

## Alternative Node deployment

This option runs the core checks and practice editor. It lacks the Worker bindings for Agent Chat, hosted comparisons and shared public observations. Use Cloudflare for the full public experience.

Use three independent HTTPS origins with the same build, each serving its own files at the root. Every build needs the same PLANNER_ORIGIN, VENUE_ORIGIN and TRANSIT_ORIGIN. For example, replace these example hosts with actual domains before building.

```sh
PLANNER_ORIGIN=https://plan.example.org VENUE_ORIGIN=https://venue.example.org TRANSIT_ORIGIN=https://transit.example.org npm run build
SITE=planner HOST=0.0.0.0 PORT=8080 npm start
```

Run one service each for SITE=planner, SITE=venue and SITE=transit behind TLS. The Dockerfile accepts the three origins as build arguments. Set SITE separately at runtime. Keep the bridge pages frameable by the planner and allow CORS for public network files. Avoid redirecting the public JSON files to HTML. One venue replica holds anonymous practice edits in memory for up to one hour. A restart loses them. One transit process keeps an intact feed snapshot in memory and refreshes it. Static hosting alone is insufficient.

Keep MTA_ZONE_CONFIRMED unset until the provider time zone has been verified. The interface otherwise shows raw disruption listings without time verdicts. Confirm third-party usage permissions and run all public checks before release.

## Browser interoperability check

Use Node 24 and Google Chrome. Run `npm ci` and `npm run bridge` with ports 4310–4312 free. This builds three networks with the reference builder. Playwright drives a fresh Chrome profile and Cognizant's scripted model router. Only the model and test evidence endpoint are fixtures. The manifests, browser runtime, consent card, independent origins, action frame and tool calls are real. The check fails on pre-consent venue traffic, any venue contact after denial, missing bridge execution or failure to return changed evidence.

For a separate local inference check run `OLLAMA_HOST=127.0.0.1:11479 OLLAMA_ORIGINS=http://127.0.0.1:4310 ollama serve` with mistral:latest installed, then `LOCAL_MODEL=1 npm run bridge`. Model tool selection can vary. Never commit keys.

Original Doorchain code is licensed under Apache-2.0. [Third-party attribution](vendor/README.md).

The local inference test uses a test-only Ollama JSON-schema adapter, one read per network. Mistral chooses the function name from the runtime catalog and summarizes actual results. The adapter supplies the test request arguments and converts replies to streaming tool calls. This does not establish reliable native Mistral tool use. The website uses the unmodified provider protocol.
