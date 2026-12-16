# Doorchain • approved concept, design baseline v1

[Data feasibility](docs/FEASIBILITY.md) · [PRD](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [UI design](docs/DESIGN.md) · [Design board](docs/DOORCHAIN.svg) · [24 acceptance tests](docs/ACCEPTANCE.md) · [Research](RESEARCH.md)

**Decision on 16 December 2026** — proceed with the scoped NYC access check and a separately labeled rehearsal of a complete journey. The local implementation and three browser checks passed on Dec 17. See [verification results](docs/VERIFICATION.md). Public hosting, user studies, public checks and submission remain pending.

## Delivery sequence

| Target | Exit condition |
| --- | --- |
| Dec 17 | Prove consented source-ID round trip between separate origins, verify provider time interpretation and usage permissions. If time remains ambiguous, show listed times only. |
| Dec 18 | Three public sites pass initial full checks, real model makes a grounded read. |
| Dec 19 | Route evaluator, source storage and independent expected-answer fixtures work. |
| Dec 20 | Venue change, recheck, alternative offer and approved save work in isolated sessions. |
| Dec 21 | NYC evidence view, mobile, keyboard and screen-reader flows complete. |
| Dec 22 | Run user comparisons and second venue integration. Resolve failures. |
| Dec 23 | Release candidate if the gates below pass. Remaining contest time is for verification and fixes. |

## Compliance and evidence

[Official rules](https://cognizant-agenticweb.devpost.com/rules) govern. [Organizer guidance](https://cognizant-agenticweb.devpost.com/updates) · [Resources](https://cognizant-agenticweb.devpost.com/resources) · [Contest-start spec 0.2](https://github.com/cognizant-ai-labs/agentic-web/blob/e4a8727d5c6807233b8976f28494bbdac7bc1c6e/docs/worldwide_agentic_web_mvp_spec.md) · [Current checker](https://github.com/cognizant-ai-labs/agentic-web/blob/main/conformance/README.md)

- [ ] Verify entrant eligibility, team representative if applicable, registration, prize category, original work, rights and permitted third-party use. Maintain attribution and license inventory. Publish original source and library with compatible licenses. Do not imply provider affiliation.
- [ ] Public HTTPS planner URL and testable peer sites, standard web technologies, public JSON network, browser runtime and interactive interface with genuine site actions. Match all product claims to tested behavior.
- [ ] Run node conformance/check_site.mjs https://YOUR-SITE/ from the official checkout on all three URLs with Node 22+ and Chromium. Save results, timestamp, revision and warnings. Require full browser and file checks. No files-only sign-off.
- [ ] Verify S1–S2 address and HTTPS, M1–M5 manifest, CORS, networks, router and peer policy, L1 discovery links, N1–N12 network retrieval, schema, front agent, instructions, tool references, partners, grounded actions, private fields and bundle rules, F1 secrets and R1 runtime diagnostics.
- [ ] Verify P1–P6 browser execution, real provider response, successful local tool action, refusal before writes, peer consent and credential isolation. Run a real-key check separately if skipped. Review checker updates and test another current browser before release.
- [ ] Complete all 24 tests, keyboard and assistive technology review. Keep site free to access and test without a project paywall or account through Jan 19, 2027 at 06:30 IST. Support visitor model choice and credentials per organizer guidance.
- [ ] Prepare accurate English description, public URL, screenshots, testing instructions and community package link. For Otari use, include account email and feedback in the appropriate form fields only. Reconcile the full official form and entrant-managed materials before submitting by Jan 11, 2027 at 21:30 IST.

## Equal-weight judging evidence

Technical implementation comes first in a tie. Show the actual cross-origin call and the changed venue revision. For design, demonstrate keyboard completion and readable failure states. For impact, report measured comparison results and an independently reusable package. For originality, demonstrate why two independently maintained sources can each look acceptable while their connection fails.
