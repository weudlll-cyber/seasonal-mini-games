/**
 * @file   e2e/review/teardown.ts
 * @module e2e/review
 * @brief  The review pictures' end: the run's own database is thrown away.
 *
 * Responsibility: drops `smg_review` (a test database, never `smg` or the owner's `smg_preview`); the preview
 *                 drops it too as it stops, so this only matters where that was cut short.
 * Depends on:     ../testStack
 * Used by:        ../review.config
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import { dropTestDatabase } from '../testStack.js';

export default function teardown(): void {
  dropTestDatabase('smg_review');
}
