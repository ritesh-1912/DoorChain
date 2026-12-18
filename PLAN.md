# Doorchain release plan

[Open the planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Walkthrough](docs/JUDGE_GUIDE.md) · [Release evidence](docs/VERIFICATION.md)

Doorchain helps a visitor check the connection from a platform to a venue entrance. The original December 16 feasibility study covered Lincoln Center. The pilot now covers four stations, six destinations and both train directions. A separate fictional theatre makes the negotiation repeatable without changing a real venue’s policy.

## What shipped

| Capability | How to check it |
| --- | --- |
| Three independent web origins and browser consent | [Architecture and trust boundaries](docs/ARCHITECTURE.md) |
| English trip input, platform comparison and source evidence | [Product requirements](docs/PRD.md) and [interface](docs/DESIGN.md) |
| Earlier arrival offer, fresh venue confirmation and interrupted edit recovery | [Acceptance cases](docs/ACCEPTANCE.md) |
| Curb-aware routing and city disruptions | [Data coverage and attribution](data/README.md) |
| Cross-browser reports and GPS turn cues | [Community rules](docs/COMMUNITY.md) and [navigation limits](docs/NAVIGATION.md) |
| A reusable timing evaluator | [Run the two-buffer example](sdk/README.md) |

## Release and maintenance

1. Verify a clean build, the consent bridge, published files and Stage 1 checks for each origin. [Verification instructions](docs/VERIFICATION.md) include the limits of scripted checks.
2. Recheck all twelve direction and destination combinations after changes to the catalog or street graph. Investigate changed source records before changing expected results.
3. Keep all three sites accessible through judging. Monitor deployment health and hosted inference availability. Use the key-free practice flow if live records are unavailable.
4. Keep the [project story](docs/PROJECT_STORY.md), [judging review](docs/FINAL_AUDIT.md) and public screenshots consistent with the deployed build. Keep account details and event form answers private.

Field verification of the final approach, independent assistive technology testing and provider time semantics remain open. Software tests cannot establish physical access or real-world travel outcomes.

[Initial feasibility study](docs/FEASIBILITY.md) · [Earlier project research](RESEARCH.md)
