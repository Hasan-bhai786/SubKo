const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware } = require('../middleware/auth');

router.get('/me', authMiddleware, async (req, res) => {
    try {
        const isAdmin = req.user.email === 'admin@subko.app' || req.user.email === process.env.ADMIN_EMAIL;
        if (isAdmin || req.user.id === 'admin-fixed-id') {
            return res.json({
                id: 'admin-fixed-id',
                email: req.user.email,
                username: 'Admin',
                points: 0,
                referral_code: 'ADMIN',
                status: 'active',
                totalApproved: 0,
            });
        }

        const { data: user, error } = await supabase.from('users').select('id, username, email, points, referral_code, status').eq('id', req.user.id).single();
        if (error) throw error;

        const { count } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('user_id', req.user.id).eq('status', 'approved');
        res.json({ ...user, totalApproved: count || 0 });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

router.put('/me', authMiddleware, async (req, res) => {
    try {
        const { username } = req.body;
        if (!username || username.trim().length < 3) {
            return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
        }

        const isAdmin = req.user.email === 'admin@subko.app' || req.user.email === process.env.ADMIN_EMAIL;
        if (isAdmin || req.user.id === 'admin-fixed-id') {
            return res.status(400).json({ error: 'Admin username cannot be modified.' });
        }

        const { data: user, error } = await supabase
            .from('users')
            .update({ username: username.trim() })
            .eq('id', req.user.id)
            .select('id, username, email, points, referral_code, status')
            .single();

        if (error) throw error;

        const { count } = await supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('user_id', req.user.id).eq('status', 'approved');
        res.json({ ...user, totalApproved: count || 0 });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
