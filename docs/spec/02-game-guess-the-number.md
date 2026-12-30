# 02 — Game Design: Guess The Number (fast mode)

> Part of the Seasonal Mini Games specification. Index: [README](README.md).
> Every number in this document that the owner did not give is a setting with a default, a minimum and a maximum ([08](08-admin-settings.md)). The value shown here is the default.

## 1. The game in one paragraph

The server picks a secret whole number in a range (default 1–1 000). Players type guesses. After each guess the server answers whether the secret is higher or lower (§6). A player may guess whenever they want, and after each accepted guess a waiting time, the **cooldown**, applies to that player (owner, decision 3). With a **shared secret** everyone searches the same number, and the first correct guess the server receives wins. With an **individual secret** every player has their own number, and placings follow the order in which players solve them (owner, decisions 4 and 5).

**Fast mode** is the timing class of this game: per-player cooldown, no global tick. The platform enforces cooldowns for every game that declares this timing class ([04](04-software-architecture.md) §4.3). Long-running games keep their own timing (owner, decision 3) and are not part of v1.

## 2. Matches and rounds

- A host (permission `match.create`) opens a **match** for one game, chosen when creating it (owner, decision 41): here `guess-the-number`; the other games ([02b](02b-game-safecracker.md)–[02d](02d-game-seasonal-target.md)) run their matches by this section too.
  - Every round of a match is of the match's game; the lobby, the Play list and the match summary name it.
  - The match lifecycle is Bingo's (Bingo 01 §7.6 start rules, Bingo 01 §13 cancelled-match page), with one difference: a match is not a fixed tournament. It is a lobby in which the host runs **rounds**, one after another, until the host ends it or it closes itself.
- **End of a match** (owner, decisions 27 and 28):
  - The host ends the match from the host menu ("End match", confirmed with "End this match for everyone? A running round is aborted."); a round only set up or running is aborted, the ended rounds keep their results and points.
  - A match with no round for `match.lobbyIdleCloseMin` minutes (default 60, [08](08-admin-settings.md) §4) closes itself the same way, counted from the later of its creation and its last round's creation or end; a round counting down or open is never closed, and a server that starts closes overdue matches at once (DECISIONS T83, T84).
  - Afterwards every player and spectator sees the **match summary** at the match's address: how it ended ("The host ended the match.", "The match closed after 60 minutes without a round."), the rounds played, each player's total points and wins in standings order, the team standing over the match (a team match only, owner decision 34), and a link back to Play (DECISIONS T85).
  - The summary fits one screen without a page scrollbar at 1280 × 720 and 390 × 844 for up to 12 players: on a desktop the standings on the left and the rounds played, the teams and the link on the right, in compact rows; on a phone one column; with more players than fit, only the standings table scrolls, inside its own box (DECISIONS T116).
