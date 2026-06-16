require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const morgan = require('morgan');

const app = express();

// Logging
app.use(morgan('dev'));

// Body parsing — handle JSON and URL-encoded bodies
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Enable CORS — restrict origin in production via CORS_ORIGIN env var
const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    credentials: corsOrigin !== '*',
    optionsSuccessStatus: 204
}));

// Loosen helmet for local cross-site requests
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false,
}));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/referrals', require('./routes/referrals'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/promotions', require('./routes/promotions'));
app.use('/api/admin', require('./routes/admin'));

// Global API Error Handler
app.use('/api', (err, req, res, next) => {
    console.error('Unhandled API Error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Serve static files - Mobile App
// IMPORTANT: These must come AFTER all API routes to avoid intercepting /api/* requests
app.use(express.static(path.join(__dirname, '../../mobile-app/dist')));

// Redirect root to mobile app for browser preview
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../../mobile-app/dist/index.html'));
});

// SPA fallback — never return HTML for unknown API routes
app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'Not found' });
    }
    const indexPath = path.join(__dirname, '../../mobile-app/dist/index.html');
    res.sendFile(indexPath, (err) => {
        if (err) res.status(404).json({ error: 'Frontend build not found. Run: cd mobile-app && npm run web' });
    });
});

const PORT = Number(process.env.PORT) || 5000;
const supabase = require('./lib/supabase');

app.listen(PORT, async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (PORT !== 5000) {
        console.warn(`Warning: mobile app config.ts expects API at http://localhost:5000 — unset PORT or use 5000`);
    }
    // Perform connection self-check on startup
    await supabase.checkConnection();
});

