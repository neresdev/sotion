"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
  type ReactNode,
} from "react";
import type { Editor, Range } from "@tiptap/core";
import clsx from "clsx";

export type CommandItem = {
  title: string;
  description: string;
  icon: ReactNode;
  keywords?: string[];
  command: (props: { editor: Editor; range: Range }) => void;
};

type Props = {
  items: CommandItem[];
  command: (item: CommandItem) => void;
};

const SlashCommandList = forwardRef<unknown, Props>(
  ({ items, command }, ref) => {
    const [selected, setSelected] = useState(0);

    useEffect(() => {
      setSelected(0);
    }, [items]);

    function select(index: number) {
      const item = items[index];
      if (item) command(item);
    }

    useImperativeHandle(
      ref,
      () => ({
        onKeyDown: ({ event }: { event: KeyboardEvent }) => {
          if (items.length === 0) return false;

          if (event.key === "ArrowUp") {
            setSelected(
              (selected - 1 + items.length) % items.length
            );
            return true;
          }
          if (event.key === "ArrowDown") {
            setSelected((selected + 1) % items.length);
            return true;
          }
          if (event.key === "Enter") {
            select(selected);
            return true;
          }
          return false;
        },
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [items, selected]
    );

    if (items.length === 0) {
      return (
        <div className="slash-menu">
          <p className="px-3 py-2 text-sm text-stone-400">No blocks found</p>
        </div>
      );
    }

    return (
      <div className="slash-menu">
        <p className="slash-menu-label">Blocks</p>
        {items.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => select(index)}
            onMouseEnter={() => setSelected(index)}
            className={clsx(
              "slash-menu-item",
              index === selected && "is-selected"
            )}
          >
            <span className="slash-menu-icon">{item.icon}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {item.title}
              </span>
              <span className="block truncate text-xs text-stone-500 dark:text-zinc-400">
                {item.description}
              </span>
            </span>
          </button>
        ))}
      </div>
    );
  }
);

SlashCommandList.displayName = "SlashCommandList";

export default SlashCommandList;
