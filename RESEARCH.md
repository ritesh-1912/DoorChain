# What previous winners teach us

This is the historical idea comparison. See the [release plan](PLAN.md) for what shipped and the [verification report](docs/VERIFICATION.md) for measured results.

Research date December 16, 2026. These are comparable contests, with different panels. The results and project descriptions below come from organizers. The design lessons are our interpretation, not private judging feedback.

| Confirmed result | What the team accomplished | Lesson for our entry |
| --- | --- | --- |
| [SalesShortcut — Google Cloud ADK grand prize, 2025](https://cloud.google.com/blog/products/ai-machine-learning/adk-hackathon-results-winners-and-highlights) | Agents took a salesperson from finding leads through research and proposals to outreach. Google reported 477 projects. | Finish the job. Give the visitor a usable itinerary and a precise question for the venue if an unresolved fact blocks it. |
| [VendorGuard — Microsoft Agent Academy, Operative first place, 2026](https://devblogs.microsoft.com/powerplatform/agent-academy-hackathon-winners/) | Microsoft identified this as the highest-scoring entry overall. Four specialists applied 15 rules to contracts, with an editable rulebook and clause-level findings. | Make the decision inspectable. Change a door policy at the venue and show exactly which connection breaks, without changing the planner. |
| [Mochi — Chrome Built-in AI Challenge, best real-world extension, announced 2025](https://developer.chrome.com/blog/ai-challenge-winners) | Adapted difficult pages for people with reading disabilities, ADHD and dyslexia. Chrome highlighted practical value and usability for this category. | Put accessibility in the interaction itself. A keyboard user should be able to understand the changed route without interpreting a map. |
| [The Crooked Tankard — same challenge, most innovative web app](https://developer.chrome.com/blog/ai-challenge-winners) | Combined game rules with AI-generated narrative and decisions. | Use the model for ambiguity and delegation. Let tested code determine whether times, places and constraints fit. |

## The contest-specific advantage

[Organizers’ Nov 24 Q&A](https://cognizant-agenticweb.devpost.com/updates) emphasizes usefulness, visitor choice of model and a clear description. [Rules](https://cognizant-agenticweb.devpost.com/rules) put technical implementation first in a tie. Aim to show a change on an independent site causing a useful new decision in the visitor's browser. Publish the mechanism so another team can reuse it.

## Candidates considered

| Idea | Difficult part and decisive test | Reason to select or defer |
| --- | --- | --- |
| **Doorchain** | A venue changes its entrance policy. Can a visitor still reach their specific room on time from a working step-free exit? | Lead. Two independent authorities, an easily understood surprise and a measurable wrong answer. Street evidence is the main risk. |
| **Encore Exchange** | Two performing groups lose a shared rehearsal space. Venue, equipment rental and troupe agents negotiate a swap without exposing calendars. Revoke one offer before acceptance. | Strong fallback if reliable access data is out of reach. Realistic multi-party commitments require expiring holds and conflict handling. |
| **Offcut** | A community workshop needs specific panels. Reuse depots offer scrap sheets. A cutting solver proves fit after blade-width loss, then recomputes when a sheet disappears. | Excellent visual proof. Harder to show why agent negotiation beats a shared stock database unless depots have different cutting and collection policies. |
| **Second Shelf** | Several libraries combine partial class sets of a matching edition within pickup limits. | Feasible, but a standard federated catalog could handle much of the proposed experience. |
| **Agent contract tester** | A developer changes a peer site's action schema. Dependent sites identify broken tasks before release. | Useful developer tool. Needs a clear distinction from the existing conformance checker and a compelling end-user story. |

## Existing solutions and a falsifiable claim

[StepFree NYC](https://apps.apple.com/us/app/stepfree-nyc/id6758830177) already advertises transit routing, outage updates and curb information. [MTA](https://api.mta.info/) publishes equipment feeds. [David Geffen Hall](https://era.lincolncenter.org/venue/david-geffen-hall/info/accessibility-david-geffen-hall) documents distinct entrances for the lobby and a studio. That distinction motivates the project. No partnership, live venue policy integration or exclusive invention is claimed.

Hypothesis — visitors miss mismatches between station exits, campus paths, entrance hours and room access when checking separate pages. Ask three people who plan step-free trips to describe their last difficult transfer, what they checked and what made them distrust an answer. Do this before showing the concept. If the main gap is instead missing street information, prioritize reporting the precise missing link over generating alternatives.
