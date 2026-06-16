# APPLICATION FLOW & STATES
**Project:** SubKo — Creator Promotion & Video Feedback Rewards

---

## 1. THE AUTHENTICATION STACK
*The gateway. Clean, fast, and completely un-bypassable.*

### 1.1. Splash & Hydration
* **State:** Checking local storage for `session_token`.
* **Flow:** Valid token -> Fetches `/api/users/me` -> Redirects to **Main Stack**. Invalid token -> Redirects to **Auth Stack**.

### 1.2. Login Screen
* **UI:** Neobrutalist form, bold headers, email/password inputs.
* **State:** `idle` -> `loading` (verifying credentials) -> `success` (updates global Zustand auth store) -> routes to Home.
* **Edge Case:** "Server Offline" popup if backend is down.

### 1.3. Sign-Up Screen
* **UI:** Similar to Login. Requires Username, Email, Password, and optional Referral Code.
* **State:** Submits to Supabase Auth -> Auto-creates profile in backend -> routes to Login with success alert.

---

## 2. THE MAIN STACK (BOTTOM TABS)
*The core engine for users. Driven by a custom Y2K Neobrutalist tab bar.*

### 2.1. Home Screen (Dashboard)
* **UI:** Bento Grid layout. Live BUG's counter at the top right. Quick action buttons (Add Money, Promote, Refer).
* **State:**
  * **Top Banner:** Slides VIP premium tasks (2x rewards, black/peach styling).
  * **Middle Grid:** Standard tasks (colored pastels).
  * **Bottom List:** Mini-ledger of the last 6 transactions.
* **Flow:** Tapping a task routes to **TaskScreen**.

### 2.2. Tasks Screen (Explorer)
* **UI:** Infinite scrolling vertical list of all available tasks.
* **State:** Filters active vs. completed tasks. Pull-to-refresh syncs with backend.

### 2.3. Wallet Screen (The Economy)
* **UI:** Massive balance card (Bento Lime). Full historical transaction ledger.
* **Flow (Top-Up):** User taps "Add Money" -> Sees UPI QR Code & ID -> Pays via UPI App -> Taps "Submit Proof" -> Uploads screenshot & UTR -> Status becomes `Pending Admin Review`.

### 2.4. Profile Screen (Settings & Identity)
* **UI:** Avatar, Username, Email, Status.
* **Flow:**
  * **Referral Link:** Copy to clipboard.
  * **Switch to Admin:** If `user.email === admin`, reveals a toggle to swap the entire app layout to the Admin Stack.
  * **Logout:** Flushes token, redirects to Auth Stack.

---

## 3. THE EXECUTION FLOWS

### 3.1. Task Execution (The Work)
* **Screen:** `TaskScreen`
* **Flow:**
  1. User sees Video Thumbnail, Title, Reward, Required Time.
  2. Taps "Start Task" -> `POST /api/tasks/:id/start` -> Server logs `started_at`.
  3. Video opens in browser/app. Cosmetic 60s timer ticks down.
  4. Timer hits 0 -> MCQ unlocks.
  5. User answers MCQ -> Uploads Screenshot (Client hashes it) -> Taps "Submit".
  6. Backend verifies timer, hash, and MCQ. Success -> Routes back to Home.

### 3.2. Campaign Promotion (The Burn)
* **Screen:** `RequestPromotionScreen`
* **Flow:**
  1. User pastes YouTube/Instagram URL.
  2. User writes a custom MCQ question and 4 options (1 correct).
  3. User selects tier: Standard (49 BUG's) or VIP (200 BUG's).
  4. User taps "Promote". Backend executes strict debit check. If balance sufficient -> Deducts points -> Logs transaction -> Submits promotion for Admin approval.

---

## 4. THE ADMIN STACK
*Flat, ruthless efficiency. No fluff, just data.*

### 4.1. Admin Home (Overview)
* **UI:** High-density metrics. Total users, total active tasks, pending reviews.

### 4.2. Users Ledger
* **UI:** Search bar + infinite list of all users.
* **Flow:** Tap user -> See their transaction history -> "Ban User" toggle.

### 4.3. Moderation Queues (Reviews)
* **Tabs:** Submissions | Promotions | Payments.
* **Flow (Submissions):** See user screenshot -> See actual MCQ answer -> Approve (triggers atomic credit + potential referral bounty) or Reject.
* **Flow (Promotions):** Review video URL -> Approve (goes live to workers) or Reject (triggers atomic refund of 49/200 BUG's back to user).
* **Flow (Payments):** Review UTR & Screenshot -> Approve (mints new BUG's into user account) or Reject.

---

## 5. THE DEATH STATE
### 5.1. Banned Screen
* **Trigger:** Any API returns 403 with `error: "banned"`.
* **UI:** Black screen, red text. "Your account has been suspended for violating terms of service."
* **State:** Back button disabled. Tab bar hidden. User can only logout.
