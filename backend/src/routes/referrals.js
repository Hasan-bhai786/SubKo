const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware } = require('../middleware/auth');

router.get('/stats', authMiddleware, async (req, res) => {
    try {
        const { count } = await supabase.from('referrals').select('*', { count: 'exact', head: true }).eq('referrer_id', req.user.id);
        const { count: rewarded } = await supabase.from('referrals').select('*', { count: 'exact', head: true }).eq('referrer_id', req.user.id).eq('reward_earned', true);
        res.json({ totalReferrals: count || 0, rewardedReferrals: rewarded || 0, totalEarnings: (rewarded || 0) * 5 });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
