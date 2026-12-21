# Security Specification — Gravity Protocol Shared Levels

## 1. Data Invariants
1. Every document in `/sharedLevels/{code}` has a 6-character document ID matching `^[A-HJ-NP-Z2-9]{6}$` that equals `data.code`.
2. Creating a shared level requires a verified authenticated Firebase user (`request.auth != null && request.auth.token.email_verified == true`), and `ownerUid` must equal `request.auth.uid`.
3. `ownerUid`, `code`, and `createdAt` are immutable after creation.
4. Timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
5. `plays` must start at `0` on creation and may only increment by `+1` on a dedicated play-count update action.
6. Only `visibility == 'public'` documents can be returned by `list` queries. Unlisted levels are accessible only via direct `get` with the exact 6-character code.
7. All strings, grid row lists, and entity lists are strictly size-bounded to prevent denial-of-wallet resource poisoning.
8. Updates and deletes by other users are forbidden (except the atomic `+1` play counter increment by verified users).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated `create` on `/sharedLevels/AB23CD` (missing auth).
2. Unverified email user `create` (`email_verified: false`).
3. Spoofed `ownerUid` (`ownerUid: "victim_uid"` while `auth.uid == "attacker"`).
4. Shadow/ghost field injection (`isFeatured: true` or `adminOverride: true`).
5. Malformed share code ID (`/sharedLevels/a;drop` or 1.5KB ID string).
6. Oversized level name (`name` length 500 > 42).
7. Out-of-bounds dimensions (`cols: 500`, `rows: 200`).
8. Unbounded entities list (`entities.size() == 250 > 200`).
9. Forged client timestamp (`createdAt: Timestamp(2000-01-01)` != `request.time`).
10. Initial play-count manipulation (`plays: 9999` on create).
11. `list` query attempting to read `visibility == 'unlisted'` documents.
12. Non-owner attempting to overwrite `tilesRows`, `name`, or `delete` a creator's level.
