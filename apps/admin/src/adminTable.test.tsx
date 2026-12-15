// @vitest-environment jsdom
/**
 * @file   apps/admin/src/adminTable.test.tsx
 * @module admin
 * @brief  The admin table: each cell carries its column's heading, for the phone's stacked rows.
 *
 * Responsibility: after a render every body cell has `data-label` with the text of the heading of its
 *                 column (./admin.css shows it before the value on a phone), a row added later is
 *                 labelled too, and a wrapper's own attributes (a named region) reach the wrapper.
 * Depends on:     vitest, @testing-library/react, ./AdminTable
 * Spec:           docs/spec/08-admin-settings.md §1
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { AdminTable } from './AdminTable.js';

afterEach(cleanup);

const table = (rows: readonly string[]) => (
  <AdminTable data-testid="t" wrap={{ role: 'region', 'aria-label': 'Rows' }}>
    <thead>
      <tr>
        <th scope="col">Host</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((r) => (
        <tr key={r}>
          <td>{r}</td>
          <td>open</td>
        </tr>
      ))}
    </tbody>
  </AdminTable>
);

describe('the admin table', () => {
  it('labels each cell with its column, also for rows that come later', () => {
    const { rerender } = render(table(['dev-host']));
    const cells = () => [...screen.getByTestId('t').querySelectorAll('tbody td')];
    expect(cells().map((c) => c.getAttribute('data-label'))).toEqual(['Host', 'Status']);
    rerender(table(['dev-host', 'other']));
    expect(cells().map((c) => c.getAttribute('data-label'))).toEqual([
      'Host',
      'Status',
      'Host',
      'Status',
    ]);
  });

  it('gives the wrapper the attributes it is given', () => {
    render(table(['dev-host']));
    expect(screen.getByRole('region', { name: 'Rows' }).className).toBe('admin-table-wrap');
  });
});
