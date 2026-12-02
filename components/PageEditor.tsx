"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { usePages } from "@/lib/pages-context";
import { getAncestors } from "@/lib/tree";
import type { Page } from "@/lib/types";
import PageIconPicker from "./PageIconPicker";

const Editor = dynamic(() => import("./Editor"), {
  ssr: false,
  loading: () => (
    <div className="h-48 animate-pulse rounded-lg bg-stone-100 dark:bg-zinc-900" />
  ),
});

type SaveStatus = "idle" | "saving" | "saved" | "error";

export default function PageEditor({ initialPage }: { initialPage: Page }) {
  const router = useRouter();
  const { pages, patchLocal, removePage } = usePages();
  const [title, setTitle] = useState(initialPage.title);
  const [icon, setIcon] = useState<string | null>(initialPage.icon);
  const [content, setContent] = useState(initialPage.content);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    setStatus("saving");
    const timer = window.setTimeout(async () => {
      try {
        const normalizedTitle = title.trim() === "" ? "Untitled" : title;
        const response = await fetch(`/api/pages/${initialPage.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: normalizedTitle,
            icon,
            content,
          }),
        });

        if (!response.ok) throw new Error("Could not save page");

        patchLocal(initialPage.id, { title: normalizedTitle, icon });
        setStatus("saved");
      } catch (error) {
        console.error(error);
        setStatus("error");
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [title, icon, content, initialPage.id, patchLocal]);

  const ancestors = useMemo(
    () => getAncestors(pages, initialPage.id),
    [pages, initialPage.id]
  );

  async function handleDelete() {
    if (!window.confirm(`Delete "${title || "Untitled"}" and its subpages?`)) {
      return;
    }
    try {
      await removePage(initialPage.id);
      router.push("/");
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-32 pt-6 sm:px-10 lg:px-12">
      <div className="mb-6 flex min-h-6 items-center justify-between gap-3 text-xs text-stone-400 dark:text-zinc-500">
        <nav className="flex min-w-0 items-center gap-1 overflow-hidden">
          {ancestors.map((parent) => (
            <span
              key={parent.id}
              className="flex min-w-0 items-center gap-1"
            >
              <Link
                href={`/p/${parent.id}`}
                className="truncate rounded px-1 py-0.5 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                {parent.title || "Untitled"}
              </Link>
              <ChevronRight size={12} className="shrink-0" />
            </span>
          ))}
          <span className="truncate px-1 text-stone-500 dark:text-zinc-400">
            {title || "Untitled"}
          </span>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <SaveIndicator status={status} />
          <button
            type="button"
            onClick={handleDelete}
            title="Delete page"
            aria-label="Delete page"
            className="rounded p-1.5 text-stone-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2">
        <PageIconPicker icon={icon} onChange={setIcon} size={30} />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => {
            if (title.trim() === "") setTitle("Untitled");
          }}
          placeholder="Untitled"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-3xl font-bold tracking-tight outline-none placeholder:text-stone-300 dark:placeholder:text-zinc-700 sm:text-4xl"
        />
      </div>

      <div className="mt-4">
        <Editor initialContent={initialPage.content} onChange={setContent} />
      </div>
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === "idle") {
    return (
      <span className="hidden sm:inline">Edited just now</span>
    );
  }

  return (
    <span className="flex items-center gap-1">
      {status === "saving" && (
        <>
          <Loader2 size={12} className="animate-spin" /> Saving...
        </>
      )}
      {status === "saved" && (
        <>
          <Check size={12} /> Saved
        </>
      )}
      {status === "error" && (
        <span className="text-red-500">Save failed</span>
      )}
    </span>
  );
}
