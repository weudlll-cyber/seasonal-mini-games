# Brand Assets — Manifest

Source assets. Build steps copy optimized versions into the apps; files here are never edited in place.

> **Licence note:** the Seasonal Tokens logo and the season drawings under `seasons/source/` belong to the Seasonal Tokens project. They were copied unchanged from the Seasonal Bingo Royale repository (master `d294585`), which took them from the Seasonal Entertainment website repository, where the same files are public. They are not covered by this repository's AGPL licence. Operators can replace the branding in the admin panel (Appearance → Branding).

## Received (2026-10-19, copied from the Seasonal Entertainment website repository)

| File | Origin in the website repo | Used for |
|---|---|---|
| `seasons/source/*.svg` | `client/src/assets/seasons/source/` (originals) | Source for re-exports; no build reads them |
| `brand/logo.svg` | `client/src/assets/seasonal-tokens.svg` | Source for the app icon until one is supplied (no longer in the top bar) |
| `brand/colors.md` | none (a pointer) | Where the four season colours live: the kit's `css/tokens.css` |

The four optimized season icons the game shows come since 2026-11-26 from the shared kit (`@seasonal/kit/seasons/*.svg`, the website's current drawings; licence note in the kit's `seasons/README.md`), so they are no longer kept here.

The Luxora Grotesk font files came with the first set; since 2026-11-23 the game takes them from the shared kit (`@seasonal/kit/fonts.css` and its `fonts/`, licence note in the kit's `fonts/README.md`), so they are no longer kept here.

## Received (2026-10-21)

| File | Origin in the website repo | Size | Used for |
|---|---|---|---|
| `brand/emblem.webp` | `client/public/brand/emblem.webp` (the round Seasonal Entertainment emblem without lettering, made by the website's `scripts/build-brand-images.mjs`) | 420 × 374 px, 52 KB, WebP with transparency | The top bar of the player client, beside the "Seasonal Mini Games" wordmark |

## Still missing (optional)

| Slot | Format | Notes |
|---|---|---|
| App icon | PNG 512×512, square | Until supplied, generated from `brand/logo.svg` |
| Sounds | OGG | draw, mark, pattern, season, season-complete, cut, win; the game ships silent until supplied |
