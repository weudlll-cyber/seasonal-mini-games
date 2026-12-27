/**
 * @file   apps/admin/src/Tabs.tsx
 * @module admin
 * @brief  The tab bar of an admin area: one button per tab, the open one pressed.
 *
 * Responsibility: draw `.admin-tabs` (./admin.css) with a `aria-pressed` button for each tab and
 *                 tell the page which one was pressed; the page shows the panel of the open tab.
 * Depends on:     react, ./admin.css
 * Used by:        ./integration/IntegrationPage, ./moderation/ModerationPage, ./settings/SettingsPage
 * Spec:           docs/spec/08-admin-settings.md §1
 */
import type { ReactElement } from 'react';

export function Tabs<Id extends string>(p: {
  // The bar's accessible name.
  readonly label: string;
  readonly tabs: readonly { readonly id: Id; readonly label: string }[];
  readonly open: Id | null;
  readonly onOpen: (id: Id) => void;
}): ReactElement {
  return (
    <nav className="admin-tabs" aria-label={p.label}>
      {p.tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          className="sk-btn"
          aria-pressed={t.id === p.open}
          onClick={() => {
            p.onOpen(t.id);
          }}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
