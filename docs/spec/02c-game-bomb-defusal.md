# 02c — Game Design: Seasonal Bomb Defusal

> Part of the Seasonal Mini Games specification. Index: [README](README.md).
> Game id `bomb-defusal`, name "Seasonal Bomb Defusal" (owner, decision 38). Everything not written here is as in [02](02-game-guess-the-number.md) and comes from the shared guess engine ([04](04-software-architecture.md) §4.7). Its game rules were proposed by the architect and confirmed by the owner after playing (O65); the *(proposal)* marks left in section headings are confirmed too. Every number is a setting with a default, a minimum and a maximum ([08](08-admin-settings.md)); the value shown is the default.

## 1. The game in one paragraph

A bomb has a few wires of different colours. The server picks a secret **order** in which some of them must be cut. A player sends a whole cutting sequence at once; the server answers how many cuts **from the start** were right ("First 2 cuts right"). If even the first cut was wrong, the bomb **explodes**: the screen shows an explosion and the player waits a little longer before the next sequence (owner, decision 40). The timing is fast mode with a per-player cooldown (02 §1, owner decision 3); the secret is shared or individual, and the first correct sequence received wins (owner, decisions 4 and 5).

## 2. Matches and rounds

- A match is always one game, chosen by the host when creating the match (owner, decision 41). The match lifecycle, its end, the waiting area, the Quick Test, the roster, team matches and the host playing along are those of 02 §2 and §4 (owner, decisions 16, 23, 24, 26–28, 34, 36).
- The explosion penalty is chosen on the match form and holds for every round of the match (owner, decision 40); all other settings are chosen per round (§3).
- **Dev bot**: keeps the sequences still consistent with its own answers and sends one of them, chosen with the round's randomness, when its cooldown ends, with the human-like delay of [09](09-testing-strategy.md) §5.

## 3. Round settings

Inherited unchanged from 02 §3: secret mode, cooldown, inactivity limit and warning (owner, decision 71; 02 §5.3: the explosion penalty never counts against the player, the clock starts again when it is over), season, season special, season teams, feedback visibility, closeness comments, countdown, longest round. Range, show range and halving do not exist in this game (§8.5). Its own:

| Setting | Values | Default | Source |
|---|---|---|---|
| Wires `bomb.wires` | 4 – 8: the first N colours of the palette red, blue, yellow, green, white, black, orange, purple, in that order | 6 | O65 |
| Cuts `bomb.cuts` | 3 – 6, at most the number of wires | 4 | O65 |
| Explosion penalty `bomb.explosionPenaltyS` | 0 s – 30 s, whole seconds, per round | 5 s | 0 s allowed and the host chooses: owner, decision 40; default and maximum: O65 |

**Secret**: an ordered choice of `cuts` different wires of the round, uniform over all such orders (6 wires, 4 cuts: 360 orders), drawn with the round DRBG under `secret/shared` or `secret/<playerId>` (04 §5.4). **Intro line**: "Shared bomb: 6 wires, 4 cuts" / "Everyone defuses their own bomb: 6 wires, 4 cuts".

## 4. Guessing

The action is the shared guess intent with `{ value: ["red", "blue", "green", "white"] }` (zod-validated, [05](05-security-threat-model.md)); nothing is sent per tap. A sequence is accepted only if all of these hold, in this order; the first failure decides the code (02 §5.1):

| # | Check | Code | The player reads |
|---|---|---|---|
| 1 | The round is open | `ROUND_NOT_OPEN` / `ROUND_OVER` | as 02 §5.1 |
| 2 | On the roster and not timed out for inactivity | `NOT_IN_ROUND` / `TIMED_OUT` | as 02 §5.1, §5.3 |
| 3 | Individual mode: not solved yet | `ALREADY_SOLVED` | as 02 §5.1 |
| 4 | Exactly `cuts` entries, each a wire of this round, none twice | `SEQUENCE_INVALID` | "Choose 4 different wires of this bomb." |
| 5 | No wire Leaf Fall marked harmless (§8.3) | `WIRE_HARMLESS` | "That wire is harmless — it is not part of the sequence." |
| 6 | Not the same sequence as an earlier one of this player (`round.repeatGuessRejected`) | `ALREADY_GUESSED` | "You already tried that order." |
| 7 | Cooldown over, the explosion penalty included (§5.2) | `COOLDOWN_ACTIVE` | the platform's "Your cooldown is running — 4 s left." (owner decision O137) |

