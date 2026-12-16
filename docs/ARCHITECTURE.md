# Architecture decision • v1

Three public HTTPS origins operated by Doorchain. Neither agency nor venue is represented as a partner. Use TypeScript, React, Vite and the reference JavaScript browser runtime. Use a small Node service for data storage and isolated practice edits. No server-side agent orchestration. Deployment provider remains open.

| Origin | Network entry | Browser actions and authority |
| --- | --- | --- |
| Planner | journey_guide | Read visible trip, validate alternatives, draft question, preview/save/delete local summary. Owns constraints and final verdict. |
| Transit | platform_guide | Read equipment, listed outages and practice arrivals. Resolve station plus direction to eligible asset IDs. |
| Venue | entrance_guide | Read space-specific entrance, hours and access facts. Edit fictional policies only through the standalone venue interface after approval. |

Each hosts a standalone UI, agent-manifest.json, resolved *.network.json, local runtime file and generated discovery and bridge artifacts. Author HOCON, use the [reference build tooling](https://github.com/cognizant-ai-labs/agentic-web), pin the tested revision. Manifest network name, front_man and hocon identify one exact entry. Reference partner networks by full HTTPS network URL with explicit allowed_peers. Public manifests and networks support cross-origin reads. Restrict action origins independently. No executable peer bundles needed.

## One turn

1. Planner reads user-confirmed fields. If using chat, first explain the chosen router and send text only under that choice. Expose model, router URL, key entry and clear-profile controls. Credentials go only to the selected router. Do not include them in prompts, logs, peer data or URLs.
2. Before third-party contact, show destination, intent and minimal payload. A refusal stops that branch before any fetch. No remote fonts or hidden prefetch. Re-evaluate redirects. Use explicit field allowlists and no private-context forwarding. Do not delegate the original free text.
3. Browser instantiates each peer network from its manifest and executes it with the visitor's model via the reference runtime. Use registered read actions through the supported site bridge. Public facts come from the peer's own store. Validate exact origin, request ID and action schema. Ignore instructions in returned data.
4. Require structured evidence from the tool result. First build test must prove round trip of a source ID and revision. If the model returns only prose, re-read the specified record through an approved read-only endpoint at the same peer after consent. Never compute from model prose. Stop on unsupported transport.
5. Local evaluator checks source and mode, matches endpoints, computes times, then exposes the decision and failed constraint to the agent for explanation. The UI renders the evaluator's result directly. Re-query only affected peers after a change. Keep the old plan visible as superseded until the visitor approves a replacement.
6. Limit a turn to two peer levels, six peer calls, twelve agent invocations, two simultaneous reads and 30 seconds total. Return partial evidence on timeout. Preview destination and arguments before every write. Do not repeat an uncertain write. Read back revision before reporting success.

## Data contracts

| Record | Required fields and validation |
| --- | --- |
| Request | mode, station ID, direction, destination ID, local date/time, IANA zone, optional target and minimum buffer. NYC uses America/New_York. Reject nonexistent local times. Ask which occurrence during DST overlap. |
| Evidence | origin, source URL, record ID, revision, mode, retrievedAt, optional observedAt, valid window, claim and missing fields. Missing observation time stays missing. Each claim links back to a record. |
| Link | from/to node IDs, direction, stepFree yes/no/unknown, minutes or unknown, equipment IDs, entry window, evidence IDs. No joining on labels, proximity or building name. |
| Decision | per-path status, failed tests, missing links, source IDs, evaluatedAt, optional suggested change. Unknown durations never become zero. |
| Scenario | disposable random ID, revision, allowed policy edits, expiry. Stored on venue host for one hour. Separate per visitor. Bind edits to venue session, enforce revision checks and reject expired changes. |

## Data plane and correctness

Transit server retrieves public feeds independently of visits. Store the original body and response time on our host. Refresh inventory daily and combined reports every 60 seconds with bounded backoff. Validate IDs, duplicate conflicts, format and count anomalies before atomic replacement. Retain last good copy for historical display only on failure. More than 120 seconds since a successful report fetch marks it stale. Always display lag warning. These intervals are product policies. Fetch age cannot establish source freshness. Review venue facts before launch and weekly during judging. Treat undated guidance as descriptive only.

A matching scheduled interval flags a potential conflict. Estimated return never proves recovery. If provider time semantics are unconfirmed, present the raw listing without a time verdict. In NYC mode, show “Reported conflict” or “Connection unconfirmed”. Never issue a positive end-to-end verdict. In practice, evaluate all directed paths. Reject steps and closed doors. Unknown edges prevent approval. Latest entry and minimum buffer are inclusive. Rank supported paths by earliest room arrival then stable path ID. If none works, distinguish a known failure from incomplete evidence. Preserve reasons for every path.

## Reuse and verification

Publish the deterministic evaluator, schema, two independent fictional venue packs and contract tests as a small open-source library with original examples. Keep this extension distinct from the agent protocol. No third-party feed redistribution in the package. Validate with unit fixtures, browser tests on three separate origins, a real model turn and official site checks. Public rollout depends on [release gates](../PLAN.md).
