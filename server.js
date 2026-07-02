// TOP PE YEH ADD KAREIN (Middlewares ke sath)
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

// ROUTES FOR UNIQUE LINKS
app.get('/terminal', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/master-matrix-node', (req, res) => { // Yeh aapka secret link ban gaya
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 5000;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let activeSignals = []; 
let globalStats = {
    totalWins: 42,      
    totalLosses: 8,
    winRate: "84.0%",
    totalSignalsSent: 0  
};

let activeUsersMap = new Map(); 
let lastResetDate = new Date().getUTCDate();

function checkMidnightReset() {
    const now = new Date();
    if (now.getUTCDate() !== lastResetDate) {
        activeSignals = []; 
        globalStats.totalSignalsSent = 0; 
        lastResetDate = now.getUTCDate();
        console.log("⚡ [SYSTEM]: Midnight Flush Triggered.");
    }
}

setInterval(() => {
    const now = Date.now();
    for (let [userId, lastSeen] of activeUsersMap.entries()) {
        if (now - lastSeen > 6000) { 
            activeUsersMap.delete(userId);
        }
    }
}, 1500);

app.post('/api/heartbeat', (req, res) => {
    const { userId } = req.body;
    if (userId) { activeUsersMap.set(userId, Date.now()); }
    res.json({ success: true, currentlyOnline: activeUsersMap.size });
});

app.get('/api/visitors', (req, res) => {
    res.json({ activeVisitors: activeUsersMap.size }); 
});

app.get('/api/signals', (req, res) => {
    checkMidnightReset();
    res.json({
        signals: activeSignals,
        winRate: globalStats.winRate,
        totalSignalsSent: globalStats.totalSignalsSent
    });
});

app.post('/api/signals', (req, res) => {
    const { pair, type, entry, tp, sl } = req.body;
    // Unique ID generation for individual item target control
    const signalId = 'sig_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
    const newSignal = { id: signalId, pair, type, entry, tp, sl, timestamp: new Date() };
    activeSignals.push(newSignal);
    globalStats.totalSignalsSent += 1; 
    res.status(201).json({ success: true });
});

// NEW FEATURE: DELETE SPECIFIC SIGNAL ENGINE & DEDUCT FROM TOTAL COUNT
app.delete('/api/signals/:id', (req, res) => {
    const targetId = req.params.id;
    const initialLength = activeSignals.length;
    activeSignals = activeSignals.filter(sig => sig.id !== targetId);
    
    if (activeSignals.length < initialLength) {
        if (globalStats.totalSignalsSent > 0) {
            globalStats.totalSignalsSent -= 1; // Deduct counter seamlessly
        }
        res.json({ success: true, message: "Signal targeting deleted successfully." });
    } else {
        res.status(404).json({ success: false, message: "Signal execution node not found." });
    }
});

app.post('/api/signals/clear', (req, res) => {
    activeSignals = []; 
    globalStats.totalSignalsSent = 0; // Reset metrics context globally
    res.json({ success: true, message: "Core Array Flushed Successfully" });
});

app.post('/api/stats', (req, res) => {
    const w = parseInt(req.body.wins) || 0;
    const l = parseInt(req.body.losses) || 0;
    let rate = 0;
    if ((w + l) > 0) rate = (w / (w + l)) * 100;
    globalStats.totalWins = w;
    globalStats.totalLosses = l;
    globalStats.winRate = rate.toFixed(1) + "%"; 
    res.json({ success: true, calculatedWinRate: globalStats.winRate });
});

app.listen(PORT, () => {
    console.log(`🚀 Core Engine fully functional on port ${PORT}`);
});

// BOTTOM PE PORT KO IS SE REPLACE KAREIN
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Core Engine fully functional on port ${PORT}`);
});