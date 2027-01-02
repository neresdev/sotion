import { Table, TableView } from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode, ResolvedPos } from "@tiptap/pm/model";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import {
  CellSelection,
  TableMap,
  columnIsHeader,
  deleteCellSelection,
  mergeCells as mergeCellsCommand,
  moveTableRow as moveTableRowCommand,
  rowIsHeader,
  splitCell as splitCellCommand,
} from "@tiptap/pm/tables";

export const BACKGROUND_COLORS = [
  "grey",
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "teal",
] as const;

export type BackgroundColor = (typeof BACKGROUND_COLORS)[number] | null;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    confluenceTable: {
      clearTableCells: () => ReturnType;
      clearTableRow: () => ReturnType;
      clearTableColumn: () => ReturnType;
      distributeTableColumns: () => ReturnType;
      sortTableColumn: (
        columnIndex: number,
        direction: "asc" | "desc"
      ) => ReturnType;
      moveTableRowUp: () => ReturnType;
      moveTableRowDown: () => ReturnType;
      setTableRowBackground: (color: BackgroundColor) => ReturnType;
      setTableColumnBackground: (color: BackgroundColor) => ReturnType;
    };
  }
}

const backgroundAttribute = {
  backgroundColor: {
    default: null as string | null,
    parseHTML: (element: HTMLElement) => element.getAttribute("data-bg"),
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes.backgroundColor
        ? { "data-bg": attributes.backgroundColor as string }
        : {},
  },
};

export const TableCellWithBackground = TableCell.extend({
  addAttributes() {
    return {
      ...(this.parent?.() ?? {}),
      ...backgroundAttribute,
    };
  },
});

export const TableHeaderWithBackground = TableHeader.extend({
  addAttributes() {
    return {
      ...(this.parent?.() ?? {}),
      ...backgroundAttribute,
    };
  },
});

export type TableContext = {
  tablePos: number;
  table: ProseMirrorNode;
  rowIndex: number;
  cellIndex: number;
  cellPos: number;
};

export function getTableContext($pos: ResolvedPos): TableContext | null {
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    const node = $pos.node(depth);
    if (node.type.name !== "table") continue;
    if ($pos.depth < depth + 1) return null;
    const row = $pos.node(depth + 1);
    if (row.type.name !== "tableRow") return null;
    let cellIndex = 0;
    let cellPos = -1;
    if ($pos.depth >= depth + 2) {
      const cell = $pos.node(depth + 2);
      if (cell.type.name !== "tableCell" && cell.type.name !== "tableHeader") {
        return null;
      }
      cellIndex = $pos.index(depth + 1);
      cellPos = $pos.before(depth + 2);
    }
    return {
      tablePos: $pos.before(depth),
      table: node,
      rowIndex: $pos.index(depth),
      cellIndex,
      cellPos,
    };
  }
  return null;
}

function cellPositionsFromMap(
  tablePos: number,
  map: TableMap,
  offsets: number[]
): number[] {
  const seen = new Set<number>();
  const positions: number[] = [];
  const tableStart = tablePos + 1;
  for (const offset of offsets) {
    if (seen.has(offset)) continue;
    seen.add(offset);
    positions.push(tableStart + offset);
  }
  return positions;
}

function rowCellPositions(ctx: TableContext): number[] {
  const map = TableMap.get(ctx.table);
  if (ctx.rowIndex < 0 || ctx.rowIndex >= map.height) return [];
  const offsets: number[] = [];
  for (let col = 0; col < map.width; col += 1) {
    offsets.push(map.map[ctx.rowIndex * map.width + col]);
  }
  return cellPositionsFromMap(ctx.tablePos, map, offsets);
}

function columnCellPositions(ctx: TableContext): number[] {
  const map = TableMap.get(ctx.table);
  const col = Math.min(ctx.cellIndex, map.width - 1);
  if (col < 0) return [];
  const offsets: number[] = [];
  for (let row = 0; row < map.height; row += 1) {
    offsets.push(map.map[row * map.width + col]);
  }
  return cellPositionsFromMap(ctx.tablePos, map, offsets);
}

function allCellPositions(ctx: TableContext): number[] {
  const map = TableMap.get(ctx.table);
  return cellPositionsFromMap(ctx.tablePos, map, [...map.map]);
}

function clearCellsAt(
  tr: Transaction,
  positions: number[],
  anchorCellPos: number
) {
  const paragraph = tr.doc.type.schema.nodes.paragraph;
  const sorted = [...new Set(positions)].sort((a, b) => b - a);
  for (const pos of sorted) {
    const cell = tr.doc.nodeAt(pos);
    if (!cell) continue;
    if (cell.type.name !== "tableCell" && cell.type.name !== "tableHeader") {
      continue;
    }
    tr.replaceWith(pos + 1, pos + cell.nodeSize - 1, paragraph.create());
  }
  if (anchorCellPos >= 0) {
    const mapped = tr.mapping.map(anchorCellPos + 1);
    tr.setSelection(TextSelection.near(tr.doc.resolve(mapped), 1));
  }
}

