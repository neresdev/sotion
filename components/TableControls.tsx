"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { Editor } from "@tiptap/core";
import { TextSelection, type Selection } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import {
  ArrowDown,
  ArrowDownAZ,
  ArrowUp,
  ArrowUpAZ,
  Check,
  ChevronDown,
  ChevronRight,
  Columns3,
  Eraser,
  GripVertical,
  Merge,
  Minus,
  MoveDown,
  MoveUp,
  PaintBucket,
  Plus,
  Rows3,
  Split,
  TableProperties,
  Trash2,
} from "lucide-react";
import clsx from "clsx";
import {
  getTableMeta,
  type BackgroundColor,
} from "./table/extensions";

type Anchor = { x: number; y: number };
type MenuState = Anchor & {
  kind: "row" | "column" | "cell" | "tableOptions";
};

const BACKGROUND_SWATCHES: {
  value: BackgroundColor;
  label: string;
  swatch: string;
}[] = [
  { value: null, label: "Default", swatch: "transparent" },
  { value: "grey", label: "Grey", swatch: "#f4f4f5" },
  { value: "red", label: "Red", swatch: "#fee2e2" },
  { value: "orange", label: "Orange", swatch: "#ffedd5" },
  { value: "yellow", label: "Yellow", swatch: "#fef9c3" },
  { value: "green", label: "Green", swatch: "#dcfce7" },
  { value: "blue", label: "Blue", swatch: "#dbeafe" },
  { value: "purple", label: "Purple", swatch: "#f3e8ff" },
  { value: "teal", label: "Teal", swatch: "#ccfbf1" },
];

function selectionAtCell(editor: Editor, cell: HTMLElement): Selection | null {
  try {
    const pos = editor.view.posAtDOM(cell, 0);
    return TextSelection.near(editor.state.doc.resolve(pos), 1);
  } catch {
    return null;
  }
}

function cellRange(editor: Editor, cell: HTMLElement): { from: number; to: number } | null {
  const selection = selectionAtCell(editor, cell);
  return selection ? { from: selection.from, to: selection.to } : null;
}

function selectCell(editor: Editor, cell: HTMLElement) {
  const selection = selectionAtCell(editor, cell);
  if (!selection) return;
  editor.view.dispatch(editor.state.tr.setSelection(selection));
}

function getSelectionTableElement(editor: Editor): HTMLTableElement | null {
  try {
    const { node } = editor.view.domAtPos(editor.state.selection.from);
    const element = node instanceof HTMLElement ? node : node.parentElement;
    return (element?.closest("table") as HTMLTableElement | null) ?? null;
  } catch {
    return editor.view.dom.querySelector("table");
  }
}

function focusChain(editor: Editor) {
  return editor.chain().focus(undefined, { scrollIntoView: false });
}

function runInCell(
  editor: Editor,
  cell: HTMLElement,
  action: (chain: ReturnType<Editor["chain"]>) => void
) {
  const range = cellRange(editor, cell);
  let chain = focusChain(editor);
  if (range) chain = chain.setTextSelection(range);
  action(chain);
}

function MenuSeparator() {
  return <div className="my-1 h-px bg-stone-100 dark:bg-zinc-700" />;
}

function MenuItem({
  icon,
  label,
  shortcut,
  disabled,
  checked,
  danger,
  onSelect,
}: {
  icon?: ReactNode;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  danger?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onSelect}
      className={clsx(
        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition disabled:pointer-events-none disabled:opacity-40",
        danger
          ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          : "text-stone-700 hover:bg-stone-100 dark:text-zinc-200 dark:hover:bg-zinc-700/70"
      )}
    >
      <span className="flex h-4 w-4 flex-none items-center justify-center text-stone-400 dark:text-zinc-400">
        {icon}
      </span>
      <span className="flex-1 truncate">{label}</span>
      {shortcut && (
        <span className="flex-none text-[11px] text-stone-400 dark:text-zinc-500">
          {shortcut}
        </span>
      )}
      {checked !== undefined && (
        <span className="flex h-4 w-4 flex-none items-center justify-center">
          {checked && (
            <Check size={14} className="text-stone-600 dark:text-zinc-200" />
          )}
        </span>
      )}
    </button>
  );
}

