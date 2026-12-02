import type { PageNode, PageSummary } from "./types";

export function buildTree(pages: PageSummary[]): PageNode[] {
  const nodes = new Map<string, PageNode>();
  const roots: PageNode[] = [];

  for (const page of pages) {
    nodes.set(page.id, { ...page, children: [] });
  }

  for (const page of pages) {
    const node = nodes.get(page.id);
    if (!node) continue;

    if (page.parentId && nodes.has(page.parentId)) {
      nodes.get(page.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function getAncestors(
  pages: PageSummary[],
  pageId: string
): PageSummary[] {
  const byId = new Map(pages.map((page) => [page.id, page]));
  const chain: PageSummary[] = [];
  let current = byId.get(pageId)?.parentId ?? null;

  while (current) {
    const parent = byId.get(current);
    if (!parent) break;
    chain.unshift(parent);
    current = parent.parentId;
  }

  return chain;
}
