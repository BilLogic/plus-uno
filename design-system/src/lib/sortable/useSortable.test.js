import { describe, expect, it } from 'vitest';
import { dropLine } from './useSortable';

describe('dropLine', () => {
  const value = ['a', 'b', 'c', 'd'];

  it('returns null when there is no held item', () => {
    expect(dropLine(value, null)).toBeNull();
    expect(dropLine(value, { key: 'b', keys: [], order: ['b', 'a', 'c', 'd'], pointer: true })).toBeNull();
  });

  it('returns null when the order has not changed', () => {
    expect(dropLine(value, { key: 'b', keys: ['b'], order: ['a', 'b', 'c', 'd'], pointer: true })).toBeNull();
  });

  it('returns before the following item when moved up', () => {
    expect(dropLine(value, { key: 'c', keys: ['c'], order: ['c', 'a', 'b', 'd'], pointer: true })).toEqual({
      key: 'a',
      edge: 'before',
    });
    expect(dropLine(value, { key: 'c', keys: ['c'], order: ['a', 'c', 'b', 'd'], pointer: true })).toEqual({
      key: 'b',
      edge: 'before',
    });
  });

  it('returns before the following item when moved down', () => {
    expect(dropLine(value, { key: 'a', keys: ['a'], order: ['b', 'c', 'a', 'd'], pointer: true })).toEqual({
      key: 'd',
      edge: 'before',
    });
  });

  it('returns after the last other item when moved to the last place', () => {
    expect(dropLine(value, { key: 'b', keys: ['b'], order: ['a', 'c', 'd', 'b'], pointer: true })).toEqual({
      key: 'd',
      edge: 'after',
    });
  });
});