- Players join the match from the lobby. Joining the match does not put a player into a round that is already running. They watch it and play from the next round.
  - **The lobby page** (owner, 2026-12-04, DECISIONS O182 to O184): one screen without a page scrollbar on a desktop. Its chat is the same docked strip as under a match (the kit's `DockedScreen`: the strip under the page, the low layout under 760 px of window height, on a phone the bar with its sheet), not a column of its own; the page has one column, for a host two (the welcome over the matches, and the form that opens a match). The welcome box (title, greeting, match code, Go) is small, in the kit's tokens, so at least one open match shows whole under it for every viewer at every sweep size (the lobby's sweep floor); a box shows a scroll bar only when its content does not fit. The match list and the form fill the height down to the chat strip (O188): with "No match is open right now" or a few matches the list has no scroll bar, for every viewer at every sweep size. The form shows only what an ordinary match needs, the game, the title, the team match switch and the button; "Players at most" and "Show on the website" are behind "More settings", closed by default (owner, 2026-12-05, O198), so the closed form fits at 1280 × 720 and 1920 × 950 without a scroll bar; open, it may scroll inside its box. The values behind the fold are sent as ever, and a field with an error behind it opens it and takes the focus.
  - **The waiting page** (owner, 2026-12-04, O189, O190): a match's page before a round and while the next is set up keeps the app header and has the same docked chat strip below as the round, the result and the lobby (on a phone the bar with its sheet), no column of its own. In a wide window the waiting area takes the whole width in two parts side by side, what the player does (state, pre-picks, team) and who is here, each scrolling inside itself only where its rows do not fit. **In the game's room** (owner, 2026-12-08, O213 M3): "Before the round" stands in the game's own room (Mind Games' casino room, Guess's studio, Safecracker's vault, Bomb's bunker, Target's board room; the game names it, `room` in the registry's web half, 04 §4.6), without white boxes (O214 N6): its title, the explanation, "Players" and the player's part are plain text on the room's ground, in the room's ink for its ground (light on a dark room); the four team buttons in one row (a phone's too); what teams are for in two short lines; the players stand as their figures, the viewer's crowned, in a team match grouped by team, each group standing on the floor under its small caption (the four, then "No team yet", each with its count), the name whole under the figure (wrapping, never cut), its team icon and "online" or "away"; a player who picks walks over to the new group (not under reduced motion); without teams one group. The player's part is the narrow column and the figures the wide one. Beside a result the area is a frameless column. Its rows are compact (the kit's dense-list gaps and row floor; selects and buttons keep their 44 px target), a game's pre-picks in as many columns as fit. "Join match" or "Leave match" is in the head row with the title, the game and the code, not a row of its own (owner, 2026-12-05, O194); beside a result it is at the right end of the "Next round" heading's row (owner, 2026-12-23, O309). On every screen that has the docked chat (the lobby, this page, the round, the result, the pause) the strip sits at the window's bottom edge above the build badge, the content above it taking the height (O192); a box shows a scroll bar only where its content does not fit the space the screen can give it (O196).
- **Waiting area** (owner, decision 23):
  - Before a round, and between rounds under or beside the last result, the match page shows whether the next round is set up and who starts it, every player with their team (icon and name, or "no team yet"; in a match without teams no team at all, owner decision 34) and, apart from it, their connection (a dot and "online" or "away"; filled or hollow, so not by colour alone).
  - A player chooses their season team once and keeps it for the whole match (owner, decision 26): until their first round the area says what the teams are for (in shared rounds the winner's team gets a point; the team is kept for the whole match; without a choice the player joins the smallest team when their first round starts) and shows the four team buttons with the viewer's team clearly marked (pressed, in its season colour, its icon in the button's text colour, with a check).
  - From the player's first round on there are no team buttons, a change is refused with `TEAM_LOCKED`, and beside a result the area holds only the next-round status line and the player list (DECISIONS T82, T85).
  - A round the host has set up but not started waits here too; the round view takes over from its countdown.
  - On a wide screen the waiting area sits beside the result, on a phone under it (DECISIONS T79).
  - The match chat is not part of it: a panel of its own with its own heading under the waiting area (beside a result: "Next round" first, then "Chat"), and on a phone behind its "Chat" button as in the round view; the same before the first round (DECISIONS T116).
- **Quick Test** (development builds, owner decision 24): with "Start from the lobby" (on by default) it creates the match and its round with the form's settings and opens this waiting area with the owner as host and player; the bots join one after another over about 2 s, each with a season team the seed picks; the owner picks a team and starts the round from the host menu, and countdown and round run as in any match. With it off, the round starts at once. The seed decides the secret and the season either way, and the bots' guesses and choices, their pauses and teams too (the same seed, the same moves; DECISIONS O187), and the bots play every round of the match (DECISIONS T80).
- Before each round the host sets the round's settings (§3). They are frozen when the round is created and never change while it runs. The only exceptions are changes made by a special, which apply to everyone at once ([03](03-seasonal-specials.md)).
- Players needed to start a round: 2 (`match.minPlayersPerRound`). Players per match: at most 500 (`match.maxPlayers`).

## 3. Round settings (chosen by the host per round)

| Setting | Values | Default | Source |
|---|---|---|---|
| Secret mode | `shared` or `individual` | `shared` | Owner, decision 5: chosen per round |
| Cooldown | 3 s – 60 s, whole seconds, the same for every player | 10 s | Owner, decision 3: range 3–60 s |
| Inactivity limit | 0 (off) or 20 s – 600 s, whole seconds: a player without a guess for this long is out of the round (§5.3) | 60 s | Owner, decision 71 |
| Inactivity warning | 5 s – 590 s, whole seconds, below the limit: from then on the player sees the countdown to the limit (§5.3) | 30 s | Owner, decision 71 |
| Range | lowest and highest number, both inclusive, each from −1 000 000 to 1 000 000, at least 10 numbers; negative numbers are allowed | 1–1 000 | Owner, decision 18 |
| Show range | shown or hidden: a hidden range reaches no client until the end (§5.1, §12) | shown | Owner, decision 19 |
| Season | `inSeason` (follow the website) or one of the four seasons | `inSeason` when the feed is available, otherwise the host must pick | Owner, decision 6 ([03](03-seasonal-specials.md) §3) |
| Season special | on or off | on | [03](03-seasonal-specials.md) §2 |
| Halving round | on or off; offered only on a halving day | off | [03](03-seasonal-specials.md) §4 |
| Season teams | on or off; shared mode only | on | [03](03-seasonal-specials.md) §5 |
| Feedback visibility | `own`, `numbers` or `full`; shared mode only | `full` (§6.2) | Owner, decision 8: default `full`, host may change it per round |
| Closeness comments | on or off (§6.3) | on | Owner, decision 21 |
| Countdown before opening | 3 s – 30 s | 10 s (*proposal*, so the intro screen can be read, [question (ab) in the archived list](../archive/OPEN-2026-12-22.md)) | Setting |
| Longest round | 1 min – 60 min | 10 min | Setting |

The host's form offers only values inside the bounds an admin set ([08](08-admin-settings.md)). The server checks them again.

## 4. Round lifecycle

```
 created ──► countdown ──► open ──► ended
    │            │           │
    └────────────┴───────────┴──► aborted   (host or system ends it without a result)
```

| State | Entered when | What happens |
|---|---|---|
| `created` | The host submits the round form. | Settings are frozen. The server generates the round seed and derives the secret or secrets from it ([04](04-software-architecture.md) §5.4). If the fairness proof is on, it publishes the commitment (§10). |
| `countdown` | The host presses **Start round**, or immediately after creation if the host chose "start now". | The **roster** is frozen: every match player who has an open connection to the match at that moment, the host included (owner, decision 16: the host plays along; a player who drops later stays on the roster), each with their match team (one without is placed now, decision 26). The host joins their own match as a player when opening it. The server announces `opensAt` as an absolute server time = now + countdown. Spring Herald's free hint is delivered at `opensAt` ([03](03-seasonal-specials.md) §2.1). |
| `open` | The server clock reaches `opensAt`. | Guesses are accepted (§5). Special timers start counting from `opensAt`. |
| `ended` | An end condition is met (§8). | No more guesses are accepted. The secret is revealed, placings are fixed and standings are updated (§9). |
| `aborted` | The host aborts, or the system does (for example a shutdown that could not resume the round). | No placings, no points. The round shows its own end page with the reason and who ended it (Bingo D17 wording). |

A round is recovered from its event log after a server restart, as Bingo matches are (Bingo 02 §5.2). Time that passed while the server was down counts as round time. Cooldowns that ran out in the meantime are over.

## 5. Guessing

### 5.1 Who may guess

A guess is accepted only if all of these hold, checked in this order. The first one that fails decides the rejection code ([06](06-data-model-api-realtime.md) §4.3):

1. The round is `open` (`ROUND_NOT_OPEN` before `opensAt`, `ROUND_OVER` after the end).
2. The guesser is on the round's roster (`NOT_IN_ROUND`) and not out of it for inactivity (`TIMED_OUT`, §5.3).
3. In individual mode, the guesser has not solved their number yet (`ALREADY_SOLVED`).
4. The value is a whole number inside the round's **current** range ([03](03-seasonal-specials.md) §4 can shrink it) (`OUT_OF_RANGE`). With the range hidden (owner, decision 19) this check does not apply: any whole number from −1 000 000 000 to 1 000 000 000 is accepted and answered `higher` or `lower`, and starts the cooldown, because `OUT_OF_RANGE` would tell where the range is (DECISIONS T53). The input takes whole numbers in that span in both cases.
5. The value has not been removed by Leaf Fall (`NUMBER_REMOVED`).
6. The guesser has not guessed this value before in this round (`ALREADY_GUESSED`) (a repeat costs nothing and tells nothing).
7. The guesser's cooldown has ended (`COOLDOWN_ACTIVE`, with the time it ends).

A rejected guess does not start a cooldown, is not counted, and is not shown to anyone but the guesser. A guess that fails a check is never held back and retried later. The client sends it again if the player wants.

### 5.2 Receive order

The server puts every guess of a round into **one queue for that round**, in the order it takes the messages in. It processes them one at a time in that order ([04](04-software-architecture.md) §5.2). Each accepted guess gets the next **receive number** (`receiveSeq`, 1, 2, 3 …) and its **receive time** from the server clock. The client's clock and any time the client sends are ignored.

### 5.3 Inactivity (owner, decisions 71–75)

A player who makes no guess for the round's inactivity limit is out of that round. It applies in shared and individual mode, in every game, the host included; spectators and players not on the roster are not affected. Being out applies to that round only: the player plays the next round normally.

- **The clock** runs only while the player may guess.
  - It starts when the round opens, and starts again once their next guess may be sent: when the cooldown of their last accepted guess is over (a game's longer wait included, such as Bomb Defusal's explosion penalty, [02c](02c-game-bomb-defusal.md) §5.2) and, under Frost, once its answer has arrived ([03](03-seasonal-specials.md) §2.4), whichever is later.
  - While an accepted guess waits for its cooldown or its answer the clock stands still, so Heatwave, Frost and penalties never count against the player.
  - Only accepted guesses count; a rejected one changes nothing (§5.1). The roster is frozen at the countdown (§4), so nobody joins a running round's clock later.
- **The warning:** from `round.inactivityWarnS` after the clock's start the player sees how long is left for their next guess, counting down.
- **The limit:** at `round.inactivityLimitS` after it the player's countdown ends.
  - A guess the server receives up to 2 s after the limit still counts, for network delay, and starts the clock again like any accepted guess; one received later is refused (owner decision 72).
  - So the server marks the player "timed out" for the round at the limit plus those 2 s (`PlayerTimedOut` in the round's log, with that time as its time, so a replay or a restart gives the same log; DECISIONS T267, T274). The grace is the server's alone: the countdown the player sees ends at the limit itself.
  - A limit whose grace ends at or after the round's longest time does not apply: the round ends with "time is up" first. With the limit 0 nobody is timed out.
- **A late guess** from a timed-out player is refused with `TIMED_OUT` ("Out of time this round. You can play the next round."). The player keeps watching the round with their own guesses.
- Only the affected player sees their own countdown; the others see "timed out" once it happened (owner decision 73). The server sends a roster player their own deadlines only (`ownInactivity.warnAt`, `ownInactivity.outAt`, absolute server times, in the player view), never another player's, and a spectator or guest none; every roster row carries `timedOut`, and the round state the round's limit and warning as settings (DECISIONS T275). It sends them as it sends `cooldownEndsAt` ([06](06-data-model-api-realtime.md) §3.1); the client only shows them.
- **Placings and end:** a timed-out player is listed as "timed out", without a place and without points; they no longer hold up the end (§8).
- **On the screen** (§12, DECISIONS T270):
  - From the warning point one line at the input row (on a phone at the top of the action dock), "30 s left for your next guess", counting down every second in the warning colour, announced once to a screen reader at the warning point.
  - Once timed out, the input row gives way to "Out of time this round. You can play the next round." while the player keeps watching.
  - The Others panel, the phone's Others line, the round's list ("bot-02 is out of time.") and the placings say "timed out"; an individual round that ends because everyone still in it solved says "Everyone still in the round found their number." (a game with its own words for finding says those, "Everyone still in the round hit the target.", O137)
  - The host's round form shows both settings with their help lines, the limit taking 0 for off (DECISIONS T271); so does every other place a round is set up, the Quick Test form included, and the next round's form starts from the last round's limit and warning, like the kept season (owner decision 75; DECISIONS T209, T277).
  - A value or pair a form or the server refuses is named under its field in one clear sentence, the same in the host form, the Quick Test and the admin's settings, such as "The warning must be shorter than the limit." or "Must be between 20 and 600, or 0 for off." (owner decision 74; DECISIONS T276).

## 6. Feedback

### 6.1 The feedback rule

For an accepted guess `g` and the guesser's secret `s`:

| Case | Feedback |
|---|---|
| `g < s` | `higher` — "The number is higher than 412." |
| `g > s` | `lower` — "The number is lower than 412." |
| `g = s` | `correct` |

Feedback goes to the guesser. Without Frost it is sent as soon as the guess is processed. With Frost it is sent after the Frost delay, its release riding in the round's next batch ([03](03-seasonal-specials.md) §2.4, [04](04-software-architecture.md) §5.3). No narrowed range is shown, neither the player's own nor a shared one (owner, decision 17): the server computes none and no view, frame or contract carries one. Each player sees their own past guesses with their answers in the round's one list, highlighted as their own (owner, decision 20; §12).

### 6.2 What other players learn in shared mode

Setting `feedbackVisibility`, chosen by the host per round. The default is `full` (owner, decision 8):

| Value | Every other player sees for each accepted guess |
|---|---|
| `own` | That a player guessed, and that it was not correct. Not the number. |
| `numbers` | The player and the number guessed. Not the feedback. |
| `full` (default) | The player, the number, the feedback and its closeness comment (§6.3). The search becomes a fully shared one: everyone reads every answer in the round's list (no narrowed range is computed, decision 17). |

In individual mode other players always see only that a player guessed, plus their solve and placing. Their numbers and feedback mean nothing for anyone else.

All of it is shown in one list: every guess the viewer may see and the round's events, with the viewer's own guesses highlighted (owner, decision 20, §12).

### 6.3 Closeness comments (owner, decision 21)

Every accepted guess gets a short English comment on how close it came, when the host has the comments on for the round (`round.comments`, default on).

- **Tier.** The server computes a tier for each accepted guess from the distance relative to the round's range, `d = |guess − secret| / (high − low)`, so a tier means the same in a 1–100 and in a −1 000 000–1 000 000 round (DECISIONS T70).
  - The tiers: **way off** (`d` > 50 %), **cold** (25–50 %), **cool** (10–25 %), **warm** (3–10 %), **hot** (1–3 %), **burning** (under 1 %, more than 2 away), **just missed** (1 or 2 away), and a correct guess. The thresholds are admin settings, proposals ([08](08-admin-settings.md) §3).
  - With a hidden range the same formula uses the hidden bounds; a guess outside them gets **way off**, and no comment states the bounds or the range's size.
  - The client never computes a tier and never receives the secret.
- **Who sees it.** The tier and its comment travel with the feedback: to the guesser with their answer, held by Frost exactly as long ([03](03-seasonal-specials.md) §2.4), and to others exactly where §6.2 shows them the answer. A viewer sees a comment exactly when they see that guess's higher or lower (DECISIONS T73).
- **Lines.** A catalogue in the game module holds at least 25 lines per tier, 15 for a correct guess and at least 4 per trend direction and tier (see Trend), plus a few that only a round of their season uses. Several phrases serve each heat state, each true to the state shown.
  - They are friendly and playful, teasing at the far end ("Well, that wasn't it."), never insulting, never about a name, without profanity and without digits, and they keep to the seasonal theme (weather, nature, the seasons; no sea, ships, islands, captains or space).
  - Lines within a tier are drawn at random, so two guesses of one tier may get lines that sound a little nearer or farther than each other; only the tier says how close a guess is.
- **Trend.** When the player's previous guess in the round is in another tier, the comment may react to the change instead, in `comments.trendPercent` % of such guesses. The trend compares the two tiers (DECISIONS T71), and the phrase is per tier: a "closer" and a "farther" set for each tier a guess can land in, each line true to both its tier and its trend ("Warmer than before, but still cold."), so a phrase never contradicts the heat badge beside it.
- **Choice.** The line is chosen with the round's randomness (seeded rounds and the Quick Test replay the same lines), and no line of a pool comes back in a round until every line of that pool was used (DECISIONS T72).
- **What it tells.** Tiers tell more than higher or lower, and with a hidden range many tiers together hint at its size; the owner chose this ([05](05-security-threat-model.md) §10).

## 7. Cooldown (owner, decision 3)

- After a guess is accepted, the guesser's cooldown runs from its receive time: `cooldownEndsAt = receivedAt + cooldown`. A guess received at or after `cooldownEndsAt` passes check 7.
- The cooldown value is the same for every player of the round. Only Heatwave changes it, for everyone at the same moment ([03](03-seasonal-specials.md) §2.2). The value that applies to a guess is the one in force at that guess's receive time.
- There is no global tick. Players are never made to wait for each other or for a shared clock, only for their own cooldown.
- The server sends `cooldownEndsAt` (absolute server time) with every accepted guess. The client shows a countdown ring from it, corrected by the clock offset it measured at connect ([06](06-data-model-api-realtime.md) §4.1). The ring is only a display. The server enforces the cooldown (§5.1 check 7, [05](05-security-threat-model.md) §2).
- A player's first guess in a round has no cooldown before it.

## 8. Winning and round end

### 8.1 Shared secret (owner, decision 4)

- The winner is the player whose correct guess has the lowest receive number. Ties cannot happen: receive numbers are unique per round.
- The round ends at that guess. Guesses behind it in the queue are answered `ROUND_OVER`, as are guesses received later.
- **Placings:** the winner is 1st. Everyone else on the roster is listed below as "took part", with their number of guesses and without a place; a player out for inactivity as "timed out" (§5.3). A round without a correct guess has no winner.
- When every roster player has timed out (§5.3), the round ends without a winner, reason "no players left".

### 8.2 Individual secret (owner, decision 5)

- A player who guesses their own number has **solved** it. Their placing is the order of their correct guess in the round's receive order: the first solver is 1st, the next 2nd, and so on. Ties cannot happen.
- A solved player cannot guess again in the round. For the rest of the round they keep the player view with their own guesses, answers and comments; the input row is replaced by a short notice with their place ("You found your number — place 2."), or, in a game with its own words for finding, by that alone ("You hit the target.", 02d §9, owner decision O136); a board game's board stays in view, read-only (T78). Other players' guesses still follow the visibility setting (§6.2), so a solved player learns nothing new about anyone else's number (owner, decision 25).
- The round ends when every roster player still in the round has solved (a player timed out for inactivity, §5.3, no longer holds it up; when every player timed out, with reason "no players left"), when the longest round time is reached, or when the host ends it.
- **Players who did not solve:** listed after the placed players as "not solved", without a place; a player out for inactivity as "timed out", without a place and without points (§5.3).

### 8.3 Other end conditions (both modes)

| Condition | Result |
|---|---|
| Longest round time reached (`opensAt` + `round.maxDurationMin`) | `ended`, reason "time is up". Placings as above; shared mode then has no winner. |
| Host presses **End round** | `ended`, reason "ended by the host". Placings as far as reached. |
| Host presses **Abort round** (with a reason) | `aborted`: no placings, no points (§4). |
| Every roster player left the match | `ended`, reason "no players left". |
| Every roster player timed out for inactivity (§5.3) | `ended`, reason "no players left"; no winner. |

## 9. After the round

- **Reveal:** shared mode shows the secret to everyone. Individual mode shows every player their own number and lists every player's number in the result. The result names the round's range, which reveals a hidden one (DECISIONS T52). If the fairness proof is on (§10), the round seed is published as well.
- **Result screen:**
  - The end reason in plain words ("Walter found it first — after 9 guesses.") and the placings (§8).
  - **The result room** (owner, 2026-12-08, O213 M4, made a room like Mind Games' by O214 N5): the game's room (its `room`, §2) is the result's ground. Across the top, under the end in words and the fairness proof, a wide stage: the podium with the full figures of the placed players only, laughing, up to three (the first in the middle on the highest step, the second at its left, the third at its right; one placed player is one figure on one step, never an empty step), the viewer's crowned, the name and the place under each, and beside it, large, the game's object (its reveal): here the LED panel with the number, under two spotlights on the winner (the game's `Stage`, [04](04-software-architecture.md) §4.6); Safecracker the open safe with the code ([02b](02b-game-safecracker.md)); Bomb Defusal the bundle with its cut wires and the dark timer, or when nobody defused it smoke and 0:00 ([02c](02c-game-bomb-defusal.md)); Seasonal Target the board with the target and the winning hit ([02d](02d-game-seasonal-target.md) §11). Below the stage the placings and "Closest to winning" as plain lists with busts and thin dividers, side by side on a desktop, each scrolling inside its box where it is longer. At the right, as Mind Games' next-round box (O97), the waiting area for the next round (§2) with the team result (a plain list, no bullets) and the match standings under it (on a desktop each of these lists is never lower than its title or table head and a floor of whole rows, the placings three, the others one, and past that scrolls inside its box with the kit's "More below"; a name in the result's tables is one line, at least its first ten characters, then an ellipsis, kit K177, O250; with teams a board game's lower row is never lower than its four teams); where a game's chat is a panel (none today) the waiting area stays beside the result. Text stands on the room's solid panel. Nobody placed: no podium. On a phone one column: the head, the podium with the object (under it where the width holds not both), the placings, then the rest.
  - In shared mode the **winning margin** (owner, decision 13: how much earlier the winning guess arrived than the next correct one, "found it 0.4 s before Anna"; the round closes at the winning guess, so the server keeps noting correct guesses that it answers `ROUND_OVER` for `round.marginWindowS` (owner, decision 33: default 2 s, 0.5–10 s) after it; the first one sets the margin).
  - Without a second correct guess in that window the result shows the **closest miss** instead (not in a game with "Closest to winning", whose second row shows the same, owner decision O111; Seasonal Target keeps it) (owner, decision 22): the wrong guess of another player than the winner with the smallest distance to the secret, a tie going to the earlier receive order, naming that the winner is not counted, as "Closest miss besides the winner: bot-01, missed by just 1 (92)." when it is 1 or 2 away, else "Closest miss besides the winner: bot-01, 7 away (85)."; without another player's wrong guess there is no line; a time-up result without a winner shows the round's closest guess instead, "Closest guess: bot-01, 3 away (95)." (DECISIONS T145). The server computes it at the round's end and carries it only in the result view (DECISIONS T77).
  - **Closest to winning** (owner decision O110), under the first part: ten rows, each player at most once with their best guess. Shared mode: the winner first, then the other players by how close their best guess came. Individual mode: the solvers first in the order they solved (the placings), then the others by how close their best guess came to their own number. Equal ones by the earlier guess; a player without a guess is not listed. "How close" is the game's own measure (the module's `closest`, [04](04-software-architecture.md) §4): here the distance to the number. Each row: the rank, the player's dot (their team's colour, or their roster colour), the name, the guess and how close it came ("off by 13"; a solve "found it", on the season's tint). The server orders the rows at the round's end and sends them in the result only. Every player's guesses stay one tap away behind **All guesses (N)** in its head (N counts every guess of the round), which opens them in full in place of the rows, as "All placings" opens the placings.
  - The viewer's own line highlighted, team standing when teams are on ([03](03-seasonal-specials.md) §5), the match standings, and the fairness proof.
  - The result page has no player list of its own: the waiting area for the next round (§2) follows it, with the teams and the players. The host sees **Next round** with the last settings prefilled.
  - The headline is about half the page title's size, on one line where it fits.
  - On a desktop the result page fits one screen without scrolling (1280 × 720): the headline with the margin or closest miss and the fairness proof's disclosure across the top, the game's result (a board game's grid as tall as the space allows, the same grid component as in the round) on the left, the placings, team result and match standings on the right, the waiting area with the chat beside them. A phone scrolls the page: the result, its grid or list first, then the next round's box.
- **Points:** placings give match points from a table (`points.sharedWinner`, `points.individualPlaces`, `points.individualOtherSolver`, [08](08-admin-settings.md)): shared winner 10; individual 10, 7, 5, 3 for places 1–4 and 1 for every further solver. Match standings are the sum over the match's rounds.
  - Ties are ordered by number of wins, then by the earliest win's receive time; players equal on all three share a place.
  - A game may instead let equal totals share a place (the module's `meta.standingsTies: 'shared-by-name'`, owner decision O100; Seasonal Mind Games, [02e](02e-game-mind-games.md) §9): round wins and the earliest win then do not count, and a shared place lists its players by display name, case-insensitive and locale-aware.
  - Either way the next place counts everyone above it (1, 1, 3), the server computes the ranking, and the match summary shows the same order.
- **Leaderboard:** adopted from Bingo 01 §10 (a season board per meteorological season — spring March–May, summer June–August, autumn September–November, winter December–February, in UTC, owner decision 30; a winter is named after both years, "Winter 2026/27" — and the all-time board), with league points from match standings: a match that counts awards each account its match standing (points, round wins, solves) once per board, from its first ended round on, and the team board beside it sums the teams' round wins ([06](06-data-model-api-realtime.md) §2.6).
  - The flag `countsForLeaderboard` is set per match (Bingo 01 §3a.3), default on.
  - A board ranks by points, then round wins, then solves; equal rows share a rank.
  - The player's profile shows their numbers, their place on each board, their last rounds and any staff adjustment with its reason.
  - A round's **verification page** shows the commitment, the seed, the recomputed secret(s), the roster and the accepted guesses, and checks the seed against the commitment in the browser (§10).

## 10. Fairness proof (owner, decision 9)

When `fairness.commitReveal` is on (default on), the server publishes `sha256(roundSeed)` at round creation and the seed itself at round end. Anyone can recompute the secret or secrets, Spring Herald's hint, Leaf Fall's removals and the halving windows from the seed and the published settings ([04](04-software-architecture.md) §5.4). This is the same commit-reveal scheme as Bingo 01 §9, applied per round instead of per match.

## 11. What a spectator sees

A spectator is a guest, a match player not on the roster, or an admin who is not playing. A solved player in individual mode stays a player (§8.2, owner decision 25). The host is on the roster like every player (owner, decision 16).

| Visible | Never visible before the round ends |
|---|---|
| Season, its special and token visuals ([03](03-seasonal-specials.md) §6); halving badge | The secret or any secret |
| Current range; removed numbers; current cooldown value; time left | Any player's feedback, except under `full` visibility in shared mode |
| Roster: per player the number of guesses, "cooling down" or "ready", solved and placing (individual) | Guessed numbers, except under `numbers` or `full` |
| The round's one list: accepted guesses at the visibility of §6.2, with their closeness comments where the answer is shown (§6.3); specials as they happen ("Leaf Fall: 12 numbers fell") | Spring Herald's hint in individual mode (each player's hint is about their own number) |
| Team standing when teams are on | Anything a player sees only about their own number |

When a round runs, the host sees exactly the view every player sees and plays along: guesses, cooldown, placings and points like any player (owner, decision 16). The host controls (Start round, End round, Abort round, the next round's settings) sit in a small host menu behind one button in the top bar. The host never sees a secret of a running round, as Bingo's admins never see a running match's seed (Bingo 01 §9).

## 12. Player screen (fast mode)

The whole round view fits the screen without a page scrollbar (desktop 1280 × 720 and up, phone 390 × 844); on a phone only the guess list scrolls, inside its own box, and on a desktop it shows the guesses that fit its two columns, the rest in Log (M) (owner decision O109). Everyone gets the same view, the host included (decision 16). During a round the view shows only what matters for the next guess in this round: the other players' guesses, the viewer's own, and what is already found or ruled out (fallen numbers, digits or tiles, harmless wires, the hint, the halving area); match standings, team points and earlier rounds are not part of it and stay in the Players panel, the result page and the match summary (owner decision 54).

One layout serves every game, chosen by the viewport: a landscape screen of 900 px or more is the desktop, anything else the phone (DECISIONS T141).

**One rule for every size** (owner, 2026-12-08, O214 N1 to N4, with kit rule K155):

- Every screen is designed at 1280 × 720 and scales through the kit's fit only (O221, replacing O214 N1's page zoom): the round, the result and the lobby's parts that are fitted roots follow `--fit` (0.6 to 1.5, [04](04-software-architecture.md) §4.6), a round scene is one picture in its fitted frame, and nothing else is scaled: no zoom, no scale of our own. The kit's readable floors hold: 14 px text, 24 px display, 44 px controls.
- The only layout switch is desktop or phone, the kit's view mark on <html> (K167, in root-font steps: a phone is under 56.25 rem wide or portrait). No other rule depends on a window's or a text's size. What remains is reduced motion, hover and pointer, forced colours, and the kit's own switch points (the low chat strip under 760 px of height, "Signed in as" from 1600 px, the result's two columns from 900 px), each written at exactly the kit's value. A misfit at a sweep size is fixed in the reference composition, never by a new size rule.
- The docked chat strip has one height on every desktop: `--sk-dock-strip-height`, 116 px (K159, O218 3).
- A player's name wraps to a second line where its box is narrow, except in a desktop result's placings box, where it stands on one line and ends in an ellipsis so three places stand whole (O241); where a name is shortened for lack of room, at least its first 10 characters stay visible and a name of 10 characters or fewer is whole, the full name its tooltip and accessible name (O238, the kit's name rule K177); "Preview_Host" is whole at the 14 px floor at 1024 × 600.

Every game's round runs in **focus mode** (owner decision 46, DECISIONS T128–T132): from the countdown until the round ends the app header is hidden and the round has one slim bar of its own; players and the host's controls are panels on demand; the match chat is docked under the round in the three list games (Guess The Number, Seasonal Safecracker, Seasonal Bomb Defusal: owner decision O109, as in Seasonal Mind Games, [07](07-integration.md) §2) and a panel on demand in Seasonal Target ([02d](02d-game-seasonal-target.md)); a full-screen button where the browser offers it. The design reference of the list games' round view is [docs/design/list-games-screens.html](../design/list-games-screens.html):

- **Intro screen** (owner, decision 36): while the round counts down, the round view is one intro card in the season's colours, under the round bar:
  - the season's token icon and name in large type (the halving badge on a halving round);
  - the special's name and one plain sentence on what it does ([03](03-seasonal-specials.md) §2: "Everyone gets one free hint when the round opens.", "The waiting time between guesses gets shorter as the round goes on.", "Every so often, some wrong numbers fall out of the game.", "Answers arrive a few seconds late."; with the special off "No special this round.");
  - the secret mode and range from the game ("Shared number between 1 and 100", "Everyone has their own number between 1 and 100", or "Hidden range");
  - the cooldown, and "Opens in 7 s".
  - It fits 1280 × 720 and 390 × 844 without a page scrollbar, in light and dark, and the height above a docked chat: where it has not the room, its parts (icon, season name, special, sentence, facts, "Opens in") shrink together at the screen's scale (below), never larger than without it, and nothing is cut (owner decisions O110, O111).
- **Round bar, one row** (owner decisions 46 and 47; small text of about 14 px, at most 44 px high on a desktop with the kit's flat 44 px controls (36 px before the move to the kit's `GameBar`, T422), 52 px on a phone with 44 px touch targets):
  - The season pill in the season's colour with its icon, the season's and the special's name (and the halving badge); on a phone, with the special on, the pill is a button with a small "i" whose note says the mode and what the special does (owner decision 35), while a desktop's pill is plain and its info column has the special's line (DECISIONS T141).
  - Shared or individual (desktop); "9:50 left" once the round is open. The waiting time is not in the bar: the cooldown ring and the disabled button at the input are its only display (owner decision 47).
  - Then **Chat** with an unread count (only in a game whose chat is a panel, none today, and only when the match has a chat, [07](07-integration.md) §2; the list games dock it under the round and have no Chat button, owner decisions O109, O271), **Players** (the teams with their match points and every player of the round), **Host** (the host only) and **Full screen** where the browser offers the Fullscreen API (never on its own, never in the embedded frame).
  - The buttons show icon and words on a desktop and the icon on a phone, where the words are read out.
- **Panels on demand:** Chat (Seasonal Target), Players, Host, the whole list ("Log (M)", DECISIONS T150) and on a phone the game's panel behind the info line open one at a time, without a backdrop:
  - on a desktop as a column of 360 px on the right that pushes the game aside, so nothing of the game is covered (owner decision 48);
  - on a phone as a sheet from under the bar down to the action dock, whose bottom edge ends above the dock, so the player can still guess.
  - Each has a visible Close button and closes with Escape; the focus moves into the panel (its ring drawn only for the keyboard) and back to its button on closing.
  - Teams are named "Team Spring" wherever they appear (owner decision 52).
  - The chat panel stays mounted while closed, so it keeps its room and what was typed. The unread count counts the builtin chat's messages of others that arrive while the chat is closed (a host's embedded chat tells nothing, so it has no count).
- **The special in view** (owner decision 35; DECISIONS T110):
  - When a special fires, a one-line banner in the season colour takes the place of the list head's title for 5 s, wrapping rather than cut (DECISIONS T142, T194), for events only (DECISIONS T150: the special's description is the special line's), and says what happened ("Leaf Fall: 10 numbers fell.", "Heatwave: waiting time is now 4 s and keeps getting shorter.", "Halving: the range is now 25–75." (the log row's sentence; Leaf Fall's banner counts the fallen numbers, its row names them), "Spring Herald: everyone got a free hint.", and under Frost "Frost: answers arrive 3 s late." for the round's first 5 s; a held own answer is said by its row only, not again by the banner).
  - The event's row is always in the Log list, never in the list of guesses (DECISIONS T142).
  - Spring Herald's hint stays in the range block for the whole round as a highlighted line ("Free hint: the number ends in 7.").
  - With the range shown, Leaf Fall's fallen numbers are dark gaps in the bar, at least 4 px wide even for one number; fallen numbers closer together than about 5 px of a phone's bar (1.5 % of the range) merge into one gap, solid where every number in it fell and hatched where some did not, so many falls still read as a bar with holes, never a solid black block; with it hidden, the banner and the list row are the display.
  - Under Frost every held answer says "answer arriving…" with the seconds left, the player's own and another player's where the round shows the others' answers (DECISIONS T150).
- **Range block:** "The number is somewhere between L and H" in large type, never broken between the two numbers ("1 and 1,000" stays on one line), and a full-width bar from L to H in the season colour; nothing narrowed from the answers (decision 17).
  - With the range hidden: "Any whole number", with a note that negative numbers are possible.
  - Spring Herald's hint under it, shown there once and not again as a list line (DECISIONS T135).
  - In a Leaf Fall round the **fallen numbers** stand under it, right in the panel without opening anything (owner decision 58): "Fallen numbers (N)", then every fallen number as a plain, readable chip (thousands separators, no strike-through), ascending, updated live; on a desktop three rows of them, as many as fit, then "+N more" opens all of them as a sheet (DECISIONS T192).
  - Leaf Fall's row in the list stands out on the season's tint with the season icon, in bold.
- The round's **lists** (owner, decision 20; DECISIONS T142), newest at the top:
  - the round's guesses, every guess the viewer may see (§6.2), under a one-line head with their count ("12 guesses"), in individual mode without the other players' rows, without "You" and the own tint (every row is the viewer's), and with the others' counts in a row of their own under the head ("Others: bot-01: 8 guesses · bot-02: 5", never replaced by the banner);
  - and **Log (M)**, the guesses with the round's events (M counts both), as a panel on demand (DECISIONS T150).
  - A guess row is one line: the player's colour dot, the name ("You" for the viewer), the number, higher or lower in colour, and on a desktop the closeness comment in smaller text on the same line, whole in its tooltip (§6.3); where the line is short the comment gives way first, then the name, never the number or the answer (DECISIONS T150); on a phone the newest row shows its comment as a second line and a tap on a row shows or hides its own; there a row's line is a button at least 24 px high, the rows' gap kept (WCAG 2.5.8, owner decision O134).
  - The viewer's own rows have a tint of the season colour behind them, with the text at 4.5:1 or more in light and dark. Under Frost a held answer's row says "answer arriving… 2 s".
  - Events (Spring Herald, Leaf Fall, Heatwave's announcement, once per round, halving, solves, the round opening and ending) are quieter one-line rows.
- The input row: the cooldown ring (a check mark named "Ready" once the cooldown is over, DECISIONS T150), the number field (it takes a minus sign; a ± button where negative numbers are possible, DECISIONS T57) and a large **Guess** button, disabled while the cooldown runs and while a guess is on its way; during the cooldown it reads "Wait 6 s" in readable text (DECISIONS T125); Enter sends. What the player types is never lost: it survives the round opening, and the field is emptied only when the guess sent from it is answered (DECISIONS T76).
- **Desktop** (DECISIONS T141):
  - Under the bar, the **stage** on the left with the game's board (a split game's strip and main part, 02e §11). The four guessing games' round is the scene of §12.1 instead; the stage of the round's guesses in two columns with "Your guesses" beside it (owner decisions 50, O109) is gone from the platform with them (O209).
  - The **info column** of 340 px on the right: the special's line (its whole sentence, wrapping, DECISIONS T150), the game's own panel (a spectator's panel for someone who watches), then the round's guesses with the action dock filling the rest; in individual mode under the game's panel the **Others** panel lists the round's other players, one row each with their name, number of guesses and "solved" once they found their own secret (DECISIONS T260, a proposal in the [archived list](../archive/OPEN-2026-12-22.md)).
  - The team tiles are a panel from the bar (owner decision 46).
  - The **chat**, docked under the stage and the info column, as wide as both, `--sk-dock-strip-height` high at every desktop size (§12, K159, O218 3; the field and the latest messages, owner decision O210 F2, replacing O169's 190 px from 760 px high; the lobby keeps the kit's strip), its messages beside the field, always in sight, with its field and Send; no Chat button in the bar (owner decision O109; [07](07-integration.md) §2).
- **Phone** (DECISIONS T141):
  - the bar (the pill naming the season, the special named by its note, DECISIONS T114);
  - the **info line** (48 px with its parts in two rows; a chip longer than a row wraps in it and the line is then taller, DECISIONS T449: "1–1,000" with "Fallen 12: 902, 77, 431" in a Leaf Fall round, the count and the newest three, newest first (owner decision 58), and the free hint in a few words, "Hint: ends in 7", in the season colour (owner decision 56); every part whole, one without room on a second row, DECISIONS T150; a tap opens the range block with every fallen number as a sheet);
  - the list of **guesses**, filling the free height down to the action dock (at least 10 rows; owner decision 49) with **Log (M)** for the whole list with the events (in individual mode the other players' counts in one line above the list, "Others: bot-01: 8 guesses · bot-02: 5", at most two lines that break between two players and never inside one, the players that fit whole and then "+N more", which opens the Players panel (owner decision O110); beside a board the panel always keeps the head and one line of it, so on a short screen the board gives that room (owner decision O141));
  - and the action dock at the bottom for the thumb;
  - under the dock the chat's **bar**, one line of 44 px: "Chat", the newest message's start and the unread count; a tap opens the whole chat with its field as a sheet above the bar (owner decision O109; Seasonal Mind Games' bar holds its field itself, 02e §11). Nothing hides behind the bar: the list and the dock end above it. At least 18 rows of guesses in view at 390 × 844 (11 in Seasonal Bomb Defusal).
  - Season and system messages show in the banner and in the Log list.
- **Result page** (DECISIONS T145), under the slim result bar in place of the app header (the match's title, game and code, Host, "Play"):
  - a first part on one screen at 1280 × 720 and 390 × 844: the headline in at most two lines, the margin or closest miss, the game's reveal (the secret, a board game's grid), the top three placings with "All placings" for every one (in a phone-landscape window under 500 px high, 844 × 480, the viewer's own row follows the three when it is not among them, the placings taking their content's height before the reveal, so it is in sight whenever it fits and scrolls in after the third where it does not; a row stuck to the box's foot would lie over the third, the box having about 30 px beyond the three, O210 F4), and one team line ("Team Spring wins the round (+1 team point)");
  - below it, in a game whose module names best guesses (the list games), **Closest to winning** (§9; owner decision O110): on a desktop two columns of five, 1–5 down the left one and 6–10 down the right, "All guesses (N)" in its head; on a phone one column. A game without them (Seasonal Target) shows every player's guesses in full there ("did not guess" without one, DECISIONS T150). Then the team result and the match standings, where the page scrolls;
  - the next round's box with the players beside the result on a desktop, under it on a phone; the chat docked under both as under the round (owner decisions O109, O110). On a desktop the result and the column beside it (340 px and the width of a player's bust, O212 K2, so a 24-character name stays whole there; Next round, Join or Leave, the team picker, the players as compact rows: name, team, online) are **one scrolling area** above the chat, one scrollbar at its right edge, and the page itself never scrolls; the column is as high as that area, and its players' list scrolls in a box of its own with the kit's "More below" while rows lie under its edge (owner decision O209, amending O110's column without a scroll of its own). The first part as the owner's reference [docs/design/list-games-result-screens.html](../design/list-games-result-screens.html) draws it: the headline and the closest-miss line, the game's reveal (the secret large, the range or the code's digits under it) beside the top three placings, "All placings (N)" and the team line on one line; it and "Closest to winning" show whole at 1440 × 900, the first part at 1280 × 720. On a phone one column scrolls above the chat's bar: the result, "Closest to winning", the next round's box, the players; the fairness proof's disclosure under the result's foot.
  - **Fitting the screen** (owner decision O111): every game screen (the intro, the running round, the result) on a desktop and a phone looks as above where it has the room, never larger; where it has not, its type, row heights and spacing shrink together, evenly, until its fixed parts fit (the screen's scale, [04](04-software-architecture.md) §4.6), never below a readable floor (body text 13 px, large display values 24 px, rows 22 px; on a phone touch targets 40 px), past which the screen's named scroll area takes the rest. The list games' result has as fixed parts its first part and the whole of "Closest to winning" (its head and all ten rows): on a desktop both show above the docked chat, on a phone above the chat's bar as far as the floor allows, and only what follows scrolls (on a desktop the team result and the match standings; on a phone the next round's box and the players). "All guesses (N)" is a small button of the round list's "Log (N)" size in the one-line head of "Closest to winning", and the side column has no empty space between "Next round", its line and "Players". Normal pages (home, lobby, profile, boards, admin, the website's pages) do not scale; they scroll.
  - The viewer is placed like everyone else; a name takes its column's room and is cut at its end only where the column is too narrow, "(you)" never.
  - On a phone the bar leaves the match's title out, so the game's name and the code are whole (DECISIONS T150).
- Lobby and setup may scroll; the rest of the result scrolls in the result's area under its bar, never the page (owner decision O111; the match summary does not scroll, §2); the result's placings table (and the match summary's) fits a 390 px phone with all four columns and no sideways scrolling, names ending in an ellipsis without breaking inside a word (DECISIONS T85).
- **Player figures** (owner decision O212 K2): every player's figure, the kit's player figure as the server sends its code ([07](07-integration.md) §7), stands as a small bust (a square as tall as the list's line) before the name in the standings and rankings of every game, the Players panel, the waiting area's players and the result's lists (the placings, the match standings), on a phone too; decorative, as the name stands beside it. The round's own lists (the guesses, Log, "Others") keep their colour dots.
- **Numbers** of 1,000 and more are written with thousands separators, en-US style ("1,000,000"), everywhere a number is shown: range, guesses, the list, fallen numbers, intro, result, summary and the chat's round-end line. One formatter does it (`formatNumber` of `@smg/game-sdk`, DECISIONS T114); input fields take what the player types, unformatted.
- **Inactivity** (owner decisions 71–75): the countdown line at the input row, the player's own only, and the timed-out notice in place of it; refused values named under their field; as in §5.3.
- Every line is plain English, as in Bingo 01 §13 ("Your cooldown is now 7 s — Heatwave"). Server codes reach the screen as sentences. All animations respect `prefers-reduced-motion`. Sounds are off by default. Accessibility target WCAG 2.2 AA, with full keyboard play (type, Enter).

### 12.1 Round screen: the scene (owner decision O208, 2026-12-07)

The running round of the four guessing games (Guess The Number, Seasonal Safecracker, Seasonal Bomb Defusal, Seasonal Target) is a **scene** in the style of Seasonal Mind Games' round 4 (02e §11.2) without figures. It takes the place of §12's desktop stage with its two columns, the info column and, on a phone, the info line and the guess list; the intro card, the round bar, the panels on demand (Log (M) with every guess and event, Players, Host), the banner, the docked chat and the result page stay as §12 says.

- **Desktop**, inside the scene's box above the docked chat, three parts side by side and a bar under them:
  - **left, the standings:** the match standings as the result's first rows (kit K138): the first three and the viewer's own row (placing, name, points), in the kit's plain list (`.sk-plain-list`) under a small caption (`.sk-caption`). A name stands on one line, keeps at least its first 10 characters and then ends in an ellipsis, the whole name its title; in a row without that room the points, or the name with them, stand on a second line, and no name breaks inside a word (O247);
  - **centre, the game's object**, drawn by the game (below and 02b §10.1, 02c §11.1, 02d §11.1), as large as the centre allows;
  - **right, the ranking:** one row per player, best first, under a caption ("Ranking"); the viewer's own row is on the gold tint at its own place in the list, and a copy of it is pinned at the list's top edge only while that row is out of sight (O229, O242); the list scrolls inside its box and keeps a floor of rows in sight;
  - **the input as a bar** across the scene's foot, above the chat: the game's input, the cooldown text ("Wait 6 s") and the send button as §12 says, nothing of it covered.
  - **The object never scrolls in its box** on a desktop down to 1024 × 600, with or without an open panel, and on a 390 × 844 phone (O209, E1); only a phone-landscape window under 500 px high (844 × 480), 320 × 568 and, in Guess The Number, the moments with the warning line in a window 630 px high or on a phone (O243) may let it scroll there. A list inside the object is a list longer than its room: it scrolls inside its own box (the kit's ScrollBox, "More below") down to a floor of whole rows, before the object would scroll (the lead's decision of 2026-12-07, confirmed by the owner, O210 F4). "Just in" is not such a list (owner decisions 2026-12-14, O243 and O247): it is never hidden as a whole, its rows are one line each (the desktop guess row's rule, T150, O159: the comment gives way first, then the name down to its first 10 characters, never the guess or the answer), and where the studio lacks the room its list shows only the whole rows that fit, at least one, under its heading, and never scrolls (the kit's whole rows, O247); only where even that lacks the room does the object scroll by whole rows. The facts, the range and the LED panel stay whole, with thin padding in a narrow low scene and on a phone, where the heat bar stands beside the panel's title.
- **One composition (O211 H1, H2, H5):** on a desktop the scene (standings, object, ranking) is designed once at the reference window 1280 × 720, where its box is 1224 × 410 px (76.5 × 25.625 rem; a game whose scene has another size there sets its own reference, 02c §11.1, 02d §11.1), the standings 12 rem wide, the ranking 26 rem (Guess The Number's 28.5 rem and Bomb Defusal's 28 rem, room for the bust before each name, O212 K2) with its rows on lines of 1.2, every text 20 px there; at every other desktop size the picture is scaled uniformly by the kit's fit of its frame (O221, §12 "One rule for every size", [04](04-software-architecture.md) §4.6), from the kit's floor 0.6 up to 1.5, so every text stays at 14 px or more at 1024 × 600; text scales with the picture (O213 M1's cap is gone, O214 N2). An open panel that takes a column beside the picture (O48) narrows its frame, and the fit scales the picture to it. There is no layout switch per size: the head stays above the scene, the object is laid out as at the reference (here the facts across the top, the LED panel, "Just in" under it).
- **Motion** in every scene: a soft idle motion of the object (light, a shimmer, a sway) and a short reaction to the viewer's own answer and to a changed row; none of it carries meaning, and with `prefers-reduced-motion` all of it stops (a still frame).
- **Busts:** each standings and ranking row has the player's bust before the name (§12, O212 K2), in the picture's scale.
- **Frameless, every screen** (owner, 2026-12-08, O213 M2): every screen and dialog of the player client, desktop and phone, has the round scenes' frameless look: no white cards (every kit panel is the kit's bare panel, one shared rule), captions and plain lists the kit's, every scrollbar thin and shown only on hover or focus (K141), a list longer than its box scrolling inside it with the kit's fade and "More below", nothing cut (K127). A menu or dialog over the page keeps its opaque ground. The admin pages and the match summary have the same look (O214 N8; the shared rule is `@smg/ui` frameless.css, loaded by both apps).
- **Phone** (390 × 844, no figures; the rows' busts stay): the object at the top and the input bar under it in the first screen, then the ranking with every row (the viewer's own held at the page's edge), reached by scrolling the round; nothing covered (O227, O239, for every scene game since kit v0.68.0, whose phone page shows every row of a list; owner to confirm, BACKLOG).
- **The ranking's data** is the server's (the view's `ranking`, the guess engine's `boardOf(state, ctx, viewer, rank)`, [04](04-software-architecture.md) §4.7): the rows in their order with each row's place, the player, the number of tries, the solve's place (individual mode) and the best guess with its answer and tier where the viewer may see them; the viewer's own row apart (`own`). The client sorts nothing and computes no tier.
  - **Order:** solved players first, in solve order; then by the game's measure of each player's best guess (here: the tier of the hottest guess; Safecracker: digits in place, then right digits elsewhere; Bomb Defusal: the longest right start, so an explosion is last; Target: the tier of the hottest tile), a tie going to the earlier guess; then players without a measured guess by their first guess; players without a guess last, in roster order.
  - **Visibility** is §6.2's and Frost's: a held answer neither ranks nor shows. Where the viewer may not see the others' answers (`own`, `numbers`, individual mode), a row shows only the name, the tries and solved with its place, and only solves and first guesses order the list, so the order itself tells nothing; the viewer's own row always shows their own best guess.
- **Guess The Number's studio:** a violet studio with two moving spotlights; in the centre an LED panel "YOUR LAST GUESS" with the number, ↑ in green for higher and ↓ in orange for lower (the words too, never colour alone), a heat bar filled to the tier, the tier's name and the comment, popping in when a new answer arrives; under it "Just in", the newest four guesses of the round the viewer may see, one line each (O243). Where the centre lacks the room for them, "Just in" shows the whole rows that fit, at least one, without a scrollbar (O247). A ranking row: place, the player's bust, name, the hottest number with its arrow, a small heat bar, the comment, the tries; a row whose content changed flashes once. The bar: the number field, **Guess** and the cooldown text. The range block's facts (the range, the free hint, the fallen numbers) stay in the studio above the panel, smaller. Without closeness comments a row has no tier and the ranking is ordered as where answers are hidden (owner question in OPEN).

## 13. Out of scope for v1

- Long-running games and their own timing (owner, decision 3: they keep their own timing when they come).
- The other vision games (owner, decision 2).
- Anything with monetary value.
- Player-created matches with custom bounds; native apps; languages other than English.
