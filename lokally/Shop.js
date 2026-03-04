const mongoose = require('mongoose');

const ServiceSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  price:    { type: Number, required: true },
  duration: { type: Number, required: true }
});

const ShopSchema = new mongoose.Schema({
  owner:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:        { type: String, required: true, trim: true },
  category:    { type: String, required: true, enum: ['salon','plumber','electrician','ac','cleaning','painter','carpenter','tutor'] },
  description: { type: String, trim: true },
  phone:       { type: String, required: true },
  city:        { type: String, required: true },
  area:        { type: String, required: true },
  address:     { type: String },
  services:    [ServiceSchema],
  slots:       [{ type: String }],
  workingDays: [{ type: Number }],
  // Photos — stored as base64 strings or URLs
  photos:      [{ type: String }],
  // Blocked dates (owner marks holidays)
  blockedDates:[{ type: String }],
  verified:    { type: Boolean, default: false },
  rating:      { type: Number, default: 0 },
  totalReviews:{ type: Number, default: 0 },
  isActive:    { type: Boolean, default: true },
  createdAt:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('Shop', ShopSchema);
