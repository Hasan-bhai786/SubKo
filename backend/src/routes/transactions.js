const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, async (req, res) => {
    try {
        const { data, error } = await supabase.from('transactions').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(20);
        if (error) throw error;
        res.json(data);
    } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
