const express = require('express');
const bcrypt = require('bcrypt');
const db = require('./db');
const app = express();

app.use(express.json());

// Simple session in memory (for demo)
const sessions = {}; // sessionId: username

// Helper: Generate slots [09:00–21:00)
function generateSlots() {
  const slots = [];
  for (let h = 9; h < 21; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00-${String(h + 1).padStart(2, '0')}:00`);
  }
  return slots;
}

// Register user
app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (db.getUser(username)) return res.status(400).json({ error: 'User exists' });
  const passwordHash = await bcrypt.hash(password, 10);
  db.addUser(username, passwordHash, 'user');
  res.json({ status: 'registered' });
});

// Login user
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = db.getUser(username);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(400).json({ error: 'Invalid credentials' });
  const sessionId = Math.random().toString(36).slice(2);
  sessions[sessionId] = username;
  res.json({ sessionId, role: user.role });
});

// Middleware: check session
function auth(req, res, next) {
  const sessionId = req.headers['authorization'];
  if (!sessionId || !sessions[sessionId]) return res.status(401).json({ error: 'Not logged in' });
  req.username = sessions[sessionId];
  next();
}

// Get available slots for a date
app.get('/slots/:date', auth, (req, res) => {
  const { date } = req.params;
  const bookedSlots = db.getBookings(date).map(b => b.slot);
  const available = generateSlots().filter(slot => !bookedSlots.includes(slot));
  res.json({ available });
});

// Book a slot
app.post('/book', auth, (req, res) => {
  const { date, slot } = req.body;
  if (!generateSlots().includes(slot)) return res.status(400).json({ error: 'Invalid slot' });
  const booked = db.getBookings(date).some(b => b.slot === slot);
  if (booked) return res.status(400).json({ error: 'Slot already booked' });
  db.addBooking(date, slot, req.username);
  res.json({ status: 'booked' });
});

// Admin: view all bookings
app.get('/admin/bookings', auth, (req, res) => {
  const user = db.getUser(req.username);
  if (user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  res.json({ bookings: db.bookings });
});

// Cancel booking (user or admin only)
app.delete('/cancel', auth, (req, res) => {
  const { date, slot, username } = req.body;
  const user = db.getUser(req.username);
  if (!user) return res.status(401).json({ error: "Not found" });
  // User can cancel their own, admin can cancel any
  if (user.role !== 'admin' && req.username !== username) return res.status(403).json({ error: 'Forbidden' });
  db.removeBooking(date, slot, username);
  res.json({ status: 'cancelled' });
});

app.listen(3000, () => {
  console.log('ATTC Booking System running on port 3000');
});
