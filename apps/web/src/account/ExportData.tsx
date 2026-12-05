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
 * Depends on:     react, ../components/fields, ../shell/http, ./accountText, ./formParts
 * Used by:        ./AccountPage
 * Spec:           docs/PRIVACY-DATA.md; docs/spec/06-data-model-api-realtime.md §3
 */
import type { AccountExportView } from '@smg/contracts';
import { useState, type ReactElement } from 'react';

import { ActionButton } from '../components/fields.js';
import { api } from '../shell/http.js';
import { accountError } from './accountText.js';
import { FormError } from './formParts.js';

const FILE_NAME = 'seasonal-mini-games-my-data.json';

// Hands the document to the browser as a file: a temporary link to a blob, clicked once.
function saveAsFile(data: AccountExportView): void {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  // Later, not at once: a browser may still be reading the blob when the click returns.
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}

export function ExportData(): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const download = (): void => {
    setBusy(true);
    setError(null);
    api<AccountExportView>('/me/export')
      .then(saveAsFile)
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
      <FormError text={error} testId="export-data-error" />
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
