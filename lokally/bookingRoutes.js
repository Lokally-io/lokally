const express  = require('express');
const router   = express.Router();
const Booking  = require('../models/Booking');
const Shop     = require('../models/Shop');
const User     = require('../models/User');
const { protect, ownerOnly } = require('../middleware/authMiddleware');
const email    = require('../utils/emailService');

// POST /api/bookings
router.post('/', protect, async (req, res) => {
  try {
    const { shopId, service, date, slot, note } = req.body;
    if (!shopId || !service || !date || !slot)
      return res.status(400).json({ message: 'shopId, service, date and slot are required' });

    const shop = await Shop.findById(shopId).populate('owner', 'name email phone');
    if (!shop) return res.status(404).json({ message: 'Shop not found' });

    const conflict = await Booking.findOne({ shop: shopId, date, slot, status: { $in: ['pending','confirmed'] } });
    if (conflict) return res.status(400).json({ message: 'This slot is already booked. Please choose another time.' });

    const booking = await Booking.create({ customer: req.user._id, shop: shopId, service, date, slot, note: note||'' });
    const customer = req.user;

    email.sendBookingConfirmationToCustomer(booking, shop, customer).catch(()=>{});
    email.sendNewBookingAlertToOwner(booking, shop, customer, shop.owner.email).catch(()=>{});

    const populated = await booking.populate([
      { path: 'customer', select: 'name email phone' },
      { path: 'shop',     select: 'name area city phone category' }
    ]);
    res.status(201).json({ message: 'Booking created! Shop will call you to confirm.', booking: populated });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

// GET /api/bookings/my
router.get('/my', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('shop', 'name area city phone category')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

// GET /api/bookings/shop
router.get('/shop', protect, ownerOnly, async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found' });
    const { date, status } = req.query;
    const filter = { shop: shop._id };
    if (date)   filter.date   = date;
    if (status) filter.status = status;
    const bookings = await Booking.find(filter)
      .populate('customer', 'name email phone')
      .sort({ date: 1, slot: 1 });
    res.json({ bookings });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

// PATCH /api/bookings/:id/status
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, callNote } = req.body;
    const allowed = ['confirmed','done','cancelled','no-show'];
    if (!allowed.includes(status))
      return res.status(400).json({ message: `Status must be one of: ${allowed.join(', ')}` });

    const booking = await Booking.findById(req.params.id)
      .populate('shop').populate('customer', 'name email phone');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isOwner    = booking.shop.owner.toString() === req.user._id.toString();
    const isCustomer = booking.customer._id.toString() === req.user._id.toString();
    if (!isOwner && !isCustomer) return res.status(403).json({ message: 'Not authorized' });
    if (isCustomer && !isOwner && status !== 'cancelled') return res.status(403).json({ message: 'Customers can only cancel' });

    booking.status = status;
    if (callNote) booking.callNote = callNote;
    if (status === 'confirmed' && isOwner) booking.callConfirmed = true;
    await booking.save();

    if (status === 'confirmed') email.sendBookingConfirmedByShop(booking, booking.shop, booking.customer).catch(()=>{});
    if (status === 'cancelled') email.sendBookingCancelled(booking, booking.shop, booking.customer, isOwner?'owner':'customer').catch(()=>{});

    res.json({ message: `Booking marked as ${status}`, booking });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

// PATCH /api/bookings/:id/call — owner marks call done
router.patch('/:id/call', protect, ownerOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('shop');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.shop.owner.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Not your booking' });
    booking.callConfirmed = true;
    booking.callNote = req.body.callNote || 'Called customer';
    await booking.save();
    res.json({ message: 'Call marked done', booking });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

// POST /api/bookings/:id/review
router.post('/:id/review', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating 1-5 required' });
    const booking = await Booking.findById(req.params.id).populate('shop');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Not your booking' });
    if (booking.status !== 'done') return res.status(400).json({ message: 'Can only review completed bookings' });
    if (booking.review?.rating) return res.status(400).json({ message: 'Already reviewed' });

    booking.review = { rating, comment, createdAt: new Date() };
    await booking.save();

    const allReviews = await Booking.find({ shop: booking.shop._id, 'review.rating': { $exists: true } });
    const avg = allReviews.reduce((s, b) => s + b.review.rating, 0) / allReviews.length;
    await Shop.findByIdAndUpdate(booking.shop._id, { rating: Math.round(avg*10)/10, totalReviews: allReviews.length });

    res.json({ message: 'Review submitted! Thank you', booking });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

// GET /api/bookings/slots/:shopId/:date
router.get('/slots/:shopId/:date', async (req, res) => {
  try {
    const taken = await Booking.find({ shop: req.params.shopId, date: req.params.date, status: { $in: ['pending','confirmed'] } }).select('slot');
    res.json({ takenSlots: taken.map(b => b.slot) });
  } catch (err) { res.status(500).json({ message: 'Server error', error: err.message }); }
});

module.exports = router;