function BackgroundSubmenu({
  flip,
  onPick,
}: {
  flip: boolean;
  onPick: (color: BackgroundColor) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <div className="flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-stone-700 hover:bg-stone-100 dark:text-zinc-200 dark:hover:bg-zinc-700/70">
        <span className="flex h-4 w-4 flex-none items-center justify-center text-stone-400 dark:text-zinc-400">
          <PaintBucket size={15} />
        </span>
        <span className="flex-1 truncate">Background colour</span>
        <ChevronRight size={14} className="flex-none text-stone-400" />
      </div>
      {open && (
        <div
          className={clsx(
            "absolute top-0 z-10 w-44 rounded-lg border border-stone-200 bg-white p-2 shadow-xl dark:border-zinc-700 dark:bg-zinc-800",
            flip ? "right-full mr-1" : "left-full ml-1"
          )}
        >
          <div className="grid grid-cols-4 gap-1.5">
            {BACKGROUND_SWATCHES.map((swatch) => (
              <button
                key={swatch.label}
                type="button"
                title={swatch.label}
                aria-label={swatch.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onPick(swatch.value)}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 transition hover:scale-105 dark:border-zinc-600"
                style={{ backgroundColor: swatch.swatch }}
              >
                {swatch.value === null && (
                  <Minus size={14} className="text-stone-400" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MenuSurface({
  anchor,
  containerRef,
  children,
}: {
  anchor: Anchor;
  containerRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const [position, setPosition] = useState(anchor);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const margin = 8;
    let x = anchor.x;
    let y = anchor.y;
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x !== position.x || y !== position.y) {
      setPosition({ x, y });
    }
  }, [anchor.x, anchor.y, containerRef, position.x, position.y]);

  return (
    <div
      ref={containerRef}
      style={{ left: position.x, top: position.y }}
      className="fixed z-50 w-64 rounded-lg border border-stone-200 bg-white p-1 shadow-xl dark:border-zinc-700 dark:bg-zinc-800"
    >
      {children}
    </div>
  );
}

function HandleButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-table-menu-trigger
      title={label}
      aria-label={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={clsx(
        "flex h-7 w-7 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100",
        className
      )}
    >
      {children}
    </button>
  );
}

export default function TableControls({ editor }: { editor: Editor }) {
  const [hoveredCell, setHoveredCell] = useState<HTMLTableCellElement | null>(
    null
  );
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [, setTick] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const hoveringControlsRef = useRef(false);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const hideSoon = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      if (!hoveringControlsRef.current) setHoveredCell(null);
    }, 200);
  }, [clearHideTimer]);

  useEffect(() => {
    const dom = editor.view.dom;

    const handleMouseMove = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const cell = target?.closest?.("td, th") as HTMLTableCellElement | null;
      if (cell && dom.contains(cell)) {
        clearHideTimer();
        setHoveredCell((previous) => (previous === cell ? previous : cell));
      } else if (!hoveringControlsRef.current) {
        hideSoon();
      }
    };

    const handleMouseLeave = () => {
      hideSoon();
    };

    dom.addEventListener("mousemove", handleMouseMove);
    dom.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      dom.removeEventListener("mousemove", handleMouseMove);
      dom.removeEventListener("mouseleave", handleMouseLeave);
      clearHideTimer();
    };
  }, [editor, clearHideTimer, hideSoon]);

  useEffect(() => {
    const dom = editor.view.dom;

    const handleContextMenu = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const cell = target?.closest?.("td, th") as HTMLTableCellElement | null;
      if (!cell || !dom.contains(cell)) return;
      event.preventDefault();
      const { selection } = editor.state;
      const keepCellSelection =
        selection instanceof CellSelection &&
        cell.classList.contains("selectedCell");
      if (!keepCellSelection) {
        selectCell(editor, cell);
      }
      setHoveredCell(null);
      setMenu({ kind: "cell", x: event.clientX, y: event.clientY });
    };

    dom.addEventListener("contextmenu", handleContextMenu);
    return () => dom.removeEventListener("contextmenu", handleContextMenu);
  }, [editor]);

  useEffect(() => {
    if (!menu) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (menuRef.current && target && menuRef.current.contains(target)) {
        return;
      }
      if (
        target instanceof Element &&
        target.closest("[data-table-menu-trigger]")
      ) {
        return;
      }
      setMenu(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };

    document.addEventListener("mousedown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menu]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setTick((value) => value + 1));
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);

  const meta = getTableMeta(editor);
  const closeMenu = () => setMenu(null);

  let rowControls: { left: number; top: number } | null = null;
  let columnControls: { left: number; top: number } | null = null;
  if (hoveredCell && hoveredCell.isConnected) {
    const cellRect = hoveredCell.getBoundingClientRect();
    const rowRect = hoveredCell.parentElement?.getBoundingClientRect();
    const tableRect = hoveredCell.closest("table")?.getBoundingClientRect();
    if (rowRect && tableRect) {
      rowControls = {
        left: Math.max(4, tableRect.left - 54),
        top: rowRect.top + rowRect.height / 2 - 12,
      };
      columnControls = {
        left: Math.max(4, cellRect.left + cellRect.width / 2 - 25),
        top: Math.max(4, tableRect.top - 30),
      };
    }
  }

  let toolbarStyle: CSSProperties | null = null;
  if (meta && typeof window !== "undefined") {
    const tableElement = getSelectionTableElement(editor);
    const tableRect = tableElement?.getBoundingClientRect();
    if (tableRect) {
      const centerX = tableRect.left + tableRect.width / 2;
      const clampedX = Math.min(
        Math.max(centerX, 170),
        window.innerWidth - 170
      );
      let top = tableRect.bottom + 10;
      if (top + 44 > window.innerHeight && tableRect.top > 64) {
        top = tableRect.top - 46;
      }
      toolbarStyle = { left: clampedX, top };
    }
  }

  const showHandles =
    hoveredCell &&
    hoveredCell.isConnected &&
    !menu &&
    !meta?.canMerge &&
    rowControls &&
    columnControls;

  const openRowMenu = (
    cell: HTMLTableCellElement,
    event: ReactMouseEvent<HTMLButtonElement>
  ) => {
    selectCell(editor, cell);
    setHoveredCell(null);
    setMenu({ kind: "row", x: event.clientX + 10, y: event.clientY - 8 });
  };

  const openColumnMenu = (
    cell: HTMLTableCellElement,
    event: ReactMouseEvent<HTMLButtonElement>
  ) => {
    selectCell(editor, cell);
    setHoveredCell(null);
    setMenu({ kind: "column", x: event.clientX + 10, y: event.clientY - 8 });
  };

  const submenuFlip =
    menu && typeof window !== "undefined"
      ? menu.x > window.innerWidth - 340
      : false;

  let menuElement: ReactNode = null;
  if (menu && meta) {
    const anchor = { x: menu.x, y: menu.y };
    if (menu.kind === "row") {
      menuElement = (
        <MenuSurface
          key={`row-${menu.x}-${menu.y}`}
          anchor={anchor}
          containerRef={menuRef}
        >
          <MenuItem
            icon={<ArrowUp size={15} />}
            label="Add row above"
            shortcut="Ctrl+Alt+↑"
            onSelect={() => {
              focusChain(editor).addRowBefore().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<ArrowDown size={15} />}
            label="Add row below"
            shortcut="Ctrl+Alt+↓"
            onSelect={() => {
              focusChain(editor).addRowAfter().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <BackgroundSubmenu
            flip={submenuFlip}
            onPick={(color) => {
              focusChain(editor).setTableRowBackground(color).run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<MoveUp size={15} />}
            label="Move row up"
            shortcut="Ctrl+Alt+Shift+↑"
            disabled={!meta.canMoveRowUp}
            onSelect={() => {
              focusChain(editor).moveTableRowUp().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<MoveDown size={15} />}
            label="Move row down"
            shortcut="Ctrl+Alt+Shift+↓"
            disabled={!meta.canMoveRowDown}
            onSelect={() => {
              focusChain(editor).moveTableRowDown().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Eraser size={15} />}
            label="Clear cells"
            onSelect={() => {
              focusChain(editor).clearTableRow().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Trash2 size={15} />}
            label="Delete row"
            onSelect={() => {
              focusChain(editor).deleteRow().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Rows3 size={15} />}
            label="Header row"
            checked={meta.hasHeaderRow}
            onSelect={() => {
              focusChain(editor).toggleHeaderRow().run();
            }}
          />
        </MenuSurface>
      );
    } else if (menu.kind === "column") {
      menuElement = (
        <MenuSurface
          key={`column-${menu.x}-${menu.y}`}
          anchor={anchor}
          containerRef={menuRef}
        >
          <MenuItem
            icon={<ArrowUpAZ size={15} />}
            label="Sort increasing"
            disabled={!meta.canSort}
            onSelect={() => {
              focusChain(editor).sortTableColumn(meta.cellIndex, "asc").run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<ArrowDownAZ size={15} />}
            label="Sort decreasing"
            disabled={!meta.canSort}
            onSelect={() => {
              focusChain(editor).sortTableColumn(meta.cellIndex, "desc").run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <BackgroundSubmenu
            flip={submenuFlip}
            onPick={(color) => {
              focusChain(editor).setTableColumnBackground(color).run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Columns3 size={15} />}
            label="Add column left"
            shortcut="Ctrl+Alt+←"
            onSelect={() => {
              focusChain(editor).addColumnBefore().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Columns3 size={15} />}
            label="Add column right"
            shortcut="Ctrl+Alt+→"
            onSelect={() => {
              focusChain(editor).addColumnAfter().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Minus size={15} />}
            label="Distribute columns"
            onSelect={() => {
              focusChain(editor).distributeTableColumns().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Eraser size={15} />}
            label="Clear cells"
            onSelect={() => {
              focusChain(editor).clearTableColumn().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Trash2 size={15} />}
            label="Delete column"
            onSelect={() => {
              focusChain(editor).deleteColumn().run();
              closeMenu();
            }}
          />
        </MenuSurface>
      );
    } else if (menu.kind === "cell") {
      menuElement = (
        <MenuSurface
          key={`cell-${menu.x}-${menu.y}`}
          anchor={anchor}
          containerRef={menuRef}
        >
          <BackgroundSubmenu
            flip={submenuFlip}
            onPick={(color) => {
              focusChain(editor)
                .setCellAttribute("backgroundColor", color)
                .run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Merge size={15} />}
            label="Merge cells"
            disabled={!meta.canMerge}
            onSelect={() => {
              focusChain(editor).mergeCells().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Split size={15} />}
            label="Split cell"
            disabled={!meta.canSplit}
            onSelect={() => {
              focusChain(editor).splitCell().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Columns3 size={15} />}
            label="Add column left"
            shortcut="Ctrl+Alt+←"
            onSelect={() => {
              focusChain(editor).addColumnBefore().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Columns3 size={15} />}
            label="Add column right"
            shortcut="Ctrl+Alt+→"
            onSelect={() => {
              focusChain(editor).addColumnAfter().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Rows3 size={15} />}
            label="Add row above"
            shortcut="Ctrl+Alt+↑"
            onSelect={() => {
              focusChain(editor).addRowBefore().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Rows3 size={15} />}
            label="Add row below"
            shortcut="Ctrl+Alt+↓"
            onSelect={() => {
              focusChain(editor).addRowAfter().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Minus size={15} />}
            label="Distribute columns"
            onSelect={() => {
              focusChain(editor).distributeTableColumns().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Eraser size={15} />}
            label="Clear cells"
            onSelect={() => {
              focusChain(editor).clearTableCells().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Trash2 size={15} />}
            label="Delete column"
            onSelect={() => {
              focusChain(editor).deleteColumn().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Trash2 size={15} />}
            label="Delete row"
            onSelect={() => {
              focusChain(editor).deleteRow().run();
              closeMenu();
            }}
          />
        </MenuSurface>
      );
    } else {
      menuElement = (
        <MenuSurface
          key={`tableOptions-${menu.x}-${menu.y}`}
          anchor={anchor}
          containerRef={menuRef}
        >
          <MenuItem
            icon={<Rows3 size={15} />}
            label="Header row"
            checked={meta.hasHeaderRow}
            onSelect={() => {
              focusChain(editor).toggleHeaderRow().run();
            }}
          />
          <MenuItem
            icon={<Columns3 size={15} />}
            label="Header column"
            checked={meta.hasHeaderColumn}
            onSelect={() => {
              focusChain(editor).toggleHeaderColumn().run();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Merge size={15} />}
            label="Merge cells"
            disabled={!meta.canMerge}
            onSelect={() => {
              focusChain(editor).mergeCells().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Split size={15} />}
            label="Split cell"
            disabled={!meta.canSplit}
            onSelect={() => {
              focusChain(editor).splitCell().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Minus size={15} />}
            label="Distribute columns"
            onSelect={() => {
              focusChain(editor).distributeTableColumns().run();
              closeMenu();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={<Eraser size={15} />}
            label="Clear cells"
            onSelect={() => {
              focusChain(editor).clearTableCells().run();
              closeMenu();
            }}
          />
          <MenuItem
            icon={<Trash2 size={15} />}
            label="Delete table"
            danger
            onSelect={() => {
              focusChain(editor).deleteTable().run();
              closeMenu();
            }}
          />
        </MenuSurface>
      );
    }
  }

  const enterControls = () => {
    hoveringControlsRef.current = true;
    clearHideTimer();
  };

  const leaveControls = () => {
    hoveringControlsRef.current = false;
    hideSoon();
  };

  return (
    <>
      {meta && toolbarStyle && (
        <div
          style={toolbarStyle}
          className="fixed z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-stone-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-800"
        >
          <button
            type="button"
            data-table-menu-trigger
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              if (menu?.kind === "tableOptions") {
                setMenu(null);
                return;
              }
              const rect = event.currentTarget.getBoundingClientRect();
              setMenu({
                kind: "tableOptions",
                x: rect.left,
                y: rect.bottom + 4,
              });
            }}
            className="flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
          >
            <TableProperties size={14} />
            Table options
            <ChevronDown size={12} />
          </button>
          <span className="mx-0.5 h-4 w-px bg-stone-200 dark:bg-zinc-700" />
          <HandleButton
            label="Add row below"
            onClick={() => {
              focusChain(editor).addRowAfter().run();
            }}
          >
            <Rows3 size={14} />
          </HandleButton>
          <HandleButton
            label="Add column right"
            onClick={() => {
              focusChain(editor).addColumnAfter().run();
            }}
          >
            <Columns3 size={14} />
          </HandleButton>
          <HandleButton
            label="Delete table"
            onClick={() => {
              focusChain(editor).deleteTable().run();
            }}
          >
            <Trash2 size={14} />
          </HandleButton>
        </div>
      )}

      {showHandles && hoveredCell && rowControls && columnControls && (
        <>
          <div
            className="fixed z-40 flex items-center gap-0.5"
            style={{ left: rowControls.left, top: rowControls.top }}
            onMouseEnter={enterControls}
            onMouseLeave={leaveControls}
          >
            <HandleButton
              label="Insert row below"
              className="h-6 w-6"
              onClick={() => {
                runInCell(editor, hoveredCell, (chain) => {
                  chain.addRowAfter().run();
                });
                setHoveredCell(null);
              }}
            >
              <Plus size={14} />
            </HandleButton>
            <HandleButton
              label="Row options"
              className="h-6 w-6"
              onClick={(event) => openRowMenu(hoveredCell, event)}
            >
              <GripVertical size={14} />
            </HandleButton>
          </div>
          <div
            className="fixed z-40 flex items-center gap-0.5"
            style={{ left: columnControls.left, top: columnControls.top }}
            onMouseEnter={enterControls}
            onMouseLeave={leaveControls}
          >
            <HandleButton
              label="Insert column right"
              className="h-6 w-6"
              onClick={() => {
                runInCell(editor, hoveredCell, (chain) => {
                  chain.addColumnAfter().run();
                });
                setHoveredCell(null);
              }}
            >
              <Plus size={14} />
            </HandleButton>
            <HandleButton
              label="Column options"
              className="h-6 w-6"
              onClick={(event) => openColumnMenu(hoveredCell, event)}
            >
              <GripVertical size={14} />
            </HandleButton>
          </div>
        </>
      )}

      {menuElement}
    </>
  );
}
