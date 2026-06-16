const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// All admin routes require auth + admin check
router.use(authMiddleware, adminMiddleware);

// --- SUBMISSION ROUTES ---

router.post('/submissions/:id/approve', async (req, res) => {
    try {
        const { data: sub } = await supabase.from('submissions').select('*').eq('id', req.params.id).single();
        if (!sub) throw new Error('Submission not found');
        if (sub.status === 'approved') throw new Error('Already approved');

        const { data: task } = await supabase.from('tasks').select('reward_points, title, is_vip').eq('id', sub.task_id).single();
        const { data: user } = await supabase.from('users').select('referred_by, username').eq('id', sub.user_id).single();

        // VIP tasks get 2x reward
        const reward = task.is_vip ? task.reward_points * 2 : task.reward_points;

        // Credit points atomically
        const { error: creditErr } = await supabase.rpc('credit_points', { user_uuid: sub.user_id, amount: reward });
        if (creditErr) throw new Error('Failed to credit points');

        await supabase.from('submissions').update({ status: 'approved' }).eq('id', sub.id);
        await supabase.from('transactions').insert([{ user_id: sub.user_id, type: 'reward', amount: reward, description: `Task Approved: ${task.title || 'Video'}${task.is_vip ? ' (VIP 2x)' : ''}` }]);

        // Referral logic trigger — check referral record (not count) to avoid race condition
        if (user.referred_by) {
            const { data: referral } = await supabase.from('referrals')
                .select('reward_earned')
                .eq('referrer_id', user.referred_by)
                .eq('referred_user_id', sub.user_id)
                .single();

            if (referral && !referral.reward_earned) {
                // Atomic update: only set reward_earned if it's currently false
                const { data: updated, error: refErr } = await supabase.from('referrals')
                    .update({ reward_earned: true })
                    .eq('referrer_id', user.referred_by)
                    .eq('referred_user_id', sub.user_id)
                    .eq('reward_earned', false)
                    .select();

                if (!refErr && updated && updated.length > 0) {
                    await supabase.rpc('credit_points', { user_uuid: user.referred_by, amount: 5 });
                    await supabase.from('transactions').insert([{ user_id: user.referred_by, type: 'reward', amount: 5, description: `Referral Bonus: ${user.username} completed their first task` }]);
                }
            }
        }
        res.json({ message: 'Approved and points credited' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/submissions/:id/reject', async (req, res) => {
    try {
        const { error } = await supabase.from('submissions').update({ status: 'rejected' }).eq('id', req.params.id);
        if (error) throw error;
        res.json({ message: 'Submission rejected' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.get('/submissions/pending', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('submissions')
            .select('*, users(username), tasks(title)')
            .eq('status', 'pending')
            .order('created_at', { ascending: true })
            .limit(50); // Hard limit to prevent overload
        if (error) throw error;
        res.json(data);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- TASK ROUTES ---

router.post('/tasks', async (req, res) => {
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

router.get('/tasks', async (req, res) => {
    try {
        const { data, error } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/tasks/:id/toggle', async (req, res) => {
    try {
        const { data: task } = await supabase.from('tasks').select('is_active').eq('id', req.params.id).single();
        const { error } = await supabase.from('tasks').update({ is_active: !task.is_active }).eq('id', req.params.id);
        if (error) throw error;
        res.json({ message: `Task ${!task.is_active ? 'activated' : 'paused'}`, is_active: !task.is_active });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.delete('/tasks/:id', async (req, res) => {
    try {
        const { error } = await supabase.from('tasks').delete().eq('id', req.params.id);
        if (error) throw error;
        res.json({ message: 'Task deleted' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- USER MANAGEMENT ROUTES ---

router.get('/users/search', async (req, res) => {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json([]);
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, username, email, points, referral_code, created_at, status')
            .or(`email.ilike.%${q}%,username.ilike.%${q}%`)
            .limit(10);
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/users/:id/ban', async (req, res) => {
    const { id } = req.params;
    const { action } = req.body; // 'ban' or 'unban'
    try {
        const status = action === 'unban' ? 'active' : 'banned';
        const { data, error } = await supabase
            .from('users')
            .update({ status })
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        
        await supabase.from('logs').insert([{
            user_id: req.user.id,
            action: 'admin_user_status_change',
            metadata: { target_user: id, new_status: status }
        }]);

        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/users/credit', async (req, res) => {
    const { userId, amount, description } = req.body;
    const creditAmount = Number(amount);
    if (!userId || isNaN(creditAmount) || !Number.isInteger(creditAmount) || creditAmount === 0) {
        return res.status(400).json({ error: 'Invalid userId or amount (must be a non-zero whole number).' });
    }
    try {
        const { data: user, error } = await supabase.from('users').select('username, email').eq('id', userId).single();
        if (error || !user) throw new Error('User not found');
        const { error: creditErr } = await supabase.rpc('credit_points', { user_uuid: userId, amount: creditAmount });
        if (creditErr) throw new Error('Failed to credit points');

        await supabase.from('transactions').insert([{
            user_id: userId,
            type: 'topup',
            amount: creditAmount,
            description: description || `Manual credit by admin — Payment received`
        }]);

        const { data: updated } = await supabase.from('users').select('points').eq('id', userId).single();
        res.json({ message: `${amount} SubKo BUG's credited to ${user.username}`, newBalance: updated?.points });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- PROMOTION ROUTES ---

router.get('/promotions/pending', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('promotions')
            .select('*, users(username, email)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false })
            .limit(50); // Hard limit
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// Approve promotion: creates a real Task from it so it appears in the task list
router.post('/promotions/:id/approve', async (req, res) => {
    try {
        const { data: promo } = await supabase.from('promotions').select('*').eq('id', req.params.id).single();
        if (!promo) throw new Error('Promotion not found');
        if (promo.status !== 'pending') throw new Error('Already processed');

        // Create a Task from promotion (so it appears in task list for other users)
        const { error: taskErr } = await supabase.from('tasks').insert([{
            title: promo.title,
            video_url: promo.video_url,
            reward_points: 10,
            is_vip: promo.is_vip || false,
            platform: promo.platform || 'youtube',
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
router.post('/promotions/:id/reject', async (req, res) => {
    try {
        const { data: promo } = await supabase.from('promotions').select('*').eq('id', req.params.id).single();
        if (!promo) throw new Error('Promotion not found');
        if (promo.status !== 'pending') throw new Error('Already processed');

        const refundAmount = promo.is_vip ? 200 : 49;

        // Refund points atomically
        await supabase.rpc('credit_points', { user_uuid: promo.user_id, amount: refundAmount });
        await supabase.from('transactions').insert([{
            user_id: promo.user_id, type: 'refund', amount: refundAmount,
            description: `Promotion Rejected Refund: ${promo.video_url}`
        }]);

        await supabase.from('promotions').update({ status: 'rejected' }).eq('id', promo.id);
        res.json({ message: `Promotion rejected and ${refundAmount} points refunded to user.` });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- PAYMENT ROUTES ---

router.get('/payments/pending', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('payment_requests')
            .select('*, users(username, email)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false })
            .limit(50); // Hard limit
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/payments/:id/approve', async (req, res) => {
    try {
        const { data: payment } = await supabase.from('payment_requests').select('*').eq('id', req.params.id).single();
        if (!payment) throw new Error('Payment request not found');
        if (payment.status !== 'pending') throw new Error('Already processed');

        // Credit points to user atomically
        const { data: user } = await supabase.from('users').select('username').eq('id', payment.user_id).single();
        await supabase.rpc('credit_points', { user_uuid: payment.user_id, amount: payment.amount });
        await supabase.from('transactions').insert([{
            user_id: payment.user_id,
            type: 'topup',
            amount: payment.amount,
            description: `Payment approved: ₹${payment.amount} — BUG's credited`
        }]);

        // Update payment status
        await supabase.from('payment_requests').update({ status: 'approved' }).eq('id', req.params.id);
        res.json({ message: `Payment approved. ${payment.amount} BUG's credited to ${user?.username || 'user'}.` });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/payments/:id/reject', async (req, res) => {
    try {
        const { data: payment } = await supabase.from('payment_requests').select('*').eq('id', req.params.id).single();
        if (!payment) throw new Error('Payment request not found');
        if (payment.status !== 'pending') throw new Error('Already processed');

        await supabase.from('payment_requests').update({ status: 'rejected' }).eq('id', req.params.id);
        res.json({ message: 'Payment rejected' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- DASHBOARD STATS ---
router.get('/stats', async (req, res) => {
    try {
        const { count: usersCount } = await supabase.from('users').select('*', { count: 'exact', head: true });
        const { count: submissionsCount } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('status', 'pending');
        const { count: paymentsCount } = await supabase.from('payment_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending');
        
        // Sum total points in circulation
        const { data: usersData } = await supabase.from('users').select('points');
        const totalPoints = usersData?.reduce((acc, u) => acc + (u.points || 0), 0) || 0;

        res.json({
            totalUsers: usersCount || 0,
            pendingSubmissions: submissionsCount || 0,
            pendingPayments: paymentsCount || 0,
            totalPoints
        });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- USER STATUS MANAGEMENT ---
router.post('/users/:id/status', async (req, res) => {
    const { status } = req.body;
    if (!['active', 'banned'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    try {
        const { error } = await supabase.from('users').update({ status }).eq('id', req.params.id);
        if (error) throw error;
        res.json({ message: `User status updated to ${status}` });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- ANALYTICS & LEDGER ROUTES ---
router.get('/analytics', async (req, res) => {
    try {
        const { count: usersCount } = await supabase.from('users').select('*', { count: 'exact', head: true });
        const { count: submissionsCount } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('status', 'pending');
        const { count: paymentsCount } = await supabase.from('payment_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending');
        
        // Sum total points in circulation
        const { data: usersData } = await supabase.from('users').select('points');
        const totalPoints = usersData?.reduce((acc, u) => acc + (u.points || 0), 0) || 0;

        // Fetch transactions from the last 6 months to build metrics & charts
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        const { data: txs, error: txsErr } = await supabase
            .from('transactions')
            .select('amount, type, created_at')
            .gte('created_at', sixMonthsAgo.toISOString())
            .order('created_at', { ascending: true });

        if (txsErr) throw txsErr;

        // Calculate aggregates
        let totalEarnedPoints = 0;
        let totalSpentPoints = 0;
        if (txs) {
            txs.forEach(tx => {
                if (['earn', 'reward', 'topup', 'refund'].includes(tx.type)) {
                    totalEarnedPoints += tx.amount;
                } else if (tx.type === 'spend') {
                    totalSpentPoints += tx.amount;
                }
            });
        }

        // Setup chart Maps
        // Daily (Last 7 days)
        const dailyMap = {};
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            const label = d.toLocaleDateString('en-US', { weekday: 'short' });
            dailyMap[key] = { label, earned: 0, spent: 0 };
        }

        // Weekly (Last 4 weeks)
        const weeklyMap = {};
        for (let i = 3; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i * 7);
            const startOfWeek = new Date(d);
            const day = startOfWeek.getDay();
            const diff = startOfWeek.getDate() - day;
            startOfWeek.setDate(diff);
            startOfWeek.setHours(0, 0, 0, 0);
            const key = startOfWeek.toISOString().split('T')[0];
            const label = `Wk of ${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
            weeklyMap[key] = { label, earned: 0, spent: 0, dateObj: new Date(startOfWeek) };
        }

        // Monthly (Last 6 months)
        const monthlyMap = {};
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const label = d.toLocaleDateString('en-US', { month: 'short' });
            monthlyMap[key] = { label, earned: 0, spent: 0 };
        }

        // Populate maps
        if (txs) {
            txs.forEach(tx => {
                const txDate = new Date(tx.created_at);
                const txDateStr = txDate.toISOString().split('T')[0];
                const isEarn = ['earn', 'reward', 'topup', 'refund'].includes(tx.type);
                const val = tx.amount;

                // Daily
                if (dailyMap[txDateStr]) {
                    if (isEarn) dailyMap[txDateStr].earned += val;
                    else dailyMap[txDateStr].spent += val;
                }

                // Weekly
                for (const [key, slot] of Object.entries(weeklyMap)) {
                    const slotStart = slot.dateObj;
                    const slotEnd = new Date(slotStart);
                    slotEnd.setDate(slotEnd.getDate() + 7);
                    if (txDate >= slotStart && txDate < slotEnd) {
                        if (isEarn) slot.earned += val;
                        else slot.spent += val;
                        break;
                    }
                }

                // Monthly
                const monthKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
                if (monthlyMap[monthKey]) {
                    if (isEarn) monthlyMap[monthKey].earned += val;
                    else monthlyMap[monthKey].spent += val;
                }
            });
        }

        const dailyChart = Object.keys(dailyMap).sort().map(k => ({ label: dailyMap[k].label, earned: dailyMap[k].earned, spent: dailyMap[k].spent }));
        const weeklyChart = Object.keys(weeklyMap).sort().map(k => ({ label: weeklyMap[k].label, earned: weeklyMap[k].earned, spent: weeklyMap[k].spent }));
        const monthlyChart = Object.keys(monthlyMap).sort().map(k => ({ label: monthlyMap[k].label, earned: monthlyMap[k].earned, spent: monthlyMap[k].spent }));

        res.json({
            stats: {
                totalUsers: usersCount || 0,
                pendingSubmissions: submissionsCount || 0,
                pendingPayments: paymentsCount || 0,
                totalPoints,
                totalEarnedPoints,
                totalSpentPoints
            },
            charts: {
                daily: dailyChart,
                weekly: weeklyChart,
                monthly: monthlyChart
            }
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.get('/transactions/export', async (req, res) => {
    try {
        // Restrict export to last 30 days to prevent huge queries
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const { data: txs, error } = await supabase
            .from('transactions')
            .select('id, amount, type, description, created_at, users(username, email)')
            .gte('created_at', thirtyDaysAgo.toISOString())
            .order('created_at', { ascending: false })
            .limit(5000); // hard limit of 5k rows per export

        if (error) throw error;

        const headers = ['Transaction ID', 'Date', 'User', 'Email', 'Type', "Amount (BUG's)", 'Description'];
        const rows = (txs || []).map(tx => [
            tx.id,
            new Date(tx.created_at).toISOString(),
            tx.users?.username || 'N/A',
            tx.users?.email || 'N/A',
            tx.type,
            tx.amount,
            `"${(tx.description || '').replace(/"/g, '""')}"`
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        res.json({ csv: csvContent });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.get('/logs', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('logs')
            .select('*, users(username, email)')
            .order('created_at', { ascending: false })
            .limit(100);
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;

