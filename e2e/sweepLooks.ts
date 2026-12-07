/**
 * @file   e2e/sweepLooks.ts
 * @module e2e
 * @brief  How the layout sweep looks: the window sizes at the game's own switches, and what the
 *         owner decided is of a size of its own.
 *
 * Responsibility: besides the kit's five windows (K128), one size just below each width or
 *                 height where the game's own layout switches (`EDGES`, from its media queries,
 *                 K129); the texts whose size follows their component and the control under
 *                 44 px, each with its decision's number (`DECLARED`), for the whole sweep; the
 *                 round's intended overlaps, each with its decision (`stageOverlapsOf`, `SHEET`);
 *                 a scene game's floors: its ranking rows, its object whole and the list inside
 *                 it (`ROWS`, `floorsOf`, `objectFloors`, O208, O209).
 * Depends on:     @seasonal/kit/testing
 * Used by:        ./sweep.spec, ./sweepScreens
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 47)
 */
import {
  PHONE,
  type IntendedOverlap,
  type SweepOptions,
  type VisibleFloor,
} from '@seasonal/kit/testing';

const at = (width: number, height: number) => ({ width, height });

// One size just below each switch, the tighter side (kit K129).
export const EDGES: NonNullable<SweepOptions['edges']> = [
  // The desktop layout from 900 px wide, in a landscape window; the phone layout under it:
  // too narrow, and a window higher than wide.
  at(899, 700),
  at(900, 901),
  // Under 760 px high: the 100 px strip and the low window's rules.
  at(1280, 759),
  // Phones: up to 640 and 480 px wide (the round bar, the result), 640 high (the open chat
  // sheet), 480 high (the Players panel).
  at(640, 844),
  at(480, 844),
  at(390, 640),
  at(844, 480),
  // The large screen's larger guess list from 1600 × 950: just short of it in width, and in
  // height.
  at(1599, 950),
  at(1600, 949),
];

export const DECLARED: Pick<SweepOptions, 'intendedTextSizes' | 'intendedTargets'> = {
  intendedTextSizes: [
    // The range's and the code's line, sized by the box the platform gives it.
    { selector: '.gtn-range-title, .sc-line', decision: 'O35' },
    // Seasonal Mind Games' result, to the approved design's measures.
    { selector: '.mg-result-head h1, .mg-option .mg-name, .mg-option-count', decision: 'O98' },
    // A group's "×N" over its flying coin.
    { selector: '.mg-flight-count', decision: 'T379' },
    // Seasonal Target: what a tile shows follows the tile.
    { selector: '.st-face, .st-dir', decision: 'T137' },
    { selector: '.st-hint-tag', decision: 'T144' },
    { selector: '.st-tag', decision: 'T196' },
    // Bomb Defusal: the timer's digits are sized from the drawn display they stand in.
    { selector: '.bd-art-timer', decision: 'O209' },
    // A round scene is one picture scaled as a whole, above 1 where the window is larger than its
    // reference (O211): its text and its info column's follow its scale, never under 14 px.
    { selector: '[data-composition], .round-column[data-sk-fit-scale]', decision: 'O211' },
  ],
  // A phone's guess row, a button, is 24 px high (WCAG 2.5.8; O109's rows).
  intendedTargets: [
    { selector: '[data-testid="guess-list"] button.round-row-line', decision: 'O134' },
  ],
};

// O97 (T351): Seasonal Mind Games' desktop stage spans the whole view as a grid, and the info
// column stands in its free cell.
const ON_SPLIT_STAGE: IntendedOverlap = {
  control: '.round-column',
  over: '.round-stage',
  decision: 'O97',
};

// O208: on a phone a scene game's stage is a subgrid round the input row, which lies in the
// stage's middle row; the scene puts nothing there (apps/web/src/round/roundScene.css).
const ON_SCENE_STAGE: IntendedOverlap = {
  control: '.round-input',
  over: '.round-stage',
  decision: 'O208',
};

// O209: on a short phone a game whose input bar has the room (`data-log="bar"`, Seasonal Target) has
// "Log (N)" at the input bar's end, in the same middle row of the stage's subgrid as the input row.
const LOG_IN_BAR: IntendedOverlap = {
  control: ".round-live[data-view='phone'][data-log='bar'] .round-log-all",
  over: '.round-stage',
  decision: 'O209',
};

// A game's intended overlaps on its round's stage: Mind Games' split stage, a scene game's.
export const stageOverlapsOf = (game: string, scene: boolean): readonly IntendedOverlap[] =>
  game === 'mind-games' ? [ON_SPLIT_STAGE] : scene ? [ON_SCENE_STAGE, LOG_IN_BAR] : [];

// O48: on a phone a panel is a sheet from under the bar to above the input, over the round.
const DRAWER = '[data-testid="players-drawer"]';
export const SHEET: readonly IntendedOverlap[] = [
  { control: '.round-live > *', over: DRAWER, decision: 'O48' },
  { control: DRAWER, over: '.round-live > *', decision: 'O48' },
];

// The rows a scene game's running round shows whole at 1280 × 720 at least, under the docked
// chat: its ranking rows (O208; 3 at 390 × 844 too, the frame's floor there; Bomb Defusal's 2 while
// its drawing shows a cut, O210 F4); the owner's decisions, declared to the sweep (K116).
type Rows = Pick<VisibleFloor, 'selector' | 'least' | 'decision'> & { readonly phone?: number };
// The list's own rows only, not the lists inside a row (Bomb Defusal's chips).
const RANKING = { selector: '[data-testid="ranking-rows"] > li', least: 4, phone: 3 };
export const ROWS: Readonly<Record<string, Rows>> = {
  'guess-the-number': { ...RANKING, decision: 'O208' },
  safecracker: { ...RANKING, decision: 'O208' },
  'bomb-defusal': { ...RANKING, phone: 2, decision: 'O208' },
  'seasonal-target': { ...RANKING, decision: 'O208' },
};

// O209 (E1): on every desktop size of the sweep down to 1024 × 600 and at 390 × 844 a scene's
// object is whole in its box, its root and the root's last part, never scrolled; only 844 × 480
// and 320 × 568 may let it scroll, so those and the other phone sizes are left out. A list in
// the object scrolls in its own box instead, down to its floor (Guess The Number's "Just in").
const WHOLE = {
  first: true,
  decision: 'O209',
  sizes: [
    at(1920, 950),
    at(1600, 949),
    at(1599, 950),
    at(1280, 759),
    at(1280, 720),
    at(1024, 600),
    PHONE,
  ],
};
const OBJECT_WHOLE: VisibleFloor = {
  ...WHOLE,
  selector: ':is(.smg-scene-object > *, .smg-scene-object > * > :last-child)',
  least: 2,
};
const IN_OBJECT: Readonly<Record<string, VisibleFloor>> = {
  'guess-the-number': { ...WHOLE, selector: '[data-testid="just-in"] > li', least: 2 },
};

// A scene's object whole, and the floor of the list inside it where the game has one.
export const objectFloors = (game: string): readonly VisibleFloor[] => {
  const list = IN_OBJECT[game];
  return list === undefined ? [OBJECT_WHOLE] : [OBJECT_WHOLE, list];
};

// A game's floors: at 1280 × 720, and on a phone where the game declares one; then the object's.
export const floorsOf = (game: string, { phone, ...rows }: Rows): readonly VisibleFloor[] => [
  { ...rows, first: true, sizes: [at(1280, 720)] },
  ...(phone === undefined ? [] : [{ ...rows, least: phone, first: true, sizes: [PHONE] }]),
  ...objectFloors(game),
];
