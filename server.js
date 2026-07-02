const express = require('express');
const cors = require('cors');
const path = require('path'); // Vercel routing ke liye zaroori line

const app = express();
const PORT = process.env.PORT || 5000;

// MIDDLEWARES
app.use(cors());
app.use(express.json());

// SERVE STATIC FILES FROM PUBLIC FOLDER
app.use(express.static(path.join(__dirname, 'public')));

// DATA STORES (GLOBAL STATE)
let signalsArray = [];
let totalSignalsSent = 0;
let winRate = "0.0%";
let activeUsers = new Map();

// --- API ROUTES ---

// 1. Get Signals & Stats
app.get('/api/signals', (req, res) => {
    res.json({
        signals: signalsArray,
        totalSignalsSent: totalSignalsSent,
        winRate: winRate
    });
});

// 2. Post New Signal
app.post('/api/signals', (req, res) => {
    const { pair, type, entry, tp, sl } = req.body;
    const newSignal = {
        id: 'sig_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36),
        pair: pair || 'UNKNOWN',
        type: type || 'BUY',
        entry: entry || '0.0',
        tp: tp || '0.0',
        sl: sl || '0.0',
        timestamp: Date.now()
    };
    signalsArray.unshift(newSignal);
    totalSignalsSent++;
    res.status(201).json({ success: true, signal: newSignal });
});

// 3. Delete Single Signal
app.delete('/api/signals/:id', (req, res) => {
    const { id } = req.params;
    const originalLength = signalsArray.length;
    signalsArray = signalsArray.filter(sig => sig.id !== id);
    
    if (signalsArray.length < originalLength && totalSignalsSent > 0) {
        totalSignalsSent--;
    }
    res.json({ success: true, remaining: signalsArray.length });
});

// 4. Mass Flush Clear
app.post('/api/signals/clear', (req, res) => {
    signalsArray = [];
    res.json({ success: true, message: "All signals flushed." });
});

// 5. Update Stats (Win Rate Engine)
app.post('/api/stats', (req, res) => {
    const wins = parseFloat(req.body.wins) || 0;
    const losses = parseFloat(req.body.losses) || 0;
    const total = wins + losses;
    
    if (total > 0) {
        winRate = ((wins / total) * 100).toFixed(1) + "%";
    } else {
        winRate = "0.0%";
    }
    res.json({ success: true, calculatedWinRate: winRate });
});

// 6. Heartbeat Network
app.post('/api/heartbeat', (req, res) => {
    const { userId } = req.body;
    if (userId) {
        activeUsers.set(userId, Date.now());
    }
    res.json({ success: true });
});

// 7. Get Active Visitors Count
app.get('/api/visitors', (req, res) => {
    const now = Date.now();
    for (const [userId, lastSeen] of activeUsers.entries()) {
        if (now - lastSeen > 7000) {
            activeUsers.delete(userId);
        }
    }
    res.json({ activeVisitors: activeUsers.size || 1 });
});

// --- VERCEL PAGES FALLBACK ROUTING ---
app.get('/master-matrix-node', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --- SERVERLESS EXPORT ENGINE ---
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`🚀 Core Engine running locally on port ${PORT}`);
    });
}

module.exports = app;