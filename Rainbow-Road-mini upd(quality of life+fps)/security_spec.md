# Security Specification — Rainbow Road 3D Cloud Save

## 1. Data Invariants
1. A `/playerSaves/{userId}` document can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. `uid` and `createdAt` are immutable after document creation.
3. `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
4. `unlockedSkins` is bounded to `[1, 10]` elements and may only contain known skin IDs (`prism`, `solar`, `chronos`, `magnetar`, `omega`).
5. `completedChallenges` is bounded to `[0, 10]` elements and may only contain known challenge IDs (`sprint_gold`, `no_shield_cyan`, `crimson_storm`, `blind_emerald`, `omega_extreme`).
6. `unlockedLevel` is strictly an integer between `1` and `5`, and `bestInfiniteDistance` is an integer between `0` and `1000000`.
7. Collection listing (`allow list`) on `/playerSaves` is completely disabled to prevent scraping.
8. Ghost/shadow fields outside the `PlayerSave` blueprint schema are rejected on both `create` and `update`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` attempting `get` or `set` on `/playerSaves/user1`.
2. **Unverified email write**: `request.auth.token.email_verified == false` attempting `create`.
3. **Cross-user access (IDOR)**: `uid: "attacker"` reading or writing `/playerSaves/victim`.
4. **UID spoofing in body**: `uid: "victim"` inside document payload while writing `/playerSaves/attacker`.
5. **Shadow / Ghost field injection**: Adding `isAdmin: true` or `vip: true` to `/playerSaves/{uid}`.
6. **Path ID poisoning**: Writing to a doc ID exceeding 128 chars or containing illegal characters (`user$123`).
7. **Timestamp forgery on create**: Supplying client-side `createdAt` != `request.time`.
8. **Immutable field mutation**: Modifying `createdAt` or `uid` during an `update`.
9. **Skin/Challenge array overflow / poisoning**: Setting `unlockedSkins` to 15 items or unknown skin `"hacked_skin"`, or injecting unknown challenge IDs.
10. **Level/Distance out-of-bounds**: Setting `unlockedLevel: 99`, `bestInfiniteDistance: -10`, or `"5"`.
11. **Oversized string DoW**: Setting `displayName` to a 500-character string.
12. **Collection list scraping**: Attempting `list` on `/playerSaves`.
