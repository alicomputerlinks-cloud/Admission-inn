# Security Specification & Payload-First TDD

## 1. Data Invariants
1. `siteConfig/{configId}` is publicly readable (`get` only) for rendering the website, and writable (`create`, `update`, `delete`) exclusively by verified administrators (`alicomputerlinks@gmail.com` with `email_verified == true` or `/admins/{uid}`).
2. `bookings/{bookingId}` may be created by visitors only with `status == "Pending"`, `createdAt == request.time`, valid field lengths, and exact allowed keys.
3. `bookings/{bookingId}` contains client PII (`fullName`, `phone`, `email`, `notes`) and is strictly readable (`get`, `list`), updatable, and deletable only by verified administrators.
4. `admins/{adminUid}` is strictly locked against client writes so users cannot self-promote.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated `siteConfig` overwrite -> `PERMISSION_DENIED`
2. Unverified admin email spoof (`email_verified: false`) writing `siteConfig` -> `PERMISSION_DENIED`
3. Shadow field injection (`isAdmin: true`) on `siteConfig` update -> `PERMISSION_DENIED`
4. Oversized string (>1000 chars) in `bookings.notes` -> `PERMISSION_DENIED`
5. Pre-confirmed `status: "Confirmed"` on public `bookings` create -> `PERMISSION_DENIED`
6. Client-spoofed `createdAt` timestamp on `bookings` create -> `PERMISSION_DENIED`
7. Shadow field injection (`extraField: "x"`) on `bookings` create -> `PERMISSION_DENIED`
8. Non-admin `list` query on `bookings` -> `PERMISSION_DENIED`
9. Non-admin `get` read on `bookings/{id}` -> `PERMISSION_DENIED`
10. Non-admin `update` or `delete` on `bookings/{id}` -> `PERMISSION_DENIED`
11. Self-promotion write to `admins/{uid}` -> `PERMISSION_DENIED`
12. Invalid path ID containing forbidden characters on `bookings/{id}` -> `PERMISSION_DENIED`
