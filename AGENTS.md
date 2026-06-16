# AGENTS.md — SubKo Project

## Project Overview

**SubKo** is a Creator Promotion & Video Feedback Rewards Platform. Users earn points by completing video watch + feedback tasks, then spend points to promote their own content. The platform enforces strict anti-cheat, compliance (no fake engagement), and uses Supabase Auth for authentication.

**Monorepo Structure:**
- `/backend` — Node.js + Express API server
- `/mobile-app` — React Native Expo app (Pastel Y2K E-Learning aesthetic), includes admin functionality
- `/supabase_schema.sql` — PostgreSQL schema with Supabase Auth integration

---

## Agent Definitions

### 1. Backend Agent
**Scope:** `/backend/src/index.js` and all backend logic.

**Responsibilities:**
- Express server setup with Morgan logging and Helmet security headers
- JWT verification via Supabase Auth tokens (signup/login delegated to Supabase Auth on frontend)
- Rate limiting via express-rate-limit on auth and task submission endpoints
- Task execution workflow: `POST /api/tasks/:id/start`, `POST /api/tasks/:id/submit`
- Server-side timer validation with 24-hour session expiration
- Screenshot hash verification (SHA-256, per-user scope)
- MCQ answer verification against task's `mcq_answer`
- Points economy: atomic credit on approval (via `credit_points` RPC), debit on promotion (49 pts), refund on rejection
- Referral hook: atomic 50-pts credit to referrer on first approved task (race-condition safe)
- Payment flow: UPI-based manual payments with admin review and crediting
- Admin routes: submission review, promotion approval/rejection, user search, manual credit, payment approval
- Serve static files: mobile app build at `/`

**Key Files:**
- `backend/src/index.js` — Express app setup and route mounting
- `backend/src/routes/*.js` — Route modules (auth, users, tasks, payments, referrals, transactions, promotions, admin)
- `backend/src/middleware/*.js` — Auth and rate limit middleware
- `backend/src/lib/supabase.js` — Supabase client singleton
- `backend/.env` — Environment config
- `backend/package.json` — Dependencies

**Dependencies:** express, jsonwebtoken, cors, helmet, morgan, @supabase/supabase-js, dotenv, express-rate-limit

**Constraints:**
- Auth is Supabase Auth. Backend only verifies JWTs — no signup/login/password logic.
- Points mutations use `credit_points` RPC for atomicity.
- Immutable transaction ledger — never delete or mutate past records.
- Admin is determined by email check: `admin@subko.app` or `ADMIN_EMAIL` env var.

---

### 2. Mobile App Agent
**Scope:** `/mobile-app/` — React Native Expo app.

**Responsibilities:**
- Screen implementations: Welcome, Login, SignUp, Home, Task, Wallet, Profile, Referral, RequestPromotion, Banned, Admin
- Auth store (Zustand): JWT storage, auto-logout on 401/403, banned-state routing to BannedScreen
- Task UI: client-side countdown timer (cosmetic only, server validates), MCQ rendering with selectable options, screenshot upload to Supabase Storage
- Wallet UI: transaction history, UPI payment flow with QR code and app deep-link, payment proof upload
- Promote UI: 49-pt spend flow with MCQ creation (4 options, 1 correct)
- Referral UI: fetches real `referral_code` from API, clipboard copy
- Admin UI: submission/promotion/payment review, manual credit, reject flows, image hash display (accessible to admin user via `AdminScreen.tsx`)
- Pastel Y2K E-Learning aesthetic with SafeAreaView, KeyboardAvoidingView

**Key Files:**
- `mobile-app/App.tsx` — Root navigator (Stack + Bottom Tabs)
- `mobile-app/config.ts` — API_URL, Supabase URL and key
- `mobile-app/screens/*.tsx` — All screens
- `mobile-app/store/useAuthStore.ts` — Zustand auth state management
- `mobile-app/assets/` — QR code images for UPI payment

**Constraints:**
- Timer is cosmetic only — server validates elapsed time on submit with 24-hour session expiration
- No hardcoded API URLs in screens; use `config.ts`
- Screenshots are uploaded to Supabase Storage; SHA-256 hash computed client-side via `expo-crypto`
- `SUPABASE_ANON_KEY` in config.ts is the anon key (safe for client-side use)

---

### 3. Database Agent
**Scope:** `supabase_schema.sql` and all database concerns.

**Responsibilities:**
- Schema design for all 10 tables:
  - `users` — id (UUID, matches auth.users), email, username, points, referral_code, referred_by, status (active/banned)
  - `tasks` — title, video_url, reward_points, is_vip, required_watch_time, mcq_question, mcq_options, mcq_answer
  - `task_sessions` — user_id, task_id, started_at (server-side timer tracking)
  - `submissions` — user_id, task_id, screenshot_url, image_hash, mcq_answer, status (pending/approved/rejected)
  - `transactions` — user_id, type (earn/spend/topup/reward/refund), amount, description (immutable ledger)
  - `promotions` — user_id, title, video_url, platform, mcq_question, mcq_options, mcq_answer, status
  - `referrals` — referrer_id, referred_id, rewarded (boolean)
  - `logs` — event, details (JSONB) for abuse tracking
  - `payment_requests` — user_id, amount, screenshot_url, utr_number, status (pending/approved/rejected)
  - `device_links` — device_id, user_id (for multi-account detection)
