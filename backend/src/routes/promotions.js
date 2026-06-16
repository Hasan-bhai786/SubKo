const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimit');

router.post('/request', apiLimiter, authMiddleware, async (req, res) => {
    const { title, videoUrl, mcqQuestion, mcqOptions, mcqAnswer, isVip, platform } = req.body;
    const COST = isVip ? 200 : 49;
    const promoPlatform = platform === 'instagram' ? 'instagram' : 'youtube';

    if (!title || !videoUrl || !mcqQuestion || !mcqOptions || !mcqAnswer) {
        return res.status(400).json({ error: 'Missing required fields: title, videoUrl, mcqQuestion, mcqOptions, mcqAnswer' });
    }

    try {
        const { data: user } = await supabase.from('users').select('points').eq('id', req.user.id).single();
        if (user.points < COST) throw new Error(`Insufficient balance. You need ${COST} points.`);

        // Deduct points atomically
        const { error: deductErr } = await supabase.rpc('credit_points', { user_uuid: req.user.id, amount: -COST });
        if (deductErr) throw new Error('Failed to deduct points');

        await supabase.from('transactions').insert([{
            user_id: req.user.id, type: 'spend', amount: -COST,
            description: `${isVip ? 'VIP ' : ''}Channel Promotion Request: ${videoUrl}`
        }]);

        // Store full promotion with MCQ data
        const { error: promoErr } = await supabase.from('promotions').insert([{
            user_id: req.user.id,
            title,
            video_url: videoUrl,
            mcq_question: mcqQuestion,
            mcq_options: mcqOptions,  // JSONB array
            mcq_answer: mcqAnswer,
            is_vip: isVip || false,
            platform: promoPlatform,
            status: 'approved'
        }]);
        if (promoErr) throw promoErr;

        // Auto-list the task immediately
        const { error: taskErr } = await supabase.from('tasks').insert([{
            title,
            video_url: videoUrl,
            reward_points: 10,
            is_vip: isVip || false,
            platform: promoPlatform,
            required_watch_time: 180, // 3 minutes
            mcq_question: mcqQuestion,
            mcq_options: mcqOptions,
            mcq_answer: mcqAnswer,
            is_active: true
        }]);
        if (taskErr) throw taskErr;

        res.json({ message: 'Promotion published and task listed successfully.' });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
