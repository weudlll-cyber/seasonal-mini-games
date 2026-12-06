# Mind Games table: style directions (experiment, 2026-12-06)

Prototypes for DECISIONS O202. Each file is a token and material layer that was injected over the scene
(`SHOT_CSS` of the throw-away picture spec) and photographed with 20 bots at 1920x1000 and 1280x720,
light and dark. They are not wired into the build.

- A casino: dark green baize, brass rail. It is the look of the O200 table before the scene, `git show
ff0f03a:games/mind-games/web/table.css`.
- B glass table (`B-glass-table.css`): chosen and shipped as `look.css` on `feat/mind-games-table`.
- C modern flat (`C-modern-flat.css`): no rail, a flat surface.

## Round 2 (2026-12-06, DECISIONS O203)

The owner then chose the casino table (A): green felt, wooden rail, shipped in `@smg/ui` (`scene.css`) and
`look.css` on `feat/mind-games-table`; B's code was removed there and stays here (`B-glass-table.css`).

- `figure-variants.tsx`: the three seated figures that were drawn and photographed (a pawn on a coloured
  base, a scarf, a cap with a pom). The cap was shipped (`packages/ui/src/scene/Figure.tsx`) because the
  accent sits on top of the head, away from the felt and the rail, and still reads at 28 px. Throw-away
  code: it renders a gallery to `logs/figs.html` with `react-dom/server`; not wired into the build.
