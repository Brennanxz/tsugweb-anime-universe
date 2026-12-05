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

## Project rules (TsuGWeb)
- Posts are inserted only by the `createPost` server function (service role) after the otaku-only filter in `src/lib/otaku-filter.server.ts`; there is no client INSERT policy on `posts`. Why: the filter cannot be bypassed.
- Profile editing: only `user_id = auth.uid()` rows, and only display/handle/avatar/banner/bio/tags columns are granted; verification fields change only via admin server functions. Why: strict own-profile editing.
- Admin accounts are claimed on signup through `public.admin_claims` (email → seeded profile handle). Why: seeded profiles exist before their auth users.
- Media bucket `media` is private (workspace blocks public buckets); uploads go to `<uid>/...` and posts store a 10-year signed URL.
- Legal acceptance: email sign-up sends `accepted_legal` metadata, which the signup trigger stores as `profiles.accepted_legal_at`; accounts without it (Google) are blocked by `LegalGate` until they call the `accept_legal()` RPC. Why: Google sign-up cannot carry app metadata.
- TsuG verify requests live in `verify_requests`; approvals and badge changes go through admin server functions in `src/lib/posts.functions.ts`. Badge categories are listed in `src/lib/badges.ts`.
- Brand and seed images are plain files in `public/` referenced by root paths (e.g. `/tsug-logo.png`), not Lovable asset URLs. Why: the app must also run off Lovable hosting (Vercel).
- The Google button only shows on Lovable hosts (`isOAuthAvailable` in `src/lib/assets.ts`). Why: managed `/~oauth` routes 404 elsewhere.
- Vercel deploys the full TanStack Start app through Nitro's `vercel` preset and Build Output API, never a static `dist` SPA. Why: authenticated posting, moderation and admin actions require same-origin server functions.
- Settings uses a public `/ajustes` hub linking to the existing protected saved-items and profile-editing routes; keep `/guardados` working. Why: reorganize navigation without changing authentication or existing URLs.
- Bot TsuGWeb is a login-less profile (`@bottsugweb`); its drafts reach Brennanxz via `sendBotDraft` (service role, Brennan-only) into the `bot_brennan_room()` private chat. Why: the bot can never authenticate, so it cannot touch TsuG verify.