A rejection costs nothing and tells nothing (02 §5.1). A sequence that only shares a start with an earlier one is not a repeat. Receive order is 02 §5.2.

## 5. Feedback and the explosion

### 5.1 The feedback rule *(proposal)*

For an accepted sequence `g` and the guesser's secret `s`, the answer is `{ correct: k }`: the largest `k` with `g[1..k] = s[1..k]`. Solved when `k = cuts`. A right wire in a later place counts for nothing once an earlier cut is wrong. The answer, its tier and its comment go to the guesser, held by Frost like every answer (02 §6.1, 03 §2.4).

**Worked example** (6 wires, 4 cuts, cooldown 10 s, penalty 5 s; secret red → blue → yellow → white):

| Sequence | `correct` | Player reads | Tier |
|---|---|---|---|
| red, blue, green, white | 2 | "First 2 cuts right" (white in place 4 does not count) | burning |
| blue, red, yellow, white | 0 | "💥 Boom! +5 s" in the row, the explosion overlay over the input (owner decision O137). Next cut at receive time + 15 s | wayOff |
| red, blue, yellow, black | 3 | "First 3 cuts right" | justMissed |
| red, blue, yellow, white | 4 | "Defused!" | correct |

### 5.2 The explosion (owner, decision 40)

- **When:** exactly when `correct = 0`. With Spring Herald (§8.1) a player who cuts the hinted wire first never explodes.
- **Penalty:** the server adds `bomb.explosionPenaltyS` to that guess's cooldown through the accepted decision's `extraCooldownMs` (04 §4): `cooldownEndsAt = receivedAt + cooldown in force + penalty`. The same amount for every player, decided by the answer alone; with 0 s there is an explosion but no extra wait. Heatwave changes only the cooldown, never the penalty, and its 3 s floor applies to the cooldown (03 §2.2).
- **Frost:** the penalty is not delayed, because the cooldown is not (03 §2.4): it is added at once, as one platform cooldown end sent with the acceptance (DECISIONS T120); no special case for this game. **Residual risk** (accepted, O65): under Frost the guesser's own cooldown ring shows the penalty before the answer arrives, so that player alone knows of a wrong first cut up to `winter.delayS` early; and where the platform shows other players' cooldown state (02 §11), a longer cooldown of another player may be noticed.
- **Animation**: on the guesser's screen only, when the answer arrives: about 1 s of flash and shake over the main area with the explosion icon and "Boom!", then the row in the list. Never more than three flashes a second (WCAG 2.3.1). With `prefers-reduced-motion`: one static flash frame (tinted panel, icon, "Boom!") for about 1 s, no movement. Meaning is carried by the icon and the words, never by colour alone. Sound off by default (02 §12).
- **What others see**: an explosion is feedback, so others see it exactly where they see the answer (§6): under `full` the row reads "Anna: blue → red → yellow → white — Boom!" with the explosion icon and its comment, without animation; under `own` and `numbers`, and in individual mode, no sign of it (the roster stays as 02 §11; see the residual risk above).

## 6. What others learn

As 02 §6.2 with the sequence in place of the number (owner, decision 8): `own` — "Anna cut a sequence"; `numbers` — also the sequence; `full` — also "First 2 cuts right" (or Boom), the explosion icon and the comment. Individual mode: only "Anna cut a sequence", plus solves and placings. Spectators see what `numbers` or `full` allow (§10).

## 7. Closeness tiers and comments *(proposal)*

Fixed rule, not settings: `correct` when `k = cuts`; `justMissed` when `k = cuts − 1`; `wayOff` when `k = 0` (the explosion lines). The values `k = 1 … cuts − 2` are spread evenly over the five tiers cold, cool, warm, hot, burning (index 0–4): with `cuts = 3`, `k = 1` is cold; otherwise the index is `round(4 · (k − 1) / (cuts − 3))`, rounded to the nearest whole number, so `k = 1` is always cold and `k = cuts − 2` always burning. What that gives:

| Cuts | k = 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| 3 | wayOff | cold | justMissed | correct | | | |
| 4 | wayOff | cold | burning | justMissed | correct | | |
| 5 | wayOff | cold | warm | burning | justMissed | correct | |
| 6 | wayOff | cold | cool | hot | burning | justMissed | correct |

