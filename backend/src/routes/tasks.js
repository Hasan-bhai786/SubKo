const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimit');

router.get('/', authMiddleware, async (req, res) => {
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
router.post('/:id/start', apiLimiter, authMiddleware, async (req, res) => {
    const { id: task_id } = req.params;
    try {
        const { data: task } = await supabase.from('tasks').select('*').eq('id', task_id).single();
        if (!task || !task.is_active) throw new Error('Task not found or inactive');

        // Expire stale sessions older than 24 hours
        await supabase.from('task_sessions').update({ status: 'abandoned' })
            .eq('user_id', req.user.id).eq('status', 'active')
            .lt('started_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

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

router.post('/:id/submit', apiLimiter, authMiddleware, async (req, res) => {
    const { id: task_id } = req.params;
    const { screenshot_url, image_hash, mcq_answer } = req.body;

    if (!screenshot_url || !image_hash) {
        return res.status(400).json({ error: 'Missing required fields: screenshot_url, image_hash' });
    }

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

        // Reject sessions older than 24 hours
        const sessionAge = Date.now() - new Date(session.started_at).getTime();
        if (sessionAge > 24 * 60 * 60 * 1000) {
            await supabase.from('task_sessions').update({ status: 'abandoned' })
                .eq('user_id', req.user.id).eq('task_id', task_id).eq('status', 'active');
            throw new Error('Session expired. Please start the task again.');
        }

        const elapsedSeconds = Math.floor(sessionAge / 1000);
        const toleranceSeconds = 3; // Network latency buffer
        if ((elapsedSeconds + toleranceSeconds) < task.required_watch_time) {
            throw new Error(`Watch time not met. Required: ${task.required_watch_time}s, elapsed: ${elapsedSeconds}s (including tolerance)`);
        }

        if (task.mcq_answer && mcq_answer !== task.mcq_answer) throw new Error('Incorrect answer');

        // Per-user duplicate hash check (not global, case-insensitive for robustness)
        const { data: dupHash } = await supabase.from('submissions').select('id')
            .eq('user_id', req.user.id).ilike('image_hash', image_hash).single();
        if (dupHash) {
            await supabase.from('logs').insert([{ user_id: req.user.id, action: 'Cheat Attempt: Duplicate Hash', ip_address: req.ip }]);
            throw new Error('You have already used this screenshot.');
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

module.exports = router;
