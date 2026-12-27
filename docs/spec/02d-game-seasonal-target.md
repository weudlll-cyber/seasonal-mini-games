# 02d — Game Design: Seasonal Target

> Part of the Seasonal Mini Games specification. Index: [README](README.md).
> Seasonal Target (id `seasonal-target`) runs on the guess engine ([04](04-software-architecture.md) §4.7) and inherits every rule of Guess The Number ([02](02-game-guess-the-number.md)) that this section does not replace. Its game rules were proposed by the architect and confirmed by the owner after playing (O65); the *(proposal)* marks left in section headings are confirmed too. Every number is a setting with a default, a minimum and a maximum ([08](08-admin-settings.md) §3); the value shown is the default.
> The map is a square grid of large heat-coloured tiles, 20 × 20 by default, 8–30 per side chosen by the host (O45).

## 1. The game in one paragraph

The server hides a target in one tile of a square grid of 20 × 20 tiles (owner, decision 45). Players pick a tile and press **Guess**. Depending on the host's choice (owner, decisions 39, 43 and 53), the server answers:

- with how far away the target is and in which compass direction ("9 tiles away, to the north-east", easier),
- only with how far away it is ("9 tiles away"), or
- only with how warm or cold the guess was ("Warm", harder, the default).

Every guessed tile is filled with a colour by closeness, from blue (cold) to red (hot), and shows the distance as a number where the mode gives one (O45). Cooldown, shared or individual secret, the first correct guess received winning and placings by solve order are Guess The Number's (owner, decisions 3–5; [02](02-game-guess-the-number.md) §1, §7, §8).

## 2. Matches and rounds

- A match is always one game, chosen by the host when creating the match (owner, decision 41). A Seasonal Target match runs only Seasonal Target rounds.
- Everything else is [02](02-game-guess-the-number.md) §2 (lobby, waiting area, teams, Quick Test, end of a match, match summary), §4 (round lifecycle), §5.3 (the inactivity limit, owner decision 71), §7 (cooldown), §10 (fairness proof: the secret tiles, the quarter hint, the fallen tiles and the halving windows are recomputed from the seed) and §8 (winning and round end; the host plays along, owner decision 16).
- **Intro line** (owner, decision 36; DECISIONS T109): "Shared target on a 20 × 20 grid" / "Everyone has their own target on a 20 × 20 grid".

## 3. Round settings

Guess The Number's round settings ([02](02-game-guess-the-number.md) §3) apply, except that **Range** and **Show range** are replaced by the grid size; the grid is always shown. Added:

| Setting | Values | Default | Source |
|---|---|---|---|
| Grid size (`target.size`) | 8–30 tiles per side, whole numbers; the grid is square | 20 | Owner, decision 45; the host's round setting, frozen while the round runs. The game's config keeps a width and a height, both the size, so the geometry below is written for `W × H` |
| Answers (`target.feedback`) | `direction` "distance and direction" (easier), `distance` "distance only", `closeness` "warm/cold only" (harder) | `closeness` | Owner, decision 43, default `closeness` by decision 53 (a host's stored choice keeps its value); built as the host's round setting, chosen in the round form and frozen per round: the next round's form keeps the last choice unless the host changes it ([DECISIONS](../DECISIONS.md) O43, which closed O39's "per match", and T59) |

The stops of Leaf Fall (`autumn.minCellsLeft`, default 10, 2–50) and halving (`halving.minCells`, default 16, 4–32) keep their defaults; their maxima lie below the smallest grid's 64 tiles, so on every grid size a fall can remove tiles and halving runs at least once.

## 4. Guessing

A guess is one tile, action `{ value: { x, y } }`: whole numbers 1–30, 1-based, `x` the column from the west edge, `y` the row from the top; row 1 is the north edge. Coordinates are shown as "column 12, row 7", short "(12, 7)". Anything that is not two whole numbers fails the action schema like any malformed intent ([06](06-data-model-api-realtime.md) §4.3). Checks in [02](02-game-guess-the-number.md) §5.1 order, the game's own replacing check 4 and 5:

