/* ─────────────────────────────────────────────────────────────────────────────
   utils/reminderJob.js
   Runs every day at 8 AM — sends reminder emails for tomorrow's appointments
   Uses node-cron (free, no external service needed)
───────────────────────────────────────────────────────────────────────────── */

const cron    = require('node-cron');
const Booking = require('../models/Booking');
const { sendEmail } = require('./emailService');

function startReminderJob() {
  // Run every day at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ Running appointment reminder job...');

    // Get tomorrow's date in YYYY-MM-DD format
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    try {
      const bookings = await Booking.find({
        date:   tomorrowStr,
        status: { $in: ['confirmed', 'pending'] }
      })
        .populate('customer', 'name email phone')
        .populate('shop',     'name area city phone');

      console.log(`📅 Found ${bookings.length} appointments for tomorrow (${tomorrowStr})`);

      for (const b of bookings) {
        if (!b.customer?.email) continue;

        await sendReminderEmail(b).catch(e =>
          console.error(`Reminder failed for ${b.customer.email}:`, e.message)
        );
      }

      console.log('✅ Reminder job complete');
    } catch (err) {
      console.error('❌ Reminder job error:', err.message);
    }
  }, {
    timezone: 'Asia/Kolkata' // IST
  });

  console.log('⏰ Appointment reminder job scheduled (daily 8 AM IST)');
}

async function sendReminderEmail(booking) {
  const { sendEmail: send } = require('./emailService');

  await send({
    to:      booking.customer.email,
    subject: `⏰ Reminder: Your appointment tomorrow at ${booking.shop.name} | Lokally`,
    html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#f9f9f9;border-radius:12px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#5B21B6,#7C3AED);padding:2rem;text-align:center;">
        <h1 style="color:white;margin:0;font-size:1.5rem;">⏰ Appointment Reminder</h1>
        <p style="color:rgba(255,255,255,0.85);margin:.5rem 0 0;">Tomorrow is your appointment day!</p>
      </div>
      <div style="padding:2rem;background:white;">
        <p style="font-size:1rem;">Hi <strong>${booking.customer.name}</strong> 👋</p>
        <p style="color:#555;">Just a friendly reminder about your appointment <strong>tomorrow</strong>.</p>

        <div style="background:#F5F3FF;border-radius:10px;padding:1.25rem;margin:1.5rem 0;border-left:4px solid #7C3AED;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:.4rem 0;color:#555;width:40%;">Shop</td><td><strong>${booking.shop.name}</strong></td></tr>
            <tr><td style="padding:.4rem 0;color:#555;">Location</td><td>📍 ${booking.shop.area}, ${booking.shop.city}</td></tr>
            <tr><td style="padding:.4rem 0;color:#555;">Service</td><td>${booking.service.name}</td></tr>
            <tr><td style="padding:.4rem 0;color:#555;">Date</td><td><strong>${booking.date}</strong></td></tr>
            <tr><td style="padding:.4rem 0;color:#555;">Time</td><td><strong style="color:#7C3AED;font-size:1.1rem;">${booking.slot}</strong></td></tr>
            <tr><td style="padding:.4rem 0;color:#555;">Amount</td><td style="color:#7C3AED;font-weight:700;">₹${booking.service.price}</td></tr>
            <tr><td style="padding:.4rem 0;color:#555;">Shop Phone</td><td><a href="tel:${booking.shop.phone}" style="color:#7C3AED;">${booking.shop.phone}</a></td></tr>
          </table>
        </div>

        <div style="background:#D1FAE5;border-radius:8px;padding:1rem;margin-bottom:1rem;">
          <p style="margin:0;font-size:.9rem;color:#065F46;">
            ✅ <strong>Please arrive 5 minutes early.</strong> If you need to cancel, do it now so the slot can be given to someone else.
          </p>
        </div>

        <p style="color:#888;font-size:.85rem;">See you tomorrow! 😊</p>
      </div>
      <div style="background:#f9f9f9;padding:1rem;text-align:center;">
        <p style="color:#aaa;font-size:.8rem;margin:0;">© 2025 Lokally · Made with ❤️ in India</p>
      </div>
    </div>`
  });
}

// Also export a manual trigger for testing
async function sendRemindersNow(dateStr) {
  const bookings = await Booking.find({
    date:   dateStr,
    status: { $in: ['confirmed','pending'] }
  })
    .populate('customer', 'name email phone')
    .populate('shop',     'name area city phone');

  for (const b of bookings) {
    if (b.customer?.email) await sendReminderEmail(b).catch(console.error);
  }
  return bookings.length;
}

module.exports = { startReminderJob, sendRemindersNow };
