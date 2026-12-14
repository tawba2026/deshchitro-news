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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
# Project rules
- News articles live in the `articles` table; public reads go through the browser Supabase client via query options in src/lib/news.ts. Why: one shared cache for all pages.
- Admin writes happen from the browser and are enforced by RLS with `has_role(..., 'admin')`; the first signed-up user becomes admin via a trigger. Why: no server-side admin code needed.
- Homepage lead = newest article with show_on_top (pickLead in src/lib/news.ts); is_lead column is legacy and unused. Why: posts go to the top automatically.
- Site chrome (header, nav, ticker, footer) is rendered in __root.tsx. Why: shared on every page.
- Header suggestions and the search page share searchArticlesQuery/newsSearchFilters; search all stored articles with cancellable, paginated queries and category aliases. Why: consistent results without the homepage list limit.
- YouTube news on home and article pages uses NewsVideoPlayer and the lazy IFrame API helper in src/lib/youtube-player.ts; controls sit outside the embed and completion returns to the poster. Why: one playback lifecycle without obscuring YouTube branding.
