"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import clsx from "clsx";
import Sidebar from "./Sidebar";

export default function WorkspaceShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-stone-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div
        className={clsx(
          "fixed inset-0 z-40 bg-black/40 md:hidden",
          open ? "block" : "hidden"
        )}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 w-72 shrink-0 border-r border-stone-200 bg-stone-50 transition-transform duration-200 dark:border-zinc-800 dark:bg-zinc-900 md:static md:z-auto md:w-64 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Sidebar onNavigate={() => setOpen(false)} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-stone-200 px-3 py-2 dark:border-zinc-800 md:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md p-1.5 text-stone-600 hover:bg-stone-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="Open sidebar"
          >
            <Menu size={18} />
          </button>
          <span className="text-sm font-semibold">Sotion</span>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
