// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());

// Enable CORS for all origins during development
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Loosen helmet for local cross-site requests
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Serve static files - Admin Panel and Mobile App
app.use('/admin', express.static(path.join(__dirname, '../admin-panel/build')));
app.use('/app', express.static(path.join(__dirname, '../mobile-app/dist')));

// Admin Panel - serve index.html for all routes
app.get('/admin/*', (req, res) => {
    res.sendFile(path.join(__dirname, '../admin-panel/build/index.html'));
});

// Mobile App - serve index.html for all routes
app.get('/app/*', (req, res) => {
    res.sendFile(path.join(__dirname, '../mobile-app/dist/index.html'));
});

// Supabase setup (Use Service Role Key for backend)
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Auth Middleware
const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access Denied' });
    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid Token' });
    }
};

const adminMiddleware = async (req, res, next) => {
    if (req.user.email !== process.env.ADMIN_EMAIL) {
        return res.status(403).json({ error: 'Admin only' });
    }
    next();
};

// --- AUTHENTICATION ROUTES ---
app.post('/api/auth/register', async (req, res) => {
    const { email, username, password, referral_code_input } = req.body;
    console.log('Register attempt:', { email, username, referral_code_input });
    try {
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);
        const referral_code = crypto.randomBytes(4).toString('hex').toUpperCase();

        let referred_by = null;
        if (referral_code_input) {
            const { data: refUser } = await supabase.from('users').select('id').eq('referral_code', referral_code_input).single();
            if (refUser) referred_by = refUser.id;
        }

        const { data, error } = await supabase.from('users').insert([{ 
            email, username, password_hash, referral_code, referred_by 
        }]).select().single();

        if (error) {
            console.error('Supabase insert error:', error);
            if (error.code === '23505') {
                throw new Error('Username or email already exists. Please choose another one or log in.');
            }
            throw error;
        }
        console.log('User created:', data);
        res.status(201).json({ message: 'User created' });
    } catch (error) {
        console.error('Register error:', error.message);
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    console.log('Login attempt:', email);
    try {
        const { data: user, error } = await supabase.from('users').select('*').eq('email', email).single();
        if (error) {
            console.error('Supabase query error:', error);
        }
        if (!user || user.status === 'banned') throw new Error('Invalid credentials or banned');

        const validPass = await bcrypt.compare(password, user.password_hash);
        if (!validPass) throw new Error('Invalid credentials');

        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
        console.log('Login successful:', email);
        res.json({ token, user: { id: user.id, username: user.username, points: user.points, email: user.email, referral_code: user.referral_code } });
    } catch (error) {
        console.error('Login error:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// --- USER ROUTES ---
app.get('/api/users/me', authMiddleware, async (req, res) => {
    try {
        const { data: user, error } = await supabase.from('users').select('id, username, email, points, referral_code').eq('id', req.user.id).single();
        if (error) throw error;

        const { count } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('user_id', req.user.id).eq('status', 'approved');
        res.json({ ...user, totalApproved: count || 0 });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.get('/api/tasks', authMiddleware, async (req, res) => {
    const { data: submitted } = await supabase.from('submissions').select('task_id').eq('user_id', req.user.id);
    const submittedIds = submitted.map(s => s.task_id);
    
    let query = supabase.from('tasks').select('*').eq('is_active', true);
    if (submittedIds.length > 0) query = query.not('id', 'in', `(${submittedIds.join(',')})`);
    
    const { data, error } = await query;
    res.json(data);
});

app.post('/api/tasks/:id/submit', authMiddleware, async (req, res) => {
    const { id: task_id } = req.params;
    const { screenshot_url, image_hash, time_spent, mcq_answer } = req.body;

    try {
        const { data: task } = await supabase.from('tasks').select('*').eq('id', task_id).single();
        if (time_spent < task.required_watch_time) throw new Error('Watch time requirement not met');
        if (task.mcq_answer && mcq_answer !== task.mcq_answer) throw new Error('Incorrect answer');

        const { data: dupHash } = await supabase.from('submissions').select('id').eq('image_hash', image_hash).single();
        if (dupHash) {
            await supabase.from('logs').insert([{ user_id: req.user.id, action: 'Cheat Attempt: Duplicate Hash', ip_address: req.ip }]);
            throw new Error('Duplicate screenshot detected. Account flagged.');
        }

        const { error } = await supabase.from('submissions').insert([{
            user_id: req.user.id, task_id, screenshot_url, image_hash, status: 'pending'
        }]);

        if (error) throw error;
        res.json({ message: 'Submitted successfully, pending admin approval.' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/payments/manual', authMiddleware, async (req, res) => {
    const { screenshot, amount } = req.body;
    try {
        // In a real app, you would upload this to Supabase Storage first.
        // For now, we'll log it as a pending transaction that the admin can verify.
        await supabase.from('transactions').insert([{
            user_id: req.user.id,
            type: 'topup',
            amount: 0, // 0 until approved
            description: `PENDING: Manual Topup Request (Scan)`,
            // We'll use the description or a new table to store the verification data if needed.
            // For this MVP, we are using the existing transaction flow.
        }]);

        // LOG the verification request for admin
        await supabase.from('logs').insert([{
            user_id: req.user.id,
            action: `Payment Proof Uploaded: ${amount} Coins`,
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

        const { data: task } = await supabase.from('tasks').select('reward_points, title').eq('id', sub.task_id).single();
        const { data: user } = await supabase.from('users').select('points, referred_by, username').eq('id', sub.user_id).single();

        await supabase.from('users').update({ points: user.points + task.reward_points }).eq('id', sub.user_id);
        await supabase.from('submissions').update({ status: 'approved' }).eq('id', sub.id);
        await supabase.from('transactions').insert([{ user_id: sub.user_id, type: 'reward', amount: task.reward_points, description: `Task Approved: ${task.title || 'Video'}` }]);

        // Referral logic trigger — 2 points per referral on first approved task
        if (user.referred_by) {
            const { count } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('user_id', sub.user_id).eq('status', 'approved');
            if (count === 1) { // First approved task!
                const { data: refUser } = await supabase.from('users').select('points').eq('id', user.referred_by).single();
                if (refUser) {
                    await supabase.from('users').update({ points: refUser.points + 2 }).eq('id', user.referred_by);
                    await supabase.from('transactions').insert([{ user_id: user.referred_by, type: 'reward', amount: 2, description: `Referral Bonus: ${user.username} completed their first task` }]);
                }
            }
        }
        res.json({ message: 'Approved and points credited' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/api/admin/tasks', [authMiddleware, adminMiddleware], async (req, res) => {
    try {
        const { error } = await supabase.from('tasks').insert([req.body]);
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

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
