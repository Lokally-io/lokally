const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const dotenv   = require('dotenv');
const path     = require('path');

dotenv.config();

const app = express();

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' })); // 10mb for photo uploads
app.use(express.static(path.join(__dirname, 'client')));

// ─── API ROUTES ───────────────────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/authRoutes'));
app.use('/api/shops',    require('./routes/shopRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/notes',    require('./routes/noteRoutes'));
app.use('/api/ai',       require('./routes/aiRoutes'));

// ─── TEST REMINDER (dev only) ─────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/test-reminder/:date', async (req, res) => {
    const { sendRemindersNow } = require('./utils/reminderJob');
    const count = await sendRemindersNow(req.params.date);
    res.json({ message: `Sent ${count} reminders for ${req.params.date}` });
  });
}

// ─── CATCH ALL ────────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  if (path.extname(req.path)) return res.status(404).send('File not found');
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

// ─── DATABASE + START ─────────────────────────────────────────────────────────
const PORT      = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/lokally';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => {
      console.log(`🚀 Lokally running at http://localhost:${PORT}`);

      // Start daily reminder cron job
      const { startReminderJob } = require('./utils/reminderJob');
      startReminderJob();

      if (!process.env.ANTHROPIC_API_KEY) {
        console.log('⚠️  ANTHROPIC_API_KEY not set — AI chat will use fallback mode');
      } else {
        console.log('🤖 Lokally AI Assistant ready');
      }
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
