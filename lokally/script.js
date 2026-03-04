/* ─────────────────────────────────────────────────────────────────────────────
   script.js  –  Shared utilities used across all Lokally pages
───────────────────────────────────────────────────────────────────────────── */

const API = '/api';

/* ── Token helpers ─────────────────────────────────────────────────────────── */
const Auth = {
  save(token, user) {
    localStorage.setItem('lokally_token', token);
    localStorage.setItem('lokally_user',  JSON.stringify(user));
  },
  token()  { return localStorage.getItem('lokally_token'); },
  user()   {
    try { return JSON.parse(localStorage.getItem('lokally_user')); }
    catch { return null; }
  },
  isLoggedIn() { return !!this.token(); },
  isOwner()    { return this.user()?.role === 'owner'; },
  logout() {
    localStorage.removeItem('lokally_token');
    localStorage.removeItem('lokally_user');
    window.location.href = '/';
  }
};

/* ── Fetch wrapper ─────────────────────────────────────────────────────────── */
async function apiRequest(method, url, body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (Auth.token()) opts.headers['Authorization'] = `Bearer ${Auth.token()}`;
  if (body) opts.body = JSON.stringify(body);
  const res  = await fetch(API + url, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

/* ── Toast ─────────────────────────────────────────────────────────────────── */
function showToast(msg, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

/* ── Show inline alert inside a form ──────────────────────────────────────── */
function showAlert(containerId, msg, type = 'error') {
  const c = document.getElementById(containerId);
  if (!c) return;
  c.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
}
function clearAlert(containerId) {
  const c = document.getElementById(containerId);
  if (c) c.innerHTML = '';
}

/* ── Star renderer ─────────────────────────────────────────────────────────── */
function stars(n) {
  return '★'.repeat(Math.floor(n)) + '☆'.repeat(5 - Math.floor(n));
}

/* ── Category emoji map ────────────────────────────────────────────────────── */
const CAT_EMOJI = {
  salon: '✂️', plumber: '🔧', electrician: '⚡',
  ac: '❄️', cleaning: '🧹', painter: '🖌️',
  carpenter: '🪚', tutor: '📚'
};

/* ── Update navbar based on auth state ─────────────────────────────────────── */
function initNav() {
  const nav = document.getElementById('navBtns');
  if (!nav) return;
  if (Auth.isLoggedIn()) {
    const dest = Auth.isOwner() ? 'owner-dashboard.html' : 'customer-dashboard.html';
    nav.innerHTML = `
      <a class="btn btn-outline" href="${dest}">Dashboard</a>
      <button class="btn btn-primary" onclick="Auth.logout()">Logout</button>`;
  } else {
    nav.innerHTML = `
      <a class="btn btn-outline" href="login.html">Login</a>
      <a class="btn btn-primary" href="register.html">Register</a>`;
  }
}

document.addEventListener('DOMContentLoaded', initNav);
