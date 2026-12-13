// @vitest-environment jsdom
/**
 * @file   packages/ui/src/ShortName.test.tsx
 * @module ui
 * @brief  A shortened name keeps its first 10 characters and says the whole name.
 *
 * Depends on:     vitest, @testing-library/react, ./ShortName
 * Spec:           DECISIONS O238
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ShortName } from './ShortName.js';

afterEach(cleanup);

const parts = (name: string) => {
  const { container } = render(<ShortName name={name} />);
  const root = container.firstElementChild as HTMLElement;
  return { root, head: root.firstElementChild?.textContent, rest: root.children[1]?.textContent };
};

describe('ShortName', () => {
  it('keeps a name of 10 characters whole, with nothing that could give way', () => {
    expect(parts('Anna-Maria').rest).toBeUndefined();
  });

  it('keeps the first 10 characters apart from the rest, the text and tooltip the full name', () => {
    const { root, head, rest } = parts('bot-Bartholomew-Winterby');
    expect([head, rest]).toEqual(['bot-Bartho', 'lomew-Winterby']);
    expect(root.textContent).toBe('bot-Bartholomew-Winterby');
    expect(root.title).toBe('bot-Bartholomew-Winterby');
  });
});
