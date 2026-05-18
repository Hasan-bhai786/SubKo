-- ============================================================
-- MIGRATION: Fix schema mismatches between backend code and DB
-- Run this in Supabase SQL Editor to fix existing database
-- ============================================================

-- 1. Add 'status' column to task_sessions if missing
DO $$ BEGIN
    ALTER TABLE task_sessions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- Add constraint if not exists
DO $$ BEGIN
    ALTER TABLE task_sessions ADD CONSTRAINT task_sessions_status_check
        CHECK (status IN ('active', 'completed', 'abandoned'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Fix logs table column names (old schema used 'event'/'details', backend uses 'action'/'ip_address')
DO $$ BEGIN
    ALTER TABLE logs RENAME COLUMN event TO action;
EXCEPTION WHEN undefined_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE logs RENAME COLUMN details TO ip_address;
EXCEPTION WHEN undefined_column THEN NULL;
END $$;

-- 3. Ensure referrals table uses correct column name
DO $$ BEGIN
    ALTER TABLE referrals RENAME COLUMN referred_id TO referred_user_id;
EXCEPTION WHEN undefined_column THEN NULL;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- 4. Add CHECK constraint to task_sessions.status if missing
DO $$ BEGIN
    ALTER TABLE task_sessions DROP CONSTRAINT IF EXISTS task_sessions_status_check;
    ALTER TABLE task_sessions ADD CONSTRAINT task_sessions_status_check
        CHECK (status IN ('active', 'completed', 'abandoned'));
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

-- 5. Verify all tables exist (will error if any are missing)
SELECT 'users' AS tbl, count(*) FROM users
UNION ALL SELECT 'tasks', count(*) FROM tasks
UNION ALL SELECT 'submissions', count(*) FROM submissions
UNION ALL SELECT 'transactions', count(*) FROM transactions
UNION ALL SELECT 'task_sessions', count(*) FROM task_sessions
UNION ALL SELECT 'logs', count(*) FROM logs
UNION ALL SELECT 'promotions', count(*) FROM promotions
UNION ALL SELECT 'payment_requests', count(*) FROM payment_requests
UNION ALL SELECT 'referrals', count(*) FROM referrals
UNION ALL SELECT 'device_links', count(*) FROM device_links;
