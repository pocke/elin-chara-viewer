export interface CategoryNode {
  id: string;
  // The parent id; an empty string for a top category.
  parent: string;
}

/**
 * The categories that get a page: those that a thing belongs to and their
 * ancestors, in the order of nodes.
 */
export const pageCategoryIds = (
  nodes: CategoryNode[],
  thingCategoryIds: Iterable<string>
): string[] => {
  const parentOf = new Map(nodes.map((node) => [node.id, node.parent]));
  const used = new Set<string>();
  for (const start of thingCategoryIds) {
    let id: string | undefined = start;
    while (id && parentOf.has(id) && !used.has(id)) {
      used.add(id);
      id = parentOf.get(id);
    }
  }
  return nodes.filter((node) => used.has(node.id)).map((node) => node.id);
};

/** The category and all its descendants, however deep. */
export const subtreeIds = (
  nodes: CategoryNode[],
  rootId: string
): Set<string> => {
  const ids = new Set([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const node of nodes) {
      if (!ids.has(node.id) && ids.has(node.parent)) {
        ids.add(node.id);
        added = true;
      }
    }
  }
  return ids;
};

/** The ancestors from the top down, without the category itself. */
export const ancestorIds = (nodes: CategoryNode[], id: string): string[] => {
  const parentOf = new Map(nodes.map((node) => [node.id, node.parent]));
  const ancestors: string[] = [];
  const seen = new Set([id]);
  let parent = parentOf.get(id);
  while (parent && parentOf.has(parent) && !seen.has(parent)) {
    ancestors.unshift(parent);
    seen.add(parent);
    parent = parentOf.get(parent);
  }
  return ancestors;
};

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
    .filter((node) => node.parent === rootId && pageIds.has(node.id))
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
