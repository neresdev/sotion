import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Pilcrow,
  Quote,
  SquareCode,
  Table as TableIcon,
} from "lucide-react";
import type { CommandItem } from "./SlashCommandList";

export const COMMANDS: CommandItem[] = [
  {
    title: "Text",
    description: "Plain paragraph text",
    icon: <Pilcrow size={16} />,
    keywords: ["paragraph", "plain", "p"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setParagraph()
        .run();
    },
  },
  {
    title: "Heading 1",
    description: "Large section heading",
    icon: <Heading1 size={16} />,
    keywords: ["h1", "title"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setHeading({ level: 1 })
        .run();
    },
  },
  {
    title: "Heading 2",
    description: "Medium section heading",
    icon: <Heading2 size={16} />,
    keywords: ["h2", "subtitle"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setHeading({ level: 2 })
        .run();
    },
  },
  {
    title: "Heading 3",
    description: "Small section heading",
    icon: <Heading3 size={16} />,
    keywords: ["h3"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setHeading({ level: 3 })
        .run();
    },
  },
  {
    title: "Bulleted list",
    description: "Unordered list of items",
    icon: <List size={16} />,
    keywords: ["bullet", "ul", "list"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleBulletList()
        .run();
    },
  },
  {
    title: "Numbered list",
    description: "Ordered list of items",
    icon: <ListOrdered size={16} />,
    keywords: ["number", "ol", "list"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleOrderedList()
        .run();
    },
  },
  {
    title: "To-do list",
    description: "Checklist with checkboxes",
    icon: <ListTodo size={16} />,
    keywords: ["task", "todo", "checkbox", "checklist"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleTaskList()
        .run();
    },
  },
  {
    title: "Quote",
    description: "Capture a quotation",
    icon: <Quote size={16} />,
    keywords: ["blockquote", "citation"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleBlockquote()
        .run();
    },
  },
  {
    title: "Code block",
    description: "Display formatted code",
    icon: <SquareCode size={16} />,
    keywords: ["code", "snippet", "pre"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleCodeBlock()
        .run();
    },
  },
  {
    title: "Divider",
    description: "Visually separate content",
    icon: <Minus size={16} />,
    keywords: ["horizontal", "rule", "hr", "line"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setHorizontalRule()
        .run();
    },
  },
  {
    title: "Table",
    description: "Insert a table",
    icon: <TableIcon size={16} />,
    keywords: ["table", "grid", "spreadsheet", "rows", "columns"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();
    },
  },
];
