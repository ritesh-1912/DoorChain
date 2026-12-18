# Data feasibility • 16 December 2026

Historical source investigation. The [current coverage table](../README.md#nyc-coverage) and [data notes](../data/README.md) supersede the initial pilot scope.

**Proceed with a bounded pilot.** Doorchain can find a specific conflict between a platform and an entrance. It cannot certify the entire journey from these sources. The pilot identifies a listed entrance. Street geometry ends at a mapped approach, leaving an unverified gap. Indoor timing and alternate departures belong to the separate fictional exercise.

## What was tested

Read-only HTTPS requests from the development machine without API keys. These observations are a dated sample. The counts below are reproducibility checks, never constants for the product.

| Source | Observed result | Decision |
| --- | --- | --- |
| [NY State station lookup](https://data.ny.gov/resource/39hk-dx4f.json?gtfs_stop_id=124) | HTTP 200. 66 St–Lincoln Center, line 1, GTFS 124, station and complex 314, both ADA direction flags set. Stop 125 is a different station. | Require station ID, line and travel direction. |
| [MTA equipment](https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fnyct_ene_equipments.json) | HTTP 200 at 14:45:42 UTC. 707 distinct equipment IDs, 430 elevators and 277 escalators. Two elevators mapped to stop 124. | Join equipmentno to outage equipment. An active asset is not proof of current operation. |
| [Combined outage feed](https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fnyct_ene.json) | HTTP 200 at 14:45:41 UTC. 163 rows, all matched inventory. 137 marked upcoming and 26 marked N. Second read at 14:46:15 returned identical bytes. | Separate planned work from current reports. No generation timestamp was evident. HTTP date measures response time only. |
| [Upcoming feed](https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fnyct_ene_upcoming.json) | HTTP 200 at 14:45:44 UTC. All 137 rows matched the upcoming subset of the combined response. | Use as a cross-check. Never count the same outage twice. |
| [NYC DOT pedestrian ramps](https://data.cityofnewyork.us/resource/ufzp-rrqu.json?%24where=within_circle%28the_geom%2C40.77344%2C-73.982209%2C200%29) | 80 point records within 200 m of the station centroid. All 80 geocyclora dates were in 2018. Eleven records mention Broadway and W 66 St in either order. | Historic observations only. Neither curb pairs, crosswalks, grade continuity nor present obstructions are established. |
| [David Geffen Hall access guide](https://www.lincolncenter.org/venue/david-geffen-hall/info/accessibility-david-geffen-hall) | Page retrieved and parsed. The lobby is accessed from Josie Robertson Plaza. Griffin Sidewalk Studio uses Broadway on the south side of 65th St. | Curate two factual entrance references with review dates. Ask which space the visitor needs. No authoritative per-event cutoff, current door status, indoor journey time or seat connection established. |

## A real test case that changes the answer

The sample linked EL237 to the uptown platform on the east side of Broadway and EL238 to the downtown platform on the west. Both serve the stretch between 65th and 66th. The source lists maintenance for EL237 from Jan 6, 2027 at 10 PM to an estimated Jan 7 at 6 AM, and EL238 from Jan 11 at 10 PM to an estimated Jan 12 at 6 AM. Times are interpreted as New York local time for this analysis. Confirm that assumption against feed documentation or an official listing before enabling time comparisons. The raw fields lack UTC offsets.

At 10:30 PM on Jan 6 the sampled schedule flags a conflict for an uptown arrival. Changing direction removes that particular match. The downtown route still has unknowns. Never suggest simply using the opposite platform. This is a data test, not an assertion that a show occurs or a door is open. Refresh before use. After the dates pass, use an explicitly dated example or select a current report.

## Integration constraints

- [MTA terms](https://www.mta.info/developers/terms-and-conditions) require hosting downloaded data on a non-MTA server. The observed wildcard CORS header does not change this. Store intact source responses, serve only needed unmodified records from our host and keep derived conclusions separate. The observed content type was a literal header placeholder. Validate JSON bytes and schema before publishing a snapshot.
- Always show “Obtained from MTA and stored by Doorchain. Information may be delayed, incomplete or inaccurate.” Show fetch time, including when lag exceeds one minute or source time is unknown. No affiliation, accuracy or timeliness claims. [Licensing program](https://www.mta.info/doing-business-with-us/licensing-program) reviewed. Omit logos, route artwork, maps and branded assets. Confirm permissions for final uses before public distribution. Link to venue guidance, use only necessary facts and original wording. No page republication.
- Recheck the [city dataset](https://data.cityofnewyork.us/Transportation/Pedestrian-Ramp-Locations/ufzp-rrqu) and [station dataset](https://data.ny.gov/Transportation/MTA-Subway-Stations/39hk-dx4f) terms before reuse. The pilot can omit curb data entirely. No dependency on a venue API or venue endorsement.
- Reproduce by fetching the linked feeds server-side, grouping by isupcomingoutage and comparing sorted upcoming rows, then joining inventory by asset ID. Filter inventory by exact stop token 124. Run the linked radius query and group by survey year. Combined feed SHA-256 for the two reads was e03b10872261bae965061d96eba34847b62b28615d2ea474c235ce12d4c8918d. No raw feed is bundled.

## Decision gates

Data availability passed for a dated station and venue comparison. At the time of this investigation, peer transport had not been verified. [Later production checks](VERIFICATION.md) exercised all three sites. Exact outage timing, continuous physical access and user benefit remain unproven. If a feed is unavailable, retain source links and give the specific missing fact. If redistribution clearance remains unresolved, disable the affected data integration and keep the independently authored exercise available. Never silently substitute fictional evidence.
