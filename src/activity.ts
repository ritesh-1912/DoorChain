import type { Peer } from "./bridge.ts";
export type State =
  | "Waiting"
  | "Skipped"
  | "Reading"
  | "Rechecking"
  | "Searching"
  | "Replied"
  | "Unavailable"
  | "Checking"
  | "Reviewing"
  | "Finished";
export type Frame = Record<Peer | "planner", State> & {
  detail: string;
  ms: number;
  reads: number;
};
export function startActivity(
  publish: (events: Frame[]) => void,
  signal: AbortSignal,
) {
  const start = performance.now();
  let events: Frame[] = [];
  let state: Frame = {
    venue: "Waiting",
    transit: "Waiting",
    planner: "Checking",
    detail: "",
    ms: 0,
    reads: 0,
  };
  function emit(detail: string, change: Partial<Frame> = {}) {
    if (signal.aborted) return;
    state = {
      ...state,
      ...change,
      detail,
      ms: Math.round(performance.now() - start),
    };
    events = [...events, state];
    publish(events);
  }
  emit("Planner started the approved check.");
  return {
    skip(peer: Peer) {
      emit("Skipped " + peer + " by request.", { [peer]: "Skipped" });
    },
    async read<T>(
      peer: Peer,
      label: string,
      request: () => Promise<T>,
      phase: State = "Reading",
    ) {
      signal.throwIfAborted();
      emit("Planner → " + peer + " · " + label, {
        [peer]: phase,
        reads: state.reads + 1,
      });
      try {
        const result = await request();
        signal.throwIfAborted();
        emit(
          (peer === "venue" ? "Venue" : "Transit") +
            " → planner · " +
            label +
            " returned.",
          { [peer]: "Replied" },
        );
        return result;
      } catch (error) {
        emit("No usable reply from " + peer + " · " + label + ".", {
          [peer]: "Unavailable",
        });
        throw error;
      }
    },
    review(detail: string) {
      emit(detail, { planner: "Reviewing" });
    },
    finish(detail: string) {
      emit(detail, { planner: "Finished" });
      return events;
    },
  };
}
