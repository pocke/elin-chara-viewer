import { describe, expect, it } from 'vitest';
import {
  ancestorIds,
  childCategories,
  pageCategoryIds,
  subtreeIds,
} from './thingCategories';

// Listed in the order of categories.csv, which is not the order of the tree.
const nodes = [
  { id: 'furniture', parent: '' },
  { id: 'weapon', parent: '' },
  { id: 'melee', parent: 'weapon' },
  { id: 'sword', parent: 'melee' },
  { id: 'dagger', parent: 'sword' },
  { id: 'ranged', parent: 'weapon' },
  { id: 'empty', parent: '' },
  { id: 'furniture_sub', parent: 'furniture' },
];

describe('pageCategoryIds', () => {
  it('has the categories of the things and their ancestors in the order of nodes', () => {
    expect(pageCategoryIds(nodes, ['dagger', 'furniture'])).toEqual([
      'furniture',
      'weapon',
      'melee',
      'sword',
      'dagger',
    ]);
  });

  it('leaves out a category with no thing under it', () => {
    expect(pageCategoryIds(nodes, ['ranged'])).not.toContain('empty');
    expect(pageCategoryIds(nodes, ['ranged'])).not.toContain('melee');
  });

  it('ignores a thing whose category is blank or unknown', () => {
    expect(pageCategoryIds(nodes, ['', 'nope'])).toEqual([]);
  });

  it('stops at a parent that is a cycle', () => {
    const cyclic = [
      { id: 'a', parent: 'b' },
      { id: 'b', parent: 'a' },
    ];
    expect(pageCategoryIds(cyclic, ['a'])).toEqual(['a', 'b']);
  });
});

describe('subtreeIds', () => {
  it('has the category and descendants of every depth', () => {
    expect([...subtreeIds(nodes, 'weapon')].sort()).toEqual([
      'dagger',
      'melee',
      'ranged',
      'sword',
      'weapon',
    ]);
  });

  it('has only the category itself for a leaf', () => {
    expect([...subtreeIds(nodes, 'dagger')]).toEqual(['dagger']);
  });
});

describe('ancestorIds', () => {
  it('lists the ancestors from the top without the category', () => {
    expect(ancestorIds(nodes, 'dagger')).toEqual(['weapon', 'melee', 'sword']);
  });

  it('is empty for a top category', () => {
    expect(ancestorIds(nodes, 'weapon')).toEqual([]);
  });
});

describe('childCategories', () => {
  const rows = [
    { categoryPath: ['dagger', 'sword', 'melee', 'weapon'] },
    { categoryPath: ['sword', 'melee', 'weapon'] },
    { categoryPath: ['ranged', 'weapon'] },
  ];
  const pageIds = new Set(['weapon', 'melee', 'sword', 'ranged', 'dagger']);

  it('counts the things under each child, descendants included', () => {
    expect(childCategories(nodes, pageIds, 'weapon', rows)).toEqual([
      { id: 'melee', count: 2 },
      { id: 'ranged', count: 1 },
    ]);
  });

  it('lists only the direct children, in the order of nodes', () => {
    expect(
      childCategories(nodes, pageIds, 'melee', rows).map((c) => c.id)
    ).toEqual(['sword']);
  });

  it('leaves out a child that has no page', () => {
    const ids = new Set(['weapon', 'melee']);
    expect(
      childCategories(nodes, ids, 'weapon', rows).map((c) => c.id)
    ).toEqual(['melee']);
  });

  it('is empty for a leaf', () => {
    expect(childCategories(nodes, pageIds, 'dagger', rows)).toEqual([]);
  });
});
