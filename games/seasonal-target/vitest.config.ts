/**
 * @file   games/seasonal-target/vitest.config.ts
 * @module games/seasonal-target
 * @brief  Vitest config of Seasonal Target: the one test timeout of the whole game.
 *
 * Responsibility: give every test of the game 20 s. Its fast-check rounds on the 20 x 20 grid
 *                 take up to 1.6 s a test alone on the development laptop, and jsdom draws the
 *                 400 tiles of that grid on every selection and answer (up to 3.4 s alone), so a
 *                 full run's parallel files pass the default 5 s (DECISIONS T206). Before this
 *                 file eight test files each set the same value with the same comment.
 * Spec:           docs/spec/09-testing-strategy.md §1
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { testTimeout: 20_000 },
});
