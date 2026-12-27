/**
 * @file   apps/admin/src/Fields.tsx
 * @module admin
 * @brief  Two form fields every admin area uses: a checkbox and a text area.
 *
 * Responsibility: a labelled checkbox (`.smg-row`) and a labelled text area (`.sk-field`,
 *                 `.admin-textarea`) that tell the form their new value.
 * Depends on:     react
 * Used by:        ./integration/ProviderForm, ./integration/OriginsPanel, ./integration/WebhookForm,
 *                 ./moderation/RoomsPanel
 * Spec:           Bingo 01 §13 (forms)
 */
import type { ReactElement } from 'react';

export function Checkbox(p: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <label className="smg-row">
      <input
        type="checkbox"
        checked={p.checked}
        onChange={(e) => {
          p.onChange(e.target.checked);
        }}
      />
      <span>{p.label}</span>
    </label>
  );
}

export function TextArea(p: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
}): ReactElement {
  return (
    <label className="sk-field">
      <span>{p.label}</span>
      <textarea
        className="sk-input admin-textarea"
        rows={4}
        placeholder={p.placeholder}
        value={p.value}
        onChange={(e) => {
          p.onChange(e.target.value);
        }}
      />
    </label>
  );
}
