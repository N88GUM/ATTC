// In-memory 'database' for users and bookings
const users = [
  // Example admin user; password is 'admin' (bcrypt hash for demo)
  { username: 'admin', passwordHash: '$2b$10$D9z/7PI1XvbdMbEj/OHYfOgINPy2jNcKDOQIe7AaVwlnzN1G8cwdK', role: 'admin' }
];

const bookings = []; // Each booking: { date, slot, username }

function getUser(username) {
  return users.find(u => u.username === username);
}

function addUser(username, passwordHash, role = 'user') {
  users.push({ username, passwordHash, role });
}

function getBookings(date) {
  return bookings.filter(b => b.date === date);
}

function addBooking(date, slot, username) {
  bookings.push({ date, slot, username });
}

function removeBooking(date, slot, username) {
  const idx = bookings.findIndex(b => b.date === date && b.slot === slot && b.username === username);
  if (idx !== -1) bookings.splice(idx, 1);
}

module.exports = { users, bookings, getUser, addUser, getBookings, addBooking, removeBooking };
