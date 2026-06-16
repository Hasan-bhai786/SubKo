-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- USERS TABLE (profile table — auth handled by Supabase Auth)
CREATE TABLE users (
    id UUID PRIMARY KEY,  -- Matches auth.users.id (no default — set by trigger)
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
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
    platform TEXT DEFAULT 'youtube' CHECK (platform IN ('youtube', 'instagram')),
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
    is_vip BOOLEAN DEFAULT FALSE,
    platform TEXT DEFAULT 'youtube' CHECK (platform IN ('youtube', 'instagram')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TRANSACTIONS TABLE (point ledger)
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    amount INT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('earn', 'spend', 'topup', 'refund', 'reward')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TASK SESSIONS TABLE (server-side timer tracking for anti-cheat)
CREATE TABLE IF NOT EXISTS task_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
    UNIQUE(user_id, task_id)
);

-- LOGS TABLE (cheat detection, IP tracking, abuse)
CREATE TABLE IF NOT EXISTS logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    ip_address TEXT,
    device_id TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fix column names if table was created with old schema
DO $$ BEGIN
    ALTER TABLE logs RENAME COLUMN event TO action;
EXCEPTION WHEN undefined_column THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE logs RENAME COLUMN details TO ip_address;
EXCEPTION WHEN undefined_column THEN NULL;
END $$;

-- PAYMENT REQUESTS TABLE (manual payment proof uploads)
CREATE TABLE IF NOT EXISTS payment_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    amount INT NOT NULL CHECK (amount >= 50),
    screenshot_url TEXT,
    utr_number TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- DEVICE LINKS TABLE (anti-cheat: detect multi-account on same device)
CREATE TABLE IF NOT EXISTS device_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- REFERRALS TABLE (track referral relationships and reward status)
CREATE TABLE IF NOT EXISTS referrals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    referrer_id UUID REFERENCES users(id) ON DELETE CASCADE,
    referred_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reward_earned BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- INDEXES for common query patterns
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_task_id ON submissions(task_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_image_hash ON submissions(image_hash);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_task_sessions_user_task ON task_sessions(user_id, task_id);
CREATE INDEX IF NOT EXISTS idx_task_sessions_status ON task_sessions(status);
CREATE INDEX IF NOT EXISTS idx_promotions_user_id ON promotions(user_id);
CREATE INDEX IF NOT EXISTS idx_promotions_status ON promotions(status);
CREATE INDEX IF NOT EXISTS idx_payment_requests_user_id ON payment_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred ON referrals(referred_user_id);
CREATE INDEX IF NOT EXISTS idx_logs_user_id ON logs(user_id);
CREATE INDEX IF NOT EXISTS idx_device_links_device ON device_links(device_id);
CREATE INDEX IF NOT EXISTS idx_device_links_user_id ON device_links(user_id);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- FUNCTION: Process task approval and distribute points
-- NOTE: Referral bonus is 50 points. This is handled in server.js directly.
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

-- Atomic points mutation function — prevents race conditions on concurrent updates
CREATE OR REPLACE FUNCTION credit_points(user_uuid UUID, amount INTEGER)
RETURNS VOID AS $$
BEGIN
    UPDATE users SET points = points + amount WHERE id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- SUPABASE AUTH: Trigger function + RLS
-- ============================================================

-- Trigger function: auto-creates user profile on auth.users INSERT
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_username TEXT;
    v_referral_input TEXT;
    v_referrer_id UUID;
    v_referral_code TEXT;
BEGIN
    v_username := NEW.raw_user_meta_data->>'username';
    v_referral_input := NEW.raw_user_meta_data->>'referral_code_input';
    v_referral_code := UPPER(REPLACE(NEW.id::TEXT, '-', ''));

    IF v_referral_input IS NOT NULL AND v_referral_input != '' THEN
        SELECT id INTO v_referrer_id
        FROM public.users
        WHERE referral_code = UPPER(TRIM(v_referral_input))
        LIMIT 1;
    END IF;

    INSERT INTO public.users (id, email, username, referral_code, referred_by, points, status)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(v_username, SPLIT_PART(NEW.email, '@', 1)),
        v_referral_code,
        v_referrer_id,
        0,
        'active'
    );

    IF v_referrer_id IS NOT NULL THEN
        INSERT INTO public.referrals (referrer_id, referred_user_id, reward_earned)
        VALUES (v_referrer_id, NEW.id, FALSE);
    END IF;

    RETURN NEW;
END;
$$;

-- Trigger: fires after new auth user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- ROW-LEVEL SECURITY — Enabled on ALL tables
-- ============================================================
-- NOTE: Backend uses SUPABASE_SERVICE_ROLE_KEY which bypasses RLS.
-- These policies only restrict direct client-side (anon key) access.

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_links ENABLE ROW LEVEL SECURITY;

-- ── Users ────────────────────────────────────────────────────
-- Users can READ their own profile only.
-- NO UPDATE policy — all profile mutations go through backend (service_role).
-- This prevents users from changing their own points/status via Supabase client.
CREATE POLICY "Users can read own profile"
    ON public.users FOR SELECT TO authenticated USING (id = auth.uid());

-- ── Tasks ────────────────────────────────────────────────────
CREATE POLICY "Authenticated users can read active tasks"
    ON public.tasks FOR SELECT TO authenticated USING (is_active = true);

-- ── Submissions ──────────────────────────────────────────────
CREATE POLICY "Users can insert own submissions"
    ON public.submissions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can read own submissions"
    ON public.submissions FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ── Transactions ─────────────────────────────────────────────
CREATE POLICY "Users can read own transactions"
    ON public.transactions FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ── Task Sessions ────────────────────────────────────────────
CREATE POLICY "Users can read own task sessions"
    ON public.task_sessions FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ── Promotions ───────────────────────────────────────────────
CREATE POLICY "Users can read own promotions"
    ON public.promotions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own promotions"
    ON public.promotions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ── Payment Requests ─────────────────────────────────────────
CREATE POLICY "Users can read own payment requests"
    ON public.payment_requests FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own payment requests"
    ON public.payment_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ── Referrals ────────────────────────────────────────────────
CREATE POLICY "Users can read own referrals"
    ON public.referrals FOR SELECT TO authenticated
    USING (referrer_id = auth.uid() OR referred_user_id = auth.uid());

-- ── Logs ─────────────────────────────────────────────────────
-- No client-side access at all — only backend (service_role) writes/reads logs.

-- ── Device Links ─────────────────────────────────────────────
-- No client-side access — only backend (service_role) manages device links.
