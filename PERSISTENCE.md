# Angi persistence algorithm (v125, 2026-12-22)

Zain's rule: **undo/clear/delete only when they tap undo/clear/delete.
Close the tab, close the app, come back — everything must still be there.**

## The algorithm (every feature)

1. **Name it before sending.** Every client-created thing gets a client ID
   (cid/gid) before the first send attempt. Retries reuse the same ID.
2. **Server dedupes.** Unique index on (sender, cid); a retry after a
   timeout-after-insert returns the original row, never a duplicate.
3. **Outbox, not hope.** Unsent work sits in a persistent queue
   (localStorage) and is removed only on server ACK — never dropped after
   N tries. It drains on open, on `online`, and on a timer.
4. **Cache paints first, snapshot heals.** On open, the local cache paints
   instantly; then a full server snapshot merges (dedupe by row ID) before
   incremental polling. A poisoned cursor can never hide data.
5. **Monotonic cursors.** Seen/read cursors only move forward (GREATEST on
   server, max-merge on client, persisted per identity).
6. **Explicit delete only.** Clear/undo/delete happen only from their tap,
   with confirm where both phones lose something. Close/reopen/reload/
   service-worker update must never clear anything.
7. **Ephemeral is labelled ephemeral.** Presence, typing, sky shines, read
   position and GPS dots expire by design (privacy/liveness) — everything
   else is durable.

## Audit table

| Feature | Source of truth | Save | Reopen load | Clear/delete | Race/cursor guard |
|---|---|---|---|---|---|
| Chat messages | Server `angi_chat` | FIFO outbox, cid dedupe (v123) | Latest 50 + poll cursor; degraded retry | Unsend/deleteMany/clearMine explicit, tombstones | cid unique index; pacing, no burst |
| Seen ✓✓ | Server `angi_chat_state.last_seen` | Monotonic POST, ACK returned | localStorage cache + server merge, never regress (v124) | Never cleared | GREATEST; viewport-only marking |
| Draw Together | Server `angi_draw` + phone cache | Persistent outbox per chunk cid (v125) | Cache paint + full post-clear snapshot, then 700ms poll | Clear/Undo taps only; clear deletes pre-clear rows server-side | Chunk cid unique index; row-ID merge dedupe; stale-clear guard |
| Handwriting | Phone `angi-hand-v1` until sent, then chat photo | Saved on every stroke end (v125) | Loaded on open | Clear tap or successful send only | Reload-safe unsent note |
| Dream journal | Server `angi_journal` | POST, input kept on failure | Full load on open + 9s poll | Own entry, confirm tap | Optimistic insert deduped by id (v125) |
| Gratitude jar | Server `angi_journal` (grat) | POST, input kept on failure | Full load on open + 9s poll | Own note, confirm tap | Same dedupe (v125) |
| Together Sky | Server `angi_sky` (ephemeral shines) | POST retry ×3 (v125) | Cursor poll; shines <3 min shown | Auto-expire 2 days (by design) | Seen-set dedupe |
| Read Together | Server `angi_read` (ephemeral presence) | Heartbeat 4s while on | Tap to join; other row age <15s | Explicit off tap; server row expires 2 min | Leader/follow state machine |
| Mood aura | Server `__mood__` + localStorage | POST, retry toast | Server truth, 10s local-tap guard | Set None explicitly | Just-tapped change never fought |
| Time capsule | Server `angi_capsule` | POST with cid dedupe (v125), text kept on failure | Full list on chat open; sealed text never sent early | No delete (sealed means sealed) | cid unique index |
| Gallery | Derived from chat photos | — | Wider fetch (200, thumbnails), tap loads full (v125) | Follows message delete | Placeholder thumb → revealMedia |
| Pinned | Server `__pin__` | POST, retry toast (v125) | Fetches pinned message if outside loaded window (v125) | Re-pin replaces | — |
| Sirin GPS dots | Server `angi_gps` encrypted latest-only | 🍎 Apple tap; heartbeat while open | Wish persisted; resume only if permission already granted | 🍊 Orange tap deletes server dot; background/lock deletes; 5-min expiry (privacy by design) | E2E ciphertext only, no history |
| Profile/bio/avatar | Server state + localStorage | POST, retry toast | Server merge + local fallback | Bio clear explicit | — |
| Wallpaper/prefs/font/status | localStorage per identity (own phone by design) | On change | On chat open | Reset wallpaper explicit | Status re-posted by heartbeat |
| Draft/composer | localStorage per identity | On typing | Restored on chat open | Cleared on send | — |

## Known honest limits

- DB1 (old Neon) quota-suspended; DB2 serves chat/draw/etc. Old messages
  intact in DB1; merge-read still owed before DB1 quota resets, otherwise
  DB2-era rows could hide when routing flips back. Draw board likewise
  lives in DB2 now; the phone cache + snapshot keep it visible meanwhile.
- Attachments ≤2.8 MB (base64 in DB row). Big queued file may not survive
  reload before send (localStorage quota); memory queue sends while open.
- Gallery window is the newest 200 messages; older photos still open from
  their message bubble.