Every tier occurs at some number of cuts. Comments, trend lines (`comments.trendPercent`), the no-repeat choice and who sees them are 02 §6.3 (owner, decision 21). The catalogue in the game module: at least 15 lines per tier, and at least 4 trend lines (closer or farther) for each tier a sequence can land in, each true to its tier and its trend and never against the badge (02 §6.3), in a bomb voice ("Boom. That was the loud one.", "Steady hands — almost there.", "One wire away from glory."), a few per season ("Cool hands, cold wires." in winter), no digits, never insulting.

## 8. Specials per season

### 8.1 Spring — Spring Herald *(proposal)*

At `opensAt` the free hint names the first cut's colour: shared mode one hint to everyone, spectators included ("Free hint: cut red first."); individual mode each player about their own bomb, spectators see "Spring Herald: everyone got a free hint." (03 §2.1). The hint's colour stands pre-filled and locked in slot 1 of the sequence, marked in the season colour (owner decision 60, §11). `spring.hintType` does not apply.

### 8.2 Summer — Heatwave

Platform feature, unchanged (03 §2.2). The explosion penalty is added on top of the cooldown in force and is never shortened (§5.2).

### 8.3 Autumn — Leaf Fall (owner, decision 42)

Every `autumn.intervalS` **one** wire that is not part of the sequence is **marked harmless**, chosen uniformly with the round DRBG under `leafFall/<k>` from the **candidates**.

- **Candidates:** the round's wires minus the wires already marked and minus every wire in any secret of the round (shared: the one sequence; individual: every roster player's), so no secret wire is ever marked. Whether anyone has cut a wire, and every answer, play no part (decision 42; the decision-37 candidate rule does not apply in this game). `autumn.count` and `autumn.minRemaining` do not apply, and the game has no setting for the number of wires per fall.
- **The last mark:** the fall that marks the last candidate also adds one event row "Leaf Fall: every harmless wire is marked." and the falls end; the line appears only then. With a shared secret of 6 wires and 4 cuts there are two harmless wires in all, marked by the first two falls. In individual mode, with several players, there is often no wire that is in no bomb from the start: then no fall marks anything and no line appears.
- One set of marks for everyone, at one moment (03 §1). A sequence with a marked wire is refused at no cost (`WIRE_HARMLESS`); the client says so without sending it.
- Banner and row: "Leaf Fall: the orange wire is harmless." on the season's tint with the season icon (02 §12).

### 8.4 Winter — Frost

Platform feature, unchanged (03 §2.4): answers, comments and explosions arrive `winter.delayS` late; the row says "answer arriving… 2 s" (T150). The explosion penalty is not delayed, because the cooldown is not (§5.2).

### 8.5 Halving

None. On a halving day this game runs a normal season round of that season, as owner decision 29 does for a hidden range; the host form does not offer the option.

## 9. Winning, Closest to winning and the result page

- Winning, placings, end conditions, winning margin, points, leaderboard and fairness proof are 02 §8–§10. The seed reproduces every secret, the Spring hints and the Leaf Fall marks.
- **Reveal:** the secret sequence as numbered wire chips (swatch and name) that wrap as wholes within the column, never scrolling sideways or cutting a colour at 1280 × 720, 1920 × 1080 or 390 × 844 (DECISIONS T193); in individual mode every player's sequence in the result.
- **Closest to winning** (02 §9, owner decision O110): each player's best sequence, by the most cuts right from the first, equal ones by the earlier sequence; a row shows the sequence as the round's colour dots and "first 3 cuts right" ("no cut right" for an explosion, "defused it" for a defused bomb). Every sequence stays behind "All guesses (N)". The result has no closest-miss line: the second row says it (owner decision O111).
- **The result room's object** (owner, 2026-12-08, O213 M4, O214 N5): beside the result's podium of the placed players (02 §9) the round's bomb, still, as the bunker draws it (§11.1): defused, the shared sequence's wires cut in order with their numbered badges and the timer dark ("--:--"); nobody defused it: it exploded, so no podium, grey smoke over the bomb and the timer at 0:00 in red. Beside it "The sequence was:" with the numbered wire chips on the room's panel.

## 10. Spectator view

