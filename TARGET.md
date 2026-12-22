# Angi TARGET — frozen architecture (v127, 2026-12-22)

Zain's order: stop feature churn. One target, step by step, check
everything, build as if for our own use. **No new features until every
contract below passes on two real phones.**

## The target (what "working" means)
1. Books: today's 4 full books + library + verses + weather open fast,
   correct date, offline shell works, Refresh truly refreshes.
2. Chat: message arrives once, in order, ~1-2s, honest
   sending/sent/seen; seen only when truly viewed; close/reopen loses
   nothing (messages, seen, capsules, pinned, draft, draw board).
3. Draw/hand: board stays until explicit Clear/Undo tap.
4. Every panel/page: opens, closes (tap, Back, ✕), never traps,
   never stacks over the composer.
5. Sirin/Earth/GPS: Apple = sharing visibly, Orange = off and deleted;
   leaving Sirin hides/stops; stale dot never heartbeats as fresh.
6. Human Universe reachable by tap from chat menu.

## Step algorithm (every change, forever)
1. Name the contract it touches. 2. Reproduce the break in a harness.
3. Fix the root, smallest change. 4. Run ALL suites:
   `for f in *.test.js; do node $f; done` — contracts, chat-core,
   chat, seen, realtime, draw, persistence, attachment, photo.
5. Bump version in ONE place-set: footer, sw cache, every `?v=`
   (JS **and CSS** — v111 CSS under v126 JS was a real break).
6. Publish, verify live footer/sw/401/books/human/diag-version.
7. Zain + Angi phone verdict decides "working". Never claim before.

## Frozen decisions
- **DB2 is THE database** while `ANGI_DB2_URL` is set. Never auto-flip
  back to DB1 (split-brain + DB2 history vanish + cursor collision).
  DB1 old messages: deliberate merge-read + cutover only, owed.
- Realtime = long-poll delta (cursor + state sig incl. avatar_len,
  rev_max, capsule_max), 1.5s server step, 18s hold. Meta lane 40s.
  Draw poll 2s. Quota is a feature: lanes must stay cheap.
- Seen = monotonic cursor, viewport-only, never while a fullscreen
  page covers chat.
- Outbox FIFO + cid dedupe; terminal 400/401 parks that one item,
  others keep sending.
- SW: shell cached, daily.json network-first, js/css/assets
  stale-while-revalidate, update reload only on chat close / idle home.
- Panels: one open at a time (`openOnlyPanel`).

## Known unproven / owed
- Authenticated two-phone everything (needs Zain + Angi verdict).
- DB1 merge-read before any cutover. Attachments ≤2.8MB.
- Read Together leader fight, Earth CDN retry, PIN KDF hardening:
  audited, queued behind core verdict — not silently "done".
