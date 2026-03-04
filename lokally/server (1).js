const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Serve all files from client/ folder (html, css, js)
app.use(express.static(path.join(__dirname, 'client')));

// ─── API ROUTES ───────────────────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/authRoutes'));
app.use('/api/shops',    require('./routes/shopRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));

// ─── CATCH ALL: unknown routes → homepage ─────────────────────────────────────
app.get('*', (req, res) => {
  if (path.extname(req.path)) return res.status(404).send('File not found');
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

// ─── DATABASE + START ─────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/lokally';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Lokally running at http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
