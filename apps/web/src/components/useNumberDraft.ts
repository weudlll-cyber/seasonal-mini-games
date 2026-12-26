/**
 * @file   apps/web/src/components/useNumberDraft.ts
 * @module web/components
 * @brief  The text of a number field as typed, and what of it reaches the form.
 *
 * Responsibility: a number field keeps the text as typed while editing (an empty field or a
 *                 lone "-" stays), hands a value to the form as soon as it is a number the
 *                 field's check takes (a setting's own check, O74; without one the bounds),
 *                 clamps into the bounds on blur (back to the form's value when the text is no
 *                 number), and names what is outside: the check's sentence, else the bounds.
 *                 Passing the number straight back (Number("") is 0) turned a typed "-" into 0.
 * Depends on:     react
 * Used by:        ./fields
 * Spec:           Bingo 01 §13 (forms)
 */
import { useState } from 'react';

export interface NumberDraftInput {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  // The field's own check (a setting's, O74): null when it takes the value, else the
  // sentence to show; without one, the value must lie within min–max.
  readonly check?: ((v: number) => string | null) | undefined;
  readonly onChange: (v: number) => void;
}

// The typed text as a number, or null while it is none yet ("" — a number input reports a
// lone "-" as "" too).
function numberOf(text: string): number | null {
  if (text.trim() === '') return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

// The field's own text; only a number the field takes reaches the form.
export function useNumberDraft(p: NumberDraftInput) {
  const [text, setText] = useState(String(p.value));
  const [seen, setSeen] = useState(p.value);
  // The form changed the value itself (a prefill, a reset): show it, unless the text says so already.
  if (p.value !== seen) {
    setSeen(p.value);
    if (numberOf(text) !== p.value) setText(String(p.value));
  }
  const n = numberOf(text);
  const fits = (v: number): boolean =>
    p.check === undefined ? v >= p.min && v <= p.max : p.check(v) === null;
  const edit = (next: string): void => {
    setText(next);
    const v = numberOf(next);
    if (v !== null && fits(v)) p.onChange(v);
  };
  const settle = (): void => {
    const kept = n === null ? p.value : fits(n) ? n : Math.min(p.max, Math.max(p.min, n));
    setText(String(kept));
    if (kept !== p.value) p.onChange(kept);
  };
  // While the text is outside: the check's sentence, else the bounds.
  const outside =
    n === null || fits(n)
      ? null
      : (p.check?.(n) ?? `Allowed: ${String(p.min)} to ${String(p.max)}.`);
  return { text, outside, edit, settle };
}
