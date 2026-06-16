# BACKEND SCHEMA & DATA LAYER
**Project:** SubKo — Creator Promotion & Video Feedback Rewards
**Database:** Supabase PostgreSQL

---

## 1. THE FOUNDATION
The data layer is the absolute source of truth. If it is not in the database, it did not happen. We rely heavily on PostgreSQL's native constraints, default timestamps, and RPC functions to maintain atomic integrity.

### Foreign Key Rule
All tables referencing a user use a `user_id` column of type `UUID` that maps directly to `public.users(id)`, which in turn cascades from `auth.users(id)`.

---

## 2. THE TABLES

### 2.1. `users`
The core identity. Created automatically via trigger when a user signs up via Supabase Auth.
* `id` (UUID, PK)
* `email` (Text, Unique)
* `username` (Text, Unique)
* `points` (Integer, Default 0) — *Never updated manually. Always via RPC.*
* `referral_code` (Text, Unique) — *Auto-generated on signup.*
* `status` (Enum: `active`, `banned`)

### 2.2. `tasks`
The inventory of work available to users. Created when an Admin approves a `promotion`.
* `id` (UUID, PK)
* `title` (Text)
* `video_url` (Text)
* `reward_points` (Integer)
* `is_vip` (Boolean) — *True if the creator paid 200 BUG's.*
* `required_watch_time` (Integer) — *Seconds required.*
* `mcq_question`, `mcq_options`, `mcq_answer` (JSONB / Text)
* `platform` (Text: `youtube`, `instagram`)
* `status` (Enum: `active`, `completed`)

### 2.3. `task_sessions`
The anti-cheat heartbeat. Prevents client-side time manipulation.
* `id` (UUID, PK)
* `user_id` (UUID, FK)
* `task_id` (UUID, FK)
* `started_at` (Timestampz) — *Generated strictly by the backend.*

### 2.4. `submissions`
The proof of work.
* `id` (UUID, PK)
* `user_id` (UUID, FK)
* `task_id` (UUID, FK)
* `screenshot_url` (Text)
* `image_hash` (Text) — *SHA-256 string to catch duplicate uploads.*
* `mcq_answer` (Text)
* `status` (Enum: `pending`, `approved`, `rejected`)
* *Constraint: Unique index on `(user_id, task_id)`.*

### 2.5. `transactions`
The immutable financial ledger.
* `id` (UUID, PK)
* `user_id` (UUID, FK)
* `type` (Enum: `earn`, `spend`, `topup`, `reward`, `refund`)
* `amount` (Integer) — *Can be positive or negative.*
* `description` (Text)
* *Rule: Append-only. No UPDATEs or DELETEs.*

### 2.6. `promotions`
The creators' requests to buy attention.
* `id` (UUID, PK)
* `user_id` (UUID, FK)
* `title` (Text)
* `video_url` (Text)
* `platform` (Text)
* `mcq_question`, `mcq_options`, `mcq_answer` (JSONB / Text)
* `is_vip` (Boolean)
* `status` (Enum: `pending`, `approved`, `rejected`)

### 2.7. `referrals`
The viral loop tracker.
* `id` (UUID, PK)
* `referrer_id` (UUID, FK)
* `referred_id` (UUID, FK)
* `rewarded` (Boolean, Default false) — *Flipped to true only after the referred user's first approved task.*

### 2.8. `payment_requests`
The bridge between fiat (UPI) and BUG's.
* `id` (UUID, PK)
* `user_id` (UUID, FK)
* `amount` (Integer)
* `screenshot_url` (Text)
* `utr_number` (Text)
* `status` (Enum: `pending`, `approved`, `rejected`)

### 2.9. `logs` & `device_links`
The watchdogs.
* `logs`: Tracks system anomalies (e.g., duplicate hashes).
* `device_links`: Maps unique `device_id` strings to `user_id`s to catch multi-account farmers.

---

## 3. THE ATOMIC ENGINE (RPC)
The most critical piece of the database schema is the `credit_points` Remote Procedure Call (RPC). 

```sql
CREATE OR REPLACE FUNCTION credit_points(user_id UUID, amount INT)
RETURNS void AS $$
BEGIN
  UPDATE users SET points = points + amount WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;
```
By forcing the API to call `rpc('credit_points')` instead of modifying state in memory, we eliminate race conditions if a user clicks a button twice in 10 milliseconds. Math is done by the database engine, locking the row until completion.
