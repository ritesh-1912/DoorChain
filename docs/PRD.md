# Doorchain product requirements

The NYC pilot covers [four stations and six destinations](../README.md#nyc-coverage). The fictional Juniper Theatre experience exercises the complete negotiation. [Interface](DESIGN.md) · [Architecture](ARCHITECTURE.md) · [Acceptance checks](ACCEPTANCE.md)

## User and promise

A visitor who avoids stairs wants to know which exit and entrance matter, what could interrupt the connection, and what to check before leaving. A companion can plan without disclosing the traveler's identity or diagnosis. The result should answer “What could stop me, and what can I do next?” in the first screen.

A general map may show a station and building as accessible. Doorchain resolves the destination within the building, checks direction-specific dependencies and highlights missing connections. Success is a correct next decision, including withholding a recommendation.

## Required experiences

1. **Check NYC access.** Choose a supported destination, train direction and New York arrival date and time. Accept supported English requests through the local parser or the form. Ask for missing direction or room. Show parsed fields for correction. Planning requires no location permission or sign-in. GPS guidance is opt-in. Today and dates with no published alerts are valid inputs.
2. **Approve the inquiry.** Name each peer, purpose and exact fields. For NYC trips, transit receives station and direction. Venue receives the destination code. Both receive the mode. The browser evaluates the arrival locally. With either declined, show the remaining evidence and the missing check. Model configuration and deletion are always reachable.
3. **Read the chain.** Show the direction-specific asset, street connection and correct entrance, each with a source, date and confidence in plain language. A matching closure outranks missing information in the headline. List unresolved links below it. No confirmed-through route in the NYC pilot. Explain that no reported disruption is weaker than confirmation.
4. **Resolve the next question.** Offer an editable, copyable question such as “From the west side of Broadway at 66th, which step-free crossing reaches the studio entrance, and will that door be staffed at my arrival time?” Link to venue contact guidance. No automatic outreach. Show sources and allow rechecking without retyping.
5. **Try the fictional theater.** Prominently mark every screen and saved result “Practice scenario”. Both peers run independently. Change one door policy on the venue site, return to the planner and recheck. Explain the difference, request a new arrival option if needed, then let the visitor approve it. Never change the step-free constraint.
6. **Keep or discard.** Preview the summary and storage location before saving locally. Time-stamp it, allow deletion, mark old results as needing recheck, and never claim a reservation. Distinguish saved summaries, theme preferences and model settings from [time-limited community observations](COMMUNITY.md).

## Practice scenario acceptance criteria

Fictional Juniper Theatre, Studio A, local time, target 19:00. Arrival options are supplied by the transit peer. Door times are latest permitted entry, inclusive. Travel includes lift, path and interior. Use exact integer minutes in the exercise.

| Change | Expected decision |
| --- | --- |
| 18:40 arrival, doors until 19:00, no buffer | East takes 3 + 4 + 3 minutes. Door 18:47, room 18:50. West takes 4 + 8 + 4, door 18:52, room 18:56. Choose East. |
| Venue changes East to 18:45 | East misses by 2 minutes. West leaves 4 minutes. Show which fact changed. |
| Ask for 5 minutes to spare | West misses the buffer by 1 minute. Check the alternate entrance, request an earlier option from transit and recheck the venue revision. Offer 18:30, East door 18:37, room 18:40. Keep 18:40 until approval. |
| Restore 18:40 and zero buffer, keep East cutoff, remove West ramp evidence | Neither path can be recommended. Explain East conflict and West uncertainty separately. |
| Restore ramp and approve save | The saved summary persists with its check time and a reminder to recheck. Declining save leaves storage unchanged. |

## Street guidance and limits

- Show the route only with matching records and no applicable outage. Exclude blocked segments and honor the selected curb requirement, even if this disconnects the graph.
- Make private avoidance reversible. Require explicit confirmation before sharing an observation. Apply [community thresholds](COMMUNITY.md) and [city exclusions](../data/README.md#street-disruptions) separately.
- Offer [foreground navigation](NAVIGATION.md) on same-day trips. Pause on uncertain positions and explain where the mapped approach stops.
- Preserve usable evidence when another source fails. Keep the form available during model failures. Never turn a failed check into a confirmation.

## Evaluation

Use [release checks](VERIFICATION.md) to measure correctness, request counts and response time. Separate software evidence from field observations. Timetable predictions, ticketing, background tracking, citywide coverage and guarantees of physical access are outside the pilot.
