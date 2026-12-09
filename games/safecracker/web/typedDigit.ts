/**
 * @file   games/safecracker/web/typedDigit.ts
 * @module games/safecracker/web
 * @brief  The last digit the viewer typed into the code boxes, for the vault's dial.
 *
 * Responsibility: 02b §10.1 (O208): the dial's inner disc turns to the last digit the viewer typed
 *                 or tried. The input bar and the scene are two parts the platform places apart
 *                 (the bar under the scene), so the bar tells this small store each digit typed and
 *                 the scene reads it. It holds what the screen shows only: nothing is sent, nothing
 *                 is computed from it. The bar clears it when it goes (a round's end), so the next
 *                 round's dial starts from that round's own codes.
 * Depends on:     react (useSyncExternalStore)
 * Used by:        ./CodeInput, ./Vault
 * Spec:           docs/spec/02b-game-safecracker.md §10.1
 */
import { useSyncExternalStore } from 'react';

let typed: number | null = null;
const listeners = new Set<() => void>();

// The bar's digit typed (or null to clear it); every reader draws anew.
export function setTypedDigit(digit: number | null): void {
  if (digit === typed) return;
  typed = digit;
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const current = (): number | null => typed;

// The last digit typed, or null before any.
export function useTypedDigit(): number | null {
  return useSyncExternalStore(subscribe, current, current);
}
