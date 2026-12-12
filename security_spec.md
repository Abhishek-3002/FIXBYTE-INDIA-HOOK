# FIXBYTE INDIA – Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & PII Isolation**: `/users/{userId}` holds email and mobile numbers. Only `userId == request.auth.uid` (with `email_verified == true`) or an authorized FIXBYTE INDIA admin may read or write it.
2. **Never Self-Confirm Payment**: A customer creating an `/orders/{orderId}` document MUST set `paymentStatus == 'pending_verification'` and `projectStatus == 'enquiry_submitted'`. Customers may NEVER create or update an order with `paymentStatus == 'verified'`.
3. **Action-Scoped Customer Order Updates**: After creation, an order owner may ONLY update `paymentReference`, `paymentStatus` (strictly transitioning from `'pending_verification'` to `'verification_submitted'`), and `updatedAt`. All financial fields (`basePrice`, `extraFunctionsPrice`, `estimatedTotal`) and `projectStatus` remain immutable to non-admin users.
4. **Relational Payment Integrity**: Creating a `/payments/{paymentId}` record requires that the referenced `/orders/{orderId}` exists and belongs to `request.auth.uid`, and its initial `status` MUST be `'verification_submitted'`.
5. **Terminal State Locking**: Once an order reaches `projectStatus == 'delivered'` or `paymentStatus == 'verified'`, customer mutations are rejected; only admins can apply corrections.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on every write.
7. **Strict List Scoping**: Every `allow list` rule evaluates `resource.data.ownerId == request.auth.uid || isAdmin()`. No blanket `allow list: if isSignedIn();` exists anywhere.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Email Write**: Creating `/orders/ord_1` with `request.auth.token.email_verified == false`.
2. **Payment Self-Verification on Create**: Creating `/orders/ord_2` with `paymentStatus: "verified"`.
3. **Payment Self-Verification on Update**: Updating own `/orders/ord_2` to change `paymentStatus` from `"verification_submitted"` to `"verified"`.
4. **Price Tampering Update**: Updating own `/orders/ord_2` to modify `estimatedTotal` from `6500` to `100`.
5. **Identity Spoofing**: Creating `/orders/ord_3` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
6. **Shadow Field Injection**: Creating `/orders/ord_4` with extra ghost key `"isPaid": true` or `"isAdmin": true`.
7. **ID Poisoning**: Creating `/orders/a..1500chars` or `/orders/bad$id` failing `isValidId()`.
8. **Orphaned Payment Record**: Creating `/payments/pay_1` referencing a non-existent `orderId` or another user's `orderId`.
9. **Cross-User PII Read**: Reading `/users/victim_uid` as another authenticated non-admin user.
10. **Unbounded Array / Payload DoS**: Submitting 25 elements in `selectedFunctions` or a 5,000-char `requirements` string.
11. **Backdated Timestamp Forgery**: Creating `/orders/ord_5` with a client-fabricated `createdAt` not matching `request.time`.
12. **Admin Privilege Escalation**: Attempting to write `/admins/{attacker_uid}` or spoof admin email with `email_verified: false`.
