/**
 * @file   apps/web/src/account/accountText.ts
 * @module web/account
 * @brief  The account forms' checks and messages, in plain English.
 *
 * Responsibility: the spec's rules checked before sending (display name 3–24 letters,
 *                 digits, "_", "." or "-"; an e-mail address; a password of 12 to 128
 *                 characters — the server checks them again and also refuses common
 *                 passwords), and a sentence for every refusal the server gives: wrong
 *                 e-mail or password (one answer, so it never tells whether an account
 *                 exists), name or e-mail in use (one answer), weak password, too many tries,
 *                 e-mail not confirmed, a deletion whose typed display name does not match.
 * Depends on:     @smg/contracts (display-name rule), ../shell/http (types),
 *                 ../components/codeSentences (the shared code sentences)
 * Used by:        ./Register, ./formParts, ./AccountPage, ./ExportData, ./DeleteAccount
 * Spec:           Bingo 03 §2.1, §13; Bingo 05 §2.1
 */
import { DISPLAY_NAME, DISPLAY_NAME_MAX, DISPLAY_NAME_MIN } from '@smg/contracts';

import { sentenceFor } from '../components/codeSentences.js';
import { ApiError } from '../shell/http.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterValues {
  readonly displayName: string;
  readonly email: string;
  readonly password: string;
}

// What is wrong with the register form before it is sent, or null.
export function registerProblem(v: RegisterValues): string | null {
  if (!DISPLAY_NAME.test(v.displayName.trim())) {
    return `The display name needs ${String(DISPLAY_NAME_MIN)} to ${String(DISPLAY_NAME_MAX)} letters or digits (also _ . or -), no spaces.`;
  }
  if (!EMAIL.test(v.email.trim())) return 'Please enter an e-mail address.';
  return passwordText(passwordLength(v.password));
}

// The server's length rule for a password (it also refuses common ones), the one place here.
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

export function passwordLength(password: string): 'tooShort' | 'tooLong' | null {
  if (password.length < PASSWORD_MIN) return 'tooShort';
  return password.length > PASSWORD_MAX ? 'tooLong' : null;
}

export const PASSWORD_HINT = `At least ${String(PASSWORD_MIN)} characters`;

export function passwordText(reason: string | null): string | null {
  if (reason === 'tooShort') {
    return `The password needs at least ${String(PASSWORD_MIN)} characters.`;
  }
  if (reason === 'tooLong') {
    return `The password can have at most ${String(PASSWORD_MAX)} characters.`;
  }
  if (reason === 'tooCommon') return 'This password is too common. Please choose another.';
  return null;
}

// The server's refusal as a sentence.
export function accountError(error: unknown): string {
  if (!(error instanceof ApiError)) return sentenceFor(undefined);
  const texts: Record<string, string> = {
    LOGIN_FAILED: 'Wrong e-mail or password.',
    REGISTRATION_FAILED:
      'This display name or e-mail cannot be used. Try another, or sign in if you already have an account.',
    EMAIL_NOT_VERIFIED: 'Please confirm your e-mail address first (see the mail we sent you).',
    VALIDATION_FAILED: 'Please check the form.',
    PASSWORD_REQUIRED: 'The current password is not right.',
    CONFIRMATION_REQUIRED: 'The name you typed is not your display name.',
  };
  if (error.code === 'PASSWORD_WEAK')
    return passwordText(error.reason) ?? 'Please choose a stronger password.';
  return sentenceFor(error.code, texts);
}
