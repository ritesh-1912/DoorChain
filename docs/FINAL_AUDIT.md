# Doorchain judging audit · 21 December 2026

[Doorchain on Devpost](https://devpost.com/software/doorchain-jnbx1m) · [Official event](https://cognizant-agenticweb.devpost.com/) · [Rules](https://cognizant-agenticweb.devpost.com/rules) · [Open the planner](https://doorchain-planner.doorchain-1912.workers.dev/)

## Readiness decision

**Ready for a public demonstration.** Demonstrate the twelve NYC cases, the limits of the street data and the reusable connection evaluator. The benchmark measures software response time only. Avoid claims about time saved or improved user accuracy.

- Follow the [judge guide](JUDGE_GUIDE.md) for the key-free demo, current screenshots and project copy. Link the public planner and source repository. Identify the fictional disruption and the limits of the NYC data.
- Before the 11 January 2027 deadline at 16:00 UTC, verify the entrant details, permissions, credits and final project fields against the rules. Confirm any Otari disclosures if applicable.
- Keep all three sites freely accessible through the end of judging on 19 January 2027 at 01:00 UTC. Recheck the public links and hosted allowance before judging.

The [current release](VERIFICATION.md) passed 120 project tests. All 281 deployed files matched the build. The interface checks cover 88 combinations of screen width, theme and page state. The earlier 18-test upstream run is recorded separately in the release history. The planner withholds a map when it cannot interpret the dates.

## Stage 1

All three public origins passed the official file and browser checks with the versioned Cognizant runtime. Each serves its manifest, network JSON, reference runtime and interactive page. The planner requests approval before cross-origin evidence reads. Chrome observed eight fresh evidence reads over six bridge connections in three approvals. Each approval ended with both connections closed. The checker exercised scripted decisions and verified real model requests on all three origins. Separate Chrome tests checked live answers and consent without a visitor key.

[Planner report](checks/chat-planner.txt) · [Venue report](checks/chat-venue.txt) · [Transit report](checks/chat-transit.txt) · [Verification details](VERIFICATION.md)

## Stage 2

The [official criteria](https://cognizant-agenticweb.devpost.com/) guide the following evidence review. No judging score is assumed.

| Criterion | Demonstrated strength | Main risk |
| --- | --- | --- |
| Technological Implementation | Independently hosted peers, browser permission checks, conditional counteroffer, revision recheck, recovery from a lost edit response and opt-in hosted interpretation. | The hosted conversation supports a bounded NYC catalog. Agent Chat shares the Workers AI allowance across the three sites. |
| Design | Local English requests, direction clarification, side-by-side platform checks, keyboard navigation, mobile GPS cues, an evidence trail and a reversible offer. | Switching tabs to change venue policy adds work. A keyboard walkthrough and automated accessibility checks cannot establish screen reader usability. |
| Potential Impact | Real elevator data for both directions, six destination mappings, [pedestrian paths with curb evidence](../data/README.md) and a publicly shared [connection evaluator](../sdk/README.md). | Four stations and four real venues. Street crossings and door hours still require confirmation. GPS and cross-browser disruption checks used simulated positions and separate rehearsal rooms. |
| Quality of the Idea | An independent entrance cutoff changes which train works. A one-minute buffer change reverses feasibility without weakening step-free constraints. Later sidewalk observations can redirect trips already underway. | The negotiation uses fictional theatre policies and service slots. Live operator negotiation remains untested. |

## A short judge walkthrough

1. Start with **Try a door closing early**. Approve both sources. At the venue, confirm the 18:45 cutoff. Return and recheck. Inspect the request for an arrival by 18:39 and the earlier 18:30 offer.
2. Ask “Would 4 minutes to spare work?” in the hosted result panel. Compare the answer with the slider. The west route reaches the room at 18:56. Neither action changes the trip.
3. Select **Check access** and check Uptown to Griffin Sidewalk Studio. Compare the elevator ID with the transit record and the entrance with the venue record. Ask about the crossing. Explain why the project cannot certify a continuous route.

## Hosted inference evidence

The [comparison test](../tests/conversation.mjs) caught a wrong-direction proposal from the model. The planner now preserves the current direction for a venue-only comparison. On the public planner, changing the venue to Beacon kept EL239. Asking for the other direction switched to EL240. Asking about the door kept the checked entrance without more partner traffic. [Comparison results](checks/conversation.txt).

The planner uses [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) through its server binding with the free daily allocation. The structured question feature limits questions to 180 characters and configures ten requests per minute per client IP at the edge. The model receives the typed question and classification instructions. The browser resolves an allowlisted label against local evidence. The model has no authority to edit, reserve, or assert an unverified path.

Live run of [six fixed prompts](../tests/hosted.mjs) on the public Worker using `@cf/meta/llama-3.1-8b-instruct-fp8-fast` at temperature zero. All six returned HTTP 200 with the expected label. The [production log](checks/hosted.txt) includes each response time. The cases covered entrance, elevator, buffer, uncertainty, summary and an unsupported taxi booking. This small smoke test does not estimate general language accuracy.

Chrome independently checked the question-only request, the Broadway entrance response and the practice buffer calculation with no extra peer reads. Run `npm run cloud`, then `node tests/hosted.mjs` and `node tests/impact.mjs` to reproduce. These use the deployed AI allocation.

## Evidence limits and handoff

The [expanded benchmark](checks/coverage.txt) covers twelve direction and destination combinations. The [conversation test](checks/conversation.txt) checks context, consent and unavailable data. The screenshots and project description are in the [README](../README.md). Include links to the reusable SDK in the project description. Check Devpost’s conditional Otari disclosures if claiming usage. Verify participant eligibility, data reuse permissions and third-party attribution separately. No award, compliance certification or submission is implied by this audit.
