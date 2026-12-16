# Doorchain interface • design handoff v1

[Full-size board](DOORCHAIN.svg) · [Preview](DOORCHAIN.png)

The left frame shows an NYC evidence check from the December sample. The right frame shows the independent practice experience. Both layouts support both modes. The board is static.

## Screen flow

| Screen | Content order | Primary action and behavior |
| --- | --- | --- |
| Start | “Which entrance do you need?” NYC check selected, practice clearly separate. Station, direction, destination, date and local time. Plain text request with model settings alongside. | “Check my trip” reviews parsed fields, highlights missing answers and opens permission review. |
| Model settings | Current provider, permitted router address, model, masked key, storage choice, clear profile, connection status. | Test only on request. Give an actionable error and keep manual controls available. |
| Permission review | One row per origin, purpose, exact fields, allow or skip. Explain partial results. | “Check selected sources” contacts only approved sites. Cancel returns focus to the initiating control. |
| Checking | Platform and venue rows resolve independently. Keep trip editable. | “Stop checking” preserves received facts. Ignore stale responses after editing. |
| NYC result | Trip summary, main conflict or unknown, ordered connections, editable question, sources and fetch time, lag disclosure. | “Copy question” confirms locally. “Edit trip” preserves previous selections. No route approval button. |
| Evidence | Separate agency listings, venue facts and computed conclusions. Include observed versus fetched dates, source links, affected direction and missing details. | “Recheck” preserves constraints and announces exactly what changed. |
| Practice | Persistent practice label, target and buffer, link to fictional venue editor, before/after decision. | “Use earlier arrival” applies only the proposed time. “Keep original time” retains the failed constraint and explains it. |
| Venue editor | Fictional venue, last entry, ramp evidence, session expiry and revision. Separate origin. | Preview old and new values, confirm, verify revision and return to planner for recheck. |
| Save | Destination, scenario label, assumptions, timestamp and local storage preview. | Confirm, cancel or delete. Expired plans prompt a recheck. No booked or reserved state. |

## Visual and interaction rules

Use the double arch mark and restrained transit signage. Warm canvas #F8F9F5, ink #112F32, primary #006C60, uncertainty #864000 on #FFEACB, confirmed conflict #8B2535 on #FFE8ED. Georgia headings and system sans body. Default 18 px body, 16 px minimum supporting copy, 1.5 line height. Reserve amber for uncertainty or a constraint under review. Always include text and a symbol.

At 960 px and above, use a centered 1120 px maximum content width, summary across both columns, ordered connections left and actions right. From 320 to 959 px, stack summary, urgent action, connections and sources. Keep controls at least 48 px tall. No map required. Maintain the distinction between observed equipment status and the computed decision in both layouts.

Target WCAG 2.2 AA. Include skip navigation, native labeled fields, fieldset legends, an ordered list of connections, visible high-contrast focus, keyboard-operable dialogs, reduced motion, zoom reflow and polite status announcements. Move focus to the result heading on explicit submit only. Announce a single change summary on refresh. Test VoiceOver with Safari and keyboard navigation in Chromium. Never infer approval from dismissal or a timeout.
