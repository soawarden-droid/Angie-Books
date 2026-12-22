# Angi Chat Core — careful rebuild (Zain order 2026-12-21 22:34)

Features are secondary. Core first: a message must arrive once, in order,
with an honest state — sending, sent, seen, or failed. Photo whole.
Composer fully visible. Smooth like Telegram/Instagram/Signal in
procedure (never copied code/assets).

## Research (public, 2026-12-21)
- Telegram MTProto: client `random_id` matches an outgoing message to its
  result and the server deduplicates by it; `pts/seq` apply updates in
  precise order, never twice. https://core.telegram.org/api/updates
  A message is sent once the server assigns an ID; `updateMessageID`
  re-associates random_id after a lost response.
  https://core.telegram.org/api/optimisation
- Signal: one check = server has it; two = recipient device downloaded;
  attachments upload separately, message carries a pointer.
  https://signal.miraheze.org/wiki/Message_delivery
- WhatsApp-style state machine: pending(clock) → sent(1 tick) →
  delivered(2) → read(2 blue); status only moves forward; client_msg_id
  makes resend safe; reconnect = range scan after last acked ID, batched,
  never one burst; jittered backoff on retry.
  https://systemdesignsim.com/system-design/whatsapp
- Offline-first outbox: persisted queue rows {client UUID, payload,
  attempts, nextAttemptAt}; drain FIFO per conversation; POST with UUID
  as idempotency key; ack stores server ID and deletes row; exponential
  backoff + jitter; 4xx = failed/tap-retry, network/5xx = retry.
  https://www.knowstack.dev/tracks/react-native-masterclass/design-an-offline-first-chat
- Duplicates: phone names each message before first send, ID unchanged
  on every resend; server unique key (sender, client ID); repeat returns
  the original ACK/row. https://im.liko.page/en/duplicates/

## Audit of v122 — why "didn't arrive, then bursting"
1. No client message ID. `postChat` blind-retried once after 900ms; if
   attempt 1 reached the DB but its response was lost, attempt 2 inserted
   a SECOND copy. Tap-retry and outbox added more copies of the same word.
2. Outbox flush (30s timer) looped the whole queue with no pacing and
   continued past failures — queued words landed all at once (burst),
   possibly out of order; a failed head did not stop later messages.
3. Poll fixed 6s (30s degraded, 15s low-data), each poll = core + state
   + deleted + meta(60 rows) + capsules queries. Heavy polls burned the
   Neon quota (the 2026-12-21 outage) and still felt slow.
4. Server `sql()` retries internally (2 attempts, 6s timeout) under a
   client that also retries — stacked retries, long silent "sending…".
5. Photo payload is one big base64 in the message body; list strips it
   to a placeholder, so older photos show a tap button, not a picture.
   No thumbnail. Voice/photo bypassed the outbox entirely.
6. Ordering itself was sound: server BIGSERIAL id, client sorts/inserts
   by id, cursor `after=chatLast`. Seen = last_seen monotonic (GREATEST).
   Composer v122 auto-grow textarea is sound; draft was not persisted.

## Stage B plan (v123, core only)
- Client UUID (`cid`) created before first send, stored in payload and
  outbox row, unchanged on every retry. Server: `client_id` column +
  unique partial index (sender, client_id); insert ON CONFLICT DO
  NOTHING, repeat returns the original row. Exactly-once effect.
- One FIFO send queue for text/photo/voice/handwriting: single-flight,
  head-of-line stop on failure (order preserved), 350ms pacing between
  successes (no burst), exponential backoff + jitter per item
  (2s→4s→8s…cap 60s), tap failed bubble = retry now, same cid.
- Optimistic bubble states: 🕐 sending → ✓ sent (server ID) → ✓✓ seen
  (other phone last_seen) → ⚠ failed. State only moves forward.
- Poll: cursor incremental only; light poll (core+state) normally,
  meta/deleted/capsules every 6th poll; adaptive interval 2.5s for 45s
  after activity, 5s idle, backoff+jitter on failure, 15s degraded.
  Fewer queries = less Neon burn = fewer quota deaths.
