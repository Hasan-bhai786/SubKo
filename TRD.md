# TECHNICAL REQUIREMENTS DOCUMENT (TRD)
**Project:** SubKo — Creator Promotion & Video Feedback Rewards
**Architecture:** High-Velocity, Anti-Cheat, Monorepo Setup

---

## 1. SYSTEM ARCHITECTURE
SubKo operates on a tight, zero-latency paradigm. It runs as a monorepo consisting of a React Native mobile frontend, a Node.js Express backend, and a deeply integrated PostgreSQL database powered by Supabase.

### The Triangle of Truth:
1. **The Client (Mobile):** The presentation layer. Beautiful, fast, and entirely untrusted. It handles UX, local state, and basic client-side hashing. It makes zero final decisions.
2. **The Gateway (Backend):** The enforcer. Written in Express.js. It verifies JWTs, calculates time diffs, rate-limits abuse, and handles atomic database transactions.
3. **The Vault (Database):** Supabase PostgreSQL. Stores the absolute state of the economy. Mutations to balances only happen via RPC calls (`credit_points`).

## 2. THE STACK IN DETAIL

### 2.1. The Frontend (Mobile App)
* **Framework:** React Native via Expo.
* **Language:** TypeScript (Strict Mode).
* **State Management:** Zustand. (Lightweight, unopinionated, blistering fast).
* **Network Layer:** Axios with aggressive interceptors. If a 401/403 hits, the interceptor instantly flushes state and routes to Login/Banned.
* **Cryptography:** `expo-crypto` for SHA-256 client-side screenshot hashing.
* **Styling:** Custom Neobrutalist / Y2K Bento Grid system. No bloated UI libraries. Pure `StyleSheet` performance.

### 2.2. The Backend (API Gateway)
* **Runtime:** Node.js.
* **Framework:** Express.js.
* **Security:** Helmet (Headers), Morgan (Logging), `express-rate-limit` (DDoS & Spam prevention).
* **Authentication:** Supabase Auth JWT Verification. The backend does *not* manage passwords. It acts purely as a bouncer, validating tokens issued by Supabase.
* **Deployment Setup:** Single Origin Serving. The Express backend statically serves the React web build on `/`, while the API operates on `/api/*`. No CORS nightmares. One domain rules all.

### 2.3. The Database (Supabase PostgreSQL)
* **Core:** PostgreSQL 15+.
* **Auth:** Supabase Auth (`auth.users`) deeply tied to the public `users` table via UUID foreign keys and trigger functions.
* **Storage:** Supabase Storage buckets for screenshots and payment proofs.
* **Atomicity:** `credit_points` RPC function. We never do a `SELECT balance` followed by an `UPDATE balance`. We execute `UPDATE users SET points = points + X` at the database level to prevent race conditions.

## 3. DATA FLOW & SECURITY PROTOCOLS

### The 403 Death Sentence
If a user tries to game the system, the Admin toggles their status to `banned`.
1. Next API request hits Express.
2. Express checks `users.status`. Sees `banned`. Returns HTTP 403.
3. Mobile Axios interceptor catches 403.
4. Zustand store updates `status: 'banned'`.
5. React Navigation force-unmounts the entire app stack and mounts `BannedScreen`.

### The Immutable Ledger
The `transactions` table is an append-only ledger. There are no `UPDATE` or `DELETE` commands allowed on this table. Every point earned, spent, refunded, or topped up is permanently etched into the history.

## 4. DEPLOYMENT PIPELINE
* **Database:** Supabase hosted instance. Migrations managed via `supabase_schema.sql`.
* **Backend:** Any Node.js hosting provider (Render, Railway, Heroku) mapping a domain to port 5000.
* **Mobile (Android/iOS):** Built via EAS (Expo Application Services) into `.apk` and `.ipa` artifacts.
* **Web (Admin/PWA):** Built via `expo export:web`, dumped into `mobile-app/dist/`, and served dynamically by the Express backend.
