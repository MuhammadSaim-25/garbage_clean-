# Saaf Karachi Security Specification

## 1. Roles & Access Model
- **Public (Unauthenticated)**: Can view and track public civic data (`reports`, `reports/{id}/comments`, `reports/{id}/history`, `drives`, `volunteers`) containing zero personal contact details. Cannot write, enumerate users, or read feedback.
- **Citizen (`role: "citizen"`)**: Authenticated via Google Sign-In. Can submit new sanitation reports (forced to `status: "Reported"`, `upvotes: 0`, `ownerUid == request.auth.uid`), edit their own non-resolved report details, delete their own non-resolved report, upvote reports (`+1` or `-1` delta only), add comments, RSVP to cleanup drives (`volunteersCount` delta `+1` or `-1`), submit feedback (private to owner & admins), and manage only their own `/users/{uid}` profile (cannot escalate role) and `/users/{uid}/private/info`.
- **Employee (`role: "employee"`)**: Authenticated account whose `/users/{uid}.role` is `"employee"` (assigned only by an Admin). Can update report operational fields (`status`, `assignedCrew`, `assignedVehicle`, `updatedAt`) on non-resolved reports, and append `history` timeline entries. Cannot delete other users' reports or modify admin roles.
- **Admin (`isAdmin()`)**: Verified email `saim.yousuf25@gmail.com` (`email_verified == true`) OR UID present in `/admins/{uid}`. Full moderation access, feedback triage, user role updates, report reopening/deletion, and explicit sample data seeding.

## 2. Data Invariants
1. **Strict Identity Binding**: All user-authored documents require `ownerUid`/`authorUid`/`actorUid == request.auth.uid` on create and prohibit modifying ownership fields on update.
2. **Timestamp Integrity**: `createdAt == request.time` on create (for non-admin writes) and immutable on update; `updatedAt == request.time` on every create/update.
3. **No Shadow Fields**: Every write enforces `keys().hasOnly([...])` and `keys().hasAll([...])` matching `firebase-blueprint.json` verbatim.
4. **Type & Length Bounds**: Every string checks `is string` and explicit min/max length; IDs match `^[a-zA-Z0-9_\-]+$`; enums check explicit allowlists; Karachi coordinates bound `lat` (`24.5..25.6`) and `lng` (`66.5..67.6`).
5. **No Base64 / Blob Poisoning**: Image data URLs are prohibited in Firestore documents; string caps keep documents well under 1 MB.
6. **Terminal State Locking**: Once a report reaches `status == "Resolved"`, non-admins cannot modify or delete it.
7. **PII Isolation**: User email lives exclusively in `/users/{uid}/private/info` (owner/admin only). `/feedback/{feedbackId}` is readable only by owner/admin. `/users/{uid}` cannot be listed by non-admins.
8. **Parent Existence Check**: Comments and history entries verify `exists(/databases/$(database)/documents/reports/$(reportId))` before creation.

## 3. Adversarial Test Matrix ("Dirty Dozen")
1. **Identity Spoofing**: Citizen creates report with `ownerUid: "victim_uid"` -> DENIED.
2. **Role Self-Escalation**: Citizen creates or updates `/users/{uid}` with `role: "admin"` or `role: "employee"` -> DENIED.
3. **Unverified Admin Email Spoof**: Token has `email: "saim.yousuf25@gmail.com"` with `email_verified: false` -> DENIED admin privileges.
4. **Shadow Field Injection**: Create report with extra field `isVerifiedByGov: true` -> DENIED (`hasOnly`).
5. **Invalid Document ID Poisoning**: Create `/reports/bad$id!` -> DENIED (`isValidId`).
6. **Oversized String Poisoning**: Create report with 5,000-character `description` -> DENIED (`size() <= 1500`).
7. **Timestamp Forgery**: Create report with client-supplied past `createdAt` -> DENIED (`createdAt == request.time`).
8. **Direct Status Bypass**: Citizen creates report with `status: "Resolved"` or `upvotes: 9999` -> DENIED.
9. **Terminal State Tampering**: Non-admin updates or deletes a report whose existing `status == "Resolved"` -> DENIED.
10. **PII Cross-User Read**: User A reads `/users/{userB}/private/info` or `/feedback/{otherFeedback}` -> DENIED.
11. **Orphan Subcollection Creation**: Create comment under `/reports/nonexistent/comments/c1` -> DENIED (`exists` parent check).
12. **User Enumeration Scrape**: Non-admin attempts `list` query on `/users` -> DENIED.
