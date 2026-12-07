/**
 * @file   packages/ui/src/scene/useFlash.ts
 * @module ui/scene
 * @brief  Which rows of a list changed since the last render, lit for a moment.
 *
 * Responsibility: the scene's ranking (./SceneRanking, O208): a row whose content changed flashes
 *                 once. Each row has a key and a signature (the game's words for what it shows);
 *                 a key whose signature differs from the one it had before is lit, then unlit after
 *                 `ms`. The first render lights nothing, and a row new to the list neither: only a
 *                 change shows. Moving to another place alone is no change (the place is the frame's,
 *                 not the signature's). The motion itself is CSS and stops under reduced motion.
 * Depends on:     react
 * Used by:        ./SceneRanking
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import { useEffect, useRef, useState } from 'react';

const NONE: ReadonlySet<string> = new Set();

export function useFlash(
  entries: readonly (readonly [key: string, signature: string])[],
  ms = 1_200,
): ReadonlySet<string> {
  const seen = useRef<ReadonlyMap<string, string> | null>(null);
  const [lit, setLit] = useState<ReadonlySet<string>>(NONE);
  // One string for the effect's dependency: the rows' keys and signatures in their order.
  const all = JSON.stringify(entries);
  useEffect(() => {
    const now = new Map(JSON.parse(all) as [string, string][]);
    const before = seen.current;
    seen.current = now;
    if (before === null) return;
    const changed = [...now].filter(([key, sig]) => before.has(key) && before.get(key) !== sig);
    if (changed.length > 0) setLit(new Set(changed.map(([key]) => key)));
  }, [all]);
  // Unlit after the flash's time.
  useEffect(() => {
    if (lit.size === 0) return;
    const timer = setTimeout(() => {
      setLit(NONE);
    }, ms);
    return () => {
      clearTimeout(timer);
    };
  }, [lit, ms]);
  return lit;
}
