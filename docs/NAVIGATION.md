# GPS guidance

The elevator and entrance are checked when you approve the trip. City notices and community reports refresh separately. Use **Recheck** to refresh elevator evidence before leaving.

[Open the planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Mobile example](screens/navigation.png) · [Production evidence](VERIFICATION.md#gps-guidance)

Choose a supported trip for **today in New York**, approve the elevator and entrance checks and find **Street route**. Outdoors near the mapped route, select **Start GPS guidance** and allow location access. The station overview remains available below the guidance panel. **Stop navigation** ends location updates. Hiding the page stops guidance too. Start again when ready.

## Reading the route

- The north-up diagram redraws the remaining path from A, the estimated position on the map, to B, the venue approach. GPS accuracy and distance to the matched path are separate estimates. The diagram omits the gap from the measured position to A.
- The first instruction gives an absolute compass direction. Left and right in upcoming steps are relative to the preceding mapped segment. Doorchain does not measure which way you face. Open **Remaining steps** for the full sequence. Changes to the current and next cues use a polite screen-reader status region.
- Check the named crossing, curb evidence, signals, obstructions and traffic in person. Doorchain has no live signal phase or traffic sensing. The curb filter stays in effect when rerouting. Slopes, width, surface, temporary barriers and the exact door connection may be unknown.
- The final cue means **near the mapped approach**. The planner shows the venue’s entrance instructions and approximate remaining map gap. GPS cannot establish that you have reached the door or that the way is passable.

## Matching and rerouting

The [matcher](../src/navigation.ts) projects each fix onto the local pedestrian graph. It pauses on a fix older than 20 seconds, reported accuracy worse than 12 m, or a nearest edge farther than the smaller of 9 m and accuracy plus 3 m. Competing projections within the accuracy radius more than 6 m apart also pause guidance. These are prototype thresholds. Building reflections, wrong-side matches and drift remain possible.

The [router](../src/street.ts) can split an edge at the projected point without modifying the stored graph. It recomputes the remaining path as the position, curb filter, private exclusions, city feed or community observations change. Guidance uses currently corroborated reports even when their expiry precedes a planned arrival. The station overview uses the planned arrival window. A disconnected route pauses guidance. Near-endpoint messaging requires at most 5 m of route left, no remaining crossings, a reported accuracy of 5 m or better and an offset of at most 4 m.

The [browser component](../src/Navigation.tsx) uses an opt-in [location watch](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition). Doorchain holds the latest fix in component memory. Coordinates are excluded from partner reads, AI prompts, summaries and community posts. The browser and operating system manage the underlying location service. Community reports remain a separate explicit action and identify a mapped section.

## Reproducing the checks

With dependencies and Chrome installed, run from the repository root.

```sh
npm run check
npm test
npm run cloud
DOORCHAIN_CLOUD=1 node tests/navigation.mjs
DOORCHAIN_CLOUD=1 GPS_TEST=1 node tests/community.mjs
```

The [navigation test](../tests/navigation.mjs) uses Chrome location emulation. The [combined test](../tests/community.mjs) refreshes one stationary simulated position every five seconds and writes only to a separate rehearsal room. The tests assume a same-day Beacon trip with a usable elevator and an unobstructed baseline. Real records and the New York date can change those conditions. Neither test constitutes a field walk or a physical accessibility audit.