1. `ROUND_NOT_OPEN` / `ROUND_OVER`, 2. `NOT_IN_ROUND` / `TIMED_OUT` (02 §5.3), 3. `ALREADY_SOLVED` — as 02 §5.1.
4. `OUT_OF_MAP`: the tile lies outside the grid — "That tile is not on the grid." — or outside the round's current halving window (§8.4) — "That tile is outside the target area."
5. `CELL_REMOVED`: the tile has fallen in Leaf Fall (§8.3) — "That tile has fallen."
6. `ALREADY_GUESSED` (`round.repeatGuessRejected`): "You already tried that tile." A malformed action reads "Pick a tile on the grid."
7. `COOLDOWN_ACTIVE`, as 02 §5.1.

Rejections are free and private (02 §5.1). The input says 4–6 at once without sending (as DECISIONS T113): the Guess button stays enabled and pressing it shows the sentence. Receive order: 02 §5.2.

## 5. Feedback (owner, decisions 39, 43 and 45; rule *proposal*)

For a guess `g = (gx, gy)` and the guesser's secret `s = (sx, sy)` let `dx = sx − gx` (east positive) and `dy = gy − sy` (north positive, because row 1 is north), `n = dx² + dy²`. `g = s` is `correct` in every mode. Otherwise every answer carries the **tier** of §7, because the tier is the guessed tile's colour (O45) and the client never computes feedback:

- **`direction`:** `{ distance, direction, tier }`.
  - **Distance** = √n rounded to the nearest whole number, computed exactly in integers: `k = isqrt(n)`, distance `k + 1` if `n − k² > k`, else `k`. √n is never exactly half-way (k² + k + ¼ is no integer), so there is no tie. The smallest wrong-guess distance is 1.
  - **Direction** from the guess toward the secret, one of 8 sectors of 45° centred on N, NE, E, SE, S, SW, W, NW. Exactly, with `a = |dx|`, `b = |dy|`: if `(a + b)² < 2b²` the direction is N (`dy > 0`) or S; else if `(a + b)² < 2a²` it is E (`dx > 0`) or W; else the diagonal given by the signs (NE, SE, SW, NW). These are the boundaries at 22.5° off each axis (tan 22.5° = √2 − 1); a tile can never lie exactly on one, so no boundary rule is needed, and the integer test decides every case.
  - **Shown:** "9 tiles away, to the north-east"; short in the list "9 away, NE ↗"; on the tile the number with a small arrow, "9↗".
