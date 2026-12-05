/**
 * @file   e2e/sweepAdmin.ts
 * @module e2e
 * @brief  The admin areas as screens of the layout sweep (K67), each with a new admin session.
 *
 * Responsibility: one screen for each area of the admin app, opened by its address once the area
 *                 says it has loaded. The admin app's server allows a session a number of
 *                 requests a minute, which a walk without axe (a re-check with the sweep's
 *                 `checks`) passes: before each window size's looks the sweep's `setup` signs the
 *                 admin in anew (the handbook's rule: never a looser limit).
 * Depends on:     @playwright/test, @seasonal/kit/testing, ./sweepScreens, ./testStack
 * Used by:        ./sweep.spec
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 47)
 */
import { expect, type Page } from '@playwright/test';
import type { SweepScreen } from '@seasonal/kit/testing';

import { load } from './sweepScreens.js';
import { ADMIN_URL } from './testStack.js';

const ADMIN_AREAS = [
  'live',
  'settings',
  'accounts',
  'seasons',
  'moderation',
  'abuse',
  'audit',
  'integration',
  'two-factor',
];

// Signs the admin in with the development button, then waits for the areas' navigation.
export async function signInAdmin(admin: Page): Promise<void> {
  await admin.goto(`${ADMIN_URL}/`);
  await admin.getByTestId('dev-admin').click();
  await expect(admin.getByRole('navigation', { name: 'Areas' })).toBeVisible();
}

const adminScreen = (admin: Page, area: string): SweepScreen => ({
  name: `admin ${area}`,
  open: async (page) => {
    await load(page, `${ADMIN_URL}/#/${area}`);
    const main = page.locator('.admin-main');
    await expect(main.locator('h1, h2').first()).toBeVisible({ timeout: 20_000 });
    await expect(main).not.toContainText('Loading');
  },
  setup: async () => {
    await admin.context().clearCookies();
    await signInAdmin(admin);
  },
  setupPerSize: true,
});

export const adminScreens = (admin: Page): readonly SweepScreen[] =>
  ADMIN_AREAS.map((area) => adminScreen(admin, area));
