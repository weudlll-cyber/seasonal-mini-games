/**
 * @file   apps/admin/src/integration/form.tsx
 * @module admin/integration
 * @brief  What the Integration area's forms share: the words for a body the shared contract refused,
 *         the form's buttons, and the "New …" button that gives way to the open form.
 *
 * Responsibility: every form of the area checks its body with the contract's zod schema
 *                 before sending; `issueText` names the first problem with the field's
 *                 label ("Issuer: Invalid URL"), so the admin sees which field to fix.
 * Depends on:     react
 * Used by:        ./ProviderForm, ./ProvidersPanel, ./OriginsPanel, ./WebhookForm, ./WebhooksPanel
 * Spec:           Bingo 01 §13 (forms); Bingo 11 §1
 */
import { ActionMessage, LoadState } from '@seasonal/kit/react';
import type { ReactElement } from 'react';

interface Issue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

// "<label>: <message>" for the first issue; the form's own words when the path has no label.
export function issueText(
  issues: readonly Issue[],
  labels: Readonly<Record<string, string>>,
): string {
  const first = issues[0];
  if (first === undefined) return 'Check the form.';
  const label = labels[String(first.path[0] ?? '')] ?? 'The form';
  return `${label}: ${first.message}`;
}

// What a list shows while it has no data: loading, or why it failed with a way to try again.
export function ListState(p: {
  readonly list: {
    readonly data: unknown;
    readonly failed: string | null;
    readonly load: () => void;
  };
}): ReactElement | null {
  const { data, failed, load } = p.list;
  if (data !== null) return null;
  return failed === null ? (
    <LoadState status="loading" />
  ) : (
    <LoadState status="failed" onRetry={load}>
      {failed}
    </LoadState>
  );
}

// Save and Cancel under a form, with the refusal of the moment above them.
export function FormEnd(p: {
  readonly saveLabel: string;
  readonly problem: string | null;
  readonly cancel: () => void;
}): ReactElement {
  return (
    <>
      {p.problem === null ? null : <ActionMessage tone="error">{p.problem}</ActionMessage>}
      <div className="smg-row">
        <button type="submit" className="sk-btn sk-btn--primary">
          {p.saveLabel}
        </button>
        <button type="button" className="sk-btn" onClick={p.cancel}>
          Cancel
        </button>
      </div>
    </>
  );
}

// The open form, or the button that opens a new one.
export function NewOrForm(p: {
  readonly label: string;
  readonly form: ReactElement | null;
  readonly start: () => void;
}): ReactElement {
  if (p.form !== null) return p.form;
  return (
    <button type="button" className="sk-btn sk-btn--primary" onClick={p.start}>
      {p.label}
    </button>
  );
}
