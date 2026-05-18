-- ============================================================
-- SubKo: Supabase Auth Migration — Phase 1
-- Run this ENTIRE script in Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- STEP 1: Create trigger function to auto-create user profile on auth signup
-- SECURITY DEFINER lets this function bypass RLS when inserting into public.users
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
    -- Extract metadata from Supabase Auth signup
    v_username := NEW.raw_user_meta_data->>'username';
    v_referral_input := NEW.raw_user_meta_data->>'referral_code_input';

    -- Generate a unique 8-char referral code from the user's UUID
    v_referral_code := UPPER(REPLACE(NEW.id::TEXT, '-', ''));

    -- Resolve referrer if a referral code was provided
    IF v_referral_input IS NOT NULL AND v_referral_input != '' THEN
        SELECT id INTO v_referrer_id
        FROM public.users
        WHERE referral_code = UPPER(TRIM(v_referral_input))
        LIMIT 1;
    END IF;

    -- Insert user profile (id matches auth.users.id)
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

    -- Create referral record if referred
    IF v_referrer_id IS NOT NULL THEN
        INSERT INTO public.referrals (referrer_id, referred_user_id, reward_earned)
        VALUES (v_referrer_id, NEW.id, FALSE);
    END IF;

    RETURN NEW;
END;
$$;

-- STEP 2: Create trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- STEP 3: Enable Row-Level Security on key tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- STEP 4: RLS Policies for users table
-- Users can read their own profile
CREATE POLICY "Users can read own profile"
    ON public.users FOR SELECT
    TO authenticated
    USING (id = auth.uid());

-- Users can update their own profile (points/status managed by backend via service_role)
CREATE POLICY "Users can update own profile"
    ON public.users FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- STEP 5: RLS Policies for tasks table
-- Any authenticated user can read active tasks
CREATE POLICY "Authenticated users can read active tasks"
    ON public.tasks FOR SELECT
    TO authenticated
    USING (is_active = true);

-- STEP 6: RLS Policies for submissions table
-- Users can insert their own submissions
CREATE POLICY "Users can insert own submissions"
    ON public.submissions FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- Users can read their own submissions
CREATE POLICY "Users can read own submissions"
    ON public.submissions FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- STEP 7: RLS Policies for transactions table
-- Users can read their own transactions
CREATE POLICY "Users can read own transactions"
    ON public.transactions FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- STEP 8: Drop password_hash column (no longer needed with Supabase Auth)
ALTER TABLE public.users DROP COLUMN IF EXISTS password_hash;

-- STEP 9: Wipe existing test users (cascades to all child tables)
-- WARNING: This deletes ALL data. Only run on dev/staging.
DELETE FROM public.users;

-- STEP 10: Verify — run this separately to confirm
-- SELECT trigger_name, event_manipulation, event_object_table
-- FROM information_schema.triggers
-- WHERE trigger_name = 'on_auth_user_created';

-- ============================================================
-- AFTER RUNNING THIS SQL:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Create admin user: admin@subko.app / admin123
-- 3. Go to Authentication > Settings > Email
-- 4. DISABLE "Confirm email" for dev flow
-- ============================================================
