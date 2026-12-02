import {
  createClient,
  type Client,
  type InValue,
} from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import type {
  CreatePageInput,
  Page,
  PageSummary,
  SearchResult,
  UpdatePageInput,
} from "./types";

type PageRow = {
  id: string;
  title: string;
  icon: string | null;
  parent_id: string | null;
  content: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type DbGlobal = {
  sotionClientPromise?: Promise<Client>;
};

const globalForDb = globalThis as unknown as DbGlobal;

const EMPTY_DOC = JSON.stringify({
  type: "doc",
  content: [{ type: "paragraph" }],
});

function textNode(text: string) {
  return { type: "text", text };
}

function paragraph(text: string) {
  return { type: "paragraph", content: [textNode(text)] };
}

function heading(level: number, text: string) {
  return {
    type: "heading",
    attrs: { level },
    content: [textNode(text)],
  };
}

function welcomeContent() {
  return {
    type: "doc",
    content: [
      heading(1, "Welcome to Sotion"),
      paragraph(
        "Sotion is an open-source, self-hosted workspace for notes, docs and lightweight knowledge bases. Everything you write is stored in a local SQLite file."
      ),
      paragraph(
        "Start typing anywhere on this page, or press / on an empty line to insert a block."
      ),
      heading(2, "What you can do"),
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [paragraph("Create nested pages from the sidebar.")],
          },
          {
            type: "listItem",
            content: [
              paragraph(
                "Write with headings, lists, quotes, code blocks and dividers."
              ),
            ],
          },
          {
            type: "listItem",
            content: [
              paragraph("Use task lists to keep track of what is next."),
            ],
          },
          {
            type: "listItem",
            content: [
              paragraph(
                "Search across every page with Ctrl+K (or Cmd+K on macOS)."
              ),
            ],
          },
        ],
      },
      heading(2, "Try a slash command"),
      paragraph("Type / on a new line to open the block menu:"),
      {
        type: "taskList",
        content: [
          {
            type: "taskItem",
            attrs: { checked: true },
            content: [paragraph("Create your first page")],
          },
          {
            type: "taskItem",
            attrs: { checked: false },
            content: [paragraph("Write a note about your project")],
          },
          {
            type: "taskItem",
            attrs: { checked: false },
            content: [paragraph("Invite a teammate to self-host Sotion")],
          },
        ],
      },
      heading(2, "A code block"),
      {
        type: "codeBlock",
        content: [
          textNode(
            '// Sotion stores pages as JSON blocks.\nconst page = { title: "My notes", blocks: [] };'
          ),
        ],
      },
      {
        type: "blockquote",
        content: [
          paragraph(
            "Your data belongs to you. Back up the data/sotion.db file and you have everything."
          ),
        ],
      },
      { type: "horizontalRule" },
      paragraph("That is it. Delete this page or keep it as a reference."),
    ],
  };
}

