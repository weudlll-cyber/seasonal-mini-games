/**
 * @file   apps/server/src/http/routes/adjustmentBody.test.ts
 * @module server/http
 * @brief  A leaderboard adjustment names exactly its four fields, like every other request body.
 *
 * Responsibility: the body is accepted with its four fields and refused with a fifth (audit S22-7).
 * Depends on:     vitest, @smg/contracts
 * Spec:           docs/spec/07-integration.md; Bingo 03 §11
 */
import { AdjustmentBody } from '@smg/contracts';
import { describe, expect, it } from 'vitest';

const body = {
  periodId: '0f9b3a64-5c1e-4f0a-9d3e-2b6a7c8d9e10',
  displayName: 'anna_k',
  delta: 50,
  reason: 'a staff correction',
};

describe('AdjustmentBody', () => {
  it('takes its four fields and no other', () => {
    expect(AdjustmentBody.safeParse(body).success).toBe(true);
    expect(AdjustmentBody.safeParse({ ...body, accountId: 'x' }).success).toBe(false);
  });
});
