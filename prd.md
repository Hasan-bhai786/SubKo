# Product Requirements Document (PRD)

## Project: Creator Promotion & Video Feedback Rewards Platform
**Version:** 2.0.0 (Compliance-Strict Architecture)

---

## 1. Product Goal
A fully functional, full-stack platform where users earn points by completing legitimate video watch and feedback tasks. These points can be spent to promote their own videos within the app.

**Compliance Mandate:** The system is explicitly designed for video discovery, promotional viewing, and feedback collection. **It does NOT incentivize, automate, verify, or exchange fake likes, subscriptions, comments, or any artificial engagement manipulation on YouTube or any other platform.** Valid tasks involve watching a video, answering qualitative MCQs, confirming keywords, and providing screenshot proofs.

### Economy Basics
*   **Currency:** Points (Coins). 1 INR = 1 Point.
*   **Earning:** Users tap "Start", wait out a client-side timer, submit MCQ + Screenshot. Upon Admin review/approval, users earn base rewards (VIP tasks pay 2x).
*   **Top-up:** Users pay via UPI, upload payment screenshot, admin manually credits coins (100 coins default). Mock `/api/topup` endpoint available for development.
*   **Spending:** Users spend exactly 49 points to request a promotion for their own channel/video.
*   **Referrals:** Referrers earn a one-time reward of 50 points ONLY AFTER the referred user completes their first approved task.

---

## 2. Technical Stack & Architecture

### **Monorepo Structure**
*   `/backend` - Node.js + Express backend running pure JavaScript SQL invocations (avoiding RPCs for strict control).
*   `/mobile-app` - React Native Expo app utilizing standard components (SafeAreaView, Animated, KeyboardAvoidingView) in a bold Pastel Y2K E-Learning aesthetic.
*   `/supabase` - PostgreSQL schema.

### **Core Stack Choices**
*   **Backend:** Express, JSONWebToken (JWT), BcryptJS (Hashing), Morgan (Logging), Helmet (Security Headers).
*   **Database:** Supabase PostgreSQL (Strictly as a SQL database and Storage bucket. **Supabase Auth is EXPLICITLY prohibited** in favor of custom JWT flow).
*   **Payments:** UPI-based manual payment with admin review (Production) and Mock (Development).

---

## 3. Database Design (Supabase PostgreSQL)
*Primary keys will be UUIDs. Dates will be handled securely with PostgreSQL defaults.*

### Core Tables:
1.  **`users`**: Handles email, username, secure hashed password, points, referral tracking, and ban statuses.
2.  **`tasks`**: Fields for video URLs, required watch times, MCQs, and VIP flags.
3.  **`task_sessions`**: Server-side tracking to prevent client-side timer manipulation.
4.  **`submissions`**: Links users to tasks. Stores screenshot storage paths, calculated hashes (anti-cheat), and validation status.
5.  **`transactions`**: Immutable ledger of all point credits (earning, buying, referring) and debits (spending).
6.  **`promotions`**: Platform where users spend 49 points to submit their own content URLs with MCQ questions.
7.  **`referrals`**: Tracks referrer and referred relationships and reward statuses.
8.  **`logs`**: System logs for duplicate hashes and abuse tracking.
9.  **`payment_requests`**: Tracks UPI payment proofs, admin review, and crediting statuses.
10. **`device_links`**: Logs device IDs across users to catch duplicate accounts.

---

## 4. Auth & Security Requirements

### Custom JWT Authentication
*   **No OTPs. No Supabase Auth.** strictly Email + Password hashing.
*   **Token Management:** JWT access tokens stored in Mobile `AsyncStorage` and Admin `localStorage`. Axios interceptors actively listen for 401/403 responses to trigger auto-logout.
*   **Banned State Routing:** A global middleware checks the `status` enum on the user. If `banned`, the backend returns a 403, instantly forcing the mobile app stack to route the user into a persistent "Banned State Screen."

---

## 5. End-to-End Workflows

### Task Execution Workflow (Anti-Cheat Focused)
1.  User selects an active task.
2.  User triggers `POST /api/tasks/:id/start`. The server immediately creates a `task_session` logging the `started_at` timestamp.
3.  The mobile app visually counts down (cosmetic timer).
4.  User must wait for `required_watch_time` seconds, answer the MCQ, and upload a screenshot.
5.  Screenshot is uploaded to Supabase Storage from the mobile app. SHA-256 hash is computed client-side via `expo-crypto`.
6.  Upon submission (`POST /api/submit-task`), the server verifies `(current_time - started_at) >= required_watch_seconds`.
7.  The server checks the screenshot hash against existing submissions for duplicates.
8.  The MCQ answer is verified against the task's `mcq_answer`.
9.  If all checks pass, the submission is logged as `pending` for admin review.

### Task Approval Workflow
1.  Submissions are processed automatically by the backend.
2.  Upon successful validation: Pure Backend JS logic updates points, updates submission status, dynamically logs standard reward ledger transactions.
3. **Referral Hook:** Automatically audits if the user was referred and if this is their *first* approved task. If both true, immediately triggers a 50🪙 injection to the parent Referrer account.

### Wallet & Promotion Workflow
1.  User checks `Wallet` screen to track all parsed historical transactions seamlessly.
2.  **Top-up (Production):** Users pay via UPI (`8955833538@axl`), upload payment screenshot. Admin reviews and manually credits coins via the admin panel.
3.  **Top-up (Development):** Mock `/api/topup` endpoint instantly injects 100 coins.
4.  Users spend 49 points in the `Promote` section executing a strict debit check.
5.  If the Admin later rejects the promotion, the system explicitly **refunds** the 49 points to ensure economy fairness.

---

## 6. Anti-Cheat Matrix
*   **Screenshot Farming:** SHA-256 hashes are computed client-side via `expo-crypto` and stored in `submissions.image_hash`. Duplicate hashes are flagged for admin review.
*   **Timer Manipulation:** Server-side `started_at` timestamps in `task_sessions`. Client-side countdown is cosmetic; the server validates elapsed time on submit.

---

## 7. Deployment Protocol
*   **Single Origin Serving:** The mobile app React Native build is statically served by Express at the root (`/`). The admin panel build is served at `/admin`. The API runs at `/api/*`. All share the same production domain.
*   The Mobile frontend consumes the same domain as its API base URL, eliminating complex, multi-domain CORS policies.
