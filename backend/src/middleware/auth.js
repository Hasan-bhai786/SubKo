const jwt = require('jsonwebtoken');
const supabase = require('../lib/supabase');

const authMiddleware = async (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access Denied' });
    try {
        const secret = process.env.SUPABASE_JWT_SECRET || process.env.JWT_SECRET;
        if (!secret) {
            return res.status(500).json({ error: 'Server misconfigured: missing JWT secret' });
        }
        
        let verifiedUser = null;
        try {
            // 1. Try local JWT verification (works for custom admin HS256 tokens)
            const verified = jwt.verify(token, secret);
            verifiedUser = { id: verified.sub, email: verified.email };
        } catch (localErr) {
            // 2. Try remote Supabase verification (works for user ES256 tokens)
            const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
            if (authErr || !user) {
                return res.status(401).json({ error: 'Invalid Token' });
            }
            verifiedUser = { id: user.id, email: user.email };
        }

        req.user = verifiedUser;

        // Skip banned check for admin users (they may not have a users table row)
        const isAdmin = req.user.email === 'admin@subko.app' || req.user.email === process.env.ADMIN_EMAIL;
        if (!isAdmin) {
            const { data: userRow } = await supabase
                .from('users')
                .select('status')
                .eq('id', req.user.id)
                .single();

            if (userRow && userRow.status === 'banned') {
                return res.status(403).json({ error: 'User is banned' });
            }
        }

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

module.exports = { authMiddleware, adminMiddleware };

