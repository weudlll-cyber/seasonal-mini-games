/**
 * @file   packages/ui/src/index.ts
 * @module ui
 * @brief  Public entry point of @smg/ui.
 *
 * Responsibility: shared React components and design tokens for web, admin and the game
 *                 screens: the ± sign toggle (./SignToggle), how many of a clipped list's
 *                 items show (./useFit), a player's marker and tag (./PlayerMark), a player's bust
 *                 before the name in a list (./Bust, the kit's player figure, O212) and the one
 *                 highlighted player (./highlight), the CSS files beside it. Website mode's sign-in
 *                 helpers and the open-and-close hook of menus and panels are the kit's
 *                 (@seasonal/kit websiteSignInHref, signInAgainAfter; @seasonal/kit/react
 *                 useDisclosure). The shared table scene (DECISIONS O203): the casino table, figures
 *                 around it with slanted names, the cheering winners (./scene). The guessing
 *                 games' round scene (O208): the standings, the game's object and the ranking
 *                 with the viewer's own row pinned (./scene/SceneFrame, ./scene/SceneRanking); whether
 *                 a scene is the desktop's one scaled picture (./scene/useSceneView, O211). Every
 *                 desktop screen as the reference picture scaled as a whole (./screenScale, N1).
 * Depends on:     ./SignToggle, ./useFit, ./PlayerMark, ./Bust, ./highlight, ./scene/*,
 *                 ./screenScale
 * Used by:        ./index.test, apps/web, apps/admin, games/guess-the-number/web,
 *                 games/mind-games/web
 * Spec:           docs/spec/10-repository-structure.md §1
 */

// Package identity, so the shell is importable and the test runner has something to check.
export const PACKAGE_NAME = '@smg/ui';

export { flipSign, SignToggle } from './SignToggle.js';
export { fitCount, useFit } from './useFit.js';
export { flashHighlight, lit, setHighlight, useHighlight, useHighlightRow } from './highlight.js';
export { PlayerMark, type MarkView } from './PlayerMark.js';
export { Bust } from './Bust.js';
export { CheerRow, type Cheerer } from './scene/CheerRow.js';
export { Figure, type FigureProps } from './scene/Figure.js';
export {
  FigureGroups,
  type FigureGroup,
  type FigureGroupsProps,
  type GroupMember,
} from './scene/FigureGroups.js';
export { NameWords } from './scene/NameWords.js';
export { Podium, type PodiumPlace } from './scene/Podium.js';
export { SceneTable, type SceneTableProps } from './scene/SceneTable.js';
export { SeatRing, type SeatRingProps } from './scene/SeatRing.js';
export { type SeatSpec } from './scene/ringMath.js';
export { SceneFrame, type SceneFrameProps } from './scene/SceneFrame.js';
export { type SceneRankingProps, type SceneRankRow } from './scene/SceneRanking.js';
export { sceneViewNow, useSceneView, type SceneView } from './scene/useSceneView.js';
export {
  applyScreenScale,
  isDesktop,
  REFERENCE_HEIGHT,
  REFERENCE_WIDTH,
  screenScaleFor,
  screenZoom,
  startScreenScale,
  type ScreenScale,
} from './screenScale.js';
