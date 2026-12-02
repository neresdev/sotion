"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { buildTree } from "./tree";
import type { PageNode, PageSummary } from "./types";

type PagesContextValue = {
  pages: PageSummary[];
  tree: PageNode[];
  loading: boolean;
  refresh: () => Promise<void>;
  createPage: (parentId?: string | null) => Promise<PageSummary>;
  removePage: (id: string) => Promise<void>;
  patchLocal: (id: string, patch: Partial<PageSummary>) => void;
};

const PagesContext = createContext<PagesContextValue | null>(null);

export function PagesProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<PageSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/pages", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { pages?: PageSummary[] };
      setPages(data.pages ?? []);
    } catch (error) {
      console.error("Failed to load pages", error);
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const createPage = useCallback(
    async (parentId: string | null = null) => {
      const response = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentId, title: "Untitled" }),
      });

      if (!response.ok) {
        throw new Error("Could not create page");
      }

      const data = (await response.json()) as { page: PageSummary };
      await refresh();
      return data.page;
    },
    [refresh]
  );

  const removePage = useCallback(
    async (id: string) => {
      const response = await fetch(`/api/pages/${id}`, { method: "DELETE" });
      if (!response.ok) {
        throw new Error("Could not delete page");
      }
      await refresh();
    },
    [refresh]
  );

  const patchLocal = useCallback(
    (id: string, patch: Partial<PageSummary>) => {
      setPages((previous) =>
        previous.map((page) =>
          page.id === id ? { ...page, ...patch } : page
        )
      );
    },
    []
  );

  const tree = useMemo(() => buildTree(pages), [pages]);

  const value = useMemo<PagesContextValue>(
    () => ({
      pages,
      tree,
      loading,
      refresh,
      createPage,
      removePage,
      patchLocal,
    }),
    [pages, tree, loading, refresh, createPage, removePage, patchLocal]
  );

  return (
    <PagesContext.Provider value={value}>{children}</PagesContext.Provider>
  );
}

export function usePages() {
  const context = useContext(PagesContext);
  if (!context) {
    throw new Error("usePages must be used inside a PagesProvider");
  }
  return context;
}
