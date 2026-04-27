require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { initDB } = require('./src/database/db');

const resumeRoutes = require('./src/routes/resume');
const jobRoutes   = require('./src/routes/jobs');
const matchRoutes = require('./src/routes/match');
const chatRoutes  = require('./src/routes/chat');

const app  = express();
const PORT = process.env.PORT || 5000;

/* ── Middleware ─────────────────────────────────────────── */
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

/* ── Routes ─────────────────────────────────────────────── */
app.use('/api/resume', resumeRoutes);
app.use('/api/jobs',   jobRoutes);
app.use('/api/match',  matchRoutes);
app.use('/api/chat',   chatRoutes);

app.get('/api/health', async (req, res) => {
  const { checkOllamaStatus } = require('./src/services/ollamaService');
  const ollama = await checkOllamaStatus();
  res.json({ status: 'ok', ollama, timestamp: new Date().toISOString() });
});

/* ── Global error handler ───────────────────────────────── */
app.use((err, req, res, _next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

/* ── Boot ───────────────────────────────────────────────── */
initDB();
app.listen(PORT, () => {
  console.log(`\n🚀  Backend running → http://localhost:${PORT}`);
  console.log(`🩺  Health check   → http://localhost:${PORT}/api/health\n`);
});
