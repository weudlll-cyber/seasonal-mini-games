/**
 * @file   apps/web/src/account/ExportData.tsx
 * @module web/account
 * @brief  "Download my data" on the account page: the own data as a JSON file.
 *
 * Responsibility: a button that asks GET /me/export (the server writes the file's content, the
 *                 client only saves it) and hands the answer to the browser as a download named
 *                 `seasonal-mini-games-my-data.json`; a short text says what is in it and that it
 *                 holds no password; a refusal (too many tries, signed out) reads as a sentence.
 *                 It sits above the account's deletion, in both modes.
 * Depends on:     react, ../components/fields, ../shell/http, ../shell/saveJson, ./accountText
 * Used by:        ./AccountPage
 * Spec:           docs/PRIVACY-DATA.md; docs/spec/06-data-model-api-realtime.md §3
 */
import type { AccountExportView } from '@smg/contracts';
import { useState, type ReactElement } from 'react';

import { ActionButton, Problem } from '../components/fields.js';
import { api } from '../shell/http.js';
import { saveJson } from '../shell/saveJson.js';
import { accountError } from './accountText.js';

const FILE_NAME = 'seasonal-mini-games-my-data.json';

export function ExportData(): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const download = (): void => {
    setBusy(true);
    setError(null);
    // The export is written from many tables at once: it may take longer than the kit's 10 s.
    api<AccountExportView>('/me/export', { timeoutMs: 60000 })
      .then((data) => {
        saveJson(FILE_NAME, data);
      })
      .catch((e: unknown) => {
        setError(accountError(e));
      })
      .finally(() => {
        setBusy(false);
      });
  };
  return (
    <section className="sk-panel account-form" aria-labelledby="export-data-title">
      <h2 id="export-data-title">Download my data</h2>
      <p>
        A file with what this game keeps about you: your account, the matches and rounds you played,
        your points, your chat messages and your sign-in history. It holds no password. Anyone who
        has the file can read it, so keep it safe.
      </p>
      <Problem text={error} testId="export-data-error" />
      <div className="smg-row">
        <ActionButton
          label="Download my data"
          disabled={busy}
          testId="export-data"
          onClick={download}
        />
      </div>
    </section>
  );
}
