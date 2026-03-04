const express = require('express');
const router  = express.Router();
const Shop    = require('../models/Shop');

// POST /api/ai/chat — Lokally AI Assistant
router.post('/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ message: 'Message required' });

    // Fetch live shop data to give AI real context
    const shops = await Shop.find({ isActive: true })
      .select('name category city area rating totalReviews services slots phone verified description')
      .limit(50);

    const shopsContext = shops.map(s => ({
      id: s._id,
      name: s.name,
      category: s.category,
      city: s.city,
      area: s.area,
      rating: s.rating,
      reviews: s.totalReviews,
      verified: s.verified,
      phone: s.phone,
      services: s.services?.map(sv => `${sv.name} ₹${sv.price} (${sv.duration}min)`).join(', '),
      nextSlots: s.slots?.slice(0, 5).join(', ')
    }));

    const systemPrompt = `You are Lokally Assistant — a friendly, helpful AI for the Lokally platform, India's local service booking app.

Your job:
- Help customers find the right shop and service
- Answer questions about shops, pricing, availability
- Guide users to book appointments
- Be warm, concise, helpful — like a knowledgeable friend
- Always respond in simple English (or Hinglish if user uses Hindi)
- Keep responses SHORT — max 3-4 sentences unless listing shops

Available shops on Lokally right now:
${JSON.stringify(shopsContext, null, 2)}

When recommending shops:
- Always mention the shop name, rating, area, and starting price
- Suggest booking by saying "You can book [Shop Name] on the Browse page"
- If no shops match, say "We're adding more shops soon! Meanwhile, try browsing all categories."

Never make up shop information. Only use the data provided above.
Never ask for payment details or personal sensitive info.
You can speak a little Hinglish to feel local and friendly.`;

    // Build messages array for Claude API
    const messages = [
      ...history.slice(-6), // last 6 messages for context
      { role: 'user', content: message }
    ];

    // Call Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model:      'claude-haiku-4-5-20251001', // Fast + cheap = perfect for chat
        max_tokens: 400,
        system:     systemPrompt,
        messages
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'AI service error');
    }

    const data  = await response.json();
    const reply = data.content?.[0]?.text || "Sorry, I couldn't process that. Please try again!";

    res.json({ reply });
  } catch (err) {
    console.error('AI chat error:', err.message);
    // Fallback response if AI fails
    res.json({
      reply: "I'm having a small hiccup! 😅 Try searching directly on the Browse page, or come back in a moment."
    });
  }
});

// POST /api/ai/search — AI-powered smart search interpretation
router.post('/search', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ message: 'Query required' });

    if (!process.env.ANTHROPIC_API_KEY) {
      // Fallback: basic keyword matching
      return res.json({ category: '', city: '', q: query });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model:      'claude-haiku-4-5-20251001',
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: `Extract search intent from this query: "${query}"
          
Return ONLY a JSON object (no markdown, no explanation):
{
  "category": "one of: salon|plumber|electrician|ac|cleaning|painter|carpenter|tutor or empty string",
  "city": "city name if mentioned or empty string",
  "q": "clean search keywords"
}`
        }]
      })
    });

    const data = await response.json();
    const text = data.content?.[0]?.text || '{}';

    try {
      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
      res.json(parsed);
    } catch {
      res.json({ category: '', city: '', q: query });
    }
  } catch (err) {
    res.json({ category: '', city: '', q: query });
  }
});

module.exports = router;
