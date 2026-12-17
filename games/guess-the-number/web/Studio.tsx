/**
 * @file   games/guess-the-number/web/Studio.tsx
 * @module games/guess-the-number/web
 * @brief  Guess The Number's round scene: the violet studio in the shared scene frame.
 *
 * Responsibility: 02 §12.1 (O208). The shared frame (@smg/ui SceneFrame: the match standings, the
 *                 object, the ranking with the viewer's own row pinned) with the game's object, the
 *                 studio: two moving spotlights (drawn by ./studio.css on the scene's root, for
 *                 the eye only); the range block's facts, smaller (the range, the
 *                 free hint, a Leaf Fall round's fallen numbers: ./RangeBar, ./FallenNumbers); the
 *                 LED panel with the last guess (./LedPanel); "Just in" with the newest four
 *                 guesses (./JustIn). The ranking's rows are the server's (`view.ranking`), each
 *                 drawn by ./RankLine with the comment the view holds for its best guess. The same
 *                 scene for a player and a spectator; only the LED's guess differs (the player's
 *                 own newest, or the round's newest with its player's name). The look is
 *                 ./studio.css.
 * Depends on:     react, @smg-game/guess-the-number (views), @smg/game-sdk (Figures, GuessRow, StandingRow),
 *                 @smg/ui (SceneFrame), ./FallenNumbers, ./JustIn, ./LedPanel, ./RangeBar,
 *                 ./RankLine, ./studioParts, ./text
 * Used by:        ./PlayerPanel, ./SpectatorPanel
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView, SpectatorView } from '@smg-game/guess-the-number';
import type { Figures, GuessRow, StandingRow } from '@smg/game-sdk';
import { SceneFrame } from '@smg/ui';
import type { ReactElement } from 'react';

import { FallenNumbers } from './FallenNumbers.js';
import { JustIn, justIn } from './JustIn.js';
import { LedPanel, type LedGuess } from './LedPanel.js';
import { RangeBar } from './RangeBar.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';
import { arrivingIn, type Tier } from './studioParts.js';
import { freeHint, gtnText } from './text.js';

// A spectator's view, or a player's with their own guesses.
type StudioView = SpectatorView & Partial<Pick<PlayerView, 'guesses'>>;

export interface StudioProps {
  readonly view: StudioView;
  // A player sees their own last guess on the LED; a spectator the round's newest.
  readonly player: boolean;
  readonly names: Readonly<Record<string, string>>;
  readonly viewerKey: string | null;
  readonly standings?: readonly StandingRow[] | undefined;
  // Each player's figure code by key, for the ranking rows' busts (O212 K2).
  readonly figures?: Figures | undefined;
  // A Leaf Fall round: the fallen numbers stand among the facts.
  readonly leafFall: boolean;
  readonly frostMs: number | null;
  readonly now: () => number;
}

// The comments the view holds, by the guess's receive number, for the ranking's rows.
function commentsOf(v: StudioView): ReadonlyMap<number, string> {
  const all = [...(v.guesses ?? []), ...v.log];
  return new Map(
    all.flatMap((g) => (g.comment === null ? [] : [[g.receiveSeq, g.comment] as const])),
  );
}

// The LED's guess: a player's own newest, a spectator's newest of the round.
function ledOf(p: StudioProps, rows: readonly GuessRow[]): LedGuess | null {
  const shown = p.player ? rows.filter((r) => r.playerId === null) : rows;
  const g = shown.reduce<GuessRow | null>((a, r) => (a === null || r.at > a.at ? r : a), null);
  if (g === null) return null;
  return {
    key: g.key,
    who: g.playerId === null ? null : (p.names[g.playerId] ?? g.playerId),
    value: g.value,
    feedback: g.feedback,
    tier: g.tier as Tier | null,
    comment: g.comment,
    pending: g.pending,
    left: g.pending ? arrivingIn(g.at, p.frostMs, p.now) : null,
  };
}

function StudioObject(
  p: StudioProps & { readonly rows: readonly GuessRow[]; readonly led: LedGuess | null },
): ReactElement {
  const v = p.view;
  return (
    <div className="gtn-stage">
      <div className="gtn-facts">
        <RangeBar range={v.range} />
        {v.hint === null ? null : (
          <p className="gtn-hint" data-testid="hint">
            {freeHint(v.hint)}
          </p>
        )}
        {p.leafFall ? <FallenNumbers removed={v.removed} /> : null}
      </div>
      <LedPanel title={p.player ? 'Your last guess' : 'Latest guess'} guess={p.led} />
      <JustIn rows={p.rows} names={p.names} frostMs={p.frostMs} now={p.now} />
    </div>
  );
}

export function Studio(p: StudioProps): ReactElement {
  const rows = gtnText.guesses(p.view);
  const comments = commentsOf(p.view);
  const renderRow = (r: RankRow): ReactElement => (
    <RankLine
      row={r}
      name={p.names[r.playerId] ?? r.playerId}
      you={r.playerId === p.viewerKey}
      comment={r.best === null ? null : (comments.get(r.best.receiveSeq) ?? null)}
    />
  );
  // The object fits anew when what it shows changes (a hint, fallen numbers, the LED's guess or
  // its answer, a new row in "Just in"): a longer line may wrap and need room.
  const led = ledOf(p, rows);
  const fitKey = [
    p.view.hint === null,
    p.view.removed.length,
    `${led?.key ?? ''}:${led?.feedback ?? ''}`,
    ...justIn(rows).map((r) => `${r.key}:${r.feedback ?? ''}`),
  ];
  return (
    <SceneFrame
      look="gtn-studio"
      object={<StudioObject {...p} rows={rows} led={led} />}
      standings={p.standings}
      viewerKey={p.viewerKey}
      // A phone: two whole rows under the viewer's pinned own row, then "More below" (owner decision
      // of 2026-12-17, O280; the floor was three, O208).
      ranking={{
        ...p.view.ranking,
        renderRow,
        signature: rankSignature,
        figures: p.figures,
        phoneRows: 2,
      }}
      fitKey={fitKey.join('|')}
      // Lines of text: where the object lacks the room it scrolls by whole rows, never half a
      // line or half a heading ("Just in" gives way inside itself first, O247).
      objectWholeRows
    />
  );
}
