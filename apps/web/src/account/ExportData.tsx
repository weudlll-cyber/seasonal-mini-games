/**
 * @file   apps/web/src/account/ExportData.tsx
 * @module web/account
 * @brief  "Download my data" on the account page: the own data as a JSON file.
 *
 * Responsibility: a button (the kit's ActionButton: busy while the export is written, a refusal as
 *                 one sentence under it) that asks GET /me/export (the server writes the file's
 *                 content, the client only saves it) and hands the answer to the browser as a
 *                 download named `seasonal-mini-games-my-data.json`; a short text says what is in it
 *                 and that it holds no password; a refusal (too many tries, signed out) reads as a
 *                 sentence. It sits above the account's deletion, in both modes.
 * Depends on:     react, @seasonal/kit/react, @smg/contracts, ../shell/http, ../shell/saveJson,
 *                 ./accountText
 * Used by:        ./AccountPage
 * Spec:           docs/PRIVACY-DATA.md; docs/spec/06-data-model-api-realtime.md §3
 */
import { ActionButton, Panel } from '@seasonal/kit/react';
import type { AccountExportView } from '@smg/contracts';
import type { ReactElement } from 'react';

import { api } from '../shell/http.js';
import { saveJson } from '../shell/saveJson.js';
import { accountError } from './accountText.js';

const FILE_NAME = 'seasonal-mini-games-my-data.json';

// The export is written from many tables at once: it may take longer than the kit's 10 s. A failure
// is the account page's own sentence, handed over as the kit's refusal.
async function download(): Promise<unknown> {
  try {
    saveJson(FILE_NAME, await api<AccountExportView>('/me/export', { timeoutMs: 60000 }));
    return { ok: true };
  } catch (e: unknown) {
    return { ok: false, error: accountError(e) };
  }
}

export function ExportData(): ReactElement {
  return (
    <Panel
      className="account-card"
      title="Download my data"
      level={2}
      titleId="export-data-title"
      scroll={false}
    >
      <div className="account-form">
        <p>
          A file with what this game keeps about you: your account, the matches and rounds you
          played, your points, your chat messages and your sign-in history. It holds no password.
          Anyone who has the file can read it, so keep it safe.
        </p>
        <div className="smg-row">
          <ActionButton action={download}>Download my data</ActionButton>
        </div>
      </div>
    </Panel>
  );
}
