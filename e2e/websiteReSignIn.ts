/**
 * @file   e2e/websiteReSignIn.ts
 * @module e2e
 * @brief  Waits for a member to be signed in again after the website ended their game session.
 *
 * Responsibility: the open page signs in on its own when an answer tells it the session ended
 *                 (an answer with the ended-session header sends it through the sign-in route,
 *                 DECISIONS T282); else its next load does. A reload while that navigation runs
 *                 aborts it ("Not attached to an active page", CI on b53055e; and the page
 *                 stayed a guest after the abort, CI run 46983596551: the page's own request to
 *                 the sign-in route "aborted" in the same moment as the first reload). Signed out
 *                 is exactly the moment the page starts its own navigation, so the page gets a
 *                 few seconds of its own first; only then the next load is made, and a failed
 *                 load waits for the next try.
 * Depends on:     @playwright/test
 * Used by:        ./website.spec.ts
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 36)
 */
import { expect, type Page } from '@playwright/test';

// `nameOf` reads the account's display name from the session (undefined while signed out).
export async function expectSignedInAgain(
  page: Page,
  nameOf: () => Promise<string | undefined>,
  name: string,
): Promise<void> {
  await expect
    .poll(nameOf, { timeout: 12_000, intervals: [1_000] })
    .toBe(name)
    .catch(async () => {
      await expect
        .poll(
          async () => {
            const current = await nameOf();
            if (current === undefined) await page.reload().catch(() => undefined);
            return current;
          },
          { timeout: 30_000, intervals: [2_000] },
        )
        .toBe(name);
    });
}
