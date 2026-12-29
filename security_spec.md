# Security Specification — Crumb & Ledger

## 1. Data Invariants
1. **Strict Owner Isolation**: Every bakery settings document (`/bakeries/{ownerId}`) and subcollection document (`/transactions/{transactionId}`, `/ingredients/{ingredientId}`) can only be read, listed, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == ownerId`.
2. **Master Gate Sync**: Subcollection writes (`create`, `update`, `delete`) require the parent `/bakeries/{ownerId}` document to exist with `ownerId == request.auth.uid`.
3. **Zero PII Storage**: No `email`, `phone`, or `address` fields are stored in Firestore documents.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
5. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), strict types, enum membership, positive monetary amounts, and string size caps matching `firebase-blueprint.json`.
6. **Path Variable Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate document IDs match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read**: User B attempts `get` on `/bakeries/{userA}/transactions/tx1`. Expected: `PERMISSION_DENIED`.
2. **Cross-Tenant List Scraping**: User B attempts `list` on `/bakeries/{userA}/transactions`. Expected: `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A writes a transaction with `ownerId: userB`. Expected: `PERMISSION_DENIED`.
4. **Unverified Email Write**: User A with `email_verified: false` writes to `/bakeries/{userA}`. Expected: `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A creates a transaction containing an unexpected key `isAdmin: true`. Expected: `PERMISSION_DENIED`.
6. **Negative Sale Amount**: User A creates an income transaction with `amount: -50`. Expected: `PERMISSION_DENIED`.
7. **Category Type Mismatch**: User A creates a transaction with `type: 'income'` and `category: 'ingredients'`. Expected: `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: User A creates a transaction with `createdAt: Timestamp(2020-01-01)`. Expected: `PERMISSION_DENIED`.
9. **Immutable Owner Tampering**: User A updates a transaction changing `ownerId`. Expected: `PERMISSION_DENIED`.
10. **ID Poisoning**: User A writes a transaction at ID `"a".repeat(200)` or containing invalid characters. Expected: `PERMISSION_DENIED`.
11. **Oversized Note Exhaustion**: User A creates a transaction with `notes` length 5000 (> 300 max). Expected: `PERMISSION_DENIED`.
12. **Orphan Subcollection Write**: User A creates a transaction under `/bakeries/{userA}/transactions/tx1` before `/bakeries/{userA}` exists. Expected: `PERMISSION_DENIED`.
