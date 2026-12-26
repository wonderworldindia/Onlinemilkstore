# Security Summary

This review covers the Kamal Doodh Bhandar V2.0 Cloud ERP upgrade, including Firebase Authentication, role-based access control, Firestore security rules, order validation, image URL handling, and CSV exports.

### Issues Resolved

- **Customer Counter Tampering on Profile Creation** (`firestore.rules`, lines 474–484): Tightened the `customers/{customerId}` create rule so self-registering customers must initialize `totalOrders == 0`, `totalSpent == 0`, and `deletionRequested == false`. Previously, any signed-in user could create their own customer record with inflated historical totals.
- **Order Discount & Total Manipulation** (`firestore.rules`, lines 189–194): Added numeric bounds requiring `discountAmount <= subtotal` and `total <= subtotal + deliveryCharge` inside `isValidOrderDoc`. Orders also enforce `status == 'new'`, `paymentStatus == 'pending'`, and server-controlled `request.time` timestamps on creation (lines 443–449).
- **Unsafe Image URL Blocking** (`firestore.rules`, lines 52–60; `src/utils/erp.ts`, lines 139–150): Restricted product image URLs to `https://`, `http://`, or bundled local asset paths under `/src/assets/` (and static image extensions), rejecting `javascript:`, `data:`, and `vbscript:` URIs.
- **Spreadsheet Formula Injection in CSV Exports** (`src/utils/erp.ts`, lines 268–272): Prefixed exported cell values beginning with `=`, `+`, `-`, `@`, tab, or carriage return with a single quote (`'`) and doubled embedded quotes before wrapping in CSV quotes.

### Safeguards Verified

- **Default-Deny & Strict Role Checks** (`firestore.rules`, lines 7–9, 20–30, 385–395): Unmatched paths deny all reads and writes. Admin access requires a verified email matching the bootstrap owner (`wonderworldadmin@gmail.com`) or an active `admins/{uid}` document. Public admin registration and self-escalation are blocked.
- **User Data & PII Isolation** (`firestore.rules`, lines 334–382, 437–468, 471–501, 514–531, 543–560): Orders, customer CRM records, saved addresses, favorites, payments, and deletion requests are readable only by the owning authenticated user or an active admin. All list queries enforce `limit <= 100` (`isBoundedList`, lines 36–38).
- **Immutable Audit Logs & Payment Constraints** (`firestore.rules`, lines 288, 534–540): `activityLogs` are append-only (`allow update, delete: if false`) with `actorUid == request.auth.uid` and `createdAt == request.time`. `onlinePaymentsEnabled` is locked to `false` in Firestore rules because checkout supports Cash on Delivery and manual UPI records only.
- **No Hardcoded Secrets & Convenience PIN Design**: Only public Firebase client configuration is bundled via `firebase-applet-config.json`. The optional Admin PIN is hashed with a random per-user salt via SHA-256 (`src/utils/erp.ts`, lines 400–410) and acts strictly as a secondary convenience lock behind verified Firebase Authentication.
- **Dependency Audit**: `bun audit` reported 0 vulnerabilities in runtime packages and 3 moderate advisories limited to build/dev-time transitive dependencies (`glob` and `minimatch` under `vite-plugin-pwa`, `eslint`, and `@firebase/eslint-plugin-security-rules`).

## PoC Verification

Each test case below traces a concrete malicious or invalid payload to the rule or validation guard that rejects or neutralizes it:

1. **Forged Customer Totals on Create**
   - Payload: Signed-in user `u123` writes `customers/u123` with `{ uid: "u123", name: "Test", phone: "8273591522", totalOrders: 99999, totalSpent: 500000, deletionRequested: false, createdAt: <now>, updatedAt: <now> }`.
   - Safeguard: `firestore.rules` lines 478–483 reject non-admin creation unless `totalOrders == 0 && totalSpent == 0 && deletionRequested == false`.

2. **Unauthenticated Read of Private Orders**
   - Payload: Unauthenticated client queries `/orders` or reads `/orders/ord-1`.
   - Safeguard: `firestore.rules` lines 438–442 require `isAdmin() || (isSignedIn() && resource.data.userId == request.auth.uid)`. Additionally, live browser verification confirmed the unauthenticated Admin screen displays only the login gate with zero ERP order data leaked.

3. **Malicious Product Image URI**
   - Payload: Admin form or write attempt supplies `photoUrl: "javascript:alert(1)"` or a large base64 `data:image/png;base64,...` payload.
   - Safeguard: `src/utils/erp.ts` line 142 rejects `javascript:`, `data:`, and `vbscript:` schemes client-side; `firestore.rules` lines 52–60 and line 155 independently reject any non-matching URL or string over 500 characters server-side.

4. **Discount Larger Than Order Subtotal**
   - Payload: Signed-in user creates `orders/ord-x` with `subtotal: 100`, `discountAmount: 500`, `deliveryCharge: 20`, `total: 0`.
   - Safeguard: `firestore.rules` line 190 rejects `discountAmount > subtotal`, line 194 caps `total <= subtotal + deliveryCharge`, and lines 446–447 force `status == 'new'` and `paymentStatus == 'pending'`.

5. **CSV Formula Injection in Order Export**
   - Payload: Customer enters `=HYPERLINK("http://example.com","Click")` inside an order note or name exported via Admin Reports.
   - Safeguard: `src/utils/erp.ts` lines 268–272 prepend `'` to any cell matching `/^[=+\-@\t\r]/` and escape double quotes so spreadsheet applications treat the cell strictly as plain text.

6. **Tampering with Admin Activity Logs**
   - Payload: An admin attempts to update or delete an existing document under `activityLogs/{logId}` to hide an order or stock change.
   - Safeguard: `firestore.rules` line 539 explicitly sets `allow update, delete: if false;`.

---

*Note: Static analysis (`npx eslint firestore.rules` exited 0), unit tests (10/10 passing), production build, TypeScript checks, and browser checks passed. Live authenticated Firestore write tests against the deployed database were not executed automatically inside this headless session because interactive Google Sign-In credentials are not stored in the container.*