As 02 §11, with these differences: visible are the wires of the round, the number of cuts, the marked harmless wires, the explosion penalty, and the round's list at the visibility of §6; a roster row shows the number of cuts and "cooling down" or "ready" as 02 §11. Never visible before the end: any secret sequence, any answer or explosion outside shared `full`, and individual Spring hints.

## 11. Player screen

Inherited from 02 §12: intro card, top bar, banner above the list, the one list (on a desktop in two columns, O109), host menu, team tiles, the chat docked under the round (O109; the design reference [docs/design/list-games-screens.html](../design/list-games-screens.html)), plain English, WCAG 2.2 AA. Own:

- **Bomb block** (desktop: top of the right column; phone: compact line under the top bar): "6 wires, cut 4 in the right order", the explosion penalty ("Wrong first cut: +5 s"), the free hint, and the harmless wires as chips with a crossed swatch and a struck name.
- **Help line:** one short line above the picker, always in view: "Tap colours in cutting order: they fill 1 → 6. Tap a filled box to empty it; Clear starts over." ("2 → 6" while the hint holds slot 1); one line on a desktop, at most two on a phone (DECISIONS T193). While the platform's inactivity line shows over the input, it takes the help line's place; the help returns when the line goes (owner decision 2026-12-14, O244).
- **Sequence slots:** `cuts` numbered slots ("1", "2", …) above the wires, at least 44 px tall; a filled slot shows swatch and colour name and is a button that empties just that slot ("red in place 2, take it out"); with Spring Herald, slot 1 holds the hint's colour from `opensAt`, outlined and tinted in the season colour, named "hint: red in place 1", and nothing empties it (owner decision 60).
- **Wire buttons:** one per wire, colour swatch plus colour name, at least 44 × 44 px, in palette order. Tapping fills the first empty slot. A wire already in the slots is disabled and shows its slot number; a harmless wire is disabled with a crossed, dimmed swatch, a struck name and the accessible label "red, harmless" (no word "harmless" inside the button, so nothing overflows). Swatches have a border of 3:1 against the background (white and black included); every label meets 4.5:1 in light and dark. Never colour alone: every wire, chip and list entry carries its name.
- **Undo** empties the last filled slot, **Clear** empties all (the locked hint stays in both), **Cut** sends the whole sequence, which the server checks whole; Cut is enabled only with every slot filled, the cooldown over and no cut on its way, and reads "Wait 6 s" during the cooldown (DECISIONS T125).
  - A wire marked harmless while in the slots stays there, marked, with "The orange wire is harmless now — take it out."
  - The sequence survives the round opening and is cleared only when its answer arrives (as DECISIONS T76).
  - Keyboard: Tab and Space, keys 1–8 for the wires in order, Backspace = Undo, Escape = Clear, Enter = Cut.
- **List rows:** name, the sequence as colour dots in order, each with its colour's name as accessible text and tooltip (DECISIONS T143), "First 2 cuts right" ("First cut right") in text on the same line (or the explosion icon and "Boom!"), the comment under it; own rows tinted as 02 §12.
- **Desktop 1280 × 720:** the list fills the main area in two columns (at least 14 rows with 6 wires, owner decisions 35 and 50; at least 28 at 1440 × 900, O109); under it the input area: slots, wire buttons in one row (two rows of four with 8 wires), and the cooldown ring with Undo, Clear and Cut; the right column holds the bomb block only (02 §12).
- **Phone 390 × 844:** top bar, bomb line, the list filling the height left (the only thing that scrolls, at least 11 rows, O109), team tiles in the bar, then pinned at the bottom above the chat's one-line bar (O109): slots in one row, wire buttons (at least 44 px tall) in two even rows of up to four (3 + 3 with six wires, 4 + 4 with eight, 3 + 2 with five, 4 + 3 with seven; one row with four), and a row with the ring, Undo, Clear and Cut.
- Both sizes fit one screen without a page scrollbar, light and dark, with every necessary item visible.

### 11.1 Round screen: the bunker (owner decision O208)