- **`distance`** (owner decision 43): `{ distance, tier }`: the rounded distance exactly as in `direction`, with no direction. Shown "9 tiles away" ("1 tile away"), short in the list "9 away"; on the tile the number alone.
- **`closeness`** (the default, owner decision 53): `{ tier }` only: the tier of §7 as a word ("Cold", "Warm", "Burning", "Just missed"; the tile's label says "Just missed — right next to it", DECISIONS T151). The tier word is the answer, so it is shown even with `round.comments` off; the comment line comes on top when they are on. On the tile: the colour alone, no number.

Worked examples on a 20 × 20 grid (diagonal 26.87, §7):

| Guess | Secret | dx, dy | n | `direction` (`distance`: the number alone) | tier |
|---|---|---|---|---|---|
| (4, 14) | (12, 10) | 8, 4 | 80 | 9 tiles, NE (√80 = 8.94; `144 < 32` no, `144 < 128` no → diagonal) | 33.3 %, n > 40 → cold |
| (4, 14) | (17, 11) | 13, 3 | 178 | 13 tiles, E (√178 = 13.34; `256 < 18` no, `256 < 338` yes) | 49.7 %, n > 61 → way off |
| (10, 10) | (12, 12) | 2, −2 | 8 | 3 tiles, SE | `closeness`: n = 8, not > 8 → burning; `distance` and `direction`: d = 3, d² = 9 > 8 → hot (DECISIONS T152) |
| (12, 11) | (12, 10) | 0, 1 | 1 | 1 tile, N | just missed |
| (19, 2) | (2, 18) | −17, −16 | 545 | 23 tiles, SW | 86.9 % → way off |

Feedback travels as in [02](02-game-guess-the-number.md) §6.1 (to the guesser, held by Frost). No candidate area is computed or drawn: no distance rings, no shaded sectors (owner, decision 17); the colour, number and arrow on a tile (§6) only restate its answer.

## 6. What others learn, and the guessed tiles

**During the round a player never sees where another player guessed** (owner decision O213 M5, 2026-12-08): the board shows only the viewer's own guesses with their heat; of another player's guess the views, the room's line and the ranking carry who and when and, where the visibility shows answers, its **heat** (the answer's tier, `heatOf`: "Warm", "Found"), never its tile, its distance, its direction or its comment. The server filters this in the game's player and spectator views and in the engine's room line (`GuessRules.heat`, 04 §4.7); no client receives another player's tile before the round has ended. After the end the result shows every guess, the target and the winning hit (§9). Visibility (`round.feedbackVisibility`, owner decision 8) still decides whether the heat is shown:

| Mode / visibility | Others see in the list and the ranking | Others' guessed tiles on the viewer's grid |
|---|---|---|
| Shared, `own` | "Anna guessed" | none |
| Shared, `numbers` | "Anna guessed" (no tile since O213 M5) | none |
| Shared, `full` | "Anna — Warm", coloured by the heat; the ranking's hottest heat | none |
| Individual | "Anna guessed" | none |

