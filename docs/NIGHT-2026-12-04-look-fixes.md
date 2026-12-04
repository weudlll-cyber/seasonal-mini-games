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

(filled in at the end)
