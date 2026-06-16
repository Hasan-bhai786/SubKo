# IMPLEMENTATION PLAN: AI-SIZED TASKS
**Project:** SubKo — Creator Promotion & Video Feedback Rewards

This document breaks the entire monolithic vision into surgical, highly executable tasks designed for an AI agent. Each phase builds upon the last. No phase begins until the prior phase's tests pass.

---

## PHASE 1: CORE SETUP & THE AUTH GATEWAY
*Establish the monorepo, connect the database, and lock down the 403 Death Sentence.*

- [x] **Task 1.1:** Scaffold `/backend` (Express, Helmet, Morgan, dotenv) and `/mobile-app` (Expo, Zustand, React Navigation).
- [x] **Task 1.2:** Execute `supabase_schema.sql` to generate all 10 core tables in the PostgreSQL database.
- [x] **Task 1.3:** Implement `/api/auth/login` and `/api/auth/signup` proxy endpoints in Express that validate Supabase JWTs and auto-create profiles.
- [x] **Task 1.4:** Build `useAuthStore` in Zustand. Implement the Axios interceptor that catches 401/403 and force-routes the user to `BannedScreen` or `LoginScreen`.

## PHASE 2: THE ANTI-CHEAT ENGINE
*Ensure time and image proofs cannot be falsified.*

- [x] **Task 2.1:** Build `POST /api/tasks/:id/start`. It must immediately insert a row into `task_sessions` with `started_at = NOW()`.
- [x] **Task 2.2:** Build `TaskScreen.tsx` in React Native. Implement a cosmetic 60s countdown timer that unlocks the MCQ.
- [x] **Task 2.3:** Integrate `expo-crypto` in `TaskScreen.tsx`. Before upload, compute a SHA-256 hash of the screenshot URI and send it in the payload.
- [x] **Task 2.4:** Build `POST /api/submit-task`. It must: (A) Calculate `NOW() - started_at` >= required seconds. (B) Check `image_hash` for duplicates. (C) Validate the MCQ answer.

## PHASE 3: THE ECONOMY & LEDGER
*Build the immutable financial backbone.*

- [x] **Task 3.1:** Create the `credit_points` RPC in PostgreSQL to guarantee atomic math for balances.
- [x] **Task 3.2:** Build `WalletScreen.tsx` and integrate the Bento Lime Balance Card.
- [x] **Task 3.3:** Build `GET /api/transactions`. It must pull from the immutable `transactions` table and map to `earn`, `spend`, `topup`, `reward`, or `refund`.
- [x] **Task 3.4:** Build `POST /api/payments/manual`. Allow users to submit a UTR number and a screenshot URL to `payment_requests` for admin review.

## PHASE 4: PROMOTIONS & REFERRALS
*Activate the core loops for spending and inviting.*

- [x] **Task 4.1:** Build `RequestPromotionScreen.tsx`. Collect YouTube/Instagram URL, MCQ details, and deduct 49 (Standard) or 200 (VIP) BUG's atomically.
- [x] **Task 4.2:** Implement the Refund Logic. If an admin rejects a promotion, the backend must instantly execute `credit_points(user_id, 49/200)` and log a `refund` transaction.
- [x] **Task 4.3:** Build the Referral Hook. Intercept the Admin Approval of a standard task. If the user was referred AND it is their first approved task, execute `credit_points(referrer_id, 50)` and update `referrals.rewarded = true`.

## PHASE 5: THE ADMIN DASHBOARD
*The control panel for the overlords.*

- [x] **Task 5.1:** Build `AdminTabs` in React Native. Ensure it only mounts if `user.email === admin@subko.app` or `isAdminMode === true`.
- [x] **Task 5.2:** Build `AdminReviewsScreen.tsx` with a FlatList of pending submissions. Show the screenshot, user's MCQ answer, and provide fast Approve/Reject buttons.
- [x] **Task 5.3:** Connect the Admin Approve button to the backend to trigger the points credit, transaction logging, and referral hook sequence.
- [x] **Task 5.4:** Build the Payment Approval UI. Allow admins to verify UTRs and trigger the `credit_points` RPC to inject new BUG's.

## PHASE 6: POLISH & DEPLOYMENT
*The legendary finish.*

- [x] **Task 6.1:** Refine the Bento Grid UI. Apply Y2K Pastel colors (`#FFB7D5`, `#C6F277`, `#E6D5FF`) across all cards.
- [x] **Task 6.2:** Add `Y2KCelebrationOverlay` (Sparkles) and `Y2KAlertPopup` to the `HomeScreen` for newly authenticated users.
- [x] **Task 6.3:** Configure Single Origin Serving. Run `expo export:web`, move to `backend/mobile-app/dist/`, and configure Express to serve `index.html` on the root route.
