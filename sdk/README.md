# Doorchain connection evaluator

[Try the planner](https://doorchain-planner.doorchain-1912.workers.dev/) · [Demo walkthrough](../docs/JUDGE_GUIDE.md) · [Source](index.ts) · [Example packs](venues.ts) · [Evaluator checks](../tests/evidence.test.ts) · [Planner integration](../src/recovery.ts)

Can someone reach a room before a deadline if the accessible entrance closes early? This small TypeScript library tests a chain of timed, step-free connections. Reuse it in a venue guide, journey planner or accessibility prototype. It runs locally with Zod 4 and works without a model or network connection after installation.

## Try the one-minute difference

From the repository root, install the locked dependencies with `npm ci`. Run the following in a terminal with Node 24.

```sh
node --experimental-strip-types --input-type=module <<'JS'
import { evaluate, minutes, clock } from './sdk/index.ts'
import { juniper } from './sdk/venues.ts'

const theatre = juniper(2, minutes('18:45'))
for (const buffer of [5, 4]) {
  const result = evaluate(theatre, minutes('18:40'), minutes('19:00'), buffer)
  console.log(buffer, result.state, result.best ? clock(result.best.arrival) : 'No match')
  for (const path of result.paths) {
    console.log(path.steps[0].edge.id, path.state, path.reasons.join(', '))
  }
}
JS
```

The east entrance closes at 18:45. The visitor reaches it at 18:47. The west route reaches the room at 18:56. With five minutes to spare neither route works. With four, West qualifies. Change the first line defining the theatre to `const theatre = juniper(2, minutes('18:45'), false)` to remove ramp confirmation. The four-minute result becomes unknown.

## Adapt it to another venue

Start with the two-link museum example in [venues.ts](venues.ts). Supply a practice pack with a unique ID, revision, destination node and directed links starting at `platform`. Each link has a unique ID, endpoints, duration in minutes, step-free status and optional last entry time. Times are same-day integer minutes in one time zone. Reaching the end of a link exactly at its cutoff is permitted.

[The evaluator](index.ts) returns all paths, their reasons and the earliest supported option. Equal arrivals use the first link ID for ordering. A missing duration or unknown step-free status prevents approval. Input validation rejects conflicting IDs and excessive branching. These are scenario calculations. A result cannot establish actual street or building access.

This library is a Doorchain extension, separate from the Open Agentic Web specification. Reuse under [Apache 2.0](../LICENSE).
