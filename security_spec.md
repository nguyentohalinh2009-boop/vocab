# VOCABY Security Specification (Phase 0)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to the authenticated user whose `request.auth.uid == userId` and whose email is verified (`request.auth.token.email_verified == true`).
2. `uid` / `userId` and `createdAt` are immutable after document creation; `createdAt` and `updatedAt` must match `request.time`.
3. All document path IDs (`userId`, `wordId`, `deckId`, `dateKey`, `quizId`) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, length <= 128).
4. Every string field has strict `.size()` upper bounds, enums are allowlisted, numeric ranges are bounded, and array fields (`synonyms`, `antonyms`, `collocations`, `wordFamily`) are bounded (`<= 10` elements) and type-checked.
5. No blanket `allow list` or `allow read` rules exist; `list` queries on subcollections enforce both path ownership (`isOwner(userId)`) and `resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/userA`**: `{ auth: null, op: "get", path: "/users/userA" }`
2. **Cross-user profile read**: `{ auth: { uid: "userB", email_verified: true }, op: "get", path: "/users/userA" }`
3. **Unverified email write**: `{ auth: { uid: "userA", email_verified: false }, op: "create", path: "/users/userA", data: { uid: "userA", ... } }`
4. **UID spoofing in UserProfile**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA", data: { uid: "userB", ... } }`
5. **Shadow/Ghost field injection on create**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA", data: { ..., isAdmin: true } }`
6. **Client-forged timestamp on create**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA/customDecks/deck1", data: { ..., createdAt: "2020-01-01T00:00:00Z" } }`
7. **Immutable `createdAt` tampering on update**: `{ auth: { uid: "userA", email_verified: true }, op: "update", path: "/users/userA/customDecks/deck1", data: { name: "New", createdAt: request.time, updatedAt: request.time } }`
8. **Path ID poisoning (> 128 chars or invalid chars)**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA/customWords/bad$id", data: { ... } }`
9. **Oversized string DoW attack (`meaningVi` > 300 chars)**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA/customWords/w1", data: { ..., meaningVi: "x".repeat(500) } }`
10. **Invalid CEFR enum injection**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA/vocabProgress/w1", data: { ..., cefr: "Z9" } }`
11. **Unbounded array injection (`synonyms.size() > 10`)**: `{ auth: { uid: "userA", email_verified: true }, op: "create", path: "/users/userA/customWords/w1", data: { ..., synonyms: ["1","2","3","4","5","6","7","8","9","10","11"] } }`
12. **Blanket `/users` list scraping**: `{ auth: { uid: "userA", email_verified: true }, op: "list", path: "/users" }`
