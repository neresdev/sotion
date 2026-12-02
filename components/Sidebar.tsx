"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { usePages } from "@/lib/pages-context";
import PageTree from "./PageTree";
import SearchDialog from "./SearchDialog";
import ThemeToggle from "./ThemeToggle";

export default function Sidebar({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const { tree, loading, createPage } = usePages();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [searchOpen, setSearchOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const toggle = useCallback((id: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleNewPage = useCallback(async () => {
    if (creating) return;
    setCreating(true);
    try {
      const page = await createPage(null);
      router.push(`/p/${page.id}`);
      onNavigate?.();
    } catch (error) {
      console.error(error);
    } finally {
      setCreating(false);
    }
  }, [createPage, creating, onNavigate, router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-3 py-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-900 text-sm font-bold text-white dark:bg-white dark:text-zinc-900">
          S
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Sotion</p>
          <p className="truncate text-[11px] text-stone-500 dark:text-zinc-500">
            Personal workspace
          </p>
        </div>
      </div>

      <div className="px-2">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex w-full items-center gap-2 rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-500 transition hover:border-stone-300 hover:text-stone-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
        >
          <Search size={15} />
          <span className="flex-1 text-left">Search</span>
          <kbd className="hidden rounded border border-stone-200 px-1 text-[10px] text-stone-400 dark:border-zinc-700 dark:text-zinc-500 sm:inline">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between px-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-zinc-500">
          Pages
        </span>
        <button
          type="button"
          onClick={handleNewPage}
          disabled={creating}
          className="rounded p-1 text-stone-400 transition hover:bg-stone-200 hover:text-stone-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          title="New page"
          aria-label="New page"
        >
          <Plus size={15} />
        </button>
      </div>

      <nav className="mt-1 flex-1 overflow-y-auto px-2 pb-3">
        {loading ? (
          <div className="space-y-1.5 px-1.5 pt-1">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-6 animate-pulse rounded bg-stone-200/70 dark:bg-zinc-800/70"
              />
            ))}
          </div>
        ) : tree.length === 0 ? (
          <p className="px-2 py-4 text-xs text-stone-400 dark:text-zinc-500">
            No pages yet. Create your first page.
          </p>
        ) : (
          <PageTree
            nodes={tree}
            collapsed={collapsed}
            onToggle={toggle}
            onNavigate={onNavigate}
          />
        )}
      </nav>

      <div className="border-t border-stone-200 p-2 dark:border-zinc-800">
        <ThemeToggle />
      </div>

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={onNavigate}
      />
    </div>
  );
}
