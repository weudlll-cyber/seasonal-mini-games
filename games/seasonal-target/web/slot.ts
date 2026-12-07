/**
 * @file   games/seasonal-target/web/slot.ts
 * @module games/seasonal-target/web
 * @brief  The room's board slot: where the input draws the grid, and whether an input does.
 *
 * Responsibility: in the round's scene (O208) the platform draws the player's panel (the target
 *                 room, ./Room) in the stage and the input (./TargetInput) as the bar under it,
 *                 two parts that share no React parent of the game's. Only the input can act, so
 *                 it draws the grid with its selection, as before into the stage (O51), now
 *                 through a portal into the board slot on the room's wall: the room hands the
 *                 slot in here (`setSlot`, a callback ref), the input reads it (`useSlot`) and
 *                 claims it while mounted (`useClaim`). Without a claim (the player hit their
 *                 target or ran out of time, and the platform shows its notice instead of the
 *                 input) the room draws the grid itself, read-only (T78, O136). One round view is
 *                 open at a time, so one slot is enough. Claims are made in a layout effect, so
 *                 the room never paints its own grid beside the input's.
 * Depends on:     react
 * Used by:        ./Room, ./PlayerPanel, ./TargetInput
 * Spec:           docs/spec/02d-game-seasonal-target.md §11, §11.1
 */
import { useLayoutEffect, useSyncExternalStore } from 'react';

interface Slot {
  // The room's board box, or null while no room is drawn.
  readonly el: HTMLElement | null;
  // How many inputs draw into it now.
  readonly claims: number;
}

let slot: Slot = { el: null, claims: 0 };
const listeners = new Set<() => void>();

function update(next: Slot): void {
  slot = next;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const current = (): Slot => slot;

// The room's callback ref for its board box.
export function setSlot(el: HTMLElement | null): void {
  if (el !== slot.el) update({ ...slot, el });
}

export const useSlot = (): Slot => useSyncExternalStore(subscribe, current, current);

// The input draws the grid while it is mounted.
export function useClaim(): void {
  useLayoutEffect(() => {
    update({ ...slot, claims: slot.claims + 1 });
    return () => {
      update({ ...slot, claims: slot.claims - 1 });
    };
  }, []);
}
