"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import clsx from "clsx";
import { getPageIcon } from "@/lib/icons";
import type { SearchResult } from "@/lib/types";

export default function SearchDialog({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setResults([]);
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const q = query.trim();
    if (!q) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          results?: SearchResult[];
        };
        setResults(data.results ?? []);
        setActive(0);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          console.error(error);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  function go(id: string) {
    onClose();
    onNavigate?.();
    router.push(`/p/${id}`);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) =>
        results.length ? (index + 1) % results.length : 0
      );
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) =>
        results.length ? (index - 1 + results.length) % results.length : 0
      );
    }
    if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      go(results[active].id);
    }
  }

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-xl animate-fade-in overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-stone-200 px-4 dark:border-zinc-800">
          <Search size={16} className="shrink-0 text-stone-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search pages..."
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400"
          />
          <kbd className="rounded border border-stone-200 px-1.5 py-0.5 text-[10px] text-stone-400 dark:border-zinc-700 dark:text-zinc-500">
            Esc
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading ? (
            <p className="px-3 py-6 text-center text-sm text-stone-400">
              Searching...
            </p>
          ) : query.trim() === "" ? (
            <p className="px-3 py-6 text-center text-sm text-stone-400">
              Search titles and page content.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-stone-400">
              No results for &quot;{query}&quot;.
            </p>
          ) : (
            results.map((result, index) => {
              const Icon = getPageIcon(result.icon);
              return (
                <button
                  key={result.id}
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(result.id)}
                  className={clsx(
                    "flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition",
                    index === active
                      ? "bg-stone-100 dark:bg-zinc-800"
                      : "hover:bg-stone-50 dark:hover:bg-zinc-800/60"
                  )}
                >
                  <Icon
                    size={16}
                    className="mt-0.5 shrink-0 text-stone-500 dark:text-zinc-500"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {result.title || "Untitled"}
                    </span>
                    {result.snippet && (
                      <span className="mt-0.5 line-clamp-2 block text-xs text-stone-500 dark:text-zinc-400">
                        {result.snippet}
                      </span>
                    )}
                  </span>
                  {index === active && (
                    <CornerDownLeft
                      size={14}
                      className="ml-auto mt-1 shrink-0 text-stone-400"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-2 text-[11px] text-stone-400 dark:border-zinc-800 dark:text-zinc-500">
          <span>Arrow keys to navigate</span>
          <span>Enter to open</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
