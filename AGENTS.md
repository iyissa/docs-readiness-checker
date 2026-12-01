<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Docs Readiness Checker: architecture rules

- The checker runs only in the browser: no server functions, API routes, AI calls, database, or browser storage. Why: results must be reproducible and nothing may be stored.
- `src/checker/readers/markdown.ts` is the only file that imports the Markdown parser (mdast-util-from-markdown plus frontmatter, GFM and MDX extensions). Why: other formats get their own reader without touching rules.
- Never edit or strip source text before parsing; take lines from parser positions. Why: line numbers must match the original file, front matter included.
- Rules read only the outline types in `src/checker/outline.ts`, one rule per module in `src/checker/rules/`, registered in `rules/index.ts`. Why: each rule must be switchable and format-independent.
- Inline code and code block contents never enter the outline. Why: no rule may read them.
- Output must be deterministic: fixed rule order, findings sorted by line then rule, no dates or random values in the JSON export.
- `test-pages/` holds the user's acceptance pages; `src/test/test-pages.test.ts` asserts their exact findings. Run `bunx vitest run` after any rule or reader change.