- **Fill:**
  - in `distance` and `direction` mode a 5-step scale from the server's tier (O45): 1 cold (way off, cold), 2 cool, 3 warm, 4 hot, 5 burning (burning, just missed); in `closeness` mode, where the tier is the whole answer, a colour of its own for each of the seven tiers (DECISIONS T151); `correct` its own dark fill with a target glyph ◎;
  - a small legend "Cold ▮▮▮▮▮ Hot" (seven swatches in `closeness` mode) heads the game's panel in the right column (O51);
  - in the guess list a miss's answer is written in its tile's step colour (a text shade of the fill, 4.5:1 or more on the list's rows in both themes), never the platform's green; a found target keeps the platform's colour (O51);
  - the colours are custom properties with a light and a dark value; every fill is at 3:1 or more against the empty tile and the number on it at 4.5:1 or more against the fill, in both themes.
- **Own tiles:** a frame inside the tile, a 2 px ring in the ink colour around the viewer's own colour (the colour of their list rows), seen on every fill at 30 × 30 px in both themes (DECISIONS T151); always all shown. Under Frost an own tile shows the frame with "…" and no fill until its answer arrives.
- **Others' tiles (the result only, O213 M5):** a small corner dot in the one colour the platform's list gives that player (`colors` of the panel props), ringed 2 px in the empty tile's colour so it shows on every fill; the number moves down clear of it (O51).
- **Several guesses on one tile** (the viewer's own during the round, everyone's on the result): the tile shows the closest answer (found, then the nearer tier, then the smaller distance), and its tooltip and label list every guess on it: "column 5, row 5: You — 9 tiles away, to the north-east; Anna — 4 tiles away, to the south". The guess list lists every guess too. Colour is never alone: every tile names its coordinates and its guesses in words.

## 7. Closeness tiers and comments (owner, decision 21; table *proposal*)

- **Which distance:** in `closeness` mode the tier uses the unrounded distance √n; in `distance` and `direction` mode the rounded distance `d` the answer shows (n replaced by d²), so two answers with the same number always have the same colour; only a touching tile rounds to 1, so "just missed" is exact in every mode (DECISIONS T152).
- **Two thresholds:** the tier compares the distance against two thresholds per tier: a share of the grid's diagonal `D = √((W − 1)² + (H − 1)²)` (the farthest two tiles can be) and a minimum in tiles. A guess is in a tier when its distance is more than **both**.
- The share sets the far tiers on large grids, the minimum the near ones on small grids, where a share alone would ask for less than one tile, so all five colour steps occur on every grid size 8–30 (O45). `D` is the full grid's, also in a halving window, so a tier means the same all round. Both columns grow from row to row, so the thresholds stay in order.
- The table is fixed in the game module, not a setting, because Leaf Fall's candidates depend on it (§8.3):

| Tier | Rule (first match wins), decided in integers as 10 000 · n > p² · D² and n > m |
|---|---|
| correct | on the tile |
| justMissed | the tiles touch: `max(a, b) = 1` with `a`, `b` of §5 |
| wayOff | share > 48 % and n > 61 (distance > 7.81) |
| cold | share > 32 % and n > 40 (> 6.32) |
| cool | share > 20 % and n > 20 (> 4.47) |
| warm | share > 12 % and n > 13 (> 3.61) |
| hot | share > 6 % and n > 8 (> 2.83) |
| burning | otherwise (two tiles away) |

What that gives, as distances √n (pinned by `geometry.test`):

| Grid | D | burning | hot | warm | cool | cold | way off |
|---|---|---|---|---|---|---|---|
| 8 × 8 | 9.90 | 2–2.83 | 3–3.61 | 4–4.47 | 5–6.32 | 6.40–7.81 | 8.06–9.90 |
| 20 × 20 | 26.87 | 2–2.83 | 3–3.61 | 4–5.10 | 5.39–8.54 | 8.60–12.81 | 13–26.87 |
| 30 × 30 | 41.01 | 2–2.83 | 3–4.47 | 5–8.06 | 8.25–13.04 | 13.15–19.65 | 19.70–41.01 |

Comments, trend and line picking are [02](02-game-guess-the-number.md) §6.3 through the engine: in the voice of a map and a treasure hunt ("Wrong continent.", "You can almost smell the campfire.", "Next door — knock again!", "Bullseye!"), at least 15 lines per tier, at least 4 trend lines (closer/farther) per tier, each true to its tier and its trend and never against the badge (02 §6.3), a few season lines per tier ("Snowed in right beside it!"), friendly, no digits, never about a name.

## 8. Season specials ([03](03-seasonal-specials.md))

### 8.1 Spring — Spring Herald: two quarters (owner decision 61)

At `opensAt` the hint names two grid quarters, one of which holds the secret.

- **Quarters:** the west half is columns 1 … ⌈W/2⌉, the north half rows 1 … ⌈H/2⌉ (as 03 §2.1's lower half). The second quarter, the decoy, is drawn uniformly from the other three with the round's randomness under `spring/<shared|playerId>`, so the fairness proof recomputes it (§10). The two always travel in the fixed order north-west, north-east, south-west, south-east, never "target first", so nothing a client receives tells the target's quarter from the decoy (05 §3).
- **Words:** "Free hint: the target is in one of the two green quarters, north-west (columns 1–10, rows 1–10) or south-east (columns 11–20, rows 11–20)."; the phone's info line "Hint: NW or SE" in the season colour. Shared: one hint for everyone and spectators; individual: each player their own pair, spectators "Spring Herald: everyone got a free hint." (03 §2.1).
- **Tint:** both quarters' empty tiles are tinted a clear green, the same in both themes (ink 8.5:1 on it), each with a small "Hint" tag on its tile nearest the grid's corner that is inside the target area, so a halving that dims the corner moves the tag (DECISIONS T144; left out while that tile is guessed or fallen); filled tiles keep their fill, and the tint never looks like the hatch of fallen tiles or the faded area outside a halving (O51).
- The hint line stays in the game's panel all round; the list does not repeat it. In a window under 400 px high (a phone with its keyboard open, 375 × 367) the line is a one-line **Hint** button on the plaque that opens the same words as a sheet at the bottom, closed by Close, the button or Escape, as "Fallen (N)" on a phone (owner decision O210 F4), so the board keeps its room. `spring.hintType` does not apply. Intro and info sentence (`GameText.specialRule`): "Everyone learns two quarters of the grid; one of them hides the target."

### 8.2 Summer — Heatwave; Winter — Frost

Platform features, unchanged ([03](03-seasonal-specials.md) §2.2, §2.4). Under Frost the held own tile (§6) and the list row say the answer is arriving.

### 8.3 Autumn — Leaf Fall *(proposal)*

Every `autumn.intervalS`, `autumn.count` tiles fall (default 10), drawn uniformly with the DRBG under `leafFall/<k>` from the **candidates** (owner, decision 37; engine rule 04 §4.7). A tile `c` is a candidate when all hold:

1. `c` lies in the current window (shared mode; the whole grid without halving), or in individual mode in at least one player's current window;
2. `c` has not fallen, is no player's secret, and no player has guessed it in this round (any visibility, as DECISIONS T111);
3. *(removed by O213 M5)* Up to 2026-12-08 a shared secret with visibility `full` kept only tiles that gave every delivered public answer the same answer as the secret. Since another player's answer is no longer public (§6: its heat alone, without the tile), no answer is public in any visibility and no answer narrows the candidates; the fallen tiles therefore tell nothing about others' answers.

- Falls stop when fewer than `autumn.minCellsLeft` candidates (default 10) would remain; the last fall removes only as many as that allows.
- Fallen tiles are hatched on every grid (a pattern, not colour alone), listed in the Fallen tiles panel and named in the special's list row ("Leaf Fall: 10 tiles fell.", from the second fall on "Leaf Fall: 10 tiles fell (fall 2).", so the rows differ, DECISIONS T140); a fallen tile is refused at no cost (§4, check 5).
- Intro and info sentence: "Every so often, some tiles without a target fall off the grid."

### 8.4 Halving *(proposal)*

Offered on a real halving day as [03](03-seasonal-specials.md) §4. Every `halving.intervalS` the current window `w × h` (at first the whole grid) is replaced by one of about half the area.

- **Size and position:** the longer side is halved, rounded up (width on a tie). Its position is drawn uniformly with the DRBG under `halving/<k>/<shared|playerId>` among all positions of that size that lie inside the current window and contain the secret, so the secret is always inside and not predictably central.
- **Stop:** halving runs only while the current area is larger than `halving.minCells` (default 16; on 20 × 20: 10 × 20, 10 × 10, 5 × 10, 5 × 5, 3 × 5).
- **Who:** shared: one window for everyone, spectators included; individual: each player's own window around their own secret, the same size for all, and the room line says only the size ("Halving: every target area is now 10 × 20 tiles").
- **Shown window:** the whole grid stays shown (no zoom, O45); the tiles outside the window are dimmed, and a line in the game's panel names the window ("Target area: columns 6–15, rows 1–20"); before a halving no line repeats the grid's size (O51). Guesses and fallen tiles outside it stay visible but dimmed.
- **Guesses** outside the window: `OUT_OF_MAP` (§4); the selection is clamped to the window, and a tile outside it cannot be selected (§11). Only empty tiles outside it are dimmed; a guessed one keeps its colour and number (DECISIONS T151).
- **With Leaf Fall:** halving runs first at the same instant (03 §1 rule 6); candidates count only inside the window(s), so a halving can end the falls by the `autumn.minCellsLeft` stop; fallen tiles inside the window stay fallen.

## 9. Winning, closest miss and the result

Winning, placings, margin and points are [02](02-game-guess-the-number.md) §8–§9. End line: "Walter hit the target first — after 9 guesses."; the margin "Hit the target 0.4 s before Anna."; a player who hit their own target (individual mode) reads "You hit the target." in place of the input row and keeps the board in view, read-only, for the rest of the round (the game's words for finding, `found`, owner decisions O136, O137; T78). Every platform text that names finding takes those words: "Everyone hit the target." ("Everyone still in the round hit the target." when some are out of time), the round's list "Anna hit the target — place 2.", the refusal "You hit the target already." and the chat's line "Round 4: Walter hit the target first — the target was (12, 10)" ([07](07-integration.md) §2).

- The **closest miss** (shared, with a winner and no second hit in the margin window, owner decision 22) is the wrong guess of another player with the smallest `n`, the earlier on a tie: "Closest miss besides the winner: Anna, right next to the target (13, 11)." when it touches, else "Closest miss besides the winner: Anna, 3 tiles away (9, 10)."
- A time-up result without a winner shows the round's closest guess instead, "Closest guess: …" (DECISIONS T145).
- **In the room** (owner, 2026-12-08, O213 M4, O214 N5): the result room's object is the board with the target and every guess (the winning hit on the target), in the board's room ([02](02-game-guess-the-number.md) §9), large at the left with the podium and the placings beside it (§11); the game draws no backdrop of its own behind the podium.

The **result grid** is the same tile grid, square and as tall as the result screen's box leaves free (the round's board box and measuring, O51): the secret tile ringed in the season colour, its coordinates in text ("Target: column 12, row 10"), and every guess of the round on its tile (filled, framed or marked as in §6; nothing is secret any more), the legend and the fallen tiles hatched. Individual mode: the viewer's grid shows their own target and their own guesses (another player's answers are about their own target); every player's target and guesses are listed in text, as 02 §9.

## 10. What a spectator sees

As [02](02-game-guess-the-number.md) §11, with the grid: no player's tile during the round (O213 M5), the list and the ranking giving their heat under shared `full`; fallen tiles hatched; the shared quarter tinted and the shared window (tiles outside dimmed); individual: only the count or size lines; never a secret tile, an individual quarter or an individual window. The spectator's grid fills the stage like the player's input.

## 11. Player screen

Layout, top bar, banner, list, intro and accessibility follow [02](02-game-guess-the-number.md) §12 and the round's focus mode (O46); the grid is the input and takes the round's stage:

- **One screen** without a page scrollbar at 1280 × 720 and 390 × 844, light and dark; only the list scrolls inside its box. The intro, the round and the result fit the screen as [02](02-game-guess-the-number.md) §12 (owner decision O111): the round needs no scale: on a desktop the board takes the stage's height by its own measuring (O51); on a phone the board and the input are its fixed parts, and where the screen is too short for them and the list (a 375 × 667 phone, or a phone with its on-screen keyboard open) the list gives its rows first, down to its head, then the board shrinks, so the input stays on the screen (T394); the result is one screen too, its first part (the grid as tall as the box leaves free) under the slim bar and the rest with the waiting area in the result's area under the bar, which scrolls, never the page.
- **Grid:** one CSS grid of square tiles, as large as the stage allows:
  - the platform hands the input its stage (the left column at full height) and the input draws the grid there through a portal (O51); the grid box is a size container and the grid the smaller of its width and height, square; no viewport arithmetic;
  - on the 20 × 20 grid that is about 30 px a tile at 1280 × 720 and about 48 px at 1920 × 1080; on a phone the grid sits under the info line at the full width minus 8 px a side, about 18.7 px a tile at 390 px, with the list under it taking the rest: at least four rows where the screen has the room for them under the full-width board, otherwise as under "One screen" above (DECISIONS T141, T144, T394; owner decision O112). The whole grid is always shown (no zoom);
  - numbers are left out on tiles under 20 px (`NUMBER_MIN_PX`, O51, measured with a ResizeObserver): those show colour and marks only; the tooltip, the label and the loupe still give the numbers.
- **Selection:** a click or tap selects the tile; the marker is a thick outline outside the tile in the text colour (unlike the own frame inside it). The selection is local only: nothing is sent until Guess.
  - A fallen tile or one outside the target area is never selected (a click, the loupe, the fields): the selection stays and the view says "That tile fell." or that it is outside; the arrows step past fallen tiles; Guess is disabled while the selected tile cannot be guessed (DECISIONS T151).
  - The grid is focusable as one stop (`aria-activedescendant` names the selected tile): the keyboard arrows move the selection, Enter guesses. A read-only grid (the result, the spectator's, the board of a player who hit their target) is one stop too, no tile a stop of its own: the arrows move a cursor, shown as the selection while the grid has the focus, from the target or else the first guessed tile (owner decision O140).
- **Coordinates as text:** "Selected: column 12, row 7" above the Guess button, read out live (`aria-live="polite"`). On a desktop the compact **Column** and **Row** fields and four arrow buttons N, W, E, S (44 × 44 px, "Move north" … for screen readers) are a second way to aim, behind a **Type coordinates** toggle, closed at first (Escape closes it, O51). During the cooldown the Guess button reads "Wait 6 s" (`buttonText`, T125).
- **Phone and loupe:** on a narrow viewport (under 900 px) or with a coarse pointer, and tiles smaller than 44 px, the whole grid stays visible and the first tap opens a **loupe** over it: about 5 × 5 tiles around the tap (clamped at the edges), each at least 44 px, with the same fills, numbers and marks.
  - A tap in the loupe selects that tile; the loupe holds the Column and Row fields, the arrow buttons and a Close button (Escape closes it too); its window stays put while the selection is inside it and follows once the selection leaves.
  - Guess, always visible outside the loupe, sends and closes it. With tiles of 44 px or more a tap selects directly. Outside the loupe a phone shows no fields or arrows, for space.
- **Desktop (O51):** the stage on the left at full height holds only the grid, a square; the right column takes all the room beside it, at least 340 px (556 px at 1280 × 720, 836 px at 1920 × 1080, DECISIONS T195), so a list row shows its answer and the whole comment on one line at 1920 × 1080 and wraps the comment to a second smaller line at 1280 × 720 instead of cutting it (T194); a special's banner in the list head wraps, never cut.
  - The column holds, top to bottom, the game's panel (legend, window line after a halving, hint, Fallen tiles), the guess list and the input row (selected tile; cooldown ring and Guess; a refusal; the Type coordinates toggle). No grid-size line and no "Last guess" line: the grid and the list carry them.
- **Phone:** the slim bar, the compact game panel, the list's newest rows, the stage with the grid taking the rest of the height, and the input row at the bottom. The Fallen tiles panel is a "Fallen (N)" button that opens a sheet, as DECISIONS T115.
- **Players by tag (owner decision 62):** a round can have 20 or more players, so a player is named by their tag, not by colour alone:
  - each guessed tile of 20 px or more shows its guesser's tag in its corner ("you" for the viewer, else the number as public views show it, p1, p2 …, a Quick Test bot b7), and the same tag starts that player's list rows;
  - a colour and a marker shape support it, eight colours that share no hue with the heat scale times three shapes (filled dot, ring, square), 24 combinations handed out in join order, also beside the name in the list and the Players panel;
  - on the result's grid (others' tiles show only there, O213 M5) hovering or focusing a list row highlights that player's tiles and fades the other guessed tiles; hovering or focusing a tile highlights that player's rows; on a phone a tap on a row highlights for 3 s;
  - below 20 px (a phone's 20 × 20 and 30 × 30 grids) the tag is not drawn on the tile; the highlight and the loupe, which shows the tags at its large tile size, carry it (DECISIONS T196).
- **Result:** the result room (O214 N5): the board is the room's object, with the target and every guess. On a desktop it stands at the left over the stage's and the placings' rows (448 px high in the 1280 × 720 picture), the podium and the placings in a 23rem column at its right; on a phone the board takes the height the head, the podium and the placings leave on the screen (O214 N7, replacing the square as wide as the card of T195), the placings below it one line a row ("–" for took part, "Pts" for Points), "dev-host (you)" whole (DECISIONS T211). The result's grid carries the players' tags and the row↔tile highlight of the round, with its placings rows (T211). The viewer's own list rows show the "you" tag once (T204).
- Never colour alone: own tiles by frame, others' by their tag and name, fallen tiles by hatch, answers always in words on the tile's label and in the list. A tile's accessible name starts with what it shows, the number and then its corner tag, then its position and its guesses ("9, b1, column 4, row 4: Anna — 9 tiles away"; WCAG 2.5.3, owner decisions O135, O140). In dark the corner tag's text is the theme's text colour on its marker's card, at 4.5:1 or more (O140).

### 11.1 Round screen: the target room (owner decision O208)

The scene of [02](02-game-guess-the-number.md) §12.1 (standings left, each line and ranking row with the player's bust, O212 K2, ranking right with the own row pinned unless it is the first row, O209, the board whole in view down to 1024 × 600 with or without an open panel, E1, the guess control as a bar under them, the phone order there). On a desktop the room is one composition designed at 1280 × 720 and scaled as a whole at every other size (O211 H5, 02 §12.1), its reference the room's own size there, the shared one (@smg/ui sceneFrame.css, DECISIONS O271), so the board's tiles follow the height above the chat's dock (scale 0.675 at 1024 × 600, 1.526 at 1920 × 1000; its smallest text 14.0 px at 1024 × 600, the "Hint" tags at the picture's 20 px text; a tile's player tag follows the tile, T196): the grid of §11 framed as a board on the wall of a room of its own, as large as the centre allows; the viewer's own guess flies to its tile as a dart (no other tile is on the board, O213 M5). A ranking row: place, name, the hottest guess's heat as a swatch and in words (never its tile), the tries. The chat is docked under the round and the result, with the website's call (§11, DECISIONS O271). On a short phone (under 700 px high: 375 × 667, the keyboard open) "Log (N)" is a button at the input bar's end, which has the room beside the selected tile and Guess, instead of a row of its own over the room; a special's banner keeps that row while it shows (O209, E3). The rest of §11 (selection, loupe, tags, coordinates) holds.

## Decided while building (proposals)

- Tiers are decided in whole numbers (10 000 · n against p² · D², and n against the minimum), so no tile is placed by float rounding.
- A server `OUT_OF_MAP` for a tile inside the grid reads "outside the target area"; the input checks fallen and repeated tiles locally and keeps the selection inside the target area.
- In individual mode Spring Herald also sends the room a line "everyone got a free hint." (`HintGiven` with `quarters: null`).
- The secret is stored with the round's answer rule (feedback mode and grid size) beside its tile, because the engine's `answer(value, secret)` gets no state; only the tile ever reaches a view, after the end.
- Tiles take each player's list colour and name from the panel props (`names`, `colors`); "Another player" is gone.
- (O45) The tier table gained a minimum in tiles per tier (§7): with shares alone, `hot` and `burning` could not occur below about 30 × 30 and an 8 × 8 grid had no `warm`. The action schema takes 1–30 per coordinate. The conformance kit plays on the largest grid, 30 × 30.
- (O51) Every sentence a player sees says tiles and grid: the refusals, the answers ("9 tiles away"), Leaf Fall's line, the Fallen tiles panel and the closest miss; internal names and event types keep "cell" (`CellsFell`, `CELL_REMOVED`).
- (O51) The list rows carry the answer's own tier, prefixed `st-` (`data-tier="st-warm"`), so the game's styles colour only its own answers in the platform's list; the comment's tier (null with comments off) is not used for it.
