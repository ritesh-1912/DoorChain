# Community reports

The public planner accepts confirmed first-hand observations. The local Node server supports writes only in isolated rehearsal rooms. Use [the production checks](VERIFICATION.md#community-reporting) to inspect results without making a report.

After approving both agents, open a crossing or path segment under the street route. Check the mapped location. **Avoid** affects only your trip. Share a blockage only if you can see it yourself. Review the confirmation before sharing. Cancel leaves the board unchanged.

Under **Community reports**, use the map link to check the section, then report what you see. You can withdraw your own observation from the same browser while its identifier is available. Never enter a work zone to verify a report.

## When the route changes

- One blockage raises a warning. A second active blockage from another browser and network group excludes the mapped section for trips arriving during the overlap. Each observation lasts 90 minutes. Repeating the same observation cannot extend it.
- The planner recomputes the path locally. The curb filter, city exclusions and private choices still apply. If the graph disconnects, the planner withholds the line. Later updates can restore it without new agent requests.
- Two clear observations newer than the last blockage remove the incident. A single conflicting observation from a third source remains visible alongside the blockage. Changing or withdrawing a prior vote or letting it expire can also drop the count below two.
- A report covers a mapped way or crossing. The obstruction could affect only part of it. Corroboration cannot prove physical conditions, establish independent people or guarantee accessibility. Shared Wi-Fi may suppress legitimate reports. Someone with multiple networks and browsers could spoof agreement. Follow local signs and staff instructions.

## Data and delivery

The [planner Worker](../cloud/planner.js) serves one shared board over a read-only WebSocket and GET at `/api/community`. The open planner retries disconnected sockets after 15 seconds and polls every 10 seconds during fallback. It also refreshes on return to the tab. Browser suspension, connection failures or an incorrect device clock can delay changes.

A confirmed POST includes a mapped section ID, action and random browser ID. It carries no trip, destination, GPS reading, photo or free text. The section and time may suggest someone's whereabouts. The network provider sees the connection address. The board stores salted hashes of the browser ID and IPv4 address or IPv6 /64 alongside the vote, section and server time. The public response includes only section IDs, counts and timing. Expired votes stop counting at read time and a storage alarm prunes them.

The Worker checks origin, content type, size and schema, and rate limits writes by network group. The [vote rules](../server/community.ts) allow eight active observations per network and 200 per board. One browser or network group gets a single vote per section. The browser keeps a random ID locally for reuse across reloads for 90 minutes after use, with an in-memory fallback for an open tab.

## Reproduce without posting a false public warning

With dependencies and Chrome installed, run the following from the project root.

```sh
npm run cloud
DOORCHAIN_CLOUD=1 node tests/community.mjs
```

The [browser test](../tests/community.mjs) creates a random rehearsal room in a separate Durable Object on the production planner. The browser test blocks writes outside the selected room. Only in rehearsal does the server substitute distinct browser tokens for network groups. The real-time transport, vote logic, planner and partner sites run live. The [unit tests](../tests/community.test.ts) cover network grouping and duplicate handling. This rehearsal does not measure independent reports from different physical networks.

[Production evidence](VERIFICATION.md#community-reporting) · [Mobile rehearsal](screens/community.png)
