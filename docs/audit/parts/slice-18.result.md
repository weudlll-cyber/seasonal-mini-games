## LEDGER

games/mind-games/package.json | read | no finding
games/mind-games/src/choices.test.ts | read | no finding
games/mind-games/src/choices.ts | read | no finding
games/mind-games/src/conformance.ts | read | S18-4
games/mind-games/src/devBot.test.ts | read | no finding
games/mind-games/src/devBot.ts | read | S18-4
games/mind-games/src/fakes.ts | read | S18-12
games/mind-games/src/index.ts | read | no finding
games/mind-games/src/module.ts | read | no finding
games/mind-games/src/properties.test.ts | read | no finding
games/mind-games/src/rules.test.ts | read | no finding
games/mind-games/src/rules.ts | read | S18-4, S18-13
games/mind-games/src/settings.test.ts | read | no finding
games/mind-games/src/settings.ts | read | S18-4
games/mind-games/src/state.ts | read | S18-10
games/mind-games/src/views.test.ts | read | no finding
games/mind-games/src/views.ts | read | S18-2, S18-10
games/mind-games/src/words.test.ts | read | no finding
games/mind-games/src/words.ts | read | S18-3
games/mind-games/tsconfig.json | read | S18-11
games/mind-games/web/ChoiceButtons.tsx | read | S18-1
games/mind-games/web/FeedPanels.tsx | read | no finding
games/mind-games/web/FlightBand.test.tsx | read | no finding
games/mind-games/web/FlightBand.tsx | read | S18-8
games/mind-games/web/MindInput.tsx | read | no finding
games/mind-games/web/PhaseStrip.tsx | read | no finding
games/mind-games/web/PrefsPanel.tsx | read | S18-2
games/mind-games/web/ResultPanel.tsx | read | S18-11
games/mind-games/web/Scene.tsx | read | no finding
games/mind-games/web/Standings.tsx | read | S18-7
games/mind-games/web/Table.tsx | read | S18-8
games/mind-games/web/WinnersPanel.tsx | read | no finding
games/mind-games/web/animation.test.tsx | read | no finding
games/mind-games/web/bandLayout.ts | read | S18-4, S18-8
games/mind-games/web/cardText.css | read | S18-5, S18-9
games/mind-games/web/chipOrigins.test.ts | read | no finding
games/mind-games/web/chipOrigins.ts | read | S18-8
games/mind-games/web/fixtures.ts | read | no finding
games/mind-games/web/flightRule.test.ts | read | no finding
games/mind-games/web/flightTimes.ts | read | no finding
games/mind-games/web/flights.css | read | S18-5, S18-9
games/mind-games/web/flights.test.ts | read | no finding
games/mind-games/web/flights.ts | read | S18-4
games/mind-games/web/formFields.test.ts | read | no finding
games/mind-games/web/formFields.ts | read | no finding
games/mind-games/web/index.ts | read | no finding
games/mind-games/web/input.test.tsx | read | no finding
games/mind-games/web/look.css | read | no finding
games/mind-games/web/mind.css | read | S18-1, S18-5
games/mind-games/web/panels.test.tsx | read | no finding
games/mind-games/web/phases.test.tsx | read | no finding
games/mind-games/web/phases.ts | read | no finding
games/mind-games/web/phoneScene.css | read | no finding
games/mind-games/web/prefs.css | read | S18-9
games/mind-games/web/prefs.test.tsx | read | no finding
games/mind-games/web/result.css | read | S18-5, S18-9
games/mind-games/web/resultScene.css | read | S18-6
games/mind-games/web/seasons.ts | read | S18-2

## FINDINGS

Security: none found in this slice (action schema is strict with max 16 chars; prefs schema is strict with a round-key regex; the only unchecked cast is S18-13).

### S18-1 [stale-comment] [two-mechanisms]

- Where: games/mind-games/web/ChoiceButtons.tsx:6-10 and 119-145; games/mind-games/web/mind.css:14-16 vs 156-161
- Today: the headers say "each button reaching over its whole card so a click anywhere in the frame chooses" and "click area is the whole card". The code does something else: the buttons are normal grid cells, a separate aria-hidden `.mg-frame` span carries its own `onClick` (a second path to `pick`), and CSS makes the frames `pointer-events:auto` while the band and counts get `pointer-events:none`. mind.css:156-157 itself says "the same rules", so the file contradicts its own header.
- Simpler: either one mechanism (the button stretched over the frame with ::after, no frame onClick, no `data-open`) or keep the frame click and correct both headers.
- Owner sees a difference: no.
- Size: small.

### S18-2 [duplication]

