/**
 * @file   apps/web/src/shell/useDockedPage.ts
 * @module web/shell
 * @brief  Marks the page that holds a docked screen for the kit's page sizing.
 *
 * Responsibility: while a docked screen is mounted, `#root`, which holds the app header, the main
 *                 column and the build badge, carries the kit's class `sk-docked-page` (v0.65.0): the
 *                 kit sizes the page to the visible height and gives the docked screen what is left.
 *                 The pages without a docked screen grow with their content. In a host's frame
 *                 (no `.shell-main`, ../embed/embed.css) the page stays as high as its content.
 * Depends on:     react, @seasonal/kit/dock.css
 * Used by:        ../lobby/Lobby, ../match/DockedMatch
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 48)
 */
import { useLayoutEffect } from 'react';

export function useDockedPage(): void {
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (root?.querySelector(':scope > .shell-main') == null) return undefined;
    root.classList.add('sk-docked-page');
    return () => {
      root.classList.remove('sk-docked-page');
    };
  }, []);
}
