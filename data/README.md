# Street routing data · 17 December 2026

[streets.json](streets.json) is a derived database © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The repository software license does not replace this data license. Other sources include [MTA entrance locations, 2024](https://data.ny.gov/Transportation/i9wp-a4ja) and [NYC DOT pedestrian ramp surveys](https://data.cityofnewyork.us/Transportation/ufzp-rrqu). These are independent calculations. No agency endorsement or current inspection is implied.

## Rebuild

Save the public exports below in one folder. With Python 3.9, shapely 2.0.7 and networkx 3.2.1, run `python3 scripts/streets.py /path/to/folder` from the project root. Recheck the anchors and routes after any source change. Live exports can change. No third-party routing service receives trip information.

- Save [MTA](https://data.ny.gov/resource/i9wp-a4ja.json?%24limit=5000) as `exits.json`.
- Save each map from `https://api.openstreetmap.org/api/0.6/map.json?bbox=BOX` as `ID.json`. The graph contains local pedestrian alternatives within 180 m extra network distance. It excludes stairs, road traffic lanes, mapped raised curbs, restricted paths and explicit wheelchair exclusions. Only graph junctions create connections.
- Save each survey from `https://data.cityofnewyork.us/resource/ufzp-rrqu.json?$where=within_circle(the_geom,CIRCLE)&$limit=2000` as `IDr.json`. Each crossing end retains its OSM curb tag and the nearest DOT ramp ID, year and offset within five metres, if any. The 2018–19 survey points can represent another corner or ramp. Proximity never establishes a passable curb.

| ID | BOX | CIRCLE | Reviewed anchors |
| --- | --- | --- | --- |
| 124 | -73.985,40.769,-73.979,40.775 | 40.7726,-73.982,400 | East and west street elevators. Geffen Hall footprint 265354527, northeast studio corner and plaza-side entrance node 3369597132. |
| 123 | -73.985,40.776,-73.978,40.782 | 40.779,-73.9815,450 | North end of the shared station house between 72nd and 73rd. Beacon frontage from POI 368052754. |
| 120 | -73.976,40.791,-73.969,40.796 | 40.7939,-73.9725,300 | South end of shared station house at 95th. Sharp and Thalia frontage approximated from POIs 368043902 and 12126165483. |
| 634 | -73.996,40.738,-73.984,40.746 | 40.742,-73.990,650 | Northeast and northwest street elevators. Poster House 23rd Street frontage from way 705811842. |

Coordinates use latitude then longitude. Negative node IDs are projections onto mapped paths. The compiler rejects gaps above 12 m. Endpoint gaps and the inside of a station house or building are excluded from distances. Frontage anchors are estimates, not surveyed threshold positions. Wheelchair tags, inclines, widths, surfaces and curb data can be missing or outdated. Verify the crossing, street conditions, elevator service and door hours before travel.
