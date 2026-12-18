/**
 * @file   apps/web/src/round/RoundBody.tsx
 * @module web/round
 * @brief  An open round's parts: stage, info column or info line, the dock; or a game's scene.
 *
 * Responsibility: one arrangement for every game (T141), only what matters for the next guess
 *                 in this round (O54). A desktop: the stage on the left, for a board game its
 *                 board (the input's `stage` box, O51), for a split game (Seasonal Mind Games)
 *                 its strip and its main part (T351); the info column on the right, top to
 *                 bottom the special line, the game's compact panel, the round's guesses and
 *                 the dock; in individual mode the Others panel
 *                 under the game's panel (the other players' guesses and who solved,
 *                 ./RoundSide, T260; its "+N more", like the phone's others line, opens the
 *                 Players panel, O110). A phone: the info line under the bar (its
 *                 sheet holds the game's panel), the game's board, the round's guesses
 *                 filling the height that is left (in individual mode under the "Others"
 *                 line, ./RoundLog), and the dock at the bottom (./InputRow: the
 *                 game's input with the cooldown ring, or the solved notice). "All (N)" opens
 *                 the whole list with the events as a panel on demand (O48): a third column on
 *                 a desktop, a sheet on a phone that ends above the dock. A scene game (O208)
 *                 has neither column nor list: a slim head (./SceneHead), its scene (the
 *                 game's player or spectator panel) in the stage and the dock as the scene's
 *                 foot (./roundScene.css). A desktop scene a game draws as one picture is scaled
 *                 as a whole by the kit's fit (the stage is its fitted root, O211, O221), the split
 *                 layout's info column over its edge with it (./useComposition).
 * Depends on:     react, @smg/contracts, @smg-game/registry/web,
 *                 @seasonal/kit/react (ScrollBox, useFitScale, useScrollTabStop),
 *                 ../live/useRound, ./FocusPanel,
 *                 ./InfoParts, ./InputRow, ./playerMarks, ./RoundLog, ./RoundSide,
 *                 ./SceneHead, ./SpecialBanner, ./panels, ./useComposition
 * Used by:        ./RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §7, §11, §12, §12.1; docs/spec/03-seasonal-specials.md §6
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import type { OwnMatchPart, StandingRow } from '@smg/game-sdk';
import { ScrollBox, useFitScale, useScrollTabStop } from '@seasonal/kit/react';
import {
  useCallback,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { RoundLive } from '../live/useRound.js';
import { FocusPanel } from './FocusPanel.js';
import { GamePart, PhoneLine, SpecialLine } from './InfoParts.js';
import { InputRow } from './InputRow.js';
import { roundMarks } from './playerMarks.js';
import { RoundLog } from './RoundLog.js';
import { OthersPanel } from './RoundSide.js';
import { SceneHead } from './SceneHead.js';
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

// Where the game's parts go: a roster player's game (or null for a spectator), whether its
// input draws into the stage, what the stage shows of itself, and what the info column's panel
// shows (null for a spectator, who watches on the stage).
function partsOf(
  state: RoundStateView,
  game: GameWeb | null,
  standings: readonly StandingRow[] | undefined,
) {
  const playing = state.role === 'player' && game !== null ? game : null;
  // A scene game's stage holds its scene, the player's panel or the spectator's alike, and its
  // input is the bar under it (O208); a board or split game's input draws into the stage.
  const scene = game?.layout === 'scene';
  const watching =
    playing === null || scene ? <GamePart state={state} game={game} standings={standings} /> : null;
  const panel =
    playing === null ? null : <GamePart state={state} game={playing} standings={standings} />;
  return { playing, inStage: !scene, watching, panel };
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
  const { playing, inStage, watching, panel } = partsOf(state, p.game, p.standings);
  // A desktop scene game's stage is a fitted root of the kit: its picture (`data-composition`, the
  // fixed part) is scaled to it (O221). Another stage is not a root and takes no `--fit`.
  const fitted = !p.phone && p.game?.layout === 'scene';
  const fit = useFitScale<HTMLDivElement>(
    'mini-games',
    `${p.state.roundId}|${String(fitted)}`,
    true,
  );
  const stageRef = useCallback(
    (el: HTMLDivElement | null): void => {
      fit.current = fitted ? el : null;
      setStage(el);
    },
    [fit, fitted],
  );
  const log = { feed: p.live.feed, game: p.game, state, viewerKey: p.viewerKey, now: p.now };
  const { more, onOthers } = panelLinks(panels);
  const banner = p.phone
    ? bannerOf(p.live.feed, state, p.game, p.now)
    : eventBanner(p.live.feed, p.game, p.now);
  const stageBox = (
    <div className="round-stage" ref={stageRef}>
      {watching}
    </div>
  );
  // The board game's input waits for its stage, so the board never draws in the column.
  const dock =
    playing === null || (inStage && stage === null) ? null : (
      <InputRow
        state={state}
        game={playing}
        viewerKey={p.viewerKey}
        now={p.now}
        reload={p.live.reload}
        stage={inStage ? stage : null}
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
  // A scene game's head (O208): the special (a desktop's), the banner and "Log (N)".
  const head = <SceneHead log={log} banner={banner} more={more} rule={p.phone ? null : p.rule} />;
  return { stage, panel, stageBox, dock, all, main, onOthers, head };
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

// A scene game's parts in their order: the grid of ./roundScene.css places them.
function SceneBody(p: {
  readonly head: ReactNode;
  readonly stage: ReactNode;
  readonly dock: ReactNode;
  readonly all: ReactNode;
}): ReactElement {
  return (
    <>
      {p.head}
      {p.stage}
      {p.dock}
      {p.all}
    </>
  );
}

// The round's main part: on a phone a split game's is the kit's list area (its log ends it, O293).
function MainBox(p: BodyProps & { readonly children: ReactNode }): ReactElement {
  const area = p.phone && p.game?.layout === 'split';
  return (
    <section
      className={area ? 'sk-panel round-main sk-list-area' : 'sk-panel round-main'}
      aria-label={`This round's ${actionWords(p.state).many}`}
    >
      {p.children}
    </section>
  );
}

export function RoundBody(p: BodyProps): ReactElement {
  const { stage, panel, stageBox, dock, all, main, onOthers, head } = useParts(p);
  // The info column and its panel are Tab stops while they scroll (WCAG 2.1.1).
  const scrolls = useScrollTabStop();
  // A desktop scene drawn as one picture, scaled as a whole (O211).
  const composition = useComposition(stage, !p.phone);
  // A scene game (O208): its head, the scene in the stage, the input row as its foot (./roundScene.css).
  if (p.game?.layout === 'scene') {
    return <SceneBody head={head} stage={stageBox} dock={dock} all={all} />;
  }
  const mainBox = <MainBox {...p}>{main}</MainBox>;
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
      {stageBox}
      {/* The kit's scroll box: where its parts do not fit, it says "More below" (O232) and ends
          at a whole line, so no note is cut under the sign (round 22). */}
      <ScrollBox
        as="aside"
        boxRef={scrolls}
        wholeRows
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
        {mainBox}
        {dock}
      </ScrollBox>
      {all}
    </>
  );
}