- Photo: small thumbnail (`th`, ~360px) travels in placeholder so the
  bubble always shows the picture; full image lazy via ?one= on tap.
- Composer: draft persisted per identity, restored on open.
- Preserve: PIN, identity lock, all features, DB1 untouched (merge-read
  still owed before quota reset; cid column is additive on both DBs).

## Proof tests (chat-core.test.js + photo-harness)
Offline queue FIFO order; retry same cid = one server row; out-of-order
arrival inserted by server id; two-client seen monotonic; backoff grows
and jitters within bounds; photo portrait/landscape geometry; long Dari
composer guards; placeholder keeps cid/w/h/th, drops full payload.
Honest limit: no secret code, their messages never read; authenticated
two-phone send is Zain + Angi's test, not claimed here.

## v124 seen receipts + attachments (Zain 2026-12-22 21:42)
Research: Telegram readHistory max_id cursor (core.telegram.org/method/messages.readHistory);
WhatsApp blue ticks = opened+shown (faq.whatsapp.com read receipts).
ROOT seen-disappears-on-rejoin: bubbles rebuilt with ✓ while updateTicks
early-returned on unchanged seen value; empty/degraded poll regressed
ticks; failed seen POST never retried; seen marked for below-fold msgs.
Fix: monotonic persisted otherSeenUpTo merged never replaced, first-paint
ticks, viewport-only marking, retry+60s heartbeat heal, server seen_at
+ last_active + ACK return. Proof seen-harness.test.js.
Attachments 📎: audio/video/file inline player/download, FIFO cid queue,
lazy placeholder (metadata only in poll). HONEST LIMIT 2.8MB per file
(base64 DB row + Vercel cap); no browser transcoding — long music/video
must be shortened first. Proof attachment-harness.test.js.

## v126 realtime delta long-poll (Zain 2026-12-22 21:51)
'She messages, I cannot see, suddenly 3-4 burst. Check WebSockets/live,
Telegram/Instagram algorithm step by step. Free/cheap is no excuse.'
Research: Vercel functions cap duration (maxDuration 30s here) and pin
connections to an instance; Supabase Realtime free 200 conn/2M msgs but
pauses after 7d idle + new account; Pusher Sandbox 100 conn/200k/day +
new account/keys; Ably free 500 MAU + new account; Cloudflare Durable
Objects free 100k req/day + new account/deploy. All true-WebSocket
roads need a NEW account Zain must create. Chosen: no-new-account
long-poll delta on existing Vercel+Neon (Telegram pts/cursor procedure).
ROOT burst: schedule-after-finish 2.5/5s poll; one slow poll (25s
client timeout, meta-60 every 6th, stacked DB retries, DB1 quota probe)
blocked all later polls via pollBusy; messages piled server-side and
rendered as one burst. Hidden-tab timer throttling added silent gaps.
Algorithm: client cursor (last server id) + stateSig (seen/typing/
status/mood/hug/bio/pin/delete-count; heartbeat excluded). Server
?wait=1 holds 18s, one combined query (delta messages placeholder-
stripped + state + deleted count) every 800ms, answers instantly on
new message or sig change, heartbeat at hold end, degraded fail-fast.
Client reconnects ~120ms, bounded 24s wait timeout, focus/visibility/
online/pageshow queue instant catch-up, failure backoff 1s->15s cap,
degraded 5s, hidden 20s badge check (8s visible, unread accumulates).
Meta lane (edit/react/delete/capsule/avatar) separate 40s, never blocks
delivery; delete-count change wakes meta sooner. Catch-up batch renders
in id order staggered 55ms. Typing throttle 2.5s vs 6s expiry.
Proof realtime-harness.test.js: sig parity, mergeDelta dedupe/order,
two-client wake latency measured, typing/seen wake, heartbeat,
quota fail-fast, reopen delta, PGlite real deltaQuery SQL.
Honest limit: expected delivery ~0.4-1.2s while chat open+visible
(800ms server step + query), not true WebSocket instant; closed app =
badge/notification only while Angi open in background, no push server.
If Zain wants true socket later: one free Ably/Pusher/Cloudflare
account creation is the exact tap needed; delta cursor stays as the
catch-up truth underneath any socket.
