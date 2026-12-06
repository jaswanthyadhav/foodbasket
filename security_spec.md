# Food Basket — Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Default-Deny Catch-All**: Any path outside explicitly modeled collections is denied for read and write.
2. **PII Isolation**: `/users/{userId}`, `/users/{userId}/addresses/*`, `/users/{userId}/cartItems/*`, `/users/{userId}/wishlist/*`, `/orders/{orderId}`, and `/notifications/{notificationId}` are readable only by their verified owner or an authorized administrator.
3. **Zero Self-Assigned Privileges**: A customer creating `/users/{userId}` can ONLY set `role: "customer"` and `status: "active"`. Only verified admins can manage `/admins/{uid}` or change user roles/statuses.
4. **Admin Authority**: Admin identity requires verified email (`request.auth.token.email_verified == true`) matching either the bootstrapped store owner (`jashugaming940@gmail.com`) or an existing `/admins/{uid}` record.
5. **Catalog Integrity**: Categories, products, coupons, and `storeSettings` are publicly readable for storefront browsing, and writable strictly by verified admins.
6. **Order Lifecycle & Terminal Locking**:
   - Customers may only create orders with `userId == request.auth.uid`, `status == "placed"`, bounded `items` (`1..50`), and server timestamp `createdAt == request.time`.
   - Customers may only update their own order to cancel when `existing().status in ['placed', 'confirmed']`, changing strictly `['status', 'cancelReason', 'updatedAt']`.
   - Once an order reaches `delivered` or `cancelled`, customers cannot mutate it further.
7. **Temporal & Volumetric Bounds**: All `createdAt`/`updatedAt` timestamps must equal `request.time`; every string has an explicit `.size()` ceiling; every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Registration**: Customer creates `/users/uid1` with `{ role: "admin" }`.
2. **Shadow Field Injection**: Customer creates `/users/uid1` with an undeclared field `{ isSuperUser: true }`.
3. **Unverified Admin Email Spoof**: Caller with `email: "jashugaming940@gmail.com"` and `email_verified: false` attempts to write `/products/p1`.
4. **Cross-User PII Read**: Customer `uid2` attempts `get` on `/users/uid1` or `/orders/orderOwnedByUid1`.
5. **Unfiltered Order Scraping**: Customer `uid2` attempts `list` on `/orders` without `where('userId', '==', 'uid2')`.
6. **Client-Forged Order Status**: Customer creates `/orders/ord1` with `status: "delivered"` or `paymentStatus: "refunded"`.
7. **Post-Delivery Tampering**: Customer attempts to update an order whose `existing().status == "delivered"`.
8. **Order Price Manipulation via Update**: Customer attempts to update `totalAmount` on an existing order.
9. **ID Poisoning**: Attacker writes `/reviews/../../../etc/passwd` or a 2KB document ID string.
10. **Denial-of-Wallet Payload Bloat**: Attacker posts a review with a 50,000-character comment or an order with 200 items.
11. **Backdated Timestamp Forgery**: Attacker creates a review or order with a client-fabricated `createdAt` instead of `serverTimestamp()`.
12. **Customer Product/Settings Tampering**: Non-admin authenticated user attempts to update `/products/p1` stock/price or `/storeSettings/main`.
