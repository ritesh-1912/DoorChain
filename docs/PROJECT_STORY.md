## Can I still make the show?

Your train arrives at 6:40 pm. You use a wheelchair and need five minutes to settle in before a 7 pm show. The theatre moves last entry at the step-free door to 6:45. It takes seven minutes to reach it. The west ramp gets you to the room at 6:56.

**Would you take an earlier train or give up one minute of your buffer?** Doorchain checks both options with transit and venue agents. Only you can change the buffer.

## Try the negotiation

1. [Open Doorchain](https://doorchain-planner.doorchain-1912.workers.dev/) in Chrome. Under **How your trip is checked**, choose **Try a door closing early**, then **Check selected sources**. No account or API key is required.
2. Open **Edit venue policy** on the venue site. Confirm the 18:45 cutoff and keep the west ramp confirmed.
3. Return to the planner, choose **Recheck updated policy** and approve both sources. Watch **Agent exchange** as the planner works backward from the deadline, requests an earlier train and checks the venue revision again before offering 18:30.
4. Change the buffer from five minutes to four. The west ramp now works with the original train.

The theatre and timetable are fictional. The three Doorchain-operated websites exchange real requests across separate HTTPS origins.

## Try a New York trip

Under **Check access**, enter **“Uptown to Beacon Theatre in 40 minutes.”** Review the interpretation before approving. The [transit agent](https://doorchain-transit.doorchain-1912.workers.dev/) gets a station and direction. The [venue agent](https://doorchain-venue.doorchain-1912.workers.dev/) gets a destination code. Neither needs your original sentence.

Doorchain connects the platform elevator to a mapped venue approach using [MTA, OpenStreetMap and NYC DOT data](https://github.com/ritesh-1912/DoorChain/blob/main/data/README.md). Choose **Map and crossings**, open a crossing and select **Avoid this crossing** for a private detour. In our Beacon check, the route changed from 174 m to 223 m. Missing curb details stayed visible. If your curb requirements rule out every path, Doorchain withholds the route.

The pilot covers four stations and six destinations at four venues. Optional GPS guidance pauses when location is ambiguous. It stops at the mapped approach and shows the remaining gap to the door.

## What can I trust about the route?

On the result screen, **Agent exchange** lets you replay which site replied and what changed. At Beacon Theatre, the agents can identify an elevator and a door even when the street connection is unconfirmed. **Map and crossings** shows the gaps. **Sources** lets you inspect the records. You can copy a question for venue staff without sending it automatically.

On a phone the decision comes first. Light and dark modes use the same layout, and you can review the trip using only a keyboard.

## Ask the venue without an API key

Open **Agent Chat** on the planner, choose **Ask the venue for the studio entrance** and press **Send**. Allow the request to see the venue’s answer about Broadway at West 65th Street. Decline in a fresh session and the planner leaves the venue untouched.

Cloudflare Workers AI powers chat on all three sites. Llama 3.3 70B suggests which tool to call. Cognizant’s browser runtime asks for permission before contacting a partner. The trip form still works if the hosted model is busy.

## What happens when the evidence changes?

Each site publishes its own manifest and runs Cognizant’s Open Agentic Web runtime in the browser. The planner discovers partner actions and asks permission before sharing trip details. A local parser handles supported English requests. For follow-ups, Llama on Cloudflare Workers AI can suggest another check. Browser code validates the suggestion and evaluates the route.

We used Codex to build the routing logic and test failures that can change a traveller’s decision.

- When the venue changed twice during one negotiation, the planner discarded its first offer and checked the third revision.
- When an edit succeeded but its reply disappeared, the editor read back the change. The test recorded one write.
- Invalid or reversed elevator outage dates now stop the map from appearing and prompt a check with the MTA.

## What we verified

The [December 21 release](https://github.com/ritesh-1912/DoorChain/blob/main/docs/VERIFICATION.md) passed Cognizant Stage 1 on all three sites, including the real model check. All 281 public files matched the build and 120 unit tests passed.

In [four live Chrome tests](https://github.com/ritesh-1912/DoorChain/blob/main/docs/checks/chat-browser.txt), we asked the venue and transit agents directly, then declined and approved a planner request in separate sessions. All ten model calls succeeded without a visitor key. Declining generated zero partner requests.

We found that a button could still work while sitting out of line with its neighbour. Our [Chrome layout test](https://github.com/ritesh-1912/DoorChain/blob/main/tests/layout.mjs) now checks alignment and whether controls are covered. It passed 88 combinations of four screens, eleven widths from 320 to 1360 pixels, and both themes. These are automated checks. We have yet to measure outcomes with travellers.

In a live comparison, the model suggested downtown when we only asked to change venues. We fixed that. **Compare Beacon Theatre** now keeps the approved uptown direction (EL239). Asking for the other direction switches to EL240. A follow-up about the door reuses the checked entrance without contacting either partner again.

All six hosted assistant prompts returned the expected result. Earlier live checks covered all 12 NYC destination and direction pairs. [Follow the demo step by step](https://github.com/ritesh-1912/DoorChain/blob/main/docs/JUDGE_GUIDE.md).

In an isolated production rehearsal, one blockage report warned the traveller. A second independent report changed the remaining route from 158 m to 208 m. Two clear reports restored 158 m. We simulated GPS and separate networks without posting a public blockage.

## What others can reuse

Our [Apache 2.0 TypeScript evaluator](https://github.com/ritesh-1912/DoorChain/tree/main/sdk) lets developers reproduce the one-minute decision with a theatre layout and adapt it to their own lifts, ramps and timed doors. It runs without a model key.

A mapped route cannot certify step-free access. Our next step is to check the final metres with wheelchair users and venue staff.
