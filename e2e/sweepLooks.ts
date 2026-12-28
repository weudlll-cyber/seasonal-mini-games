/**
 * @file   e2e/sweepLooks.ts
 * @module e2e
 * @brief  How the layout sweep looks: the window sizes at the game's own switches, and what the
 *         owner decided is of a size of its own.
 *
 * Responsibility: besides the kit's five windows (K128), one size just below each width or
 *                 height where the layout switches (`EDGES`: the kit's desktop or phone switch
 *                 and its low strip, the only ones left, O214 N2, K129, K155) and, where asked
 *                 for, the owner's two 150 % windows (`OWNER_EDGES`, O223); the texts whose size follows their component and the control under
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
import { OWNER_DESKTOP } from './ownerWindows.js';

const at = (width: number, height: number) => ({ width, height });

// One size just below each switch, the tighter side (kit K129).
export const EDGES: NonNullable<SweepOptions['edges']> = [
  // The desktop layout from 900 px wide, in a landscape window; the phone layout under it:
  // too narrow, and a window higher than wide.
  at(899, 700),
  at(900, 901),
  // The docked strip is 116 px at every desktop height (--sk-dock-strip-height, O218 3); this edge
  // keeps the kit's own switch for a window under 760 px high (its low-strip mark).
  at(1280, 759),
  // No other switch: a screen scales only through the kit's fit (O221, K155).
];

// The owner's screen (1920 x 1200 at Windows 150 %): its page is about 1279 x 663 CSS px. These two
// windows are a list of their own (O223): the nightly sweep and the one full sweep at the end of a
// large rebuild or a kit adoption look at them (SK_SWEEP_OWNER_WINDOWS, sweep.yml's input of the
// name), no push, pull request or narrowed re-check does. Run with SK_SWEEP_DPR=1.5 (the input dpr)
// the rounding of that screen is seen too (O221).
export const OWNER_EDGES: NonNullable<SweepOptions['edges']> = OWNER_DESKTOP.map((s) =>
  at(s.width, s.height),
);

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
    // A round scene is one picture scaled as a whole by the kit's fit (O211, O221), above 1 where
    // the window is larger than its design size: its text and its info column's follow its scale,
    // never under 14 px.
    { selector: '[data-composition], .round-column[data-smg-scale]', decision: 'O211' },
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

// T379 (a): a Mind Games card's frame, drawn behind its button, takes the click on the card's band and
// counts (they let it through), so the frame is what the pointer meets over a count's text.
const ON_CARD_COUNTS: IntendedOverlap = {
  control: '.mg-frame',
  over: '.mg-count',
  decision: 'T379',
};

// O208: on a phone a scene game's stage is a subgrid round the input row, which lies in the
// stage's middle row; the scene puts nothing there (apps/web/src/round/roundScene.css).
const ON_SCENE_STAGE: IntendedOverlap = {
  control: '.round-input',
  over: '.round-stage',
  decision: 'O208',
};

// A game's intended overlaps on its round's stage: Mind Games' split stage, a scene game's.
export const stageOverlapsOf = (game: string, scene: boolean): readonly IntendedOverlap[] =>
  game === 'mind-games' ? [ON_SPLIT_STAGE, ON_CARD_COUNTS] : scene ? [ON_SCENE_STAGE] : [];

// O48: on a phone a panel is a sheet from under the bar to above the input, over the round.
const DRAWER = '[data-testid="players-drawer"]';
export const SHEET: readonly IntendedOverlap[] = [
  { control: '.round-live > *', over: DRAWER, decision: 'O48' },
  { control: DRAWER, over: '.round-live > *', decision: 'O48' },
];

// The rows a scene game's running round shows whole at 1280 × 720 at least, under the docked
// chat: its ranking rows (O208; 3 at 390 × 844 too, the frame's floor there); the owner's
// decisions, declared to the sweep (K116).
type Rows = Pick<VisibleFloor, 'selector' | 'least' | 'decision'> & { readonly phone?: number };
// The list's own rows only, not the lists inside a row (Bomb Defusal's chips).
const RANKING = { selector: '[data-testid="ranking-rows"] > li', least: 4, phone: 3 };
export const ROWS: Readonly<Record<string, Rows>> = {
  // A phone: two rows besides the viewer's own row, which the kit holds at the box's edge (O280).
  'guess-the-number': { ...RANKING, phone: 2, decision: 'O208, O280' },
  // A phone: one row besides the viewer's own row (O283, O285).
  safecracker: { ...RANKING, phone: 1, decision: 'O208, O283, O285' },
  // Below the object the phone's floor is 0: the object and the input come first and the ranking
  // scrolls, so a tall phone may show none of its rows (O216 P3b, T394; Bomb Defusal's since O239).
  // Desktop: the viewer's own row is held at the box's edge (the one row, no copy), and at 1280 x 720
  // the box holds that row and two whole ones: the owner accepted it on 2026-12-15 (O255 a), so the
  // floor there is two. The kit's rule since v0.68.0 (three rows besides the own one) is a floor of
  // the list's box, not of these decisions: a floor here is a least, and moves only by an owner decision.
  'bomb-defusal': { ...RANKING, least: 2, phone: 0, decision: 'O239, O255' },
  'seasonal-target': { ...RANKING, phone: 0, decision: 'O216' },
};

// O209 (E1): on every desktop size of the sweep down to 1024 × 600 and at 390 × 844 a scene's
// object is whole in its box, its root and the root's last part, never scrolled; only 320 × 568
// may let it scroll, so it and the phone edges are left out. The rows in the object have their own
// floor too (Guess The Number's "Just in", never hidden, O243).
const WHOLE = {
  first: true,
  decision: 'O209',
  sizes: [at(1920, 950), at(1280, 759), at(1280, 720), at(1024, 600), PHONE],
};
const OBJECT_WHOLE: VisibleFloor = {
  ...WHOLE,
  selector: ':is(.smg-scene-object > *, .smg-scene-object > * > :last-child)',
  least: 2,
};
const IN_OBJECT: Readonly<Record<string, VisibleFloor>> = {
  'guess-the-number': {
    ...WHOLE,
    decision: 'O247',
    selector: '[data-testid="just-in"] > li',
    least: 1,
  },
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
