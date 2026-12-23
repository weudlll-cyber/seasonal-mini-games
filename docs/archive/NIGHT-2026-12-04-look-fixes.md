# Mini Games: the owner's look fixes on `feat/production`, 2026-12-04

Written for the owner, who looks at `feat/production` (draft PR #62) afterwards. Owner decisions O182 to O187 (DECISIONS), technical decisions T503. Build first, check once at the end; no merge, nothing on a server.

## Done (pushed)

1. **Lobby, chat placement** (O182): the lobby stands in the kit's `DockedScreen` like a match page (the strip, the low strip under 760 px, the phone's bar and sheet); no third column. `lobby/Lobby.tsx`, `lobby/lobby.css`; the open-match form is `lobby/OpenMatch.tsx`; `chat/useRoomChat.tsx` is the one chat hook of lobby and match (the non-bare `ChatPanel` and its CSS had no user left and are gone).
2. **Lobby, welcome box** (O183): a grid on the kit's space tokens, the title at the lead size, no margins; the list's row keeps `minmax(6rem, 1fr)`. The sweep floor `first: true`, 1 item, is on the lobby for a visitor, a player and a host; the sweep makes one open match for it (`withOpenMatch`, aborted after) and walks the lobby also as a host.
3. **Lobby, scroll bars** (O184): `overflow-y: auto` on the match list and the form, never `scroll`.
4. **Mind Games, reveal** (O185): the bar's time is the game's (`barTime`), so it says "Result in 0:19" from the reveal on, the number the strip and the feed's note show; no kit finding.
5. **Mind Games, result** (O186): "Round history", in the head grid's right cell on a desktop (the headline takes the left column); on a phone it stays where it was.
6. **Journey 39** (T503): see below.
7. **The dev bots' seed** (O187): see below.

## Journey 39: the cause

CI run 47301417840, job `e2e-timing (mind-games-a)`: the failure page (error-context of the trace artifact) shows the round at "Result in 0:00" and "the result follows in 0 s", so the result had not come yet 40 s after the start of the round. The line the test waits for ("Round 2 in 0:0x") shows only during the 5 s pause that follows 3 s countdown + 30 s play + 5 s hold = 38 s; a 40 s wait left 2 s of slack, which a loaded runner (the same job had a vite proxy reset in its log) uses up. The test's wait is now the round's own length plus the pause plus 12 s, from named constants; nothing was retried, and a result later than the pause stays a failure.

## The seed of the dev bots

`seededDraws(seed, roundIndex)` (`apps/server/src/dev/bots.ts`): per bot and round two streams of the Quick Test's seed, one for its picks, one for its pauses; the arrival team in the lobby is seeded too. A phased game's plan (first move, draws) was seeded before; the pauses were not. Unit test `bots.test.ts`: two runs of one seed make the same moves at the same moments, another seed and another round make others. The sweep and the capture test already pass a fixed `seedText` (`acorn`, ...); my preview matches use `seedText` `look`.

**Compare noise this removes:** the running round's bots' number of guesses (30 or 32) and which numbers they guess (the first compare's "Data: bot guesses" group, 64 changed screens), and the bots' season teams in a lobby match. It does not remove the Spring Herald banner's timing, the kit's own "10:02 left" counter, or the chat tab at 390 px.

## Checks

- Locally, while building: typecheck of `web`, `server` and `e2e`; lint of the touched files; unit tests of `lobby`, `chat`, `match`, `round`, `games/mind-games` and `dev` (the new `bots.test.ts`), all green. Browser specs in Chromium, one run: `fit` (journey 48, the lobby), `lobby`, `mindGames`, `access` (journey 9), `buildBadge`, `gameChoice`: 8 passed. Journey 39 ran inside a second local run that pulled in every browser project (the timing project depends on them; `--no-deps` was missing): it was not among its failures, which came from that load (a truncated trace zip, Firefox and WebKit timeouts, journey 36's deleted-player line) and are not read as findings; CI is the proof.
- **Full runs: sweep 1**, [47355510529](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47355510529) on `b1144a7`: passes: the lobby signed out, signed in and as a host (the floor of one match whole, at every size and both fonts), Bomb Defusal, Mind Games (the result's head row, "Round history", at every size), Seasonal Target (the v0.52.1 banner finding did not show this time), the admin areas. Fails, as before and unchanged by this work: Guess The Number's result at 844x480 16 px, 28 px past the screen, and Safecracker's, 20 px (K138, a kit finding in [NIGHT-2026-12-04-kit-0.52.md](NIGHT-2026-12-04-kit-0.52.md)). No fix, so no re-check.
- Draft PR CI: [47360174287](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47360174287) on `c610d3f` **red**, one job: `e2e-timing (settings)`, the embed spec's single sign-on test: the frame stayed at the loader's 480 px because the lobby had become as high as the window, and the frame follows its content (`smg:resize`); fixed in `c23aac8`: inside a host's frame the lobby is as high as its content (`Lobby`'s `embedded`, from `EmbedShell`); reproduced and passed locally (`--no-deps`). [47362209060](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47362209060) on `c23aac8` red in `verify` only: complexity 13 of `Lobby` (max 12); the welcome box became its own component, `42e767a`. [47363879539](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47363879539) on `42e767a`: **green**, all jobs, including `e2e-timing (mind-games-a)` with journey 39. The sweep ran once, before the embed fix, which touches only the embedded lobby (a route the sweep does not walk).

## Open questions, each with a proposal

1. The 28 and 20 px at 844x480 (kit finding): unchanged, proposal as in the v0.52 sheet (the kit's fallback subtracts the box's padding).
2. The bar in the reveal now says "Result in 0:19" where it said "0:19 left" (O185). Proposal: keep; the strip and the feed say the same words.
3. The lobby on a phone has no page scroll any more: the area above the chat bar scrolls (the kit's dock). Proposal: keep, as the match pages do.

## Kit findings

- None new. (The bar is the game's, so O185 needed no kit change.)
