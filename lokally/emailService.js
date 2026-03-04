/* ─────────────────────────────────────────────────────────────────────────────
   utils/emailService.js
   Free email notifications via Gmail SMTP (nodemailer)
   
   Setup: Add these to your .env file:
     EMAIL_USER=yourgmail@gmail.com
     EMAIL_PASS=your_app_password   ← Gmail App Password (not your real password)
   
   How to get Gmail App Password:
   1. Go to Google Account → Security
   2. Enable 2-Step Verification
   3. Search "App Passwords" → Create one → Copy the 16-char password
   4. Paste it as EMAIL_PASS in .env
───────────────────────────────────────────────────────────────────────────── */

const nodemailer = require('nodemailer');

// Create transporter (reused across all emails)
let transporter = null;

function getTransporter() {
  if (!transporter && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return transporter;
}

// ── Send email helper ──────────────────────────────────────────────────────────
async function sendEmail({ to, subject, html }) {
  const t = getTransporter();
  if (!t) {
    console.log('📧 Email not configured (add EMAIL_USER and EMAIL_PASS to .env)');
    return;
  }
  try {
    await t.sendMail({ from: `"Lokally" <${process.env.EMAIL_USER}>`, to, subject, html });
    console.log(`📧 Email sent to ${to}`);
  } catch (err) {
    console.error('📧 Email failed:', err.message);
    // Don't crash the app if email fails
  }
}

// ── Email Templates ────────────────────────────────────────────────────────────

// 1. Customer — booking received
async function sendBookingConfirmationToCustomer(booking, shop, customer) {
  await sendEmail({
    to: customer.email,
    subject: `📅 Booking Received – ${shop.name} | Lokally`,
    html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#f9f9f9;border-radius:12px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#5B21B6,#7C3AED);padding:2rem;text-align:center;">
        <h1 style="color:white;margin:0;font-size:1.6rem;">Lokally</h1>
        <p style="color:rgba(255,255,255,0.85);margin:0.5rem 0 0;">Booking Received!</p>
      </div>
      <div style="padding:2rem;background:white;">
        <p style="font-size:1rem;">Hi <strong>${customer.name}</strong> 👋</p>
        <p style="color:#555;">Your booking has been received. The shop will call you shortly to confirm.</p>
        
        <div style="background:#F5F3FF;border-radius:10px;padding:1.25rem;margin:1.5rem 0;border-left:4px solid #7C3AED;">
          <h3 style="margin:0 0 1rem;color:#3B0764;">Booking Details</h3>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:0.4rem 0;color:#555;width:40%;">Shop</td><td style="font-weight:700;">${shop.name}</td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Location</td><td>${shop.area}, ${shop.city}</td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Service</td><td>${booking.service.name}</td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Date</td><td><strong>${booking.date}</strong></td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Time</td><td><strong>${booking.slot}</strong></td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Amount</td><td style="color:#7C3AED;font-weight:700;">₹${booking.service.price}</td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Shop Phone</td><td><a href="tel:${shop.phone}" style="color:#7C3AED;">${shop.phone}</a></td></tr>
          </table>
        </div>

        <div style="background:#FEF3C7;border-radius:8px;padding:1rem;margin-bottom:1.5rem;">
          <p style="margin:0;font-size:0.9rem;color:#92400E;">
            📞 <strong>The shop will call you on ${customer.phone} to confirm your appointment.</strong>
            Please keep your phone available.
          </p>
        </div>

        <p style="color:#888;font-size:0.85rem;">If you need to cancel, login to your Lokally account and cancel from My Bookings.</p>
      </div>
      <div style="background:#f9f9f9;padding:1rem;text-align:center;">
        <p style="color:#aaa;font-size:0.8rem;margin:0;">© 2025 Lokally · Made with ❤️ in India</p>
      </div>
    </div>`
  });
}

// 2. Shop Owner — new booking alert
async function sendNewBookingAlertToOwner(booking, shop, customer, ownerEmail) {
  await sendEmail({
    to: ownerEmail,
    subject: `🔔 New Booking! ${customer.name} – ${booking.service.name} | Lokally`,
    html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#f9f9f9;border-radius:12px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#5B21B6,#7C3AED);padding:2rem;text-align:center;">
        <h1 style="color:white;margin:0;">🔔 New Booking!</h1>
        <p style="color:rgba(255,255,255,0.85);margin:0.5rem 0 0;">${shop.name}</p>
      </div>
      <div style="padding:2rem;background:white;">
        <p>You have a new booking on <strong>Lokally</strong>. Please call the customer to confirm.</p>
        
        <div style="background:#F5F3FF;border-radius:10px;padding:1.25rem;margin:1.5rem 0;border-left:4px solid #7C3AED;">
          <h3 style="margin:0 0 1rem;color:#3B0764;">Customer Details</h3>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:0.4rem 0;color:#555;width:40%;">Name</td><td><strong>${customer.name}</strong></td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Phone</td><td><a href="tel:${customer.phone}" style="color:#7C3AED;font-size:1.1rem;font-weight:700;">${customer.phone}</a></td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Email</td><td>${customer.email}</td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Service</td><td>${booking.service.name}</td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Date</td><td><strong>${booking.date}</strong></td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Time</td><td><strong>${booking.slot}</strong></td></tr>
            <tr><td style="padding:0.4rem 0;color:#555;">Amount</td><td style="color:#7C3AED;font-weight:700;">₹${booking.service.price}</td></tr>
            ${booking.note ? `<tr><td style="padding:0.4rem 0;color:#555;">Note</td><td style="font-style:italic;">"${booking.note}"</td></tr>` : ''}
          </table>
        </div>

        <div style="background:#D1FAE5;border-radius:8px;padding:1rem;margin-bottom:1rem;">
          <p style="margin:0;font-size:0.95rem;color:#065F46;">
            📞 <strong>Call ${customer.name} on ${customer.phone} to confirm this appointment.</strong>
          </p>
        </div>
        <p style="color:#888;font-size:0.85rem;">Login to your Lokally dashboard to confirm or manage this booking.</p>
      </div>
      <div style="background:#f9f9f9;padding:1rem;text-align:center;">
        <p style="color:#aaa;font-size:0.8rem;margin:0;">© 2025 Lokally · Made with ❤️ in India</p>
      </div>
    </div>`
  });
}

// 3. Customer — booking confirmed by shop
async function sendBookingConfirmedByShop(booking, shop, customer) {
  await sendEmail({
    to: customer.email,
    subject: `✅ Booking Confirmed – ${shop.name} | Lokally`,
    html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;">
      <div style="background:linear-gradient(135deg,#10B981,#059669);padding:2rem;text-align:center;border-radius:12px 12px 0 0;">
        <h1 style="color:white;margin:0;">✅ Confirmed!</h1>
        <p style="color:rgba(255,255,255,0.85);margin:0.5rem 0 0;">Your appointment is confirmed</p>
      </div>
      <div style="padding:2rem;background:white;border-radius:0 0 12px 12px;">
        <p>Hi <strong>${customer.name}</strong>, your booking at <strong>${shop.name}</strong> is now confirmed!</p>
        <div style="background:#D1FAE5;border-radius:10px;padding:1.25rem;margin:1rem 0;">
          <p style="margin:0;"><strong>📅 ${booking.date}</strong> at <strong>${booking.slot}</strong></p>
          <p style="margin:0.5rem 0 0;">Service: ${booking.service.name} · ₹${booking.service.price}</p>
          <p style="margin:0.5rem 0 0;">📍 ${shop.area}, ${shop.city}</p>
          <p style="margin:0.5rem 0 0;">📞 Shop: ${shop.phone}</p>
        </div>
        <p style="color:#555;font-size:0.9rem;">See you there! Please arrive on time. 😊</p>
      </div>
    </div>`
  });
}

// 4. Customer — booking cancelled
async function sendBookingCancelled(booking, shop, customer, cancelledBy) {
  await sendEmail({
    to: customer.email,
    subject: `❌ Booking Cancelled – ${shop.name} | Lokally`,
    html: `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:2rem;">
      <h2>Booking Cancelled</h2>
      <p>Hi ${customer.name}, your booking at <strong>${shop.name}</strong> for <strong>${booking.service.name}</strong> on <strong>${booking.date} at ${booking.slot}</strong> has been cancelled${cancelledBy === 'owner' ? ' by the shop' : ''}.</p>
      <p style="color:#555;">You can book again anytime at <a href="http://localhost:3000">Lokally</a>.</p>
    </div>`
  });
}

module.exports = {
  sendBookingConfirmationToCustomer,
  sendNewBookingAlertToOwner,
  sendBookingConfirmedByShop,
  sendBookingCancelled
};
