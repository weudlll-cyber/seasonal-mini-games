/**
 * @file   games/registry/web/index.ts
 * @module games/registry/web
 * @brief  The registered games' screens, for the player client.
 *
 * Responsibility: one line per game (04 §4.6), its panels bound to React components with
 *                 the props of `@smg/game-sdk`: the player's panel, input row and phone info line
 *                 apart, so the client can lay them out (the input row pinned at the bottom of
 *                 a phone, T141) and put its cooldown ring into the row. The player client finds a game's
 *                 screens only here, by the round's game id.
 * Depends on:     react (types), @smg/game-sdk, @smg-game/guess-the-number/web,
 *                 @smg-game/safecracker/web, @smg-game/bomb-defusal/web,
 *                 @smg-game/seasonal-target/web, @smg-game/mind-games/web
 * Used by:        apps/web
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/10-repository-structure.md §1
 */
import {
  GuessInput,
  gtnSettingDefs,
  gtnText,
  InfoLine,
  PlayerPanel,
  ResultPanel,
  SpectatorPanel,
  Stage,
} from '@smg-game/guess-the-number/web';
import { bombDefusalWeb } from '@smg-game/bomb-defusal/web';
import { mindGamesWeb } from '@smg-game/mind-games/web';
import { safecrackerWeb } from '@smg-game/safecracker/web';
import { seasonalTargetWeb } from '@smg-game/seasonal-target/web';
import type {
  FieldState,
  GameText,
  SettingDef,
  SettingValue,
  PlayerPanelProps,
  PrefsPanelProps,
  ResultPanelProps,
  SpectatorPanelProps,
} from '@smg/game-sdk';
import type { ComponentType, ReactNode } from 'react';

export interface GameWeb {
  readonly Player: ComponentType<PlayerPanelProps>;
  // The input row; `ring` is the platform's cooldown ring, drawn at its start. A board game
  // gets `stage`, the box at full height on the left (on a phone above the input row), and
  // draws its board there through a portal; the row itself stays in the right column (O51).
  // `done`: the player solved (individual mode): the board only, read-only, kept in view for
  // the rest of the round in place of the row (T78, owner decision O136).
  readonly Input: ComponentType<
    PlayerPanelProps & {
      readonly ring?: ReactNode;
      readonly stage?: HTMLElement | null;
      readonly done?: boolean;
    }
  >;
  readonly Spectator: ComponentType<SpectatorPanelProps>;
  // The phone's info line over the stage (T141): one line of what matters for the next guess
  // (the range and the fallen numbers, the digit strip, the hint or the halved area), from a
  // player's or a spectator's view; a tap opens the game's panel as a sheet.
  readonly Line: ComponentType<SpectatorPanelProps>;
  readonly Result: ComponentType<ResultPanelProps>;
  readonly text: GameText;
  // The game's own setting definitions: one wording for every form that shows them.
  readonly settings: readonly SettingDef[];
  // How the running round is laid out; every game names one.
  // 'board': the game's board takes the stage, the left column at full height on a desktop,
  // with its panel, the list and the action dock in the info column on the right (T123, O51,
  // T141).
  // 'split': the game's input draws into the stage as with 'board', but on a desktop the stage
  // spans the round view's width: the stage's box has two children, the first (a strip) across
  // the whole width, the second on the left (3/5) beside the info column (2/5) under the strip;
  // on a phone the stage at its own height under the bar, then the info line, the list and the
  // dock (Seasonal Mind Games, owner decision O97, T351).
  // 'scene': the running round is the game's scene (O208, 02 §12.1): the stage holds the game's
  // player panel (a spectator's panel for someone who watches), which draws the scene; it takes
  // the whole width between a slim head (the special, the banner, "Log (N)") and the input row,
  // a bar across the scene's foot; no info column and no list. On a phone the stage spans three
  // rows round the input row: the scene's part marked `data-scene-row="top"` above it, the one
  // marked "rest" below it (@smg/ui SceneFrame does both).
  readonly layout: 'board' | 'split' | 'scene';
  // A scene game's running round on a phone: 'below' gives the object and the input the first
  // screen, the ranking follows under them, reached by scrolling the round (O227, O239).
  // Without it the ranking shares that screen with them.
  readonly phoneRanking?: 'below';
  // 'board': the result's reveal is a board that gets the free height of the result's first
  // part, as a 'board' game's does, whatever the round's layout (a scene game's grid, O208).
  readonly resultLayout?: 'board';
  // True: a round can have 20 players or more, so the list and the Players panel give each
  // player their tag and marker (`marksOf`), the game gets them as `marks`, and a row and the
  // game's board highlight the same player (O62).
  readonly playerTags?: true;
  // True: the game's reveal is the result's whole first part, its headline and every player's
  // result included; the platform adds no headline, margin, placings or team line, and shows
  // the match standings with this round's points beside the page's next-round box (Seasonal
  // Mind Games, owner decision O97, T352).
  readonly ownResult?: true;
  // A phased game's panel in the waiting area for the viewer's own value (its pre-picks, 04
  // §4.8 rule 8); the platform shows it to the match's players and saves what it hands back.
  readonly Prefs?: ComponentType<PrefsPanelProps>;
  // The class of the game's room (its scene's backdrop and solid panels, @smg/ui `.smg-room`), so
  // "Before the round" stands in it (O213 M3) and the result is a room with the podium and the
  // game's reveal as its object (O214 N5); without one the result is the kit's frame.
  readonly room?: string;
  // True when the room's ground is dark in both page themes: the waiting room before the round
  // marks itself `data-sk-ground="dark"` (kit v0.67.2, K232), so the kit's tokens inside it take
  // their dark-theme values.
  readonly darkRoom?: boolean;
  // What stands behind the result's podium in the room (O213 M4): the game draws its own
  // backdrop and places `podium` (the platform's) in it (Guess The Number's spotlights); it is
  // drawn only where there is a podium; without it the podium stands alone in the room.
  readonly Stage?: ComponentType<ResultPanelProps & { readonly podium: ReactNode }>;
  // The game's own settings of the round just ended, from its result view, for the next round's
  // form (T338); without it the form keeps only the platform's.
  readonly kept?: (resultView: unknown) => Readonly<Record<string, SettingValue>>;
  // How the host form and the Quick Test show one of the game's settings now, from the form's
  // values and whether it sets up the match's first round (02e §3, T335, T344); null keeps the
  // definition's.
  readonly fieldState?: (
    key: string,
    values: Readonly<Record<string, SettingValue>>,
    firstRound: boolean,
  ) => FieldState | null;
}

export const GAME_SCREENS: Readonly<Record<string, GameWeb>> = {
  'guess-the-number': {
    Player: PlayerPanel,
    Input: GuessInput,
    Spectator: SpectatorPanel,
    Line: InfoLine,
    Result: ResultPanel,
    text: gtnText,
    settings: gtnSettingDefs,
    // The studio scene (O208, 02 §12.1), its room also round "Before the round" (O213 M3).
    layout: 'scene',
    room: 'gtn-studio',
    darkRoom: true,
    // The spotlights on the winner behind the result's podium (O213 M4).
    Stage,
  },
  safecracker: safecrackerWeb,
  'bomb-defusal': bombDefusalWeb,
  'seasonal-target': seasonalTargetWeb,
  'mind-games': mindGamesWeb,
};
