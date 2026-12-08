# Aprograma editor

Editor for the Aprograma blog on Storyblok.

- Posts: search, filter by status, create, edit the fields of the `Post` schema (except those in `BLOG.hiddenFields`), cover from the library or an image URL, new options for multi-option fields such as categories (saved sorted in the schema), autosave drafts, preview unpublished posts through a public signed link that opens in a new tab and expires after seven days, publish, unpublish, duplicate, delete, version history with restore.
- Story name and slug: the server sets the story name to the title on every save and generates the slug from it (no accents or apostrophes, English stopwords dropped, at most six hyphen-separated parts and 60 characters, `post` when the title has no Latin letters or digits, `-2`, `-3`… when taken). The slug follows the title until the post is first published and stays fixed afterwards so its URL never breaks.
- Rich text: headings 1 to 6, bold, italic, underline, strikethrough, highlight, inline code, keyboard keys, subscript and superscript, lists, quotes, code blocks with language, collapsible sections (always collapsed on the blog), tables (rows, columns, header row and column, merge and split cells), links, video embeds and images (upload by drop or paste, or pick from the library). Pasting rich content keeps its tables and formatting. Pasting plain text with Markdown structure (headings, consecutive list items, quotes, fenced code, tables or links) turns it into formatted content, and `⌘⇧V` / `Ctrl+Shift+V` ignores the rich copy and renders its plain text as Markdown or HTML, for example Markdown copied from VS Code. Copy as Markdown exports strikethrough and tables with a header row as GFM, and keeps other tables (no header row, a header column, merged cells or block content) as HTML.
- Media library: upload with progress, drag and drop, edit alt text, title, copyright and source, folders, bulk move and delete, trash with restore.
- Unsaved changes protection, saves refused when the post changed in another tab or device since it was loaded, `⌘S` / `Ctrl+S` to save, light and dark themes.

## Architecture

- `src`: Vue 3, TypeScript, Vite, Tailwind CSS 4, Tiptap 3 and TanStack Query.
- `server`: Hono API that talks to the Storyblok Management API, and to the Content Delivery API for the full content of each post in a list, because the Management API only returns summaries with texts cut to about 50 characters. It runs as Netlify Edge Functions from `netlify/edge-functions`, near each user, and through `@hono/vite-dev-server` locally (its relative imports keep the `.ts` extension, which the Deno bundler of Netlify requires), so the management token and the space preview token never reach the browser. The types for stories, assets, folders, components and the space are checked against the official Management API client. Sessions are JWTs in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie, signed with a key derived (HKDF) from the Storyblok token and the password hash, so changing either signs everyone out. Sign in is rate limited.
- `shared`: constants used by both sides.
- `types`: every TypeScript type, imported through the `#types/*` subpath. Component props stay inline.
- `tests`: `server` and `web` unit tests with Vitest, `e2e` browser tests with Playwright.
- Security headers are defined once in `vite.config.ts`, served in development and emitted as `dist/_headers` for Netlify. Netlify does not apply `_headers` to edge functions, so the API sets its own with Hono's `secureHeaders`.

## Environment

Define these variables in `.env` for local development and in Netlify for the deployed site.

| Variable              | Description                                                                             |
| --------------------- | --------------------------------------------------------------------------------------- |
| `STORY_ID_SPACE`      | Numeric Storyblok space id.                                                             |
| `STORY_OAUTH_TOKEN`   | Storyblok personal access token. Server only.                                           |
| `STORY_AUTH_EMAIL`    | Email or username used to sign in.                                                      |
| `STORY_AUTH_PASSWORD` | SHA-256 hex digest of the password: `printf '%s' 'password' \| shasum -a 256`.          |
| `STORY_DOMAIN_PRO`    | Public website URL, for example `https://aprograma.com/`.                               |
| `STORY_API_URL`       | Optional. Management API base URL, `https://mapi.storyblok.com/v1` by default.          |
| `STORY_CDN_URL`       | Optional. Content Delivery API base URL, `https://api.storyblok.com/v2/cdn` by default. |

## Scripts

| Command             | Description                                                       |
| ------------------- | ----------------------------------------------------------------- |
| `npm run dev`       | App and API on `http://localhost:5173`.                           |
| `npm run build`     | Production build into `dist`.                                     |
| `npm run typecheck` | Type-check app, server, tests and tooling.                        |
| `npm run format`    | Prettier, then ESLint autofix.                                    |
| `npm test`          | Unit and API tests with Vitest.                                   |
| `npm run test:e2e`  | Browser tests with Playwright against an in-memory Storyblok API. |
| `npm run verify`    | Type-check, lint, format check, tests, build and browser tests.   |

Run `npx playwright install chromium` once before the first end-to-end run.
