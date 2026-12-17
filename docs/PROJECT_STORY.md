## Can I still make the show?

You need a step-free route to a 7 pm show. Your train gets in at 6:40. The station has an elevator. The theatre has an accessible entrance. Then the venue moves its last entry to 6:45.

**It takes seven minutes to reach that door.** The other entrance gets you to the room at 6:56, one minute short of the five minutes you asked for. Which part of the trip can change?

[Doorchain](https://doorchain-planner.doorchain-1912.workers.dev/) lets a planner, a transit site and a venue site answer that question together. The visitor decides which sites to contact, sees what each one said and can reject the proposed change.

## Try the negotiation in your browser

Choose **Try a door closing early** and approve the two checks. Open **Edit venue policy**, confirm the 6:45 cutoff, then return to the planner and choose **Recheck updated policy**.

Watch **Agent exchange**. The planner works backward from the show time, asks transit for an earlier arrival and checks the venue revision again before offering 6:30. Change the buffer from five minutes to four. Now the west entrance works with the original train. Only the visitor can decide whether that minute is negotiable.

This is a repeatable practice scenario with a fictional theatre and service times. The websites really exchange evidence across three origins. No account or API key is needed for this flow.

## What happens on a real New York trip?

Try **“Uptown to Beacon Theatre in 40 minutes.”** Doorchain pairs a direction-specific MTA elevator record with a reviewed venue entrance. It then looks at the sidewalks and crossings between them. The pilot covers four stations, eight elevator records and six destinations at four cultural venues.

Open a crossing and choose **Avoid this crossing**. The map recalculates locally. At Beacon, our check changed a 174 m approach to 223 m and flagged missing curb evidence. If a stricter curb requirement leaves no qualifying path, Doorchain explains the gap and withholds the route.

Visitors can also report a blockage. One observation warns others. Two active reports from separate browsers and networks can reroute an open trip. Reports expire after 90 minutes. Optional GPS guidance updates the remaining turns on the device and pauses when location is ambiguous. Guidance ends at the mapped approach. The gap to the actual door stays visible.

## How we built it

Each Doorchain-operated site publishes its own manifest and agent network and runs Cognizant’s Open Agentic Web runtime in the browser. The planner discovers the [transit](https://doorchain-transit.doorchain-1912.workers.dev/) and [venue](https://doorchain-venue.doorchain-1912.workers.dev/) actions. Before a lookup, the visitor sees the fields each site will receive. For NYC trips, transit gets a station and direction. The venue gets a destination code. Both can answer without seeing the original trip request.

A local parser handles supported English requests. For optional follow-up comparisons, Llama on Cloudflare Workers AI interprets questions such as “What about the other direction?” and suggests a next check. The browser validates those choices and checks the evidence. The practice evaluator handles the timing. A model cannot mark an unknown curb as accessible.

The street graph combines [OpenStreetMap, MTA and NYC DOT data](https://github.com/ritesh-1912/DoorChain/blob/main/data/README.md). City notices and community observations can exclude links. Cloudflare Durable Objects store temporary practice changes and time-limited observations. WebSockets deliver changes to open planners.

## The hardest part was knowing when an answer had expired

A venue can change its policy while transit is finding another option. We tested that race by changing the venue twice during one trip. The planner discarded its first offer and checked revision three. When a separate test dropped the response to an edit, the editor read the policy back and confirmed the change after exactly one write.

We used Codex to develop the routing and recovery logic, write browser tests and investigate deployment failures. One test caught two incompatible versions of the browser runtime loading together. We now give the runtime a content-specific URL and compare the deployed files against the build.

## What we could verify

All three public sites passed the [official Stage 1 checks](https://github.com/ritesh-1912/DoorChain/blob/main/docs/VERIFICATION.md) with scripted model responses. The separate hosted assistant passed six live prompts. All twelve NYC direction and destination combinations returned the expected elevator and entrance in our release run.

In an isolated three-browser rehearsal, a simulated traveller had 158 m left. Two blockage reports moved the route to 208 m. Two clear reports restored 158 m. The rehearsal simulated location and independent networks. It tested the software without placing a false warning on the public map.

## What other builders can use

We published the [Doorchain connection evaluator](https://github.com/ritesh-1912/DoorChain/tree/main/sdk) under Apache 2.0. A venue developer can model a lift, ramp and timed door, then change a single constraint and see which connection fails and why. The example runs without a model or hosted account.

## What comes next

A mapped curb, an elevator record and a venue guide can each be incomplete. Doorchain cannot certify an accessible journey. Our next priorities are field checks of the final metres with wheelchair users and direct policy updates from participating venues. Those are the two places where better evidence could most change a traveller’s decision.
