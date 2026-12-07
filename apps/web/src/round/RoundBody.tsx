/**
 * @file   apps/web/src/round/RoundBody.tsx
 * @module web/round
 * @brief  An open round's parts in the two layouts: stage, info column or info line, the dock.
 *
 * Responsibility: one arrangement for every game (T141), only what matters for the next guess
 *                 in this round (O54). A desktop: the stage on the left, for a list game the
 *                 round's guesses (./RoundLog `main`, in two columns, O109) with the action dock
 *                 at its bottom, for a
 *                 board game (Seasonal Target) its board (the input's `stage` box, O51), for a
 *                 split game (Seasonal Mind Games) its strip and its main part (T351); the
 *                 info column on the right, top to bottom the special line, the game's compact
 *                 panel, then for a list game "Your guesses" (in shared mode; in individual mode
 *                 the stage already holds only the viewer's guesses, T141), for a board game
 *                 the round's guesses and the dock; in individual mode the Others panel
 *                 under the game's panel (the other players' guesses and who solved,
 *                 ./RoundSide, T260; its "+N more", like the phone's others line, opens the
 *                 Players panel, O110). A phone: the info line under the bar (its
 *                 sheet holds the game's panel), a board game's board, the round's guesses
 *                 filling the height that is left (in individual mode under the "Others"
 *                 line, ./RoundLog), and the dock at the bottom (./InputRow: the
 *                 game's input with the cooldown ring, or the solved notice). "All (N)" opens
 *                 the whole list with the events as a panel on demand (O48): a third column on
 *                 a desktop, a sheet on a phone that ends above the dock. A desktop scene a game
 *                 draws as one picture is scaled as a whole (./useComposition, O211), the split
 *                 layout's info column over its edge with it.
 * Depends on:     react, @smg/contracts, @smg-game/registry/web, @seasonal/kit/react (useScrollTabStop),
 *                 ../live/useRound, ./FocusPanel,
 *                 ./InfoParts, ./InputRow, ./playerMarks, ./RoundLog, ./RoundSide,
 *                 ./SpecialBanner, ./panels, ./useComposition
 * Used by:        ./RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §7, §11, §12; docs/spec/03-seasonal-specials.md §6
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import type { OwnMatchPart, StandingRow } from '@smg/game-sdk';
import { useScrollTabStop } from '@seasonal/kit/react';
import { useState, type CSSProperties, type ReactElement } from 'react';

import type { RoundLive } from '../live/useRound.js';
import { FocusPanel } from './FocusPanel.js';
import { GamePart, PhoneLine, SpecialLine } from './InfoParts.js';
import { InputRow } from './InputRow.js';
import { roundMarks } from './playerMarks.js';
import { RoundLog } from './RoundLog.js';
import { OthersPanel } from './RoundSide.js';
import { bannerOf, eventBanner } from './SpecialBanner.js';
import { actionWords } from './roundText.js';
import type { Panels } from './panels.js';
import { useComposition, type Composition } from './useComposition.js';

interface BodyProps {
  readonly live: RoundLive;
  readonly state: RoundStateView;
  readonly game: GameWeb | null;
  readonly viewerKey: string | null;
  readonly now: number;
  readonly panels: Panels;
  readonly phone: boolean;
  // The special's sentence, in the game's words where it has its own (T119).
  readonly rule: string;
  // A phased game's: the viewer's own part of the match, for their input (T327).
  readonly own?: OwnMatchPart | undefined;
  // The match's standings, for a game that draws them beside its round (O200).
  readonly standings?: readonly StandingRow[] | undefined;
}

// Where the game's parts go: a roster player's game (or null for a spectator), whether it is
// a board game, and what the info column's panel shows (null: a board game's spectator,
// who watches on the stage).
function partsOf(
  state: RoundStateView,
  game: GameWeb | null,
  standings: readonly StandingRow[] | undefined,
) {
  const playing = state.role === 'player' && game !== null ? game : null;
  // A board or split game draws into the stage (T123, T351); the rest is the same.
  const board = game?.layout === 'board' || game?.layout === 'split';
  const watching =
    playing === null ? <GamePart state={state} game={game} standings={standings} /> : null;
  const panel =
    playing !== null ? (
      <GamePart state={state} game={playing} standings={standings} />
    ) : board ? null : (
      watching
    );
  return { playing, board, watching, panel };
}

// The list's way to the Log panel, and the others' "+N more" (individual mode) to the Players
// panel, where every player stands (O110).
function panelLinks(panels: Panels) {
  const more = {
    open: panels.open === 'list',
    toggle: () => {
      panels.toggle('list');
    },
    button: panels.button('list'),
  };
  const onOthers = (): void => {
    panels.toggle('players');
  };
  return { more, onOthers };
}

// Every part of the body once; the layouts below only place them.
function useParts(p: BodyProps) {
  const { state, panels } = p;
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const { playing, board, watching, panel } = partsOf(state, p.game, p.standings);
  const log = { feed: p.live.feed, game: p.game, state, viewerKey: p.viewerKey, now: p.now };
  const { more, onOthers } = panelLinks(panels);
  const banner = p.phone
    ? bannerOf(p.live.feed, state, p.game, p.now)
    : eventBanner(p.live.feed, p.game, p.now);
  const stageBox = board ? (
    <div className="round-stage" ref={setStage}>
      {watching}
    </div>
  ) : null;
  // The board game's input waits for its stage, so the board never draws in the column.
  const dock =
    playing === null || (board && stage === null) ? null : (
      <InputRow
        state={state}
        game={playing}
        viewerKey={p.viewerKey}
        now={p.now}
        reload={p.live.reload}
        stage={board ? stage : null}
        own={p.own}
        standings={p.standings}
      />
    );
  const all = (
    <FocusPanel
      title={`${actionWords(state).Many} and events`}
      open={more.open}
      onClose={panels.close}
      testId="list-sheet"
    >
      <RoundLog {...log} phone={p.phone} kind="all" />
    </FocusPanel>
  );
  const main = (
    <RoundLog {...log} phone={p.phone} kind="main" banner={banner} {...{ more, onOthers }} />
  );
  // A list game's stage on a desktop: the same list in two columns (O109).
  const columns = (
    <RoundLog {...log} phone={false} kind="main" banner={banner} more={more} columns />
  );
  // "Your guesses" beside a list game's stage, in shared mode only (individual: the same rows).
  const own =
    playing !== null && !board && state.secretMode === 'shared' ? (
      <section className="sk-panel round-own" aria-label="Your guesses">
        <RoundLog {...log} phone={false} kind="own" />
      </section>
    ) : null;
  return { stage, board, panel, stageBox, dock, all, main, columns, own, onOthers };
}

// The info column over a scaled scene's edge (the split layout, ./roundSplit.css) takes the
// picture's scale and the ground beside it (O211).
const columnScale = (c: Composition | null): CSSProperties | undefined =>
  c === null
    ? undefined
    : ({
        '--fit': c.scale,
        '--composition-x': `${String(c.x)}px`,
        '--composition-y': `${String(c.y)}px`,
        '--composition-h': `${String(c.height)}px`,
      } as CSSProperties);

// Individual mode: the other players in the column, a desktop's place for the phone's line.
function Others(p: BodyProps & { readonly onMore: () => void }): ReactElement | null {
  if (p.state.secretMode !== 'individual') return null;
  const marks = roundMarks(p.state, p.game, p.viewerKey);
  return <OthersPanel state={p.state} viewerKey={p.viewerKey} marks={marks} onMore={p.onMore} />;
}

export function RoundBody(p: BodyProps): ReactElement {
  const { stage, board, panel, stageBox, dock, all, main, columns, own, onOthers } = useParts(p);
  // The info column and its panel are Tab stops while they scroll (WCAG 2.1.1).
  const scrolls = useScrollTabStop();
  // A desktop scene drawn as one picture, scaled as a whole (O211).
  const composition = useComposition(stage, !p.phone);
  const mainBox = (
    <section
      className="sk-panel round-main"
      aria-label={`This round's ${actionWords(p.state).many}`}
    >
      {main}
    </section>
  );
  if (p.phone) {
    return (
      <>
        <PhoneLine state={p.state} game={p.game} panels={p.panels} rule={p.rule} />
        {stageBox}
        {mainBox}
        {dock}
        {all}
      </>
    );
  }
  return (
    <>
      {stageBox ?? (
        <section className="sk-panel round-stage round-stage--list" aria-label="This round">
          {columns}
          {dock}
        </section>
      )}
      <aside
        ref={scrolls}
        className="round-column"
        aria-label="About this round"
        style={columnScale(composition)}
        {...(composition === null ? {} : { 'data-sk-fit-scale': composition.scale })}
      >
        <SpecialLine state={p.state} rule={p.rule} />
        {panel === null ? null : (
          <div ref={scrolls} className="sk-panel round-panel">
            {panel}
          </div>
        )}
        <Others {...p} onMore={onOthers} />
        {board ? (
          <>
            {mainBox}
            {dock}
          </>
        ) : (
          own
        )}
      </aside>
      {all}
    </>
  );
}
