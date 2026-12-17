# Doorchain judging audit · 17 December 2026

[Official event](https://cognizant-agenticweb.devpost.com/) · [Rules](https://cognizant-agenticweb.devpost.com/rules) · [Open the planner](https://doorchain-planner.doorchain-1912.workers.dev/)

## Readiness decision

**Ready for a public demonstration.** Internal review scores 15/20. The largest evidence gap is independent use. The [study rehearsal](checks/study-rehearsal.txt) verifies the workflow only. Keep time savings, confidence gains and claims of improved accuracy out of the project description until consented paired results exist. Keep individual responses private and report incomplete attempts alongside completed pairs.

- Follow the [judge guide](JUDGE_GUIDE.md) for the key-free demo, current screenshots and project copy. Link the public planner and source repository. Identify the fictional disruption and the limits of the NYC data.
- Before the 11 January 2027 deadline at 16:00 UTC, verify the entrant details, permissions, credits and final project fields against the rules. Confirm any Otari disclosures if applicable.
- Keep all three sites freely accessible through the end of judging on 19 January 2027 at 01:00 UTC. Recheck the public links and hosted allowance before judging.

## Stage 1

All three public origins passed the official file and browser checks after the public directory and study updates. Each serves its manifest, network JSON, reference runtime and interactive page. The planner requests approval before cross-origin evidence reads. Chrome exercised all eight production recovery reads across the two peers. The checker skipped its real Otari request because no key was supplied. That integration remains unverified.

[Planner report](checks/public-planner.txt) · [Venue report](checks/public-venue.txt) · [Transit report](checks/public-transit.txt) · [Verification details](VERIFICATION.md)

## Stage 2

Devpost lists four equally weighted criteria on a five-point scale. These are internal assessments of current evidence. Judges determine the actual scores.

| Criterion | Self-assessment | Demonstrated strength | Main risk |
| --- | --- | --- | --- |
| Technological Implementation | 4/5 | Independently hosted peers, browser permission checks, conditional counteroffer, revision recheck and opt-in hosted interpretation. | The hosted conversation supports a bounded NYC catalog. The full network chat still requires visitor configuration. |
| Design | 4/5 | A guided disruption, evidence trail, keyboard buffer control, two themes and a reversible offer. | Switching tabs to change venue policy adds work. Independent screen reader evaluation is outstanding. |
| Potential Impact | 3/5 | Real elevator data for both directions, six destination mappings, explicit unknowns and a publicly shared [connection evaluator](../sdk/README.md) and [paired study scorer](../study/score.mjs). | Four stations and four real venues. No participant outcomes or external tool adoption measured. |
| Quality of the Idea | 4/5 | An independent entrance cutoff changes which train works. A one-minute buffer change reverses feasibility without weakening step-free constraints. | The negotiation uses fictional theatre policies and service slots. Live operator negotiation remains untested. |

## A short judge walkthrough

1. Start with **Try a door closing early**. Approve both sources. At the venue, confirm the 18:45 cutoff. Return and recheck. Inspect the request for an arrival by 18:39 and the earlier 18:30 offer.
2. Ask “Would 4 minutes to spare work?” in the hosted result panel. Compare the answer with the slider. The west route reaches the room at 18:56. Neither action changes the trip.
3. Select **Check access** and check Uptown to Griffin Sidewalk Studio. Compare the elevator ID with the transit record and the entrance with the venue record. Ask about the crossing. Explain why the project cannot certify a continuous route.

## Hosted inference evidence

The planner uses [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) through its server binding with the free daily allocation. The application limits questions to 180 characters and configures ten requests per minute per client IP at the edge. The model receives the typed question and classification instructions. The browser resolves an allowlisted label against local evidence. The model has no authority to edit, reserve, or assert an unverified path.

Live run of [six fixed prompts](../tests/hosted.mjs) on the public Worker using `@cf/meta/llama-3.1-8b-instruct-fp8-fast` at temperature zero. All six returned HTTP 200 with the expected label. The [production log](checks/hosted.txt) includes each response time. The cases covered entrance, elevator, buffer, uncertainty, summary and an unsupported taxi booking. This small smoke test does not estimate general language accuracy.

Chrome independently checked the question-only request, the Broadway entrance response and the practice buffer calculation with no extra peer reads. Run `npm run cloud`, then `node tests/hosted.mjs` and `node tests/impact.mjs` to reproduce. These use the deployed AI allocation.

## Evidence limits and handoff

The [expanded benchmark](checks/coverage.txt) covers twelve direction and destination combinations. The [conversation test](checks/conversation.txt) checks context, consent and unavailable data. The [participant study](https://doorchain-planner.doorchain-1912.workers.dev/study.html) is ready for voluntary trials. Report human outcomes only after consented observations. The screenshots and project description are in the [README](../README.md). Include links to the reusable SDK and study tools in the project description. Check Devpost’s conditional Otari disclosures if claiming usage. Verify participant eligibility, data reuse permissions and third-party attribution separately. No award, compliance certification or submission is implied by this audit.
