"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { usePages } from "@/lib/pages-context";
import { getPageIcon } from "@/lib/icons";
import { getAncestors } from "@/lib/tree";
import type { PageNode } from "@/lib/types";

type PageTreeProps = {
  nodes: PageNode[];
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  onNavigate?: () => void;
  depth?: number;
};

export default function PageTree({
  nodes,
  collapsed,
  onToggle,
  onNavigate,
  depth = 0,
}: PageTreeProps) {
  return (
    <ul className="space-y-0.5">
      {nodes.map((node) => (
        <PageTreeItem
          key={node.id}
          node={node}
          collapsed={collapsed}
          onToggle={onToggle}
          onNavigate={onNavigate}
          depth={depth}
        />
      ))}
    </ul>
  );
}

function PageTreeItem({
  node,
  collapsed,
  onToggle,
  onNavigate,
  depth,
}: {
  node: PageNode;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  onNavigate?: () => void;
  depth: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { pages, createPage, removePage } = usePages();
  const [busy, setBusy] = useState(false);

  const Icon = getPageIcon(node.icon);
  const hasChildren = node.children.length > 0;
  const isCollapsed = collapsed.has(node.id);
  const active = pathname === `/p/${node.id}`;

  async function handleAdd(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const child = await createPage(node.id);
      if (isCollapsed) onToggle(node.id);
      router.push(`/p/${child.id}`);
      onNavigate?.();
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    if (!window.confirm(`Delete "${node.title}" and its subpages?`)) return;

    const activeId = pathname.startsWith("/p/") ? pathname.slice(3) : null;
    const activeIsInside =
      activeId === node.id ||
      (activeId
        ? getAncestors(pages, activeId).some((page) => page.id === node.id)
        : false);

    setBusy(true);
    try {
      await removePage(node.id);
      if (activeIsInside) router.push("/");
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <div
        className="group flex items-center gap-0.5 rounded-md"
        style={{ paddingLeft: depth * 10 }}
      >
        <button
          type="button"
          onClick={() => hasChildren && onToggle(node.id)}
          className={clsx(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded text-stone-400 transition hover:bg-stone-200 dark:hover:bg-zinc-800",
            !hasChildren && "pointer-events-none opacity-0"
          )}
          aria-label={isCollapsed ? "Expand page" : "Collapse page"}
          tabIndex={hasChildren ? 0 : -1}
        >
          <ChevronRight
            size={13}
            className={clsx(
              "transition-transform",
              !isCollapsed && "rotate-90"
            )}
          />
        </button>

        <Link
          href={`/p/${node.id}`}
          onClick={() => onNavigate?.()}
          className={clsx(
            "flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1 text-sm transition",
            active
              ? "bg-stone-200/80 font-medium text-stone-900 dark:bg-zinc-800 dark:text-white"
              : "text-stone-600 hover:bg-stone-200/50 dark:text-zinc-400 dark:hover:bg-zinc-800/70"
          )}
        >
          <Icon
            size={15}
            className="shrink-0 text-stone-500 dark:text-zinc-500"
          />
          <span className="truncate">{node.title || "Untitled"}</span>
        </Link>

        <div className="flex shrink-0 items-center opacity-0 transition focus-within:opacity-100 group-hover:opacity-100">
          <button
            type="button"
            onClick={handleAdd}
            disabled={busy}
            className="rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            title="Add subpage"
            aria-label="Add subpage"
          >
            <Plus size={13} />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="rounded p-1 text-stone-400 hover:bg-red-100 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/50 dark:hover:text-red-400"
            title="Delete page"
            aria-label="Delete page"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {hasChildren && !isCollapsed && (
        <PageTree
          nodes={node.children}
          collapsed={collapsed}
          onToggle={onToggle}
          onNavigate={onNavigate}
          depth={depth + 1}
        />
      )}
    </li>
  );
}
