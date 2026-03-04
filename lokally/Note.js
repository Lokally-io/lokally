const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  // Who wrote this note
  author:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorRole: { type: String, enum: ['customer', 'owner'], required: true },
  // What this note is about
  shop:       { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  customer:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  booking:    { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  // Note content
  text:       { type: String, required: true, trim: true },
  // Only visible to the author (private) or also to the other party
  isPrivate:  { type: Boolean, default: true },
  // Tags for organization
  tags:       [{ type: String }],
  createdAt:  { type: Date, default: Date.now },
  updatedAt:  { type: Date, default: Date.now }
});

module.exports = mongoose.model('Note', NoteSchema);
