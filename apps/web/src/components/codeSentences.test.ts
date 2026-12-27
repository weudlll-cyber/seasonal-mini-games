/**
 * @file   apps/web/src/components/codeSentences.test.ts
 * @module web/components
 * @brief  The one table of sentences is the same on every screen (S07-5).
 *
 * Responsibility: a generic code reads the same in the round, the chat, the boards and the
 *                 account forms; an area's own sentence wins; an unknown code has one sentence.
 * Depends on:     vitest, ./codeSentences, ../round/roundText, ../chat/chatText,
 *                 ../boards/boardsText, ../account/accountText, ../shell/http
 * Used by:        the test run
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { describe, expect, it } from 'vitest';

import { accountError } from '../account/accountText.js';
import { refusalText } from '../boards/boardsText.js';
import { chatCodeText } from '../chat/chatText.js';
import { codeText } from '../round/roundText.js';
import { ApiError } from '../shell/http.js';
import { GENERIC_CODES, sentenceFor, UNKNOWN_SENTENCE } from './codeSentences.js';

describe('the one table of code sentences', () => {
  it('says each generic code the same in every area', () => {
    for (const [code, text] of Object.entries(GENERIC_CODES)) {
      expect(chatCodeText(code)).toBe(text);
      expect(codeText(code)).toBe(text);
      expect(refusalText(new ApiError(400, code))).toBe(text);
      expect(accountError(new ApiError(400, code))).toBe(text);
    }
  });

  it('says an unknown code the same in every area', () => {
    expect(codeText('SOMETHING_NEW')).toBe(UNKNOWN_SENTENCE);
    expect(chatCodeText('SOMETHING_NEW')).toBe(UNKNOWN_SENTENCE);
    expect(refusalText(new ApiError(500, 'SOMETHING_NEW'))).toBe(UNKNOWN_SENTENCE);
    expect(accountError(new ApiError(500, 'SOMETHING_NEW'))).toBe(UNKNOWN_SENTENCE);
    expect(accountError(new Error('x'))).toBe(UNKNOWN_SENTENCE);
  });

  it('lets an area word a code more exactly', () => {
    expect(sentenceFor('NOT_FOUND', { NOT_FOUND: 'Gone.' })).toBe('Gone.');
    expect(sentenceFor(undefined)).toBe(UNKNOWN_SENTENCE);
  });
});