- UUID primary keys, PostgreSQL default timestamps
- Unique constraints: (user_id, task_id) on submissions, (email) and (username) on users

**Key Files:**
- `supabase_schema.sql` — Full schema definition with SQL functions

**Constraints:**
- Supabase Auth is used for authentication. RLS policies are enabled on users, tasks, submissions, and transactions tables.
- No Supabase Edge Functions
- All queries are raw SQL via `@supabase/supabase-js` client

---

### 4. Anti-Cheat Agent
**Scope:** Cross-cutting concern across backend and mobile app.

**Responsibilities:**
- **Screenshot Farming:** SHA-256 hashes computed client-side via `expo-crypto`, stored in `submissions.image_hash`. Duplicate hashes flagged for admin review.
- **Timer Manipulation:** Server-side `started_at` timestamps in `task_sessions`. Client validates elapsed time on submit.
- **MCQ Verification:** Server checks submitted answer against task's `mcq_answer`.

**Key Touch Points:**
- `backend/src/routes/tasks.js` — hash checks, timer validation, MCQ verification
- `backend/src/routes/admin.js` — submission approval with referral hook
- `mobile-app/screens/TaskScreen.tsx` — client-side hash computation
- `supabase_schema.sql` — `logs` table for abuse tracking

**Constraints:**
- Client-side timer is cosmetic only — server is the source of truth
- No rate limiting currently implemented (recommended for production)
- No device ID tracking currently implemented in backend (table exists but unused)

---

### 5. Payments Agent
**Scope:** Payment flow — UPI-based manual payments.

**Responsibilities:**
- **Production Flow:** User pays via UPI (QR code or app deep-link), uploads payment screenshot and UTR number via `/api/payments/manual`. Admin reviews in mobile app AdminScreen and approves, which credits coins to user atomically via `credit_points` RPC.
- `payment_requests` table: tracks screenshots, UTR numbers, admin review status
- Idempotency: payments are reviewed manually, no automatic double-credit risk

**Key Touch Points:**
- `backend/src/routes/payments.js` — `/api/payments/manual`, `/api/admin/payments/:id/approve`
- `mobile-app/screens/WalletScreen.tsx` — UPI payment UI, QR code, screenshot upload
- `mobile-app/screens/AdminScreen.tsx` — payment approval tab
- `mobile-app/assets/upi-qr.jpg` — QR code image

**UPI Details:**
- UPI ID: `8955833538@axl`
- Name: `SubKo Admin`

---

### 6. Referral Agent
**Scope:** Referral system across backend and mobile app.

**Responsibilities:**
- Referral code stored in `users.referral_code` (generated on signup)
- `referrals` table: links referrer to referred user
- Referral reward hook: on first approved task of referred user, auto-credit 50 pts to referrer
- One-time reward enforcement (checks if this is the first approved submission)
- Mobile UI: displays real referral code from API, clipboard copy

**Key Touch Points:**
- `backend/src/routes/admin.js` — approval workflow referral hook (50 pts)
- `mobile-app/screens/ReferralScreen.tsx` — displays real referral code
- `mobile-app/screens/ProfileScreen.tsx` — referral code with copy button
- `supabase_schema.sql` — `referrals` table

---

### 7. Deployment Agent
**Scope:** Build, deployment, and production configuration.

**Responsibilities:**
- Single-origin serving: Express serves API (`/api/*`) and mobile app build (`/`) (admin is part of mobile app)
- No CORS complexity — same domain for all components
- Production environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`
- Mobile app build output at `mobile-app/dist/`

**Key Touch Points:**
- `backend/src/index.js` — `express.static` serving mobile build
- `mobile-app/dist/` — built frontend assets

**Constraints:**
- API and mobile app must share the same production domain
- No separate CDN or frontend hosting — all through Express

---

## Cross-Agent Rules

1. **Auth is Supabase Auth.** Backend only verifies JWTs — no custom login/signup/password logic.
2. **Server is always the truth.** Client timers are cosmetic only.
3. **Transactions are immutable.** Never UPDATE or DELETE from the `transactions` table — only INSERT.
4. **Compliance:** No fake engagement. Tasks are video discovery + qualitative feedback only.
5. **Banned users** must be force-redirected to BannedScreen on any 403 response.
6. **All monetary values** are in points (coins). 1 INR = 1 Point. 49 pts = 1 promotion.
7. **Referral reward** is 50 points, credited only after the referred user's first approved task.
8. **Admin is determined by email** (`admin@subko.app` or `ADMIN_EMAIL` env var) — no `admin_users` table.
9. **Points mutations must be atomic.** Use `credit_points` RPC — never read-then-write.
