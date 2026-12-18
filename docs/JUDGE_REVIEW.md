# Judge walkthrough • baseline fa97f53

This is an earlier design critique. Use the [current walkthrough](JUDGE_GUIDE.md) and [release audit](FINAL_AUDIT.md) when evaluating the deployed sites.

Internal review using the four equally weighted [challenge criteria](https://cognizant-agenticweb.devpost.com/rules). This is a product critique, not a prediction or official score.

| Criterion | What a reviewer can verify | Where points are at risk | Next test |
| --- | --- | --- | --- |
| Technical implementation | Three conforming local sites. Permission precedes cross-site reads. | The practice form fetches all options at once. A reviewer cannot tell whether a failed condition prompts a new request. The chat and evaluated result feel disconnected. | Trigger a genuine follow-up to the transit site only on failure. Validate its offer against the venue revision and expose the steps to chat. |
| Design | Keyboard controls, evidence and an editable question work. | The first visit asks for details before showing the payoff. The strongest interaction requires finding a second tab and discovering a buffer setting. | Offer a guided, clearly fictional challenge from the first screen with an independent policy edit and clear return path. Keep the primary NYC workflow. |
| Potential impact | Direction-specific lifts, actual published entrances, reusable evaluator. | The NYC answer can feel identical on every search. Historic ramp surveys cannot certify street access. There are no observed user outcomes. | Highlight the specific lift and entrance, identify exactly what needs asking and keep source uncertainty visible. Measure wrong-door errors against manual lookup with real participants before claiming impact. |
| Quality of idea | Venue and platform access can each be valid while the connection fails. | A static itinerary could look similar. | Let the judge change an input at its owner, then show the resulting cutoff, time loss and counteroffer. Never loosen the step-free requirement. |

## Evidence standard

An initial feasible trip should cause no alternative search. A conflict should trigger a new read only within the approved scope. A failed or outdated reply must not become a recommendation. Each offer needs a reason and explicit user acceptance. Distinguish deterministic browser actions from model-generated chat. Public hosting, real-world testing and provider verification remain separate release gates.

## Reassessment after the changes

| Criterion | Demonstrable improvement | Remaining concern |
| --- | --- | --- |
| Technical implementation | The first read returns the requested slot. Failed paths trigger a separate deadline-based request to transit and offer validation against a second venue read. The planner exposes the same local buffer calculation in chat. | The production hosted model still needs independent testing. |
| Design | A direct challenge starts at the consent screen. The mobile decision appears above the trace. The visitor can inspect or reject an offer and explore margins by keyboard. | Test with screen reader users on their own devices. |
| Potential impact | NYC checks surface direction, relevant published dates, the intended entrance and an editable question when access remains uncertain. | Evidence of actual user benefit remains the largest gap. No time savings or accessibility guarantees are claimed. |
| Quality of idea | A judge can independently edit the venue, see a new cross-site request, then change the buffer by one minute to reverse the result. | The recovery demonstration is fictional. Verified partner data would broaden its scope. |

### Proposed user comparison

Give participants the same arrival direction and venue destination in two matched tasks, alternating manual lookup and Doorchain first. Ask for the lift, correct door, unresolved crossing and next question. Count wrong doors, unsupported assurances, unanswered items and elapsed time separately. Include a missing-data case and ask participants to explain their confidence. Report actual counts and sample size. Avoid collecting diagnoses or identifying travel details.
