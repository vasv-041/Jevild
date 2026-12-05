# Jevild Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document in `users`, `scans`, `opportunities`, `applications`, and `notifications` belongs strictly to a single verified user (`request.auth.uid == uid` or `resource.data.userId == request.auth.uid`). No user may `get`, `list`, `create`, `update`, or `delete` another user's records.
2. **Email Verification Gate**: All authenticated read/write operations mandate `request.auth != null && request.auth.token.email_verified == true`.
3. **Referential Integrity on Applications**: An `applications/{applicationId}` record cannot be created unless the referenced `opportunityId` exists in `/opportunities/{opportunityId}` and is owned by `request.auth.uid`.
4. **Immutable Audit History (`scans`)**: Scan reports cannot be edited after creation (`allow update: if false`), preventing client-side tampering with risk classifications or findings.
5. **Terminal Outcome Locking (`applications`)**: Once an application reaches a terminal outcome (`selected` or `rejected`), its status cannot be changed unless updated explicitly? Wait: users may correct a mistake or delete/re-track, OR let's lock terminal status transitions (`selected`, `rejected`) from arbitrary silent rewrites while allowing `notes` edits! Let's enforce: once `status` is `'selected'` or `'rejected'`, `status` cannot change, only `notes` and `updatedAt` can be updated.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update.
7. **ID & Payload Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars). Every string and array enforces explicit max size bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Cross-User Profile Read (`users/{otherUid}`)**: Authenticated user A tries to `get` `/users/userB`.
2. **Profile List Scraping (`users`)**: Authenticated user tries `list` on `/users` collection.
3. **Shadow Field Injection on Profile**: Create/update `/users/{uid}` with an unexpected ghost key `isAdmin: true`.
4. **Unverified Email Write**: Auth token with `email_verified: false` tries to create `/scans/{scanId}`.
5. **Identity Spoofing on Scan**: User A tries to create `/scans/scan1` with `userId: "userB"`.
6. **Scan Risk Tampering**: User A tries to `update` `/scans/scan1` to change `riskLevel` from `"high"` to `"low"`.
7. **Blanket List Query on Scans**: User A executes `list` on `/scans` without `where("userId", "==", uid)` (rule checks `resource.data.userId == request.auth.uid`).
8. **ID Poisoning**: User A tries to create `/opportunities/<1500-char-junk-id>` or invalid characters (`../hack`).
9. **Orphaned Application Creation**: User A tries to create `/applications/app1` referencing a non-existent `opportunityId: "fake_opp_id"` or an `opportunityId` owned by User B.
10. **Terminal State Bypass on Application**: User A tries to update `/applications/app1` from `status: "rejected"` to `status: "selected"`.
11. **Timestamp Forgery**: User A creates `/opportunities/opp1` with a backdated `createdAt` instead of `serverTimestamp()`.
12. **Array / String Exhaustion**: User A sends a 20,000-char `submittedContent` string or 50 items in `skills` array.
