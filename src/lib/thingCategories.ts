export interface CategoryNode {
  id: string;
  // The parent id; an empty string for a top category.
  _parent: string;
}

/** The category followed by its ancestors, nearest first. Stops at a cycle. */
export const categoryChainOf = <T extends CategoryNode>(
  find: (id: string) => T | undefined,
  id: string
): T[] => {
  const chain: T[] = [];
  const seen = new Set<string>();
  let current = find(id);
  while (current && !seen.has(current.id)) {
    chain.push(current);
    seen.add(current.id);
    current = current._parent ? find(current._parent) : undefined;
  }
  return chain;
};

const finderOf = <T extends CategoryNode>(nodes: T[]) => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return (id: string) => byId.get(id);
};

/**
 * The categories that get a page: those that a thing belongs to and their
 * ancestors, in the order of nodes.
 */
export const pageCategoryIds = (
  nodes: CategoryNode[],
  thingCategoryIds: Iterable<string>
): string[] => {
  const find = finderOf(nodes);
  const used = new Set<string>();
  for (const id of thingCategoryIds) {
    for (const category of categoryChainOf(find, id)) used.add(category.id);
  }
  return nodes.filter((node) => used.has(node.id)).map((node) => node.id);
};

/** The category and all its descendants, however deep. */
export const subtreeIds = (
  nodes: CategoryNode[],
  rootId: string
): Set<string> => {
  const find = finderOf(nodes);
  return new Set(
    nodes
      .filter((node) =>
        categoryChainOf(find, node.id).some((c) => c.id === rootId)
      )
      .map((node) => node.id)
  );
};

/** The ancestors from the top down, without the category itself. */
export const ancestorIds = (nodes: CategoryNode[], id: string): string[] =>
  categoryChainOf(finderOf(nodes), id)
    .slice(1)
    .map((category) => category.id)
    .reverse();

export interface CategoryChild {
  id: string;
  // The number of things in the child and its descendants.
  count: number;
}

/**
 * The children of the category that have a page, in the order of nodes, with
 * the number of rows that belong to each. A row belongs to the categories in
 * its categoryPath.
 */
export const childCategories = (
  nodes: CategoryNode[],
  pageIds: ReadonlySet<string>,
  rootId: string,
  rows: { categoryPath: string[] }[]
): CategoryChild[] =>
  nodes
    .filter((node) => node._parent === rootId && pageIds.has(node.id))
    .map((node) => ({
      id: node.id,
      count: rows.filter((row) => row.categoryPath.includes(node.id)).length,
    }));

/** The URL of a category page of a current or an archived version. */
export const thingCategoryPath = (
  language: string,
  version: string,
  id: string
): string =>
  `/${language}/${version}/things/categories/${encodeURIComponent(id)}`;

/** EA when EA has a page for the category, otherwise the version itself. */
export const canonicalThingCategoryVersion = <V extends string>(
  version: V,
  eaPageIds: ReadonlySet<string>,
  id: string
): V | 'EA' => (eaPageIds.has(id) ? 'EA' : version);

export interface CategoryTreeEntry {
  id: string;
  depth: number;
}

/**
 * The categories with a page as a flat tree: each category is followed by
 * its descendants, and siblings keep the order of nodes.
 */
export const categoryTreeOf = (
  nodes: CategoryNode[],
  pageIds: ReadonlySet<string>
): CategoryTreeEntry[] => {
  const known = new Set(nodes.map((node) => node.id));
  const entries: CategoryTreeEntry[] = [];
  const visit = (parentId: string, depth: number) => {
    for (const node of nodes) {
      if (node._parent === parentId && pageIds.has(node.id)) {
        entries.push({ id: node.id, depth });
        visit(node.id, depth + 1);
      }
    }
  };
  for (const node of nodes) {
    if ((!node._parent || !known.has(node._parent)) && pageIds.has(node.id)) {
      entries.push({ id: node.id, depth: 0 });
      visit(node.id, 1);
    }
  }
  return entries;
};

/** The header of the tree: the label, and on a category page its path. */
export const categoryTreeHeader = (
  label: string,
  pathNames: string[]
): string =>
  pathNames.length > 0 ? `${label} - ${pathNames.join('/')}` : label;

/** A category page under one of these starts with the equipment columns. */
export const EQUIPMENT_CATEGORY_IDS = ['weapon', 'armor'];

/** A category page under one of these starts with the food columns. */
export const FOOD_CATEGORY_IDS = ['food', 'drink'];
