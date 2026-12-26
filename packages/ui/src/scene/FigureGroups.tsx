/**
 * @file   packages/ui/src/scene/FigureGroups.tsx
 * @module ui/scene
 * @brief  Players standing as figures in groups on a game's room; one who changes group walks over.
 *
 * Responsibility: DECISIONS O213 M3 ("Before the round" in the game's room). Each group stands on
 *                 the room's floor without a box (./room.css, O214 N6), its small caption over its
 *                 members, each the player's figure (./Figure, the kit's) over a label the caller
 *                 gives (the name and what goes with it). When a member's group changes between two renders, the figure walks from
 *                 where it stood to its new place (the browser's animation of a transform, from the
 *                 old position to none); a resize or a new member moves nothing. Under reduced
 *                 motion it simply stands in its new place. Which group a player is in is the
 *                 caller's; nothing is computed here. The figures are decoration for a screen
 *                 reader; the labels and titles are text.
 * Depends on:     react, ./Figure, ./room.css
 * Used by:        apps/web/src/match/WaitingArea
 * Spec:           docs/spec/02-game-guess-the-number.md §2
 */
import { useLayoutEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';

import { Figure } from './Figure.js';

import './room.css';

export interface GroupMember {
  readonly key: string;
  // The player's figure code (the server's); undefined draws the key's random figure.
  readonly figure: string | undefined;
  readonly own: boolean;
  // The disc's accent (the group's colour), null for neutral.
  readonly color: string | null;
  readonly label: ReactNode;
}

export interface FigureGroup {
  readonly key: string;
  readonly title: ReactNode;
  readonly members: readonly GroupMember[];
}

export interface FigureGroupsProps {
  readonly groups: readonly FigureGroup[];
  readonly testId?: string;
}

// How long a walk to another group takes, in milliseconds.
const WALK_MS = 900;

interface Spot {
  readonly group: string;
  readonly x: number;
  readonly y: number;
}

// Each member's group and place in the window, by key.
function spotsOf(root: HTMLElement): Map<string, Spot> {
  const spots = new Map<string, Spot>();
  for (const el of root.querySelectorAll<HTMLElement>('[data-member]')) {
    const r = el.getBoundingClientRect();
    spots.set(el.dataset.member ?? '', { group: el.dataset.group ?? '', x: r.left, y: r.top });
  }
  return spots;
}

// The walk: each member whose group changed since the last render starts where it stood.
function useWalk(root: RefObject<HTMLElement | null>): void {
  const last = useRef<Map<string, Spot>>(new Map());
  useLayoutEffect(() => {
    const el = root.current;
    if (el === null) return;
    const now = spotsOf(el);
    const still =
      typeof window.matchMedia !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const [key, spot] of now) {
      const before = last.current.get(key);
      if (still || before === undefined || before.group === spot.group) continue;
      const member = el.querySelector<HTMLElement>(`[data-member="${CSS.escape(key)}"]`);
      const dx = before.x - spot.x;
      const dy = before.y - spot.y;
      const from = `translate(${String(dx)}px, ${String(dy)}px)`;
      if (member === null) continue;
      // Marked while it walks (kit K171).
      member.setAttribute('data-sk-motion', '');
      const walk = member.animate([{ transform: from }, { transform: 'none' }], {
        duration: WALK_MS,
        easing: 'ease-in-out',
      });
      walk.onfinish = walk.oncancel = () => {
        member.removeAttribute('data-sk-motion');
      };
    }
    last.current = now;
  });
}

export function FigureGroups(p: FigureGroupsProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  useWalk(root);
  return (
    <div ref={root} className="smg-groups" data-testid={p.testId}>
      {p.groups.map((g) => (
        <section key={g.key} className="smg-group" data-group-key={g.key}>
          {g.title === null ? null : (
            <h4 className="smg-group-title">
              {g.title} <span className="smg-group-count">{g.members.length}</span>
            </h4>
          )}
          <ul className="smg-group-members">
            {g.members.map((m) => (
              <li key={m.key} className="smg-member" data-member={m.key} data-group={g.key}>
                <span className="smg-member-figure">
                  <Figure code={m.figure} seed={m.key} color={m.color} own={m.own} />
                </span>
                {m.label}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
