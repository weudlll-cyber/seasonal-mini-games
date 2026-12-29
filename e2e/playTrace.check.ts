/**
 * @file   e2e/playTrace.check.ts
 * @module e2e
 * @brief  The played match's page trace words its lines as the reader of a run expects.
 *
 * Responsibility: checks the pure parts of ./play/trace: a line's time, the server's state of a
 *                 match (with and without a series or a round) and a finished load.
 * Depends on:     vitest, ./play/trace
 * Spec:           docs/spec/09-testing-strategy.md §7
 */
import { describe, expect, it } from 'vitest';

import { line, loadLine, serverLine } from './play/trace.js';

describe('the played match trace', () => {
  it('puts the time first, in seconds', () => {
    expect(line(12.34, 'host', 'GET')).toBe('   12.3 host GET');
  });

  it('says the series and the round of a running match', () => {
    const said = serverLine({
      status: 'live',
      ended: null,
      series: { played: 2, rounds: 6, nextAt: 1234 },
      round: { id: 'abcdef123', status: 'open' },
    });
    expect(said).toBe('SERVER status=live ended=false series 2/6 nextAt=1234 round=abcdef:open');
  });

  it('says a closed match without series or round', () => {
    expect(serverLine({ status: 'closed', ended: 5, series: null, round: null })).toBe(
      'SERVER status=closed ended=true series - round=-',
    );
  });

  it('says a load by its path after the API root, its answer and its time', () => {
    expect(loadLine('GET', 'http://127.0.0.1:4410/api/v1/rounds/r1/state', '200', 31000)).toBe(
      'GET /rounds/r1/state 200 31000ms',
    );
  });
});
