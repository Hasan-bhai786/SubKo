-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- USERS TABLE
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    points INT DEFAULT 0,
    referral_code TEXT UNIQUE NOT NULL,
    referred_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'banned')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TASKS TABLE
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    video_url TEXT NOT NULL,
    reward_points INT NOT NULL,
    is_vip BOOLEAN DEFAULT FALSE,
    required_watch_time INT NOT NULL, -- in seconds
    mcq_question TEXT NOT NULL,
    mcq_options JSONB NOT NULL,
    mcq_answer TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- SUBMISSIONS TABLE
CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    screenshot_url TEXT NOT NULL,
    image_hash TEXT, -- For duplicate detection
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, task_id)
);

-- PROMOTIONS TABLE (with MCQ for anti-cheat)
CREATE TABLE IF NOT EXISTS promotions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    video_url TEXT NOT NULL,
    mcq_question TEXT,
    mcq_options JSONB,   -- e.g. ["Word A", "Word B", "Word C", "Word D"]
    mcq_answer TEXT,     -- correct option text
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MIGRATION: Add MCQ columns to existing promotions table (run if table already exists)
-- ALTER TABLE promotions ADD COLUMN IF NOT EXISTS mcq_question TEXT;
-- ALTER TABLE promotions ADD COLUMN IF NOT EXISTS mcq_options JSONB;
-- ALTER TABLE promotions ADD COLUMN IF NOT EXISTS mcq_answer TEXT;

-- FUNCTION: Process task approval and distribute points
-- NOTE: Referral bonus is 2 points (not 50). This is handled in server.js directly.
CREATE OR REPLACE FUNCTION approve_submission(sub_id UUID) RETURNS void AS $$
DECLARE
    v_user_id UUID;
    v_task_id UUID;
    v_reward INT;
    v_is_vip BOOLEAN;
BEGIN
    SELECT user_id, task_id INTO v_user_id, v_task_id FROM submissions WHERE id = sub_id AND status = 'pending';
    IF NOT FOUND THEN RETURN; END IF;

    UPDATE submissions SET status = 'approved' WHERE id = sub_id;

    SELECT reward_points, is_vip INTO v_reward, v_is_vip FROM tasks WHERE id = v_task_id;
    IF v_is_vip THEN v_reward := v_reward * 2; END IF;

    -- Credit points to user
    UPDATE users SET points = points + v_reward WHERE id = v_user_id;

    -- Log transaction
    INSERT INTO transactions (user_id, amount, type, description) 
    VALUES (v_user_id, v_reward, 'earn', 'Task completed: ' || v_task_id);
END;
$$ LANGUAGE plpgsql;
