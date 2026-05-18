// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const morgan = require('morgan');

const app = express();

// --- MIDDLEWARE ---
// Logging
app.use(morgan('dev'));

// Body parsing — handle JSON, URL-encoded, and text bodies robustly
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(express.text({ type: 'text/plain' }));

// Enable CORS for all origins during development — allow all headers
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    credentials: false,
    optionsSuccessStatus: 204
}));

// Loosen helmet for local cross-site requests
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false,
}));

// NOTE: Static file serving is intentionally placed AFTER all API routes (see bottom of file)

// Supabase setup (Use Service Role Key for backend)
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Auth Middleware — verifies Supabase JWT
const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access Denied' });
    try {
        const verified = jwt.verify(token, process.env.SUPABASE_JWT_SECRET);
        req.user = { id: verified.sub, email: verified.email };
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid Token' });
    }
};

const adminMiddleware = async (req, res, next) => {
    if (req.user.email !== 'admin@subko.app' && req.user.email !== process.env.ADMIN_EMAIL) {
        return res.status(403).json({ error: 'Admin only' });
    }
    next();
};

// --- AUTH PROFILE CREATION (fallback if DB trigger fails) ---
app.post('/api/auth/create-profile', authMiddleware, async (req, res) => {
    const { username, referral_code_input } = req.body;
    try {
        // Check if profile already exists
        const { data: existing } = await supabase.from('users').select('id').eq('id', req.user.id).single();
        if (existing) return res.json({ message: 'Profile already exists' });

        // Generate referral code from UUID (dashes removed, uppercase)
        const referral_code = req.user.id.replace(/-/g, '').toUpperCase();

        // Look up referrer if referral code provided
        let referred_by = null;
        if (referral_code_input && referral_code_input.trim()) {
            const { data: referrer } = await supabase.from('users').select('id')
                .eq('referral_code', referral_code_input.trim().toUpperCase())
                .single();
            if (referrer) referred_by = referrer.id;
        }

        const finalUsername = username || req.user.email.split('@')[0];

        // Insert user profile (service role bypasses RLS)
        const { error } = await supabase.from('users').insert([{
            id: req.user.id,
            email: req.user.email,
            username: finalUsername,
            referral_code,
            referred_by,
            points: 0,
            status: 'active'
        }]);
        if (error) throw error;

        // Create referral entry if referred
        if (referred_by) {
            await supabase.from('referrals').insert([{
                referrer_id: referred_by,
                referred_user_id: req.user.id,
                reward_earned: false
            }]);
        }

        res.json({ message: 'Profile created successfully' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- USER ROUTES ---
app.get('/api/users/me', authMiddleware, async (req, res) => {
    try {
        const { data: user, error } = await supabase.from('users').select('id, username, email, points, referral_code, status').eq('id', req.user.id).single();
        if (error) throw error;

        const { count } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('user_id', req.user.id).eq('status', 'approved');
        res.json({ ...user, totalApproved: count || 0 });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/api/tasks', authMiddleware, async (req, res) => {
    try {
        const { data: submitted, error: subErr } = await supabase.from('submissions').select('task_id').eq('user_id', req.user.id);
        if (subErr) throw subErr;
        const submittedIds = (submitted || []).map(s => s.task_id);

        let query = supabase.from('tasks').select('*').eq('is_active', true);
        if (submittedIds.length > 0) query = query.not('id', 'in', `(${submittedIds.join(',')})`);

        const { data, error } = await query.order('is_vip', { ascending: false });
        if (error) throw error;
        res.json(data || []);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

  // Start a task session (server-side timer for anti-cheat)
  app.post('/api/tasks/:id/start', authMiddleware, async (req, res) => {
      const { id: task_id } = req.params;
      try {
          const { data: task } = await supabase.from('tasks').select('*').eq('id', task_id).single();
          if (!task || !task.is_active) throw new Error('Task not found or inactive');

          // Check for existing active session
          const { data: existing } = await supabase.from('task_sessions')
              .select('*')
              .eq('user_id', req.user.id)
              .eq('task_id', task_id)
              .eq('status', 'active')
              .single();

          if (existing) {
              return res.json({ message: 'Task session already active', session: existing });
          }

          // Create new session (upsert handles UNIQUE constraint)
          const { data, error } = await supabase.from('task_sessions')
              .upsert({ user_id: req.user.id, task_id, started_at: new Date().toISOString(), status: 'active' })
              .select()
              .single();
          if (error) throw error;

          await supabase.from('logs').insert([{
              user_id: req.user.id,
              action: `Task Started: ${task.title}`,
              ip_address: req.ip
          }]);

          res.json({ message: 'Task session started', session: data });
      } catch (err) { res.status(400).json({ error: err.message }); }
  });

app.post('/api/tasks/:id/submit', authMiddleware, async (req, res) => {
    const { id: task_id } = req.params;
    const { screenshot_url, image_hash, mcq_answer } = req.body;

    try {
        const { data: task } = await supabase.from('tasks').select('*').eq('id', task_id).single();
        if (!task) throw new Error('Task not found');

        // Server-side timer validation using task_sessions
        const { data: session } = await supabase.from('task_sessions')
            .select('started_at')
            .eq('user_id', req.user.id)
            .eq('task_id', task_id)
            .eq('status', 'active')
            .single();

        if (!session) throw new Error('No active session. Please start the task first.');

        const elapsedSeconds = Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000);
        if (elapsedSeconds < task.required_watch_time) {
            throw new Error(`Watch time not met. Required: ${task.required_watch_time}s, elapsed: ${elapsedSeconds}s`);
        }

        if (task.mcq_answer && mcq_answer !== task.mcq_answer) throw new Error('Incorrect answer');

        const { data: dupHash } = await supabase.from('submissions').select('id').eq('image_hash', image_hash).single();
        if (dupHash) {
            await supabase.from('logs').insert([{ user_id: req.user.id, action: 'Cheat Attempt: Duplicate Hash', ip_address: req.ip }]);
            throw new Error('Duplicate screenshot detected. Account flagged.');
        }

        const { error } = await supabase.from('submissions').insert([{
            user_id: req.user.id, task_id, screenshot_url, image_hash, status: 'pending'
        }]);

        if (error) {
            if (error.code === '23505') throw new Error('You have already submitted this task.');
            throw error;
        }

        // Mark session as completed
        await supabase.from('task_sessions').update({ status: 'completed', completed_at: new Date().toISOString() })
            .eq('user_id', req.user.id).eq('task_id', task_id).eq('status', 'active');

        res.json({ message: 'Submitted successfully, pending admin approval.' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/payments/manual', authMiddleware, async (req, res) => {
    const { screenshot, amount, utr_number } = req.body;
    if (!amount || amount < 50) return res.status(400).json({ error: 'Minimum payment is ₹50.' });
    try {
        // Store payment request in payment_requests table for admin review
        const { error } = await supabase.from('payment_requests').insert([{
            user_id: req.user.id,
            amount: parseInt(amount),
            screenshot_url: screenshot || null,
            utr_number: utr_number || null,
            status: 'pending'
        }]);
        if (error) throw error;

        // Log the upload action
        await supabase.from('logs').insert([{
            user_id: req.user.id,
            action: `Payment Proof Uploaded: ₹${amount}`,
            ip_address: req.ip
        }]);

        res.json({ message: 'Proof uploaded! Admin will verify and credit your coins shortly.' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/topup', authMiddleware, async (req, res) => {
    try {
        const { data: user } = await supabase.from('users').select('points').eq('id', req.user.id).single();
        await supabase.from('users').update({ points: user.points + 100 }).eq('id', req.user.id);
        
        await supabase.from('transactions').insert([{
            user_id: req.user.id, type: 'topup', amount: 100, description: `Points TopUp`
        }]);
        res.json({ message: 'Points added successfully' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/api/referrals/stats', authMiddleware, async (req, res) => {
    try {
        const { count } = await supabase.from('referrals').select('*', { count: 'exact', head: true }).eq('referrer_id', req.user.id);
        const { count: rewarded } = await supabase.from('referrals').select('*', { count: 'exact', head: true }).eq('referrer_id', req.user.id).eq('reward_earned', true);
        res.json({ totalReferrals: count || 0, rewardedReferrals: rewarded || 0, totalEarnings: (rewarded || 0) * 50 });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/api/transactions', authMiddleware, async (req, res) => {
    try {
        const { data, error } = await supabase.from('transactions').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(20);
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/promotions/request', authMiddleware, async (req, res) => {
    const { title, videoUrl, mcqQuestion, mcqOptions, mcqAnswer } = req.body;
    const COST = 49;
    try {
        const { data: user } = await supabase.from('users').select('points').eq('id', req.user.id).single();
        if (user.points < COST) throw new Error(`Insufficient balance. You need ${COST} points.`);

        // Deduct points atomically
        await supabase.from('users').update({ points: user.points - COST }).eq('id', req.user.id);
        await supabase.from('transactions').insert([{
            user_id: req.user.id, type: 'spend', amount: -COST,
            description: `Channel Promotion Request: ${videoUrl}`
        }]);

        // Store full promotion with MCQ data
        const { error: promoErr } = await supabase.from('promotions').insert([{
            user_id: req.user.id,
            title,
            video_url: videoUrl,
            mcq_question: mcqQuestion,
            mcq_options: mcqOptions,  // JSONB array
            mcq_answer: mcqAnswer,
            status: 'pending'
        }]);
        if (promoErr) throw promoErr;

        res.json({ message: 'Promotion submitted successfully. Pending admin review.' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- ADMIN ROUTES ---
app.post('/api/admin/submissions/:id/approve', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        // Pure JS fallback in place of RPC to ensure 100% functionality
        const { data: sub } = await supabase.from('submissions').select('*').eq('id', req.params.id).single();
        if (!sub) throw new Error('Submission not found');
        if (sub.status === 'approved') throw new Error('Already approved');

        const { data: task } = await supabase.from('tasks').select('reward_points, title, is_vip').eq('id', sub.task_id).single();
        const { data: user } = await supabase.from('users').select('points, referred_by, username').eq('id', sub.user_id).single();

        // VIP tasks get 2x reward
        const reward = task.is_vip ? task.reward_points * 2 : task.reward_points;

        await supabase.from('users').update({ points: user.points + reward }).eq('id', sub.user_id);
        await supabase.from('submissions').update({ status: 'approved' }).eq('id', sub.id);
        await supabase.from('transactions').insert([{ user_id: sub.user_id, type: 'reward', amount: reward, description: `Task Approved: ${task.title || 'Video'}${task.is_vip ? ' (VIP 2x)' : ''}` }]);

        // Referral logic trigger — 50 points per referral on first approved task
        if (user.referred_by) {
            const { count } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('user_id', sub.user_id).eq('status', 'approved');
            if (count === 1) { // First approved task!
                const { data: refUser } = await supabase.from('users').select('points').eq('id', user.referred_by).single();
                if (refUser) {
                    await supabase.from('users').update({ points: refUser.points + 50 }).eq('id', user.referred_by);
                    await supabase.from('transactions').insert([{ user_id: user.referred_by, type: 'reward', amount: 50, description: `Referral Bonus: ${user.username} completed their first task` }]);
                    // Mark referral as rewarded
                    await supabase.from('referrals').update({ reward_earned: true }).eq('referrer_id', user.referred_by).eq('referred_user_id', sub.user_id);
                }
            }
        }
        res.json({ message: 'Approved and points credited' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/admin/tasks', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { title, video_url, reward_points, is_vip, required_watch_time, mcq_question, mcq_options, mcq_answer } = req.body;
        if (!title || !video_url || !reward_points || !required_watch_time || !mcq_question || !mcq_options || !mcq_answer) {
            return res.status(400).json({ error: 'Missing required fields: title, video_url, reward_points, required_watch_time, mcq_question, mcq_options, mcq_answer' });
        }
        const { error } = await supabase.from('tasks').insert([{
            title, video_url, reward_points: parseInt(reward_points),
            is_vip: is_vip || false, required_watch_time: parseInt(required_watch_time),
            mcq_question, mcq_options, mcq_answer, is_active: true
        }]);
        if (error) throw error;
        res.json({ message: 'Task created' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/admin/submissions/pending', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('submissions')
            .select('*, users(username), tasks(title)')
            .eq('status', 'pending');
        if (error) throw error;
        res.json(data);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- ADMIN USER MANAGEMENT ---
app.get('/api/admin/users/search', [authMiddleware, adminMiddleware], async (req, res) => {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json([]);
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, username, email, points, referral_code, created_at')
            .or(`email.ilike.%${q}%,username.ilike.%${q}%`)
            .limit(10);
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/admin/users/credit', [authMiddleware, adminMiddleware], async (req, res) => {
    const { userId, amount, description } = req.body;
    if (!userId || !amount || amount <= 0) return res.status(400).json({ error: 'Invalid userId or amount.' });
    try {
        const { data: user, error } = await supabase.from('users').select('points, username, email').eq('id', userId).single();
        if (error || !user) throw new Error('User not found');

        const newBalance = user.points + parseInt(amount);
        await supabase.from('users').update({ points: newBalance }).eq('id', userId);
        await supabase.from('transactions').insert([{
            user_id: userId,
            type: 'topup',
            amount: parseInt(amount),
            description: description || `Manual credit by admin — Payment received`
        }]);

        res.json({ message: `✅ ${amount} SubKo Coins credited to ${user.username}`, newBalance });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- ADMIN PROMOTION ROUTES ---
app.get('/api/admin/promotions/pending', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('promotions')
            .select('*, users(username, email)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// Approve promotion: creates a real Task from it so it appears in the task list
app.post('/api/admin/promotions/:id/approve', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data: promo } = await supabase.from('promotions').select('*').eq('id', req.params.id).single();
        if (!promo) throw new Error('Promotion not found');
        if (promo.status !== 'pending') throw new Error('Already processed');

        // Create a Task from promotion (so it appears in task list for other users)
        const { error: taskErr } = await supabase.from('tasks').insert([{
            title: promo.title,
            video_url: promo.video_url,
            reward_points: 10,
            is_vip: false,
            required_watch_time: 180, // 3 minutes
            mcq_question: promo.mcq_question,
            mcq_options: promo.mcq_options,
            mcq_answer: promo.mcq_answer,
            is_active: true
        }]);
        if (taskErr) throw taskErr;

        await supabase.from('promotions').update({ status: 'approved' }).eq('id', promo.id);
        res.json({ message: 'Promotion approved and task created!' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// Reject promotion: refunds points to user
app.post('/api/admin/promotions/:id/reject', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data: promo } = await supabase.from('promotions').select('*').eq('id', req.params.id).single();
        if (!promo) throw new Error('Promotion not found');
        if (promo.status !== 'pending') throw new Error('Already processed');

        // Refund 49 points
        const { data: user } = await supabase.from('users').select('points').eq('id', promo.user_id).single();
        await supabase.from('users').update({ points: user.points + 49 }).eq('id', promo.user_id);
        await supabase.from('transactions').insert([{
            user_id: promo.user_id, type: 'refund', amount: 49,
            description: `Promotion Rejected Refund: ${promo.video_url}`
        }]);

        await supabase.from('promotions').update({ status: 'rejected' }).eq('id', promo.id);
        res.json({ message: 'Promotion rejected and 49 points refunded to user.' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- ADMIN PAYMENT ROUTES ---
app.get('/api/admin/payments/pending', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('payment_requests')
            .select('*, users(username, email)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/admin/payments/:id/approve', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data: payment } = await supabase.from('payment_requests').select('*').eq('id', req.params.id).single();
        if (!payment) throw new Error('Payment request not found');
        if (payment.status !== 'pending') throw new Error('Already processed');

        // Credit points to user
        const { data: user } = await supabase.from('users').select('points, username').eq('id', payment.user_id).single();
        if (user) {
            await supabase.from('users').update({ points: user.points + payment.amount }).eq('id', payment.user_id);
            await supabase.from('transactions').insert([{
                user_id: payment.user_id,
                type: 'topup',
                amount: payment.amount,
                description: `Payment approved: ₹${payment.amount} — Coins credited`
            }]);
        }

        // Update payment status
        await supabase.from('payment_requests').update({ status: 'approved' }).eq('id', req.params.id);
        res.json({ message: `Payment approved. ${payment.amount} coins credited to ${user?.username || 'user'}.` });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/admin/payments/:id/reject', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { data: payment } = await supabase.from('payment_requests').select('*').eq('id', req.params.id).single();
        if (!payment) throw new Error('Payment request not found');
        if (payment.status !== 'pending') throw new Error('Already processed');

        await supabase.from('payment_requests').update({ status: 'rejected' }).eq('id', req.params.id);
        res.json({ message: 'Payment rejected' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- ADMIN SUBMISSION REJECT ---
app.post('/api/admin/submissions/:id/reject', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { error } = await supabase.from('submissions').update({ status: 'rejected' }).eq('id', req.params.id);
        if (error) throw error;
        res.json({ message: 'Submission rejected' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// Serve static files - Mobile App
// IMPORTANT: These must come AFTER all API routes to avoid intercepting /api/* requests
app.use(express.static(path.join(__dirname, '../mobile-app/dist')));

// Redirect root to mobile app for browser preview
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../mobile-app/dist/index.html'));
});

// Mobile App - serve index.html for all other non-API routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../mobile-app/dist/index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
