/**
 * @file   apps/server/src/round/roundEnd.ts
 * @module server/round
 * @brief  The order at a round's end: the match is told first, then the round's last frames go out.
 *
 * Responsibility: live-loads note, sections 10 and 14. When the batch that ends a round has
 *                 committed, the registered steps run one after the other (the series writes its
 *                 next step, the match's push with the new standings and series state is built and
 *                 sent) and everything the round sends for that batch (its room, own and host
 *                 frames, the result) waits behind them, in the order it came. So a page holds the
 *                 match with the round's end before it holds the result, and needs no load at the
 *                 end. A step that fails is logged and the next goes on; the wait is bounded
 *                 (`waitMs`), after which the frames go out and the match push, still on its way,
 *                 follows (a page applies it as the next one). Frames of a round with no end under
 *                 way go out at once.
 * Depends on:     ./liveRound (type)
 * Used by:        ./rounds, ./gameRunner
 * Spec:           docs/notes/live-loads.md section 14; docs/spec/04-software-architecture.md §5.3
 */
import type { LiveRound } from './liveRound.js';

export type EndStep = (round: LiveRound) => Promise<void>;

// Longest wait for the steps; a database that stands still must not hold back the result.
export const END_WAIT_MS = 5_000;

export class RoundEnd {
  private readonly steps: EndStep[] = [];
  // The round's end under way: what it sends waits for the last of this chain.
  private readonly gates = new Map<string, Promise<void>>();

  constructor(private readonly waitMs = END_WAIT_MS) {}

  // A step of every round's end, run in the order added (the series first, then the match's push).
  onEnding(step: EndStep): void {
    this.steps.push(step);
  }

  // The end batch of `round` committed: the steps run now (once per round).
  begin(round: LiveRound): void {
    if (this.gates.has(round.id)) return;
    this.chain(round.id, this.run(round));
  }

  // `send` runs at once when no end is under way for the round, else after it and what waits.
  after(roundId: string, send: () => void): void {
    const gate = this.gates.get(roundId);
    if (gate === undefined) {
      send();
      return;
    }
    this.chain(
      roundId,
      gate.then(() => {
        try {
          send();
        } catch (error) {
          console.error('[smg] round frame failed:', error);
        }
      }),
    );
  }

  private chain(roundId: string, next: Promise<void>): void {
    this.gates.set(roundId, next);
    void next.then(() => {
      if (this.gates.get(roundId) === next) this.gates.delete(roundId);
    });
  }

  private async run(round: LiveRound): Promise<void> {
    const work = (async () => {
      for (const step of this.steps) {
        try {
          await step(round);
        } catch (error) {
          console.error('[smg] round end step failed:', error);
        }
      }
    })();
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, this.waitMs);
      timer.unref();
    });
    await Promise.race([work, late]);
    clearTimeout(timer);
  }
}
