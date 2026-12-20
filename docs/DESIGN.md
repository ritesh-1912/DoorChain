# Doorchain interface

[Planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Keyboard walkthrough](../tests/keyboard.mjs) · [Acceptance cases](ACCEPTANCE.md)

The interface separates a real New York evidence check from a fictional theatre negotiation. The visitor controls the trip, each partner lookup and any change to a saved summary.

## From request to decision

| Screen | What the visitor can do | Evidence |
| --- | --- | --- |
| Start | Describe a destination and time, fill the form, or choose a shortcut. Clarify missing direction or compare both platforms. | [Planner](screens/planner.png) · [Dark theme](screens/dark.png) |
| Review | Inspect each site and its requested fields. Skip a site or cancel without starting a lookup. The form retains the selections. | [Consent checks](checks/quick.txt) |
| Checking | Watch each partner respond. Stop a pending check. Review completed events without extra partner requests. | [Exchange](screens/exchange.png) |
| NYC result | Read the elevator and entrance records, inspect unknowns and copy a question for staff. Change direction without repeating an approved comparison. | [Comparison](screens/platforms.png) |
| Street route | Check crossings, apply a curb requirement or privately avoid a segment. A disconnected path has no route line. | [Street map](screens/street.png) · [Detour](screens/detour.png) |
| Community | Review the selected section before sharing. Dismissal cancels the report. The public board and the private avoid action are separate. | [Isolated rehearsal](screens/community.png) |
| GPS | Start a foreground watch, read current and next cues, and stop. Ambiguous locations pause guidance. The last cue describes the mapped approach. | [Simulated position](screens/navigation.png) |
| Practice | Open the venue editor, confirm an edit and recheck. Compare the offer with the original buffer before applying it. | [Offer](screens/offer.png) |
| Saved | Review the exact text before saving locally. A changed result flags the earlier copy. Replace or delete it only after confirmation. | [Recovery checks](checks/release.txt) |

## Reading the result

The verdict and replay share the first row on wide screens. On phones the verdict and actions come first. The route links move keyboard focus to the map, connections, evidence or hosted questions. As a separate option, **Agent Chat** opens a setup panel for a visitor’s own model.

![Beacon result with an unconfirmed connection and a two-read exchange](screens/decision.png)

## Presentation and accessibility

The [stylesheet](../src/style.css) defines system light and dark themes with per-origin overrides. A north-up diagram accompanies text descriptions of each crossing and any remaining endpoint gap. Live status regions announce changed checks and turn cues. Color alone cannot communicate an exclusion.

The [layout test](../tests/layout.mjs) checks the center of visible controls in Chrome at nine widths from 320 to 1360 CSS pixels in both themes. This can catch covered buttons even when the page fits the viewport. The release checks include reduced-motion keyboard interaction at 320 CSS pixels, mobile and desktop layouts, and selected axe rules. These checks do not establish WCAG compliance. Independent screen reader and zoom evaluation remain open.

The original [design board](DOORCHAIN.svg) and [preview](DOORCHAIN.png) document the first Lincoln Center concept. Use the screenshots above for the implemented flows.
