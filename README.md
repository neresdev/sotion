# Sotion

Sotion is a self-hosted, Notion-style workspace for notes, docs, and lightweight
knowledge bases. It runs as a single Next.js app, stores everything in a local
SQLite file, and requires no external services.

Write pages with a block editor, nest pages in the sidebar, insert blocks with
slash commands, and search across your workspace. Your data stays on your
machine.

Sotion is not affiliated with or endorsed by Notion.

## Features

- **Nested pages** — build a tree of pages with expand/collapse and subpages.
- **Block editor** — headings, paragraphs, bulleted/numbered lists, to-do lists,
  quotes, code blocks, dividers, links, and inline formatting.
- **Syntax-highlighted code** — pick a language for each code block and the text
  is highlighted automatically.
- **Slash commands** — type `/` on an empty line to insert any block type.
- **Autosave** — changes are saved automatically after a short debounce.
- **Full-workspace search** — search titles and page content with `Ctrl+K`
  (`Cmd+K` on macOS).
- **Page icons** — pick from a built-in set of clean icons.
- **Dark mode** — persists per browser.
- **Responsive layout** — sidebar collapses into a slide-over on small screens.
- **Self-contained** — one SQLite file, no Docker or external database needed.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + typography plugin |
| Editor | [Tiptap 2](https://tiptap.dev/) (ProseMirror) |
| Database | Local SQLite file via `@libsql/client` (libSQL) |
| Code highlighting | `lowlight` + `highlight.js` |
| Icons | `lucide-react` |
| Slash menu | `@tiptap/suggestion` + `tippy.js` |

## Quick start

Requirements:

- Node.js 20.9 or newer
- npm 10 or newer

```bash
git clone git@github.com:neresdev/sotion.git
cd sotion
npm install
npm run dev
```

Open <http://localhost:3000>.

Or use the included Makefile for the same workflow:

```bash
make install
make dev
```

The first run creates `data/sotion.db` and seeds a welcome page and a nested
"Getting started" page.

The libSQL client ships prebuilt binaries, so no native build toolchain is
required.

### Production

```bash
npm run build
npm start
```

Set `PORT` to change the port and `DATABASE_PATH` to choose where the database
lives:

```bash
PORT=8080 DATABASE_PATH=/var/lib/sotion/sotion.db npm start
```

## Using Make

The included `Makefile` wraps the common workflows. Run `make help` to list
every target.

| Command | Description |
| --- | --- |
| `make help` | Show available targets (default) |
| `make install` | Install dependencies |
| `make dev` | Start the development server |
| `make build` | Create a production build |
| `make start` | Start the production server (run `make build` first) |
| `make typecheck` | Run TypeScript checks |
| `make lint` | Run ESLint |
| `make check` | Run typecheck and a production build |
| `make clean` | Remove `.next` and `tsconfig.tsbuildinfo` |
| `make reset-db` | Delete the local database; it is re-seeded on the next run |
| `make backup-db` | Copy the database into `backups/` with a timestamp |

Override the defaults on the command line:

```bash
make dev PORT=4000
make start PORT=8080 DATABASE_PATH=/var/lib/sotion/sotion.db
make backup-db DATABASE_PATH=/var/lib/sotion/sotion.db
```

The variables can also be exported in the environment.

## Configuration

Sotion reads two environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_PATH` | `./data/sotion.db` | Absolute or relative path to the SQLite database. |
| `PORT` | `3000` | Port used by `next start` / `next dev`. |

No `.env` file is required.

## Data and backups

All content is stored in a single SQLite database. To back up a workspace, copy
the database file while the app is stopped, or use SQLite's online backup:

```bash
sqlite3 data/sotion.db ".backup 'sotion-backup.db'"
```

With make, `make backup-db` copies the database into `backups/` using a
timestamped filename (it uses `sqlite3 .backup` when available). `make reset-db`
deletes the local database so the seed content is recreated on the next run;
stop the server before resetting it.

Deleted pages are soft-deleted (`deleted_at`) and are excluded from the UI and
search.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Open workspace search |
| `/` | Open the block menu on an empty line |
| `Ctrl+B` | Bold |
| `Ctrl+I` | Italic |
| `Ctrl+U` | Underline |
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Redo |
| `ArrowUp` / `ArrowDown` | Navigate the slash menu or search results |
| `Enter` | Select the highlighted menu item |
| `Esc` | Close the menu or dialog |

## Project structure

```text
Makefile                    Common workflows (see "Using Make")
README.md
app/
  api/
    pages/route.ts          List and create pages
    pages/[id]/route.ts     Read, update, and delete a page
    search/route.ts         Search titles and content
  p/[id]/page.tsx           Page route (server-rendered)
  layout.tsx                Root layout and theme bootstrap
  page.tsx                  Redirects to the first page
  globals.css               Tailwind and editor styles
components/
  CodeBlock.tsx             Code block node view and language picker
  Editor.tsx                Tiptap editor and formatting toolbar
  PageEditor.tsx            Title, breadcrumbs, autosave, delete
  Sidebar.tsx               Workspace navigation and search trigger
  PageTree.tsx              Recursive nested page tree
  SearchDialog.tsx          Ctrl+K search dialog
  SlashCommand.tsx          Slash-command extension
  SlashCommandList.tsx      Slash menu UI
  slash-commands.tsx        Available block commands
  PageIconPicker.tsx        Page icon picker
  ThemeToggle.tsx           Light/dark toggle
  WorkspaceShell.tsx        Responsive app shell
lib/
  db.ts                     libSQL schema, queries, and seed data
  types.ts                  Shared types
  tree.ts                   Tree and ancestor helpers
  pages-context.tsx         Client-side page store
  icons.tsx                 Icon registry
```

## How it works

1. The root route redirects to the first page.
2. `app/p/[id]` loads the page from the local libSQL database on the server and renders the editor.
3. The editor stores content as Tiptap JSON in the `pages.content` column.
4. Client changes are debounced for 650 ms, then sent to `PATCH /api/pages/:id`.
5. The sidebar keeps a flat page list in a React context and derives the tree
   from `parent_id`.

### Database schema

```sql
CREATE TABLE pages (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL DEFAULT 'Untitled',
  icon       TEXT,
  parent_id  TEXT REFERENCES pages(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
```

Deleting a page uses a recursive CTE to soft-delete the page and all of its
descendants.

## API

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/pages` | List all page summaries |
| `POST` | `/api/pages` | Create a page |
| `GET` | `/api/pages/:id` | Get a page with content |
| `PATCH` | `/api/pages/:id` | Update title, icon, content, parent, or order |
| `DELETE` | `/api/pages/:id` | Soft-delete a page and its subpages |
| `GET` | `/api/search?q=...` | Search titles and content |

Create example:

```bash
curl -X POST http://localhost:3000/api/pages \
  -H 'Content-Type: application/json' \
  -d '{"title":"My page"}'
```

## Development

```bash
npm run dev        # Start the development server
npm run build      # Production build
npm start          # Run the production build
npm run typecheck  # TypeScript check
npm run lint       # ESLint
```

The same commands are available through make: `make dev`, `make build`,
`make start`, `make typecheck`, `make lint`, and `make check`
(typecheck + build).

There is no automated test suite yet. Before opening a pull request, run:

```bash
make check
```

Or without make:

```bash
npm run typecheck && npm run build
```

## Security

Sotion has **no authentication or authorization**. Do not expose it directly to
the public internet. Run it behind a reverse proxy with authentication, or keep
it on a trusted network. Multi-user accounts are on the roadmap.

## Roadmap

- Authentication and multi-user workspaces
- Drag-and-drop page reordering
- Real-time collaboration
- File and image uploads
- Trash and restore UI
- Version history
- Import/export (Markdown, HTML, Notion)
- Database migrations
- Docker image and compose file

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a branch: `git checkout -b feature/my-change`.
3. Make the change and run `make check` (or `npm run typecheck && npm run build`).
4. Open a pull request describing the change and how you tested it.

Please keep the existing code style and avoid adding external services unless
they are essential.

## License

No license file has been added yet. Until a license is chosen, the code is not
formally licensed for reuse or distribution. Add a `LICENSE` file (MIT and
Apache-2.0 are common choices) before publishing the project.

## Acknowledgements

Sotion is built on the work of the Next.js, React, Tiptap, ProseMirror, SQLite,
Tailwind CSS, lucide, and tippy.js communities.