function toSummary(row: PageRow): PageSummary {
  return {
    id: row.id,
    title: row.title,
    icon: row.icon,
    parentId: row.parent_id,
    sortOrder: Number(row.sort_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toPage(row: PageRow): Page {
  return { ...toSummary(row), content: row.content };
}

function databaseUrl() {
  const dbPath =
    process.env.DATABASE_PATH ??
    path.join(process.cwd(), "data", "sotion.db");

  if (dbPath === ":memory:") return ":memory:";

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  return pathToFileURL(
    path.resolve(/* turbopackIgnore: true */ dbPath)
  ).href;
}

async function seed(client: Client) {
  const result = await client.execute(
    "SELECT COUNT(*) AS count FROM pages"
  );
  const count = Number(result.rows[0]?.count ?? 0);
  if (count > 0) return;

  const now = new Date().toISOString();
  const welcomeId = randomUUID();
  const guideId = randomUUID();

  await client.batch(
    [
      {
        sql: `INSERT INTO pages (id, title, icon, parent_id, content, sort_order, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          welcomeId,
          "Welcome to Sotion",
          "Sparkles",
          null,
          JSON.stringify(welcomeContent()),
          0,
          now,
          now,
        ],
      },
      {
        sql: `INSERT INTO pages (id, title, icon, parent_id, content, sort_order, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          guideId,
          "Getting started",
          "BookOpen",
          welcomeId,
          JSON.stringify({
            type: "doc",
            content: [
              heading(1, "Getting started"),
              paragraph(
                "This page is nested under the welcome page. Use the + button next to any page in the sidebar to add a child page."
              ),
              heading(2, "Keyboard shortcuts"),
              {
                type: "bulletList",
                content: [
                  {
                    type: "listItem",
                    content: [
                      paragraph("Ctrl+K / Cmd+K - search all pages"),
                    ],
                  },
                  {
                    type: "listItem",
                    content: [paragraph("/ - open the block menu")],
                  },
                  {
                    type: "listItem",
                    content: [
                      paragraph(
                        "Ctrl+B, Ctrl+I, Ctrl+U - bold, italic, underline"
                      ),
                    ],
                  },
                  {
                    type: "listItem",
                    content: [
                      paragraph("Ctrl+Z / Ctrl+Shift+Z - undo and redo"),
                    ],
                  },
                ],
              },
            ],
          }),
          0,
          now,
          now,
        ],
      },
    ],
    "write"
  );
}

async function initDb(): Promise<Client> {
  const client = createClient({
    url: databaseUrl(),
    timeout: 5000,
  });

  await client.execute("PRAGMA journal_mode = WAL");
  await client.execute("PRAGMA foreign_keys = ON");

  await client.execute(`
    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'Untitled',
      icon TEXT,
      parent_id TEXT REFERENCES pages(id) ON DELETE CASCADE,
      content TEXT NOT NULL DEFAULT '{"type":"doc","content":[{"type":"paragraph"}]}',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    )
  `);

  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_pages_parent ON pages(parent_id)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_pages_deleted ON pages(deleted_at)"
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS idx_pages_updated ON pages(updated_at)"
  );

  await seed(client);

  return client;
}

function getDb(): Promise<Client> {
  if (!globalForDb.sotionClientPromise) {
    globalForDb.sotionClientPromise = initDb().catch((error) => {
      globalForDb.sotionClientPromise = undefined;
      throw error;
    });
  }
  return globalForDb.sotionClientPromise;
}

export async function listPages(): Promise<PageSummary[]> {
  const client = await getDb();
  const result = await client.execute(
    `SELECT * FROM pages
     WHERE deleted_at IS NULL
     ORDER BY sort_order ASC, created_at ASC`
  );

  return result.rows.map((row) =>
    toSummary(row as unknown as PageRow)
  );
}

export async function getPage(id: string): Promise<Page | null> {
  const client = await getDb();
  const result = await client.execute({
    sql: "SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL",
    args: [id],
  });
  const row = result.rows[0];

  return row ? toPage(row as unknown as PageRow) : null;
}

export async function createPage(
  input: CreatePageInput = {}
): Promise<Page> {
  const client = await getDb();
  const now = new Date().toISOString();
  const id = randomUUID();
  const parentId = input.parentId ?? null;

  const nextResult = parentId
    ? await client.execute({
        sql: `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next
              FROM pages WHERE parent_id = ? AND deleted_at IS NULL`,
        args: [parentId],
      })
    : await client.execute(
        `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next
         FROM pages WHERE parent_id IS NULL AND deleted_at IS NULL`
      );

  const next = Number(nextResult.rows[0]?.next ?? 0);
  const title = input.title ?? "Untitled";
  const icon = input.icon ?? null;
  const content = input.content ?? EMPTY_DOC;

  await client.execute({
    sql: `INSERT INTO pages (id, title, icon, parent_id, content, sort_order, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, title, icon, parentId, content, next, now, now],
  });

  return {
    id,
    title,
    icon,
    parentId,
    sortOrder: next,
    createdAt: now,
    updatedAt: now,
    content,
  };
}

export async function updatePage(
  id: string,
  input: UpdatePageInput
): Promise<Page | null> {
  const existing = await getPage(id);
  if (!existing) return null;

  const fields: string[] = [];
  const values: InValue[] = [];

  if (input.title !== undefined) {
    fields.push("title = ?");
    values.push(input.title.trim() === "" ? "Untitled" : input.title);
  }
  if (input.icon !== undefined) {
    fields.push("icon = ?");
    values.push(input.icon);
  }
  if (input.content !== undefined) {
    fields.push("content = ?");
    values.push(input.content);
  }
  if (input.parentId !== undefined) {
    fields.push("parent_id = ?");
    values.push(input.parentId);
  }
  if (input.sortOrder !== undefined) {
    fields.push("sort_order = ?");
    values.push(input.sortOrder);
  }

  if (fields.length === 0) return existing;

  const updatedAt = new Date().toISOString();
  fields.push("updated_at = ?");
  values.push(updatedAt);
  values.push(id);

  const client = await getDb();
  await client.execute({
    sql: `UPDATE pages SET ${fields.join(", ")} WHERE id = ?`,
    args: values,
  });

  return getPage(id);
}

export async function deletePage(id: string): Promise<boolean> {
  const client = await getDb();
  const now = new Date().toISOString();

  const result = await client.execute({
    sql: `WITH RECURSIVE descendants(id) AS (
            SELECT id FROM pages WHERE id = ?
            UNION ALL
            SELECT p.id FROM pages p
            JOIN descendants d ON p.parent_id = d.id
          )
          UPDATE pages SET deleted_at = ?
          WHERE id IN (SELECT id FROM descendants)`,
    args: [id, now],
  });

  return result.rowsAffected > 0;
}

function extractText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const value = node as {
    type?: string;
    text?: string;
    content?: unknown[];
  };
  if (value.type === "text" && typeof value.text === "string") {
    return value.text;
  }
  if (Array.isArray(value.content)) {
    return value.content.map(extractText).join(" ");
  }
  return "";
}

function makeSnippet(content: string, query: string): string {
  let text = "";
  try {
    text = extractText(JSON.parse(content)).replace(/\s+/g, " ").trim();
  } catch {
    text = "";
  }

  if (!text) return "";

  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) {
    return text.slice(0, 140) + (text.length > 140 ? "..." : "");
  }

  const start = Math.max(0, index - 50);
  const end = Math.min(text.length, index + query.length + 90);
  return (
    (start > 0 ? "..." : "") +
    text.slice(start, end) +
    (end < text.length ? "..." : "")
  );
}

export async function searchPages(
  query: string
): Promise<SearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  const client = await getDb();
  const result = await client.execute({
    sql: `SELECT * FROM pages
          WHERE deleted_at IS NULL
            AND (
              instr(lower(title), lower(?)) > 0 OR
              instr(lower(content), lower(?)) > 0
            )
          ORDER BY updated_at DESC
          LIMIT 30`,
    args: [q, q],
  });

  return result.rows.map((row) => {
    const page = row as unknown as PageRow;
    return {
      id: page.id,
      title: page.title,
      icon: page.icon,
      snippet: makeSnippet(page.content, q),
      updatedAt: page.updated_at,
    };
  });
}

export async function getOrCreateFirstPage(): Promise<Page> {
  const first = (await listPages())[0];

  if (first) {
    const page = await getPage(first.id);
    if (page) return page;
  }

  return createPage({ title: "Untitled" });
}
