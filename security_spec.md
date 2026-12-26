# Kamal Doodh Bhandar V2.0 — Firestore Security Specification

## 1. Security Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false`).
2. **Authentication & Email Verification**: All mutations require a signed-in Firebase user (`request.auth != null`). Admin privileges additionally require `request.auth.token.email_verified == true`.
3. **RBAC (No Public Admin Registration)**:
   - Public self-registration creates only `users/{uid}` with `role == 'customer'`.
   - Admin authority is granted exclusively by bootstrap owner (`wonderworldadmin@gmail.com` with verified email) or an existing active record in `admins/{uid}`.
   - Users cannot write to `admins/{uid}` or change their own `role` field.
4. **Optional Admin PIN Separation**:
   - The optional 4-digit Admin PIN hash (`settings/security`) is admin-only read/write and serves strictly as an additional convenience lock *after* verified Firebase Admin authentication — never as primary security.
5. **PII Isolation & Order Privacy**:
   - Customers may only read and create their own `users/{uid}`, `addresses`, `favorites`, `customers/{uid}`, `orders` (`userId == request.auth.uid`), `payments` (`userId == request.auth.uid`), and `deletionRequests`.
   - Guests cannot query or write customer PII or cloud orders; guest ordering uses direct WhatsApp (`wa.me/918273591522`).
6. **Duplicate Order & Tampering Prevention**:
   - Orders use deterministic client-generated idempotency document IDs (`ord-<idempotencyKey>`), preventing duplicate `create` writes from double-clicks or retries.
   - New orders are strictly pinned to `status == 'new'` and `paymentStatus == 'pending'`.
   - Monetary fields (`subtotal`, `discountAmount`, `deliveryCharge`, `total`) are range-validated (`0 <= x <= 500000`).
   - Orders and payments cannot be deleted (`allow delete: if false`).
7. **Immutable Audit Trail**:
   - `activityLogs` allows append-only `create` by verified admins (`actorUid == request.auth.uid && createdAt == request.time`), with `update` and `delete` permanently denied.
8. **Safe Media & Bounded Lists**:
   - Firestore product documents disallow `data:` base64 image blobs and enforce `https://`, `http://`, or local `/src/assets/` paths.
   - Every list endpoint enforces `request.query.limit != null && request.query.limit <= 100`.
   - Embedded arrays (`variants <= 10`, `items <= 30`, `statusHistory <= 20`, `areas <= 25`, `coupons <= 15`) are strictly bounded.

## 2. Adversarial "Dirty Dozen" Scenarios Covered
1. Unauthenticated read of `/orders`, `/customers`, `/users`, `/payments`, `/activityLogs`, `/settings/security` → **DENIED**.
2. Customer A attempting `get`/`update` on Customer B's order or saved address → **DENIED**.
3. Authenticated customer attempting `create` on `/admins/{ownUid}` to self-escalate → **DENIED**.
4. Authenticated customer attempting `update` on `/users/{ownUid}` to flip `role` to `'admin'` → **DENIED**.
5. Authenticated customer submitting order with `status: 'delivered'` or `paymentStatus: 'verified'` → **DENIED**.
6. Double-click replay submitting the same `orderId` (idempotency key) → **DENIED** on second `create`.
7. Order with negative total, `total > 500000`, `items.size() == 0`, or `items.size() > 30` → **DENIED**.
8. Admin or customer attempting to `delete` an order, payment, or activity log → **DENIED**.
9. Product write containing `photoUrl: "javascript:alert(1)"` or `"data:image/png;base64,..."` → **DENIED**.
10. Unbounded collection query (`getDocs(collection(db, 'orders'))` without `limit(<=100)`) → **DENIED**.
11. Spoofed `createdAt` or `updatedAt` timestamp not equal to `request.time` → **DENIED**.
12. Injection of extra unexpected fields (e.g., `isAdmin: true`, `creditBalance: 9999`) → **DENIED** by `hasOnly`.
