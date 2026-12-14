# Security policy

## Reporting a vulnerability

Report privately to the operator of the deployment (see the contact page at `/app/help/contact` in the app).
Do not open a public issue for an exploitable problem. Include the affected route, the request you sent, and
what you observed. Please allow time for a fix before disclosure.

## What this project does and does not guarantee

Read [`docs/security.md`](docs/security.md) in full; the short version:

| Property | Status |
| --- | --- |
| Passwords | Argon2id hashes, never stored or logged in plaintext |
| Sessions | Opaque tokens in `httpOnly`, `sameSite=lax` cookies; rotation on privilege change; revocable per device |
| Socket auth | Short-lived signed tickets; a socket may only join rooms for conversations the user belongs to |
| SQL injection | All queries parameterised; dynamic identifiers come from hard-coded allowlists |
| Authorization | Enforced in services (membership, ownership, roles), not in the UI |
| Rate limiting | Per-IP and per-user buckets on auth, messaging, uploads, search and AI |
| Uploads | Size-capped, MIME sniffed from magic bytes, served through short-lived signed URLs |
| Transport | TLS at the reverse proxy in production |
| **End-to-end encryption** | **Not implemented and not claimed.** Message bodies are readable by the server. |

If you need E2EE, this codebase is not a suitable base without adding a reviewed protocol (Signal/MLS) and a
key-management design; see `docs/security.md` §6.

## Supported versions

The `main` branch is the only supported line. There are no backported security releases.
