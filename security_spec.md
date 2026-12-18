# EriTrail Firestore Security Specification

## 1. Data Invariants
1. A `SellerProfile` at `/sellers/{sellerId}` can only be read or written by the verified authenticated user whose `request.auth.uid == sellerId`.
2. Private account PII (`/sellers/{sellerId}/private/{docId}`) is strictly isolated and accessible only by `request.auth.uid == sellerId` with `email_verified == true`.
3. Every `TransactionRecord` at `/transactions/{txId}` must have `ownerId == request.auth.uid`, valid `ERI-YYYY-XXXX` reference, non-empty bounded `items` (`1..20`), positive `totalAmount`, and server-enforced `createdAt == request.time` / `updatedAt == request.time`.
4. Only the transaction owner (`ownerId == request.auth.uid`) can `get`, `list`, `create`, or `update` a `TransactionRecord`. Non-owners cannot read or query another seller's transactions.
5. `TransactionEvent` documents at `/transactions/{txId}/events/{eventId}` are append-only (`allow update, delete: if false`) and require the parent `/transactions/{txId}` to exist and belong to `request.auth.uid`.
6. `BuyerPortalLink` documents at `/buyerPortalLinks/{shareToken}` require an unguessable token ID (`24..64` chars), forbid `list` completely (`allow list: if false`), require the parent `txId` to exist and be owned by `request.auth.uid` on creation, and enforce terminal state locking once `purchaseAckStatus == 'acknowledged'` or `deliveryOutcome != 'pending'`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Create `/transactions/tx_evil` with `request.auth == null`.
2. **Unverified Email Write**: Create `/transactions/tx_unverified` with `request.auth.token.email_verified == false`.
3. **Identity Spoofing on Transaction Create**: Create `/transactions/tx_spoof` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
4. **Shadow Field Injection**: Create `/sellers/{uid}` with extra ghost field `isVerifiedAdmin: true`.
5. **Client Timestamp Forgery**: Create `/transactions/tx_time` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **Oversized ID Poisoning**: Create `/transactions/{200-char-id}` or `/transactions/bad$id`.
7. **Unbounded Array / Resource Exhaustion**: Create `/transactions/tx_big` with `items` array of length 25 or 10,000-char `sourceExcerpt`.
8. **Cross-Tenant PII Read (`get`)**: User B attempts `get(/transactions/tx_belonging_to_user_A)`.
9. **Blanket List Scraping**: User B attempts `list(/transactions)` without `where("ownerId", "==", userB.uid)`.
10. **Buyer Portal Link Enumeration**: Attacker attempts `list(/buyerPortalLinks)` to harvest share tokens.
11. **Terminal State Bypass on Buyer Ack**: Buyer attempts to overwrite `purchaseAckStatus` from `'acknowledged'` back to `'pending'` or alter `totalAmount` during acknowledgement.
12. **Terminal State Bypass on Delivery Outcome**: Buyer attempts to change `deliveryOutcome` after it has already been recorded (`existing().deliveryOutcome != 'pending'`), or attempts to tamper with `transactions/{txId}/events/{eventId}` via `update` or `delete`.
