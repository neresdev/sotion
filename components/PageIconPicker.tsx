"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { getPageIcon, PAGE_ICON_NAMES, PAGE_ICONS } from "@/lib/icons";

export default function PageIconPicker({
  icon,
  onChange,
  size = 28,
}: {
  icon: string | null;
  onChange: (icon: string) => void;
  size?: number;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const Icon = getPageIcon(icon);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center justify-center rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        aria-label="Change page icon"
        title="Change page icon"
      >
        <Icon size={size} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-56 animate-fade-in rounded-lg border border-stone-200 bg-white p-2 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          <div className="grid grid-cols-6 gap-1">
            {PAGE_ICON_NAMES.map((name) => {
              const Option = PAGE_ICONS[name];
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  className={clsx(
                    "flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                    icon === name &&
                      "bg-stone-100 text-stone-900 dark:bg-zinc-800 dark:text-zinc-100"
                  )}
                >
                  <Option size={17} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
