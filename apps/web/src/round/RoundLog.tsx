/**
 * @file   apps/web/src/round/RoundLog.tsx
 * @module web/round
 * @brief  The round's lists: this round's guesses, the viewer's own, and everything with events.
 *
 * Responsibility: the guess rows come from the game's view of this viewer (so they survive a
 *                 reload and follow the round's visibility and Frost, DECISIONS T74), the event
 *                 rows from the live frames; newest at the top, in a box that fills the height
 *                 it gets and scrolls only inside itself; on a list game's desktop stage in two
 *                 columns instead, newest first down the left one, then on in the right one,
 *                 the older rows past them in the Log (O109). Only this round, nothing of earlier
 *                 rounds or the match (O54). Three kinds (T141, T142, T150):
 *                 `main`, the round's guesses (own rows highlighted), under a one-line head
 *                 with their count ("12 guesses"), the event banner in the count's place for
 *                 5 s (./SpecialBanner) and "Log (M)" for the whole list (M: its guesses and
 *                 events); in individual mode only the viewer's rows, without "You" and the
 *                 own colour, and on a phone the others' counts in a row of their own above
 *                 the list ("Others: bot-01: 8 guesses · bot-02: 5", each player has their
 *                 own secret; "timed out" beside a player out of time, O71; each name through
 *                 ./PlayerName with its Discord steps, 07 §7; ./OthersLine),
 *                 which a banner never replaces (a desktop has the info column's Others panel
 *                 instead, ./RoundSide, T260); `own`, "Your guesses", the
 *                 viewer's guesses and answers only; `all`, the guesses with every event,
 *                 where each special's line always stays (the Log panel). Rows are one line
 *                 (./GuessLine); on a phone the newest row's comment shows under it and a tap
 *                 on a row shows or hides its own. `logSize`: the whole list's count, for the
 *                 head of a scene game, which has no list (./SceneHead, O208).
 * Depends on:     react, @smg/contracts, @smg/game-sdk (rows), @smg-game/registry/web (types),
 *                 @seasonal/kit/react (useScrollTabStop), ../live/useRound, ./GuessLine, ./OthersLine, ./SpecialBanner, ./roundText, ./roundColumns.css, ./roundLog.css
 * Used by:        ./RoundBody, ./SceneHead
 * Spec:           docs/spec/02-game-guess-the-number.md §6.2, §6.3, §12, §12.1; docs/spec/03-seasonal-specials.md §2.4;
 *                 docs/spec/07-integration.md §7
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import type { FeedLine, GuessRow } from '@smg/game-sdk';
import { useScrollTabStop } from '@seasonal/kit/react';
import { useState, type ReactElement } from 'react';

import type { FeedItem } from '../live/useRound.js';
import { EventLine, GuessLine } from './GuessLine.js';
import { OthersLine } from './OthersLine.js';
import { roundMarks } from './playerMarks.js';
import { SpecialBanner } from './SpecialBanner.js';
import { actionCount, actionWords, platformLine } from './roundText.js';
import './roundColumns.css';
import './roundLog.css';

type Row =
  | { readonly kind: 'guess'; readonly key: string; readonly at: number; readonly guess: GuessRow }
  | { readonly kind: 'event'; readonly key: string; readonly at: number; readonly line: FeedLine };

// The row of one feed item: a game event (wrapped as Game) is the game's to word; a solve's
// row takes the game's words for finding (O137).
function lineOf(event: unknown, game: GameWeb | null, names: RoundStateView['names']) {
  const e = event as { type?: string; event?: unknown };
  if (e.type === 'Game') return game?.text.event(e.event, names) ?? null;
  return platformLine(event, names, game?.text.found);
}

// The compact list's way to the whole list: its panel's state and opening button.
export interface MoreRows {
  readonly open: boolean;
  readonly toggle: () => void;
  readonly button: (el: HTMLButtonElement | null) => void;
}

export interface LogProps {
  readonly feed: readonly FeedItem[];
  readonly game: GameWeb | null;
  readonly state: RoundStateView;
  readonly viewerKey: string | null;
  readonly now: number;
  readonly kind: 'main' | 'own' | 'all';
  readonly phone: boolean;
  // The main list's banner line (./SpecialBanner) and its way to the All panel.
  readonly banner?: string | null;
  readonly more?: MoreRows;
  // A list game's stage on a desktop: the rows in two columns, newest first down the left one,
  // then on in the right one (O109, ./roundColumns.css).
  readonly columns?: boolean;
  // Individual mode on a phone: "+N more" of the others' line opens the Players panel.
  readonly onOthers?: () => void;
}

// The guesses a list shows: in individual mode, and in "Your guesses", the viewer's own only.
function guessesOf(p: LogProps): Row[] {
  if (p.game === null || p.state.game === null) return [];
  const ownOnly = p.kind === 'own' || p.state.secretMode === 'individual';
  return p.game.text
    .guesses(p.state.game)
    .filter((g) => !ownOnly || g.playerId === null)
    .map((g) => ({ kind: 'guess', key: `g${g.key}`, at: g.at, guess: g }));
}

function eventsOf(p: LogProps): Row[] {
  return p.feed.flatMap((item): Row[] => {
    const line = lineOf(item.event, p.game, p.state.names);
    return line === null ? [] : [{ kind: 'event', key: `e${item.key}`, at: item.at, line }];
  });
}

// How many rows the whole list (the Log panel) holds, its guesses with the events: the "Log (N)"
// of a scene game's head (./SceneHead, O208), which has no list of its own.
export function logSize(p: Omit<LogProps, 'kind' | 'phone'>): number {
  const all = { ...p, kind: 'all', phone: false } as const;
  return guessesOf(all).length + eventsOf(all).length;
}

const LIST_IDS = { main: 'guess-list', own: 'own-list', all: 'all-list' } as const;

// The others' line shows in individual mode on a phone only; a desktop's info column has
// them as the Others panel (./RoundSide, T260).
const showsOthers = (p: LogProps): boolean =>
  p.kind === 'main' && p.phone && p.state.secretMode === 'individual';

// The one-line head: what the list holds, the banner in its place while one shows, "Log".
function Head(p: LogProps & { readonly count: number; readonly all: number }): ReactElement {
  const title = p.kind === 'own' ? 'Your guesses' : actionCount(p.state, p.count);
  const banner = p.banner ?? null;
  return (
    <div className="round-log-head">
      {p.kind === 'main' ? <SpecialBanner text={banner} /> : null}
      {banner === null ? (
        <span className="round-log-title" data-testid="list-title">
          {title}
        </span>
      ) : null}
      {p.more === undefined ? null : (
        <button
          ref={p.more.button}
          type="button"
          className="sk-btn round-log-all"
          aria-expanded={p.more.open}
          data-testid="list-all"
          onClick={p.more.toggle}
        >
          Log ({p.all})
        </button>
      )}
    </div>
  );
}

// The phone's comments: the newest row's shows, a tap flips a row from its default.
function useComments() {
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string): void => {
    setFlipped((was) => {
      const next = new Set(was);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  };
  return { isOpen: (key: string, newest: boolean) => newest !== flipped.has(key), toggle };
}

export function RoundLog(p: LogProps): ReactElement {
  const comments = useComments();
  // The list is a Tab stop while it scrolls (WCAG 2.1.1).
  const scrolls = useScrollTabStop();
  const shown = guessesOf(p);
  const events = p.kind === 'main' || p.kind === 'all' ? eventsOf(p) : [];
  const rows = (p.kind === 'all' ? [...shown, ...events] : shown).sort((a, b) => b.at - a.at);
  const newest = rows.find((r) => r.kind === 'guess')?.key ?? null;
  const solo = p.state.secretMode === 'individual';
  // A game with player tags: every row names its player by tag and marker (O62).
  const marks = roundMarks(p.state, p.game, p.viewerKey);
  return (
    <section
      className="round-log"
      aria-label={p.kind === 'own' ? 'Your guesses' : actionWords(p.state).Many}
    >
      {p.kind === 'all' ? null : (
        <Head {...p} count={shown.length} all={shown.length + events.length} />
      )}
      {showsOthers(p) ? (
        <OthersLine state={p.state} viewerKey={p.viewerKey} onMore={p.onOthers} />
      ) : null}
      {rows.length === 0 ? (
        <p className="smg-muted round-log-empty">No {actionWords(p.state).many} yet.</p>
      ) : (
        <ol
          ref={scrolls}
          // A component's list, not a list in prose: the kit's plain.css leaves it unmarked.
          className="round-log-rows"
          data-testid={LIST_IDS[p.kind]}
          data-columns={p.columns === true ? '2' : undefined}
          aria-live="polite"
          data-sk-volatile
        >
          {rows.map((row) =>
            row.kind === 'guess' ? (
              <GuessLine
                key={row.key}
                guess={row.guess}
                state={p.state}
                viewerKey={p.viewerKey}
                now={p.now}
                phone={p.phone}
                solo={solo}
                bare={p.kind === 'own'}
                marks={marks}
                open={comments.isOpen(row.key, row.key === newest)}
                toggle={() => {
                  comments.toggle(row.key);
                }}
              />
            ) : (
              <EventLine key={row.key} line={row.line} state={p.state} />
            ),
          )}
        </ol>
      )}
    </section>
  );
}
