const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  shop:     { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  service: {
    name:     { type: String, required: true },
    price:    { type: Number, required: true },
    duration: { type: Number, required: true }
  },
  date:   { type: String, required: true },
  slot:   { type: String, required: true },
  note:   { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'done', 'cancelled', 'no-show'],
    default: 'pending'
  },
  callConfirmed: { type: Boolean, default: false },
  callNote:      { type: String,  default: '' },
  review: {
    rating:    { type: Number, min: 1, max: 5 },
    comment:   { type: String, default: '' },
    createdAt: { type: Date }
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Booking', BookingSchema);
