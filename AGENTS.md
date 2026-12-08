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

- Main UI lives in src/components/mesa/experience.tsx; routes stay thin and share the root shell. Why: the complete archive adds separate character and campaign pages.
- Guest sessions use random server-issued tokens in secure HttpOnly cookies and a hash-verified Cloud RPC; signed-in accounts take precedence. Why: preserve private data isolation for both play modes.
- Keep Cloud-generated integrations and environment bindings; never copy them from source archives. Why: imported credentials belong to another deployment.
- Installable app = manifest-only (public/manifest.webmanifest + icons), no service worker. Why: no offline requested; avoids stale preview caches.
- AI features call @lovable.dev/ai-gateway only from *.server.ts helpers. Why: keeps prompts and credentials server-side.
- Master-only text (scene, per-character notes) is written and filtered inside Cloud RPCs (set_scene, set_master_note, room_state); the client never reads master_notes directly. Why: players must only receive notes the master chose to share.
- Items are created, given and removed only through Cloud RPCs (add_item, give_item, delete_item) and read through room_state, which shows a player only their own. Why: only the master hands out items, for accounts and guests alike.
- Character attributes are rolled only inside the roll_attribute Cloud RPC (once per attribute); src/lib/attributes.ts mirrors the class discounts for display. Why: players must not be able to reroll or pick their own values.