- Where: games/mind-games/web/PrefsPanel.tsx:32 (local `CHOICES` array) vs src/choices.ts:19; web/PrefsPanel.tsx:38-51 vs web/MindInput.tsx:43-56 (two `HideBox` components, only the tooltip differs); web/seasons.ts:19 (the four seasons listed again, `SEASONS` in choices.ts:18); src/views.ts:39-45 and 85-91 (five-key `counts`/`places` zod objects written out); views.ts:163-174 `settingsOf` and settings.ts:180-191 `read` (ten keys written out twice).
- Today: the list of five choices (and of ten settings keys) exists in several hand-written copies; adding or renaming an option means touching all of them.
- Simpler: export `CHOICES`/`SEASONS` from the package index and use `optionsOf(true)`; build the zod `counts`/`places` from `CHOICES`; one `HideBox` taking a `title` prop; derive `settingsOf` from the `mindSettings.defs` keys.
- Owner sees a difference: no.
- Size: small.

### S18-3 [duplication] [magic-number]

- Where: games/mind-games/src/words.ts:74-77 (`'+1'`, `'+1 each'`, `'+2 for All'`) vs src/choices.ts:57 `worths` and the view's `rules.worth`; web/ChoiceButtons.tsx:195 formats "1 pt"/"N pts" from `rules.worth`.
- Today: the card shows the worth from the view, the winners title hardcodes 1 and 2 again. If the worth of All ever changes, the card and the title disagree (the comment "owner decision 84, fixed" is the only guard).
- Simpler: build the title from `r.rules.worth` of the winning options, the way the cards do.
- Owner sees a difference: no.
- Size: small.

### S18-4 [magic-number]

- Where: src/rules.ts:39 (round keys 1-20 as a regex) vs src/settings.ts:133 (`max: 20` for rounds); src/devBot.ts:63 `pick(5)` and src/conformance.ts:31-32 (`% 10`, `% 5`) instead of `CHOICES.length`; web/bandLayout.ts:99 `LABEL_ROOM = 22`; web/flights.ts:108-117 (`ICON_PX 26`, `COIN_TOP 26`, `ALL_PX 36`, 0.82 twice) mirrored as px literals in flights.css:53-55, 76-83, mind.css:49-51 and cardText.css:194 ("39 px of the reference").
- Today: the maximum number of rounds exists in two files with no link; the coin geometry lives once in TS and again as px in CSS, kept in step only by comments.
- Simpler: derive the regex from the setting's max (or check `Number(key) <= MAX_ROUNDS`); use `CHOICES.length`; give CSS the coin size from one custom property set from `ICON_PX` so the two cannot drift.
- Owner sees a difference: no.
- Size: small.

### S18-5 [duplication] [patch-on-patch]

- Where: web/cardText.css:22 and 37 (`.mg-count` twice); web/mind.css:177 and 185 (`.mg-icons` twice); web/result.css:92 and 100 (`.mg-option .mg-icons` twice) and 180-182 (the phone rule sets `--mg-icon: 28px`, the same value as line 27, a no-op); web/flights.css:51 and 72 (`.mg-flight` twice), 77 and 82 (`.mg-flight [data-choice='all']` twice), 125-130 (`.mg-more` repeats the `.mg-flight` box rules).
- Today: later tweaks were added as new blocks beside the old ones instead of into them.
- Simpler: merge each pair; share the coin box between `.mg-flight` and `.mg-more` with one selector list; drop the no-op phone rule.
- Owner sees a difference: no.
- Size: small.

### S18-6 [layouts] [stale-comment]

- Where: web/resultScene.css:1-15 (header: "Scoped by `:has(.mg-result)`, so no other game's result changes") vs lines 38-82 and 91-102 (only `.round-result--own .mg-option`, `.round-result--own .round-standings`, `.round-standing`, `.round-standings-own`, `.smg-cheer` are used, no `:has`); web/ResultPanel.tsx:8-10; web/result.css:7-10.
- Today: confirms the known "four result layouts" for this game. Mind Games sets `ownResult: true` (web/index.ts:54), which no other game sets (grep: only games/mind-games and games/registry/web mention it), yet the platform keeps a variant for it (`.round-result--own` in apps/web/src/round/resultOwn.css, resultOwnPhone.css, resultLines.css) and the game restyles the platform's standings and the shared figures' rows from outside (`.round-standings`, `.round-standing-place`, `--smg-cheer-size`, about 20 rules). The "scoped" claim is false for the standings and winners rules: they are scoped only because no other game uses `.round-result--own`. For the round: layout `'split'` (index.ts:60) means roundSplit.css plus the game's own fit root in Scene.tsx plus apps/web composition.css (I did not read round.css or roundScene.css here, so "three round layouts" is confirmed only for the split one).
- Simpler: one result layout owned in one place: the game renders its own standings (it already has Standings.tsx for the round), or the platform exposes slots, instead of game CSS overriding platform class names across four files.
- Owner sees a difference: no.
- Size: large (spans apps/web).

### S18-7 [ranking] [kit-overlap] [FOR THE KIT]

