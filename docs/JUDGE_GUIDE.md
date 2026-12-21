# Doorchain

[Doorchain on Devpost](https://devpost.com/software/doorchain-jnbx1m) · [Source code](https://github.com/ritesh-1912/DoorChain)

**Short route through the demo.** Start with **Try a door closing early** to see the earlier arrival offer. Then check Beacon Theatre to see real records and unresolved crossings. [Release evidence](VERIFICATION.md) · [Run the one-minute SDK example](../sdk/README.md)

**A working elevator and an accessible entrance can still leave a gap. Doorchain checks what connects them.**

[Open the planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Visit the transit agent](https://doorchain-transit.doorchain-1912.workers.dev/) · [Visit the venue agent](https://doorchain-venue.doorchain-1912.workers.dev/)

## Follow the 1:47 demo

| Time | Try it in the planner | What to verify |
| --- | --- | --- |
| 0:10 | Scroll to **How your trip is checked** and choose **Try a door closing early**. | Review both sites before approving any requests. |
| 0:29 | Choose **Edit venue policy** and confirm the 18:45 cutoff on the venue site. | The planner asks to recheck the changed policy. |
| 0:44 | Approve the recheck and inspect **Agent exchange**. | Transit offers 18:30 and the planner checks the venue again. |
| 0:56 | Move **Minutes to spare** from five to four. | The original train now works via the west lift. No additional requests are needed. |
| 1:08 | Return to **Check access** and enter “Uptown to Beacon Theatre in 40 minutes”. | Review the platform and entrance evidence separately. |
| 1:21 | Open **Map and crossings** and avoid the first crossing. | The recorded path changed from 174 m to 223 m. One crossing still lacked curb evidence. |

The practice scenario is repeatable. Live elevator outages, construction notices and community reports can change the New York result. A private detour never creates a public report.

## Why we built it

Someone heading to a show needs to know where the elevator leaves them, which entrance serves their room and whether they can get there in time. Each source can answer its own question correctly while the full trip still fails. Doorchain makes the handoff visible and gives the visitor a way to challenge the plan.

## Try it without an account

**Follow a moving trip.** [See the GPS guidance panel](screens/navigation.png) and [replay the simulated walk](NAVIGATION.md#reproducing-the-checks) from any location. The live planner pauses outside the four mapped station areas.

**See a route change across browsers.** [Review the three-browser results](VERIFICATION.md#community-reporting) or [run the isolated test](COMMUNITY.md#reproduce-without-posting-a-false-public-warning). Only share actual observations on the public map.

**Compare the platforms.** Enter “I need step-free access to Beacon Theatre tomorrow at 7 pm” and choose **Plan trip**. Choose **Check both**, review the time and approve the sites. Switch between EL239 and EL240. Both use the same venue response. The exchange shows the three reads. No hosted model receives the original request.

**Start with a real NYC lookup.** Choose **Try Uptown to Beacon Theatre**. Check the proposed time and select **Check selected sources**. The station record identifies elevator EL239 and the venue lists 2124 Broadway. The crossing remains unverified. Use the arrows in **Agent exchange** to replay how each site contributed. Choose **Check access** to return to the planner.

**Try a blocked crossing.** On the Beacon result, expand NYC updates and inspect the dates. Select **Map and crossings**, open the first crossing and choose **Avoid this crossing**. Compare the new distance and curb evidence. Clear your exclusion to restore the previous search. This action changes only your trip. Real permit counts will vary.

**Test the street evidence.** Enter “Uptown to David Geffen Hall lobby in 40 minutes”. After approval, inspect the Broadway crossing and switch on the lowered or flush curb requirement. The path changes from about 210 m to 366 m. Try the same filter at Poster House to see how missing evidence prevents a match. These examples require usable elevator and entrance records.

**Change a door policy.** Start with **Try a door closing early**. Approve both sources. The initial 18:40 platform arrival reaches Studio A at 18:50. Select **Edit venue policy**. In the new venue tab, review and confirm the 18:45 closing time. Return to the planner, select **Recheck updated policy** and approve the check.

The east entrance is two minutes out of reach. West gets you to the room at 18:56, one minute short of the requested buffer. The planner works backward to an 18:39 platform deadline, asks transit for an earlier service and checks the venue again before showing the 18:30 offer. Move the buffer down to four minutes to see why West now works. Inspect **Agent exchange** to review the reads. This fictional scenario never books a ticket.

**Check real sources.** Choose **Check access**, Uptown and Griffin Sidewalk Studio. Approve both sources. Look for EL237 and the Broadway entrance. The street crossing remains unverified. Under **Ask about this result**, choose **Compare trips**, select **Compare Beacon Theatre** and press **Ask**. Review the requested fields and approve both sites. Ask “What about the other direction?” The lift changes from EL239 to EL240. “Which door there?” reuses the checked entrance without another partner read.

The form and hosted comparisons work without a visitor API key. Open **Agent Chat** on the public planner, choose the studio entrance example and press **Send**. Allow venue access to see the Broadway entrance. In a fresh tab, decline to verify that the venue stays disconnected. Cloudflare Workers AI is the default on all three sites. If inference is unavailable, the trip form and practice negotiation remain usable.

## Implementation and evidence

Doorchain runs three independently hosted websites using Cognizant’s browser runtime. Each publishes a manifest and agent network. The planner checks permission, discovers read actions across origins and validates the returned evidence. Cloudflare Workers AI interprets comparison questions and selects a next check from allowed choices. Local code enforces time constraints and rejects mismatched evidence. A changing venue policy can trigger one fresh negotiation.

The NYC prototype covers eight direction-specific elevator records at four stations and six destinations across four venues. Doorchain operates the partner sites, using MTA data and reviewed venue guides. The project cannot establish current street conditions, exact elevator availability or staffed door hours.

[Check the production tests](VERIFICATION.md) · [Reuse the connection evaluator](../sdk/README.md)

## Screens from the public deployment

[NYC planner](screens/planner.png) · [Street evidence](screens/street.png) · [Mobile route](screens/street-mobile.png) · [Live exchange](screens/exchange.png) · [Revised offer](screens/offer.png)
