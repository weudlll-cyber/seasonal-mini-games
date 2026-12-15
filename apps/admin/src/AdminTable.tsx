/**
 * @file   apps/admin/src/AdminTable.tsx
 * @module admin
 * @brief  An admin table: a table on a desktop, a stack of labelled rows on a phone.
 *
 * Responsibility: every admin list is this one component (owner finding of 2026-12-15: the tables were cut
 *                 sideways at 390 px). It draws the table in its scrolling wrapper as before; on a phone
 *                 (./admin.css) each row becomes a block whose cells show their column's heading in front
 *                 of the value, so nothing runs out of the screen and no name breaks at its hyphen. The
 *                 headings come from the table's own head: after each render every cell is given
 *                 `data-label` with the text of the heading of its column, so a table states its columns
 *                 once and a page keeps writing plain rows.
 * Depends on:     react, ./admin.css
 * Used by:        the admin pages' lists (abuse, accounts, audit, integration, live, moderation, settings)
 * Spec:           docs/spec/08-admin-settings.md §1
 */
import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type ReactElement } from 'react';

type Props = ComponentPropsWithoutRef<'table'> & {
  // Attributes of the wrapper (a named region a keyboard reaches, where the list is long).
  readonly wrap?: ComponentPropsWithoutRef<'div'>;
};

// The text of each heading of the head's last row, in column order.
function headings(table: HTMLTableElement): string[] {
  const row = table.tHead?.rows[table.tHead.rows.length - 1];
  return row === undefined ? [] : Array.from(row.cells, (c) => c.textContent.trim());
}

export function AdminTable({ wrap, children, ...table }: Props): ReactElement {
  const ref = useRef<HTMLTableElement>(null);
  // After every render: the rows may have changed (a list reloaded, a row added).
  useLayoutEffect(() => {
    const t = ref.current;
    if (t === null) return;
    const names = headings(t);
    for (const body of t.tBodies) {
      for (const row of body.rows) {
        Array.from(row.cells).forEach((cell, i) => {
          const name = names[i] ?? '';
          if (name === '') cell.removeAttribute('data-label');
          else cell.setAttribute('data-label', name);
        });
      }
    }
  });
  return (
    <div {...wrap} className="admin-table-wrap">
      <table {...table} ref={ref} className="admin-table">
        {children}
      </table>
    </div>
  );
}
