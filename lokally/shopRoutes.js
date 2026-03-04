const express = require('express');
const router  = express.Router();
const Shop    = require('../models/Shop');
const { protect, ownerOnly } = require('../middleware/authMiddleware');

// ── GET /api/shops  — browse / search / filter ────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, city, q } = req.query;
    const filter = { isActive: true };

    if (category) filter.category = category;
    if (city)     filter.city = new RegExp(city, 'i');
    if (q)        filter.$or = [
      { name: new RegExp(q, 'i') },
      { area: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') }
    ];

    const shops = await Shop.find(filter)
      .populate('owner', 'name email phone')
      .sort({ rating: -1 });

    res.json({ shops });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── GET /api/shops/:id — single shop detail ───────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id).populate('owner', 'name email phone');
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    res.json({ shop });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── POST /api/shops — owner creates their shop ────────────────────────────────
router.post('/', protect, ownerOnly, async (req, res) => {
  try {
    const { name, category, description, phone, city, area, address, services, slots, workingDays } = req.body;

    const existing = await Shop.findOne({ owner: req.user._id });
    if (existing) return res.status(400).json({ message: 'You already have a shop. Update it instead.' });

    const shop = await Shop.create({
      owner: req.user._id,
      name, category, description, phone, city, area, address,
      services: services || [],
      slots:    slots || [],
      workingDays: workingDays || [1,2,3,4,5,6]
    });

    res.status(201).json({ message: 'Shop created', shop });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── PUT /api/shops/:id — owner updates shop ───────────────────────────────────
router.put('/:id', protect, ownerOnly, async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    if (shop.owner.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not your shop' });

    const allowed = ['name','category','description','phone','city','area','address','services','slots','workingDays','isActive'];
    allowed.forEach(field => { if (req.body[field] !== undefined) shop[field] = req.body[field]; });

    await shop.save();
    res.json({ message: 'Shop updated', shop });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── GET /api/shops/owner/mine — get owner's own shop ─────────────────────────
router.get('/owner/mine', protect, ownerOnly, async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found. Please create one.' });
    res.json({ shop });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