- Where: web/Standings.tsx:20-91 (whole file); known item "data-sk-own-pin copies" confirmed at Standings.tsx:57-63.
- Today: confirms Mind Games' Standings as one of the known six ranking components. It uses the kit hook `useOwnPin`, but the game renders the pinned copy of the viewer's line itself as a first `<li data-sk-own-pin="top">` with the same `Parts` markup, marks the real row `data-sk-own`, and writes `data-sk-volatile`, `tabIndex`, the scroll-box class and the heading by hand. Own CSS (standings.css, not in this slice) and the platform's RoundStandings/MatchStandings do the same job again.
- Simpler: a kit ranking-list part that takes rows and the viewer key and renders the row, the pinned copy, the focusable scroll box and the "you" tag; the game would pass only a row renderer (bust, name, points). FOR THE KIT: no workaround here.
- Owner sees a difference: no.
- Size: medium.

### S18-8 [other] [kit-overlap]

- Where: web/Table.tsx:48-50 (`document.querySelector('[data-testid="focus-players"]')?.click()`); web/chipOrigins.ts:71-79 (`[data-testid="mind-table"]`, `[data-seat]`, `.smg-more`); web/bandLayout.ts:53-54, 111 (`.mg-table`, `.mg-sky`, `.smg-felt`) and 89 (`[data-composition]`, `--fit`); web/FlightBand.tsx:81-96 (ResizeObserver on the band's parent).
- Today: the game opens a platform panel by clicking a button found by its test id, and measures the shared `@smg/ui` SceneTable through its internal class names and data attributes. A rename in the platform or in @smg/ui breaks the game silently (the production code depends on a `data-testid`).
- Simpler: the platform passes `onMore` as a callback (SceneTable already takes `onMore`); SceneTable (or the seat ring) exposes seat, felt and "more" positions through a ref or callback instead of the game querying its DOM.
- Owner sees a difference: no.
- Size: medium.

### S18-9 [two-mechanisms] [stale-comment]

- Where: web/flights.css:299 (`html[data-sk-view='phone']`), cardText.css:90, 97, prefs.css:89-105, result.css:180-239 vs cardText.css:106-108 and phoneScene.css:14-70 (`.mg-stage[data-scene='phone']` from `useScene`) and FlightBand.tsx:131 (`sceneNow() === 'phone'`); mind.css:17-18 ("the same media query here").
- Today: "phone" is decided in three ways: the kit's `data-sk-view` on `<html>`, a `data-scene` attribute the game sets from `useSceneView`, and a JS call in the flight code. mind.css says the media query is repeated here; there is none. useScene.ts says the rule is the shared one, so they should agree, but nothing proves it (I did not check `useSceneView` against the kit's mark).
- Simpler: `data-sk-view` selectors everywhere in CSS; keep the JS only where code must decide; fix the header.
- Owner sees a difference: no (only if the two rules differ at some window; unsure).
- Size: small.

### S18-10 [dead-code] [stale-comment]

- Where: src/state.ts:45-49 (`roster?` optional, "a snapshot written before O240 has no list"); src/views.ts:137-141 (`s.roster !== undefined` branch in `playersIn`).
- Today: a compatibility path for round snapshots written before O240. If no such round can still be replayed, the optional field and the branch are dead; if some can, the path has no test (fakes.ts always sets a roster).
- Simpler: make `roster` required and delete the branch once the stored data is checked. Unsure whether old snapshots still exist.
- Owner sees a difference: no.
- Size: small.

### S18-11 [stale-comment]

- Where: games/mind-games/tsconfig.json:6-8 ("node types are included for the tests, which build round randomness with the SDK's crypto entry"); web/ResultPanel.tsx:17 and 45-46 ("about 2 s" vs `LIGHT_MS = 2_400`).
- Today: nothing in src/ or web/ imports node or a crypto entry (grep of `node:` and `crypto` finds nothing) and fakes.ts passes `rng: null`; `types: ["node"]` may be unneeded. The glow time is called "about 2 s" while the constant is 2.4 s.
- Simpler: drop the sentence (and the `node` type if the typecheck passes without it); say "one 2.4 s cycle of the glow".
- Owner sees a difference: no.
- Size: small.

### S18-12 [duplication] [tests]

- Where: games/mind-games/src/fakes.ts:41-51 (`choose`: validate, decide, fold events, "the way the round engine runs it"); the same step is rewritten in games/bomb-defusal/src/fakes.ts, games/guess-the-number/src/fakes.ts, games/safecracker/src/fakes.ts, games/seasonal-target/src/fakes.ts (found by grep of `.decide(`, not read in this slice).
- Today: every game keeps its own copy of the engine's step for its tests, so a change to the engine's order of checks has to be repeated in each.
- Simpler: one step helper exported from @smg/game-sdk (testing entry) that runs the real application step.
- Owner sees a difference: no.
- Size: medium.

### S18-13 [other]

- Where: src/rules.ts:113-116 (`const p = prefs as MindPrefs`).
- Today: `prePick` casts `unknown` to the prefs type without parsing. It is safe only if the platform validates stored prefs with `prefsSchema` before calling it (not verified in this slice).
- Simpler: `prefsSchema.safeParse(prefs)` inside, returning null on failure (removes the trust assumption).
- Owner sees a difference: no.
- Size: small.
