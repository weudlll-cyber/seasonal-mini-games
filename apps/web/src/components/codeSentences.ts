/**
 * @file   apps/web/src/components/codeSentences.ts
 * @module web/components
 * @brief  The one table of sentences for the codes every screen can meet.
 *
 * Responsibility: the sentence for "no answer from the server", "not found", "too many tries"
 *                 and for a code nobody worded, said the same on every screen; an area's own
 *                 table (round, chat, boards, account) holds only the codes that are its own, or
 *                 words a generic one more exactly, and `sentenceFor` looks there first (S07-5).
 * Depends on:     nothing
 * Used by:        ../round/roundText, ../chat/chatText, ../boards/boardsText, ../account/accountText
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */

export const GENERIC_CODES: Readonly<Record<string, string>> = {
  NO_ANSWER: 'No answer from the server. Check your connection and try again.',
  NOT_FOUND: 'Nothing was found here.',
  RATE_LIMITED: 'Slow down a little — try again in a moment.',
};

export const UNKNOWN_SENTENCE = 'That did not work. Please try again.';

// The area's own sentence for `code`, else the generic one, else the unknown-code sentence.
export function sentenceFor(
  code: string | undefined,
  own: Readonly<Record<string, string>> = {},
): string {
  const key = code ?? '';
  return own[key] ?? GENERIC_CODES[key] ?? UNKNOWN_SENTENCE;
}
