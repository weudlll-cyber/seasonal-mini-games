/**
 * @file   e2e/review/teardown.ts
 * @module e2e/review
 * @brief  The review pictures' database and its end: the run's own database is thrown away.
 *
 * Responsibility: `reviewDatabase(port)` names the run's database after its port (`smg_review_<port>`), so two runs,
 *                 back to back or on two ports, never share one nor drop each other's. The teardown drops that
 *                 one (a test database, never `smg` or the owner's `smg_preview`); the preview drops it too as it
 *                 stops, so this only matters where that was cut short.
 * Depends on:     ../testStack
 * Used by:        ../review.config
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import { dropTestDatabase } from '../testStack.js';

export const reviewDatabase = (port: number): string => `smg_review_${String(port)}`;

export default function teardown(): void {
  dropTestDatabase(reviewDatabase(Number(process.env['SMG_REVIEW_PORT'] ?? '')));
}
