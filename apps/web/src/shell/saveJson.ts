/**
 * @file   apps/web/src/shell/saveJson.ts
 * @module web/shell
 * @brief  Hands a value to the browser as a downloaded JSON file.
 *
 * Responsibility: one temporary link to a blob, added to the page, clicked once and removed; the
 *                 blob is freed ten seconds later, not at once, because a browser may still be
 *                 reading it when the click returns. Used for the data export and the proof.
 * Depends on:     the browser (Blob, URL, document)
 * Used by:        ../account/ExportData, ../boards/VerifyPage
 * Spec:           docs/PRIVACY-DATA.md; docs/spec/06-data-model-api-realtime.md §3
 */
const REVOKE_AFTER_MS = 10_000;

export function saveJson(fileName: string, value: unknown): void {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, REVOKE_AFTER_MS);
}
