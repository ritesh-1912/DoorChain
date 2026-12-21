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

The verdict and replay share the first row on wide screens. On phones the verdict and actions come first. The route links move keyboard focus to the map, connections, evidence or hosted questions. As a separate option, **Agent Chat** opens a question field with an example on each public site. Selecting the example fills the field. Only Send starts inference.

![Beacon result with an unconfirmed connection and a two-read exchange](screens/decision.png)

## Presentation and accessibility

The [stylesheet](../src/style.css) uses one system font family and shared sizes for titles, section headings, form labels, body text and supporting details. Both themes use the same dimensions. Header, page and footer share a width limit. At 960 CSS pixels and below, the two trip forms stack with matching insets. On wider screens the primary actions align across both forms.

[Date labels](../src/display.ts) preserve the New York calendar day the visitor chose. Check timestamps include the New York time zone, even when the visitor is elsewhere. Source outage windows retain the original MTA wording.

Doorchain follows the system light or dark preference unless a visitor overrides it on that site. A north-up diagram accompanies text descriptions of each crossing and any remaining endpoint gap. Live status regions announce changed checks and turn cues. Color alone cannot communicate an exclusion.

The [layout test](../tests/layout.mjs) checks the center of visible controls in Chrome at eleven widths from 320 to 1360 CSS pixels in both themes. It also measures page edges, control heights and the alignment of paired headings, panels and actions with a one-pixel tolerance. The release checks include reduced-motion keyboard interaction at 320 CSS pixels, mobile and desktop layouts, and selected axe rules. These checks do not establish WCAG compliance. Independent screen reader and zoom evaluation remain open.

The original [design board](DOORCHAIN.svg) and [preview](DOORCHAIN.png) document the first Lincoln Center concept. Use the screenshots above for the implemented flows.