The scene of [02](02-game-guess-the-number.md) §12.1 (standings left, ranking right with the own row pinned unless it is the first row, O209, the bomb whole in view down to 1024 × 600 with or without an open panel and on a 390 × 844 phone, E1, the input bar under them, the phone order there). On a desktop the bunker is one composition designed at 1280 × 720 and scaled as a whole at every other size (O211 H5, 02 §12.1); its reference height is the stage's there over Bomb's two input rows, 1224 × 341 px (21.3125 rem), so it scales to 1 at the reference and to 0.648 at 1024 × 600; its ranking is 28 rem wide and a row's tries end the chips' line, so a row (the own row with a long name too) stays two lines and four rows stay in sight; its smallest text 14.0 px there (the timer's digits follow the drawn display, O209); no layout switch per size (a large text size is the same picture, O214 N1; the short wire names are the phone's):

- **The object:** a bunker wall with a rotating red beacon and a warning stripe; the bomb drawn as one SVG (O209): a bundle of red dynamite sticks (rounded, shaded, darker caps with brass contacts) held by two black tape bands, one stick per wire; on top a timer box whose dark display shows the round's time left as m:ss in red digital type with a blinking colon, and a small blinking red LED (the same time as the round bar's "9:51 left", from the round's end and the server's clock the platform hands the panels; "--:--" without an end); one cable per colour of the round, in palette order, each a cubic Bézier from its own terminal under the timer, swinging out left (wires 1, 3, …) or right (2, 4, …) round the bundle to its own stick's bottom cap, so the cables cross and loop, each with a light edge (every colour shows on the dark wall, light and dark mode) and a thin highlight, swaying slightly. The layout is a pure function of the number of wires (no randomness). The drawn bomb shows only the viewer's own correct cuts, from their own best attempt (owner decision O208): those cables split at their middle with copper ends, small sparks and a green badge with the cut's order number beside the gap; nothing about another player's attempts. A wire Leaf Fall marked is dashed and dimmed, "harmless" in its name. The colour names stand beside the drawing, each on its cable's side, with a short bar of its colour (14 px at least; on a phone for screen readers and as tooltips only, as the slots, T193); the digits and the badges are text over the drawing and keep the 14 px floor at any size. Every motion stops under `prefers-reduced-motion`.
- **Fit (owner decision E1, O209):** on a desktop down to 1024 × 600, the Players panel open or not, the object never scrolls inside its own box: the drawing grows and shrinks with the room left (the kit's fit, floor 0.6) and the facts are compact in a low window; only 844 × 480 and 320 × 568 may scroll. On a phone the facts stand beside the same drawing, smaller, in their compact words ("8 wires, cut 6", "Boom: +5 s", "Hint: red"; the full words stay for screen readers), so the bomb is whole at 390 × 844 too. A phone's round is laid out as Seasonal Target's (owner decision O239): the bomb, its drawing as wide as the screen (at most 30 % of the window high), and the input in the first screen, the ranking below them, reached by scrolling the round. At 1024 × 600 with the Players panel open the ranking scrolls in its box under the own row, which stays whole (O210 F4, as it is). The docked chat is the strip of `--sk-dock-strip-height` (02 §12, O210 F2).
- **Ranking row:** place, the player's bust (02 §12, O212 K2), name, the best attempt as colour chips in order, ✓ on each chip of the right start and ✂ on the first wrong cut, "k of N" or "BOOM" for an explosion, the tries; every chip carries its colour's name.
- **The bar:** the order slots, the colour buttons, **Cut ✂** and the cooldown text, as §11 (Undo and Clear kept).

## Decided while building (night 4, proposals)

- The answer carries `{ correct, defused }`; `defused` is correct = cuts, because the guess engine's `solved(answer)` does not see the number of cuts.
- "Leaf Fall: every harmless wire is marked." is its own event (`HarmlessOver`), sent with the fall that marks the last candidate (O42); the next due fall then adds nothing and the falls end.
- The server's `SEQUENCE_INVALID` reads "Choose a different wire of this bomb for every slot."; the input row says "Choose 4 different wires of this bomb." before sending anything.
- Under `own`, other players' rows read "cut a sequence".
- The explosion overlay covers the whole screen for its moment and lets taps through; the row says "Boom!" with the icon in text.
- Cut stays enabled with a harmless wire in the slots: pressing it refuses locally with the sentence of §11 and sends nothing; wire buttons are disabled once every slot is filled.
- `bomb.explosionPenaltyS` is a host round setting like every other: owner decision 40 says the host chooses it, the round form keeps the last choice (O40 as amended by O65).
