# Product Requirements Document (PRD)

## Project: Creator Promotion & Video Feedback Rewards Platform
**Version:** 2.0.0 (Compliance-Strict Architecture)

---

## 1. Product Goal
A fully functional, full-stack platform where users earn points by completing legitimate video watch and feedback tasks. These points can be spent to promote their own videos within the app.

**Compliance Mandate:** The system is explicitly designed for video discovery, promotional viewing, and feedback collection. **It does NOT incentivize, automate, verify, or exchange fake likes, subscriptions, comments, or any artificial engagement manipulation on YouTube or any other platform.** Valid tasks involve watching a video, answering qualitative MCQs, confirming keywords, and providing screenshot proofs.

### Economy Basics
*   **Currency:** Points. 1 INR = 1 Point (via Razorpay/Mock Top-up).
*   **Earning:** Users tap "Start", wait out a server-controlled timer, submit MCQ/Screenshots. Upon Admin review/approval, users earn base rewards (VIP tasks pay 2x).
*   **Spending:** Users spend exactly 49 points to request a promotion for their own channel/video.
*   **Referrals:** Referrers earn a one-time reward ONLY AFTER the referred user completes their first approved task.

---

## 2. Technical Stack & Architecture

### **Monorepo Structure**
*   `/backend` - Node.js + Express backend running pure JavaScript SQL invocations (avoiding RPCs for strict control).
*   `/mobile-app` - React Native Expo app utilizing standard components (SafeAreaView, Animated, KeyboardAvoidingView) in a bold Pastel Y2K E-Learning aesthetic.
*   `/admin-panel` - React.js web admin panel for visually reviewing and executing task approvals.
*   `/supabase` - PostgreSQL schema.

### **Core Stack Choices**
*   **Backend:** Express, JSONWebToken (JWT), BcryptJS (Hashing), Multer & Sharp (Image Processing & Hashing), Rate Limits.
*   **Database:** Supabase PostgreSQL (Strictly as a SQL database and Storage bucket. **Supabase Auth is EXPLICITLY prohibited** in favor of custom JWT flow).
*   **Payments:** Razorpay (Production) and Mock (Development).

---

## 3. Database Design (Supabase PostgreSQL)
*Primary keys will be UUIDs. Dates will be handled securely with PostgreSQL defaults.*

### Core Tables:
1.  **`users`**: Handles email, secure hashed password, points, referral tracking, and ban statuses.
2.  **`admin_users`**: Isolated table for admin accounts and role-based access.
3.  **`tasks`**: Fields for video URLs, required watch times, MCQs, and VIP flags.
4.  **`task_sessions`**: Server-side tracking to prevent client-side timer manipulation.
5.  **`submissions`**: Links users to tasks. Stores screenshot storage paths, calculated hashes (anti-cheat), and validation status.
6.  **`transactions`**: Immutable ledger of all point credits (earning, buying, referring) and debits (spending).
7.  **`promotions`**: Platform where users spend 49 points to submit their own content URLs.
8.  **`referrals`**: Tracks referrer and referred relationships and reward statuses.
9.  **`abuse_logs`**: System logs for duplicate hashes, multi-device usage, and IP tracking.
10. **`payment_orders`**: Track Razorpay/Mock payloads and crediting.
11. **`device_links`**: Logs device IDs across users to catch duplicate accounts.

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
3.  The mobile app visually counts down, but the actual truth is held on the server.
4.  User must remain engaged for `required_watch_seconds`.
5.  Upon submission (`POST /api/submit-task`), the image is sent via Multer.
6.  `Sharp` normalizes the image, generates a hash, and looks for duplicates in the DB.
7.  The server verifies `(current_time - started_at) >= required_watch_seconds`.
8.  The MCQ answer is verified against `mcq_correct_answer`.
9.  If all checks pass, the submission is logged as `pending`.

### Admin Approval Workflow
1.  Admin logs into the React web panel locally served at `/admin`.
2.  Filters `pending` submissions.
3.  Upon `Approve`: Pure Backend JS logic updates points, updates submission status, dynamically logs standard reward ledger transactions.
4. **Referral Hook:** Automatically audits if the user was referred and if this is their *first* approved task. If both true, immediately triggers a 50🪙 injection to the parent Referrer account.

### Wallet & Promotion Workflow
1.  User checks `Wallet` screen to track all parsed historical transactions seamlessly.
2.  **Top-up Injection:** Users instantly inject exactly 100🪙 hitting the sandbox `/api/topup` endpoint acting mock Razorpay Webhooks.
3.  Users spend 49 points in the `Promote` section executing a strict debit check.
4.  If the Admin later rejects the promotion, the system explicitly **refunds** the 49 points to ensure economy fairness.

---

## 6. Anti-Cheat Matrix
*   **IP & Rate Limiting:** `express-rate-limit` governs `/register`, `/login`, and `/tasks/start`.
*   **Device Spoofing:** React Native generates an immutable `device_id` on launch, appended to every header. `device_links` table flags 1-to-Many relationships mapping back to a single device.
*   **Screenshot Farming:** Duplicate `screenshot_hash` validations instantly block multi-account task spamming and generate `abuse_logs` triggers.
*   **Timer Manipulation:** Server-side TTL and `started_at` timestamps bypass rooted device time manipulation.

---

## 7. Deployment Protocol
*   **Same Origin Serving:** The `/admin` React build will be statically served directly by the Express Backend router (`app.use(express.static)`). Both the API and the Admin Dashboard will share the identical production domain (`https://production-xyz.com/`).
*   The Mobile frontend will consume `https://production-xyz.com/api` as its base URL, eliminating complex, multi-domain CORS policies.
