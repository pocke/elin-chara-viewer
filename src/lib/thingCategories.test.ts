import { describe, expect, it } from 'vitest';
import {
  ancestorIds,
  categoryTreeHeader,
  categoryTreeOf,
  canonicalThingCategoryVersion,
  categoryChainOf,
  childCategories,
  pageCategoryIds,
  subtreeIds,
  thingCategoryPath,
} from './thingCategories';

// Listed in the order of categories.csv, which is not the order of the tree.
const nodes = [
  { id: 'furniture', _parent: '' },
  { id: 'weapon', _parent: '' },
  { id: 'melee', _parent: 'weapon' },
  { id: 'sword', _parent: 'melee' },
  { id: 'dagger', _parent: 'sword' },
  { id: 'ranged', _parent: 'weapon' },
  { id: 'empty', _parent: '' },
  { id: 'furniture_sub', _parent: 'furniture' },
];

describe('categoryChainOf', () => {
  const find = (id: string) => nodes.find((node) => node.id === id);

  it('lists the category and its ancestors, nearest first', () => {
    expect(categoryChainOf(find, 'dagger').map((c) => c.id)).toEqual([
      'dagger',
      'sword',
      'melee',
      'weapon',
    ]);
  });

  it('is empty for an unknown id and stops at a cycle', () => {
    expect(categoryChainOf(find, 'nope')).toEqual([]);
    const cyclic = [
      { id: 'a', _parent: 'b' },
      { id: 'b', _parent: 'a' },
    ];
    expect(
      categoryChainOf((id) => cyclic.find((n) => n.id === id), 'a').map(
        (c) => c.id
      )
    ).toEqual(['a', 'b']);
  });
});

describe('thingCategoryPath', () => {
  it('encodes the id', () => {
    expect(thingCategoryPath('ja', 'EA', 'weapon')).toBe(
      '/ja/EA/things/categories/weapon'
    );
    expect(thingCategoryPath('en', 'EA-23.1', 'a b/c')).toBe(
      '/en/EA-23.1/things/categories/a%20b%2Fc'
    );
  });
});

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
      { id: 'a', _parent: 'b' },
      { id: 'b', _parent: 'a' },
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

describe('canonicalThingCategoryVersion', () => {
  const eaIds = new Set(['weapon']);

  it('is EA for a category that EA has a page for', () => {
    expect(canonicalThingCategoryVersion('Nightly', eaIds, 'weapon')).toBe(
      'EA'
    );
    expect(canonicalThingCategoryVersion('EA', eaIds, 'weapon')).toBe('EA');
  });

  it('is the version itself for a category that only it has', () => {
    expect(canonicalThingCategoryVersion('Nightly', eaIds, 'new_cat')).toBe(
      'Nightly'
    );
  });
});

describe('categoryTreeOf', () => {
  const pageIds = new Set([
    'furniture',
    'furniture_sub',
    'weapon',
    'melee',
    'sword',
    'dagger',
    'ranged',
  ]);

  it('puts the children under the parent, in the order of nodes among siblings', () => {
    expect(categoryTreeOf(nodes, pageIds)).toEqual([
      { id: 'furniture', depth: 0 },
      { id: 'furniture_sub', depth: 1 },
      { id: 'weapon', depth: 0 },
      { id: 'melee', depth: 1 },
      { id: 'sword', depth: 2 },
      { id: 'dagger', depth: 3 },
      { id: 'ranged', depth: 1 },
    ]);
  });

  it('leaves out a category without a page', () => {
    const ids = categoryTreeOf(nodes, new Set(['weapon', 'sword'])).map(
      (n) => n.id
    );
    expect(ids).toEqual(['weapon']);
  });

  it('follows the nodes order even when a child is listed before its parent', () => {
    const reversed = [
      { id: 'child_b', _parent: 'top' },
      { id: 'child_a', _parent: 'top' },
      { id: 'top', _parent: '' },
    ];
    expect(
      categoryTreeOf(reversed, new Set(['top', 'child_a', 'child_b']))
    ).toEqual([
      { id: 'top', depth: 0 },
      { id: 'child_b', depth: 1 },
      { id: 'child_a', depth: 1 },
    ]);
  });
});

describe('categoryTreeHeader', () => {
  it('is the label alone on the list', () => {
    expect(categoryTreeHeader('アイテムカテゴリ', [])).toBe('アイテムカテゴリ');
  });

  it('adds the path joined with / on a category page', () => {
    expect(
      categoryTreeHeader('アイテムカテゴリ', ['武器', '近接武器', '短剣'])
    ).toBe('アイテムカテゴリ - 武器/近接武器/短剣');
    expect(
      categoryTreeHeader('Item Category', ['Furniture', 'Furniture'])
    ).toBe('Item Category - Furniture/Furniture');
  });
});
