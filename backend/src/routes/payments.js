const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { authMiddleware } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimit');

/**
 * POST /api/payments/verify-utr
 * Quick check: is this UTR already submitted? Returns {valid, duplicate}
 * Used by the mobile app before auto-submitting to avoid double-submission.
 */
router.post('/verify-utr', apiLimiter, authMiddleware, async (req, res) => {
    const { utr_number } = req.body;
    if (!utr_number || !utr_number.trim()) {
        return res.status(400).json({ error: 'UTR number is required.' });
    }
    const cleanUtr = utr_number.trim().toUpperCase();
    try {
        const { data: existing, error } = await supabase
            .from('payment_requests')
            .select('id, status')
            .eq('utr_number', cleanUtr)
            .in('status', ['pending', 'approved'])
            .maybeSingle();
        if (error) throw error;
        res.json({
            valid: !existing,          // true = safe to submit, false = already used
            duplicate: !!existing,
            status: existing?.status || null,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/payments/manual
 * Submit a payment proof. Both UTR number AND screenshot are REQUIRED.
 * Dual verification: screenshot proves actual payment, UTR enables admin cross-check.
 */
router.post('/manual', apiLimiter, authMiddleware, async (req, res) => {
    const { screenshot, amount, utr_number, auto_detected } = req.body;
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || !Number.isInteger(parsedAmount) || parsedAmount < 50) {
        return res.status(400).json({ error: 'Minimum payment is ₹50 (must be a whole number).' });
    }
    if (parsedAmount > 100000) {
        return res.status(400).json({ error: 'Maximum payment is ₹100,000.' });
    }
    if (!utr_number || !utr_number.trim()) {
        return res.status(400).json({ error: 'UTR / Transaction ID is required.' });
    }
    if (!screenshot || !screenshot.trim()) {
        return res.status(400).json({ error: 'Payment screenshot / receipt is required. Please upload proof of payment.' });
    }

    const cleanUtr = utr_number.trim().toUpperCase();

    try {
        // Check for duplicate UTR (pending or approved)
        const { data: existingPay, error: searchErr } = await supabase
            .from('payment_requests')
            .select('id')
            .eq('utr_number', cleanUtr)
            .in('status', ['pending', 'approved'])
            .maybeSingle();

        if (searchErr) throw searchErr;
        if (existingPay) {
            return res.status(400).json({ error: 'This UTR / Transaction ID has already been submitted.' });
        }

        // Store payment request — screenshot_url is optional (null for SMS auto-detected payments)
        const { error } = await supabase.from('payment_requests').insert([{
            user_id: req.user.id,
            amount: parsedAmount,
            screenshot_url: screenshot || null,
            utr_number: cleanUtr,
            status: 'pending',
        }]);
        if (error) throw error;

        // Log the action (note if auto-detected via SMS)
        await supabase.from('logs').insert([{
            user_id: req.user.id,
            action: `Payment Submitted: ₹${parsedAmount} | UTR: ${cleanUtr}${auto_detected ? ' | Auto-detected via SMS' : ''}`,
            ip_address: req.ip,
        }]);

        const msg = auto_detected
            ? 'Payment detected! Admin will verify the UTR and credit your BUG coins shortly. 🎉'
            : 'Proof uploaded! Admin will verify and credit your coins shortly.';

        res.json({ message: msg });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;

