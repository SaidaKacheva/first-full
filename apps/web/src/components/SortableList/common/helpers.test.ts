import { describe, expect, it } from 'vitest';

import { moveItem } from './helpers';

describe('moveItem', () => {
  it('moves an item down and up', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  it('does not change the input', () => {
    const items = ['a', 'b'];
    moveItem(items, 0, 1);

    expect(items).toEqual(['a', 'b']);
  });

  it('returns an unchanged copy for out-of-range or equal indices', () => {
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], -1, 1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 0, 2)).toEqual(['a', 'b']);
  });
});
