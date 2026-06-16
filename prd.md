# PRODUCT REQUIREMENTS DOCUMENT (PRD)
**Project:** SubKo — Creator Promotion & Video Feedback Rewards
**Version:** 3.0.0 (The Masterpiece Standard)
**Status:** Executing

---

## 1. THE VISION
SubKo is not just an app; it is an **ecosystem of attention**. We solve the hardest problem for creators: genuine discovery. Users trade their time and feedback for a currency (BUG's) that holds real value. They spend that currency to hijack the attention of the network for their own content.

**The Golden Rule:** Zero fake engagement. We do not sell bots. We do not automate likes. We engineer a closed-loop economy where human attention is captured, verified, and rewarded.

## 2. THE ECONOMY (BUG's)
The lifeblood of SubKo is its internal currency. It must be airtight.
* **Peg:** 1 BUG = ₹1 INR.
* **Earning:** Users execute tasks (watch video + answer MCQ + screenshot).
  * Standard Task: Base reward.
  * Premium (VIP) Task: 2x base reward.
* **Spending:** Users burn BUG's to launch their own campaigns.
  * Standard Promotion: 49 BUG's.
  * Premium VIP Banner Promotion: 200 BUG's.
* **Injecting:** Users can buy BUG's via UPI (Manual admin verification).
* **Network Effects (Referrals):** 50 BUG bounty to the referrer, paid *only* when the referred user successfully completes their first approved task. No free money for fake signups.

## 3. THE ANTI-CHEAT MATRIX
A reward system without security is a charity. SubKo is a fortress.
* **Time Manipulation:** The server is the absolute source of truth. The mobile timer is purely cosmetic. `started_at` is locked on the backend. If a user submits before the required seconds elapse, the server rejects it.
* **Screenshot Farming:** Every image uploaded is hashed (SHA-256) on the client via `expo-crypto` before it even hits the wire. The backend checks `image_hash` against the database. Duplicates are flagged immediately.
* **The "Banned" Trapdoor:** The moment a user is marked `banned` in the database, the API returns HTTP 403. The mobile app's Axios interceptor catches this globally and permanently locks them in a `BannedScreen`. No escape. No second chances.

## 4. THE CORE LOOPS

### Loop A: The Worker (Earning)
1. **Discover:** User sees a Bento-grid task list.
2. **Commit:** Taps task -> Server locks session start time.
3. **Execute:** Watches video on YouTube/Instagram.
4. **Verify:** Answers a qualitative MCQ (impossible to answer without watching).
5. **Prove:** Uploads a screenshot.
6. **Wait:** Submission goes to Admin. Upon approval, wallet balance increases via an atomic RPC call.

### Loop B: The Creator (Spending)
1. **Desire:** User wants views for their new video.
2. **Fund:** Checks balance. If `< 49 BUG's`, user completes tasks or pays via UPI.
3. **Deploy:** Submits URL, sets MCQ question/answer, pays 49/200 BUG's.
4. **Result:** Campaign goes live to thousands of workers.

### Loop C: The Overlord (Admin)
1. **Audit:** Admin sees a hyper-efficient, flat-list dashboard.
2. **Judge:** Approves/Rejects tasks in seconds. Rejections trigger auto-refunds. Approvals trigger auto-credits.
3. **Control:** Full power to manually credit BUG's, ban users, and resolve UPI payments.

## 5. SUCCESS METRICS
If we build this right, the data will show:
* **Liquidity:** High velocity of BUG's changing hands.
* **Retention:** Users returning daily to clear the task board.
* **Trust:** 0% duplicate screenshot exploits. 0% timer bypasses.

---
*No mediocrity. No robotic execution. This is the blueprint.*