function canSortTable(table: ProseMirrorNode): boolean {
  if (table.childCount < 2) return false;
  let sortable = true;
  table.forEach((row) => {
    if (row.childCount === 0) {
      sortable = false;
      return;
    }
    row.forEach((cell) => {
      const colspan = (cell.attrs.colspan as number | undefined) ?? 1;
      const rowspan = (cell.attrs.rowspan as number | undefined) ?? 1;
      if (colspan > 1 || rowspan > 1) sortable = false;
    });
  });
  return sortable;
}

function compareCellValues(a: string, b: string): number {
  const left = a.trim();
  const right = b.trim();
  if (!left && !right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  const leftNumber = Number(left.replace(/,/g, ""));
  const rightNumber = Number(right.replace(/,/g, ""));
  if (!Number.isNaN(leftNumber) && !Number.isNaN(rightNumber)) {
    return leftNumber - rightNumber;
  }
  return left.localeCompare(right, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export type TableMeta = {
  table: ProseMirrorNode;
  tablePos: number;
  rowIndex: number;
  cellIndex: number;
  width: number;
  height: number;
  hasHeaderRow: boolean;
  hasHeaderColumn: boolean;
  isCellSelection: boolean;
  canMerge: boolean;
  canSplit: boolean;
  canSort: boolean;
  canMoveRowUp: boolean;
  canMoveRowDown: boolean;
};

export function getTableMeta(editor: Editor): TableMeta | null {
  const { state } = editor;
  const { selection } = state;
  const ctx = getTableContext(selection.$from);
  if (!ctx) return null;
  const map = TableMap.get(ctx.table);
  const headerRow = rowIsHeader(map, ctx.table, 0);
  const headerColumn = columnIsHeader(map, ctx.table, 0);
  const isCellSelection = selection instanceof CellSelection;
  const multipleCells =
    isCellSelection && selection.$anchorCell.pos !== selection.$headCell.pos;
  const cellNode =
    ctx.cellPos >= 0
      ? state.doc.nodeAt(ctx.cellPos)
      : isCellSelection
        ? selection.$anchorCell.nodeAfter
        : null;
  const colspan = (cellNode?.attrs.colspan as number | undefined) ?? 1;
  const rowspan = (cellNode?.attrs.rowspan as number | undefined) ?? 1;
  const canSplit =
    isCellSelection && !multipleCells
      ? ((selection.$anchorCell.nodeAfter?.attrs.colspan as number | undefined) ??
          1) > 1 ||
        ((selection.$anchorCell.nodeAfter?.attrs.rowspan as number | undefined) ??
          1) > 1
      : colspan > 1 || rowspan > 1;
  const headerOffset = headerRow ? 1 : 0;
  return {
    table: ctx.table,
    tablePos: ctx.tablePos,
    rowIndex: ctx.rowIndex,
    cellIndex: ctx.cellIndex,
    width: map.width,
    height: map.height,
    hasHeaderRow: headerRow,
    hasHeaderColumn: headerColumn,
    isCellSelection,
    canMerge: multipleCells,
    canSplit,
    canSort: canSortTable(ctx.table),
    canMoveRowUp: ctx.rowIndex - 1 >= headerOffset,
    canMoveRowDown:
      ctx.rowIndex + 1 < ctx.table.childCount &&
      !(headerRow && ctx.rowIndex === 0),
  };
}

function collapseCellSelection(tr: Transaction) {
  if (!(tr.selection instanceof CellSelection)) return;
  const cellPos = tr.selection.$anchorCell.pos;
  tr.setSelection(TextSelection.near(tr.doc.resolve(cellPos + 1), 1));
}

function moveRowKeepingCaret(
  state: EditorState,
  dispatch: ((tr: Transaction) => void) | undefined,
  ctx: TableContext,
  targetRowIndex: number
): boolean {
  return moveTableRowCommand({
    from: ctx.rowIndex,
    to: targetRowIndex,
    select: false,
  })(state, (tr) => {
    const table = tr.doc.nodeAt(ctx.tablePos);
    if (table && table.type.name === "table") {
      const map = TableMap.get(table);
      const row = Math.max(0, Math.min(targetRowIndex, map.height - 1));
      const col = Math.max(0, Math.min(ctx.cellIndex, map.width - 1));
      const offset = map.map[row * map.width + col];
      if (offset !== undefined) {
        const cellPos = ctx.tablePos + 1 + offset;
        tr.setSelection(TextSelection.near(tr.doc.resolve(cellPos + 1), 1));
      }
    }
    dispatch?.(tr);
  });
}

function updateColgroup(
  node: ProseMirrorNode,
  colgroup: HTMLTableColElement,
  table: HTMLTableElement,
  cellMinWidth: number
) {
  let totalWidth = 0;
  let fixedWidth = true;
  let nextDOM = colgroup.firstChild as HTMLElement | null;
  const row = node.firstChild;
  if (!row) return;
  for (let i = 0, col = 0; i < row.childCount; i += 1) {
    const { colspan, colwidth } = row.child(i).attrs;
    for (let j = 0; j < colspan; j += 1, col += 1) {
      const stored = (colwidth as number[] | null)?.[j];
      const width = stored ? Math.max(stored, cellMinWidth) : 0;
      const cssWidth = width ? `${width}px` : "";
      const cssMinWidth = width ? "" : `${cellMinWidth}px`;
      totalWidth += width || cellMinWidth;
      if (!width) fixedWidth = false;
      if (!nextDOM) {
        const colElement = document.createElement("col");
        colElement.style.width = cssWidth;
        colElement.style.minWidth = cssMinWidth;
        colgroup.appendChild(colElement);
      } else {
        if (nextDOM.style.width !== cssWidth) nextDOM.style.width = cssWidth;
        if (nextDOM.style.minWidth !== cssMinWidth) {
          nextDOM.style.minWidth = cssMinWidth;
        }
        nextDOM = nextDOM.nextSibling as HTMLElement | null;
      }
    }
  }
  while (nextDOM) {
    const after = nextDOM.nextSibling;
    nextDOM.parentNode?.removeChild(nextDOM);
    nextDOM = after as HTMLElement | null;
  }
  if (fixedWidth) {
    table.style.width = `${totalWidth}px`;
    table.style.minWidth = "";
  } else {
    table.style.width = "";
    table.style.minWidth = `${totalWidth}px`;
  }
}

class ConfluenceTableView extends TableView {
  update(node: ProseMirrorNode) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    updateColgroup(node, this.colgroup, this.table, this.cellMinWidth);
    return true;
  }
}

export const ConfluenceTable = Table.extend({
  addOptions() {
    return {
      ...(this.parent?.() ?? {}),
      View: ConfluenceTableView,
    };
  },

  addCommands() {
    return {
      ...(this.parent?.() ?? {}),
      mergeCells:
        () =>
        (props) => {
          return mergeCellsCommand(props.state, (tr) => {
            collapseCellSelection(tr);
            props.dispatch?.(tr);
          });
        },
      splitCell:
        () =>
        (props) => {
          return splitCellCommand(props.state, (tr) => {
            collapseCellSelection(tr);
            props.dispatch?.(tr);
          });
        },
      clearTableCells:
        () =>
        ({ state, dispatch }) => {
          const { selection } = state;
          if (selection instanceof CellSelection) {
            return deleteCellSelection(state, dispatch);
          }
          const ctx = getTableContext(selection.$from);
          if (!ctx || ctx.cellPos < 0) return false;
          if (dispatch) {
            const tr = state.tr;
            clearCellsAt(tr, [ctx.cellPos], ctx.cellPos);
            dispatch(tr);
          }
          return true;
        },
      clearTableRow:
        () =>
        ({ state, dispatch }) => {
          const ctx = getTableContext(state.selection.$from);
          if (!ctx) return false;
          const positions = rowCellPositions(ctx);
          if (positions.length === 0) return false;
          if (dispatch) {
            const tr = state.tr;
            clearCellsAt(tr, positions, ctx.cellPos);
            dispatch(tr);
          }
          return true;
        },
      clearTableColumn:
        () =>
        ({ state, dispatch }) => {
          const ctx = getTableContext(state.selection.$from);
          if (!ctx) return false;
          const positions = columnCellPositions(ctx);
          if (positions.length === 0) return false;
          if (dispatch) {
            const tr = state.tr;
            clearCellsAt(tr, positions, ctx.cellPos);
            dispatch(tr);
          }
          return true;
        },
      distributeTableColumns:
        () =>
        ({ state, tr, dispatch }) => {
          const ctx = getTableContext(state.selection.$from);
          if (!ctx) return false;
          if (dispatch) {
            for (const pos of allCellPositions(ctx)) {
              const cell = tr.doc.nodeAt(pos);
              if (!cell) continue;
              tr.setNodeMarkup(pos, undefined, {
                ...cell.attrs,
                colwidth: null,
              });
            }
          }
          return true;
        },
      sortTableColumn:
        (columnIndex: number, direction: "asc" | "desc") =>
        ({ state, tr, dispatch }) => {
          const ctx = getTableContext(state.selection.$from);
          if (!ctx) return false;
          if (!canSortTable(ctx.table)) return false;
          const map = TableMap.get(ctx.table);
          if (columnIndex < 0 || columnIndex >= map.width) return false;
          const rows: ProseMirrorNode[] = [];
          ctx.table.forEach((row) => rows.push(row));
          const headerOffset = rowIsHeader(map, ctx.table, 0) ? 1 : 0;
          const head = rows.slice(0, headerOffset);
          const body = rows.slice(headerOffset);
          const sorted = body
            .map((row, index) => ({
              row,
              index,
              value: row.child(columnIndex)?.textContent ?? "",
            }))
            .sort((a, b) => {
              const comparison = compareCellValues(a.value, b.value);
              if (comparison !== 0) {
                return direction === "asc" ? comparison : -comparison;
              }
              return a.index - b.index;
            })
            .map((entry) => entry.row);
          const newRows = [...head, ...sorted];
          if (dispatch) {
            const newTable = ctx.table.type.create(ctx.table.attrs, newRows);
            const oldRow = rows[ctx.rowIndex];
            const newRowIndex = Math.max(0, newRows.indexOf(oldRow));
            tr.replaceWith(
              ctx.tablePos,
              ctx.tablePos + ctx.table.nodeSize,
              newTable
            );
            const newMap = TableMap.get(newTable);
            const col = Math.min(columnIndex, newMap.width - 1);
            const offset = newMap.map[newRowIndex * newMap.width + col];
            const cellPos = ctx.tablePos + 1 + offset;
            tr.setSelection(
              TextSelection.near(tr.doc.resolve(cellPos + 1), 1)
            );
          }
          return true;
        },
      moveTableRowUp:
        () =>
        (props) => {
          const ctx = getTableContext(props.state.selection.$from);
          if (!ctx) return false;
          const map = TableMap.get(ctx.table);
          const headerOffset = rowIsHeader(map, ctx.table, 0) ? 1 : 0;
          if (ctx.rowIndex - 1 < headerOffset) return false;
          return moveRowKeepingCaret(
            props.state,
            props.dispatch,
            ctx,
            ctx.rowIndex - 1
          );
        },
      moveTableRowDown:
        () =>
        (props) => {
          const ctx = getTableContext(props.state.selection.$from);
          if (!ctx) return false;
          const map = TableMap.get(ctx.table);
          const headerOffset = rowIsHeader(map, ctx.table, 0) ? 1 : 0;
          if (headerOffset === 1 && ctx.rowIndex === 0) return false;
          if (ctx.rowIndex + 1 >= ctx.table.childCount) return false;
          return moveRowKeepingCaret(
            props.state,
            props.dispatch,
            ctx,
            ctx.rowIndex + 1
          );
        },
      setTableRowBackground:
        (color: BackgroundColor) =>
        ({ state, tr, dispatch }) => {
          const ctx = getTableContext(state.selection.$from);
          if (!ctx) return false;
          const positions = rowCellPositions(ctx);
          if (positions.length === 0) return false;
          if (dispatch) {
            for (const pos of positions) {
              const cell = tr.doc.nodeAt(pos);
              if (!cell) continue;
              tr.setNodeMarkup(pos, undefined, {
                ...cell.attrs,
                backgroundColor: color,
              });
            }
          }
          return true;
        },
      setTableColumnBackground:
        (color: BackgroundColor) =>
        ({ state, tr, dispatch }) => {
          const ctx = getTableContext(state.selection.$from);
          if (!ctx) return false;
          const positions = columnCellPositions(ctx);
          if (positions.length === 0) return false;
          if (dispatch) {
            for (const pos of positions) {
              const cell = tr.doc.nodeAt(pos);
              if (!cell) continue;
              tr.setNodeMarkup(pos, undefined, {
                ...cell.attrs,
                backgroundColor: color,
              });
            }
          }
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      ...(this.parent?.() ?? {}),
      "Mod-Alt-ArrowUp": () => this.editor.commands.addRowBefore(),
      "Mod-Alt-ArrowDown": () => this.editor.commands.addRowAfter(),
      "Mod-Alt-ArrowLeft": () => this.editor.commands.addColumnBefore(),
      "Mod-Alt-ArrowRight": () => this.editor.commands.addColumnAfter(),
      "Mod-Alt-Shift-ArrowUp": () => this.editor.commands.moveTableRowUp(),
      "Mod-Alt-Shift-ArrowDown": () => this.editor.commands.moveTableRowDown(),
    };
  },
});

export { TableRow };
