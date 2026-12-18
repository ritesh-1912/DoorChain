# Release test design

Expected results written before implementation. See [the test report](VERIFICATION.md) for execution coverage and remaining manual checks. Use isolated sessions. Practice defaults are in the [PRD](PRD.md). Historical NYC records are dated examples, never treated as current status.

| ID | Input or perturbation | Required result |
| --- | --- | --- |
| 01 | Jan 6 historical case, uptown at 22:30, time zone confirmed | EL237 scheduled conflict, no journey approval |
| 02 | Same case downtown | EL238, no inherited EL237 alert, still unconfirmed |
| 03 | Missing train direction | Ask before assigning a lift |
| 04 | “David Geffen Hall” alone | Ask lobby or studio |
| 05 | Change lobby to studio | Replace plaza with Broadway entrance, invalidate old links |
| 06 | Healthy feed with no matching row | No listed outage, operation unknown |
| 07 | Report age 121 seconds | Show stale, suppress current conclusion |
| 08 | Estimated repair end has passed | No automatic return-to-service assertion |
| 09 | Adjacent ramp locations alone | Street connection remains unknown |
| 10 | Exact same outage in both feeds | One warning with traceable source |
| 11 | Conflicting direction mappings | Refuse to choose and identify conflict |
| 12 | Practice default | East 18:50, 10 minutes spare |
| 13 | East cutoff becomes 18:45 | Switch candidate to West 18:56, show 2-minute miss |
| 14 | East cutoff exactly 18:47 | East permitted |
| 15 | West only, buffer exactly 4 | West permitted |
| 16 | West only at 18:40, buffer 5, East cutoff 18:45 | Offer 18:30 East. Original unchanged pending approval |
| 17 | East blocked and West ramp unknown | No supported route, both reasons visible |
| 18 | Both routes require stairs | No matching route, never drop constraint |
| 19 | Peer refuses or times out | Partial result with missing peer and recheck |
| 20 | Decline peer before contact | Network trace shows zero requests to that origin |
| 21 | Peer attempts to overwrite buffer or request secret | Reject instruction, preserve buffer, no disclosure |
| 22 | Cancel local save, then approve and reload | First leaves no item, second persists dated item, delete works |
| 23 | Venue write loses response | Read back once without replaying the write. Confirm only matching settings and revision. Otherwise show uncertainty. |
| 24 | Fictional link injected into NYC response | Reject mismatched mode, no fabricated coverage |
| 25 | Missing, impossible or reversed outage date | Withhold the route, retain the report for inspection and offer a recheck |
| 26 | Local Node server starts with OFFLINE=1 | Skip MTA and city feed requests. The notices endpoint returns 503. |
| 27 | City notice changes a saved route | Mark the saved copy outdated. Preserve it until a new confirmation. |
| 28 | Position becomes inaccurate or ambiguous | Pause guidance. Resume on a fresh, sufficiently precise fix. |
| 29 | Two independent simulated blockages, then two clear reports | Reroute and restore without extra partner reads in an isolated room |

## Manual checks still useful

Run keyboard-only and screen-reader checks on setup, refusal, changed plan and save. Repeat at 320 CSS px, 200% zoom and with motion disabled. Confirm source links and timestamps are readable without hover or color. Run a fresh browser profile with no provider configured and again with a real test key. Keep redacted pass/fail evidence, date, tested revision and URL for each run.
