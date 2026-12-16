# Doorchain | Product requirements v1

**Decision** — build a browser-based step-free access checker for one station and two destinations at David Geffen Hall. A separate fictional venue makes the complete coordination workflow repeatable. [Evidence](FEASIBILITY.md) · [Interface](DESIGN.md) · [System design](ARCHITECTURE.md)

## User and promise

A visitor who avoids stairs wants to know which exit and entrance matter, what could interrupt the connection, and what to check before leaving. A companion can plan without disclosing the traveler's identity or diagnosis. The result should answer “What could stop me, and what can I do next?” in the first screen.

A general map may show a station and building as accessible. Doorchain resolves the destination within the building, checks direction-specific dependencies and highlights missing connections. Success is a correct next decision, including withholding a recommendation.

## Required experiences

1. **Check NYC access.** Select 66 St, uptown or downtown, local arrival date and time, and lobby or Griffin Sidewalk Studio. Accept plain English via the browser agent or explicit controls. Ask for missing direction or room. Show parsed fields for correction. No location permission or sign-in. Today and dates with no published alerts are valid inputs.
2. **Approve the inquiry.** Name each peer, purpose and exact fields. The transit peer receives station, direction and arrival window. The venue peer receives space and relevant time only. With either declined, show the remaining evidence and the missing check. Model configuration and deletion are always reachable.
3. **Read the chain.** Show the direction-specific asset, street connection and correct entrance, each with a source, date and confidence in plain language. A matching closure outranks missing information in the headline. List unresolved links below it. No confirmed-through route in the NYC pilot. Explain that no reported disruption is weaker than confirmation.
4. **Resolve the next question.** Offer an editable, copyable question such as “From the west side of Broadway at 66th, which step-free crossing reaches the studio entrance, and will that door be staffed at my arrival time?” Link to venue contact guidance. No automatic outreach. Show sources and allow rechecking without retyping.
5. **Try the fictional theater.** Prominently mark every screen and saved result “Practice scenario”. Both peers run independently. Change one door policy on the venue site, return to the planner and recheck. Explain the difference, request a new arrival option if needed, then let the visitor approve it. Never change the step-free constraint.
6. **Keep or discard.** Preview the summary and storage location before saving locally. Time-stamp it, allow deletion, mark old results as needing recheck, and never claim a reservation. Nothing persists by default beyond the session except explicitly saved items or user-selected model settings.

## Practice scenario acceptance criteria

Fictional Juniper Theatre, Studio A, local time, target 19:00. Arrival options are supplied by the transit peer. Door times are latest permitted entry, inclusive. Travel includes lift, path and interior. Use exact integer minutes in the exercise.

| Change | Expected decision |
| --- | --- |
| 18:40 arrival, doors until 19:00, no buffer | East takes 3 + 4 + 3 minutes. Door 18:47, room 18:50. West takes 4 + 8 + 4, door 18:52, room 18:56. Choose East. |
| Venue changes East to 18:45 | East misses by 2 minutes. West leaves 4 minutes. Show which fact changed. |
| Ask for 5 minutes to spare | West misses the buffer by 1 minute. Ask venue for another entrance and transit for earlier options. Offer 18:30, East door 18:37, room 18:40. Keep 18:40 until approval. |
| Restore 18:40 and zero buffer, keep East cutoff, remove West ramp evidence | Neither path can be recommended. Explain East conflict and West uncertainty separately. |
| Restore ramp and approve save | West appears after reload with its timestamp and a recheck action. Declining save leaves storage unchanged. |

## Priorities and measurement

**Release scope** includes both experiences, genuine agent delegation, accessible controls, source disclosures, edit isolation and a reusable connection checker with a second fictional venue fixture. **Deferred** are citywide routing, actual timetable predictions, tickets, seat guarantees, automatic messaging, accounts and background tracking.

Before release, test all [24 cases](ACCEPTANCE.md) against independent expected answers. Require zero unsupported positive recommendations, no unauthorized writes or peer contacts, and correct failure explanations. Aim for three participants familiar with step-free planning. Alternate manual pages and Doorchain on equivalent tasks. Measure wrong-door choices, missed conflicts, time to answer and ability to name unknowns. Report counts and limitations. No benefit claims without observations.

If the agent cannot handle an ambiguous room, discover an alternative or explain a changed constraint better than the form, improve that handoff before expanding coverage. The form must remain usable during model failure.
