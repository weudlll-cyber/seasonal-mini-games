/**
 * @file   packages/ui/src/screenScale.ts
 * @module ui
 * @brief  Every desktop screen as one picture, designed at 1280 × 720 and scaled as a whole (N1).
 *
 * Responsibility: the one mechanism that scales a screen (DECISIONS N1, N2). On a desktop (a
 *                 landscape window at least 900 px wide, the platform's only layout switch) the
 *                 page is the reference composition, 1280 × 720 px at a 16 px root font, scaled
 *                 uniformly to the window: the scale is the smaller of the window's width over
 *                 1280 and its height over 720, never below the kit's scale floor 0.6 (below it
 *                 the page keeps that scale and scrolls) and never above 1 (O217: a larger window
 *                 shows the reference at its own size and grows only through the kit's fit, K158). A larger root font (a reader's 200 %
 *                 text) is the same picture: the zoom takes the root font back out, so the rem
 *                 picture keeps its size in px. The result is CSS `zoom` on the app's root
 *                 (./screenScale.css), written as `--screen-zoom` on <html> with
 *                 `data-screen-scale` ('desktop' or 'phone'), and the picture's scale against the
 *                 reference as `--screen-scale`. A phone keeps its own layout at its own width,
 *                 unscaled, but a larger root font is the same phone picture too. Followed on
 *                 resize, rotation and the kit's `sk-root-font`. No clock.
 * Depends on:     (DOM only)
 * Used by:        apps/web/src/main, apps/admin/src/main, ./screenScale.test
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02-game-guess-the-number.md
 *                 §12.1
 */

// The reference window every screen is designed at, in px at a 16 px root font.
export const REFERENCE_WIDTH = 1280;
export const REFERENCE_HEIGHT = 720;
const REFERENCE_ROOT_PX = 16;

// The kit's scale floor (@seasonal/kit src/fit.ts `FLOORS.scale`, the owner's 0.6 of 2026-11-28; the
// kit does not export it).
export const SCALE_FLOOR = 0.6;

export interface ScreenScale {
  // The picture's scale against the reference, in px of the window.
  readonly scale: number;
  // The CSS zoom that gives it: the scale with the root font taken out.
  readonly zoom: number;
}

// The platform's desktop (the kit's useDockView): a landscape window at least 900 px wide.
export const isDesktop = (width: number, height: number): boolean =>
  width >= 900 && width >= height;

// The scale and zoom of a desktop window `width` × `height` at the root font `rootPx`, in
// ten-thousandths.
export function screenScaleFor(width: number, height: number, rootPx: number): ScreenScale {
  const fit = Math.min(width / REFERENCE_WIDTH, height / REFERENCE_HEIGHT);
  // Never above 1 (O217 1): a larger window grows only through the kit's fit (K158), not by zoom.
  const scale = Math.min(1, Math.max(SCALE_FLOOR, Math.floor(fit * 10000) / 10000));
  const zoom = Math.floor(((scale * REFERENCE_ROOT_PX) / (rootPx || REFERENCE_ROOT_PX)) * 10000);
  return { scale, zoom: zoom / 10000 };
}

// Sets the scale on <html> now: a desktop's picture scale, a phone's 1, each with the root font
// taken out.
export function applyScreenScale(win: Window): void {
  const html = win.document.documentElement;
  const { innerWidth: width, innerHeight: height } = win;
  const desktop = isDesktop(width, height);
  const rootPx = Number.parseFloat(win.getComputedStyle(html).fontSize);
  const { scale, zoom } = desktop
    ? screenScaleFor(width, height, rootPx)
    : screenScaleFor(REFERENCE_WIDTH, REFERENCE_HEIGHT, rootPx);
  html.setAttribute('data-screen-scale', desktop ? 'desktop' : 'phone');
  html.style.setProperty('--screen-zoom', String(zoom));
  html.style.setProperty('--screen-scale', String(scale));
}

// The page's zoom now (1 where none is set): a length measured in the window's px divided by it is
// one in the picture's px, as a style inside the app's root needs it.
export function screenZoom(doc: Document = document): number {
  const value = Number.parseFloat(doc.documentElement.style.getPropertyValue('--screen-zoom'));
  return Number.isFinite(value) && value > 0 ? value : 1;
}

// Scales the page now and on every resize, rotation and new root font; returns the stop.
export function startScreenScale(win: Window): () => void {
  const again = (): void => {
    applyScreenScale(win);
  };
  again();
  win.addEventListener('resize', again);
  win.document.addEventListener('sk-root-font', again);
  return () => {
    win.removeEventListener('resize', again);
    win.document.removeEventListener('sk-root-font', again);
  };
}
