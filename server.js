require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const BOOKINGS_FILE = path.join(ROOT, "bookings.json");
const TOURS_FILE = path.join(ROOT, "tours.json");

if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD) {
  console.warn("Set SESSION_SECRET and ADMIN_PASSWORD in your .env file before deployment.");
}

const starterTours = [
  { id: "mandalpatti", name: "Mandalpatti Jeep Adventure", category: "Adventure", price: 1800, duration: "Half day", description: "A thrilling ride to sweeping mountain viewpoints and misty landscapes.", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85", featured: true },
  { id: "waterfalls", name: "Coorg Waterfall Escape", category: "Nature", price: 2200, duration: "Full day", description: "Explore beautiful waterfalls, forest roads and refreshing natural scenery.", image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=85", featured: true },
  { id: "coffee", name: "Coffee Estate Experience", category: "Culture", price: 1500, duration: "3–4 hours", description: "Discover coffee plantations, local flavours and the story of Coorg coffee.", image: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1200&q=85", featured: true },
  { id: "heritage", name: "Coorg Heritage Day Tour", category: "Sightseeing", price: 2800, duration: "Full day", description: "A relaxed day exploring local landmarks, viewpoints and cultural highlights.", image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=85", featured: false }
];

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`Could not read ${path.basename(file)}:`, error.message);
    return fallback;
  }
}
function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}
let tours = readJson(TOURS_FILE, starterTours);
let bookings = readJson(BOOKINGS_FILE, []);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "30kb" }));
app.use(express.urlencoded({ extended: false, limit: "30kb" }));
app.use(session({
  name: "coorg_admin_session",
  secret: process.env.SESSION_SECRET || "development-only-change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 8
  }
}));
app.use(express.static(ROOT));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false });

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "Please log in as an administrator." });
}
function clean(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "Coorg Tours & Travels" }));
app.get("/api/tours", (_req, res) => res.json(tours));

app.post("/api/bookings", (req, res) => {
  const name = clean(req.body.name, 80);
  const phone = clean(req.body.phone, 25);
  const email = clean(req.body.email, 120);
  const tourId = clean(req.body.tourId, 80);
  const date = clean(req.body.date, 20);
  const guests = Number(req.body.guests);
  const message = clean(req.body.message, 1000);

  if (!name || !phone || !tourId || !date || !Number.isInteger(guests) || guests < 1 || guests > 30) {
    return res.status(400).json({ error: "Please complete all required fields with valid details." });
  }
  if (!tours.some(t => t.id === tourId)) return res.status(400).json({ error: "Please select a valid tour." });

  const booking = {
    id: `BK-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    name, phone, email, tourId, tourName: tours.find(t => t.id === tourId).name,
    date, guests, message, status: "New", createdAt: new Date().toISOString()
  };
  bookings.unshift(booking);
  writeJson(BOOKINGS_FILE, bookings);
  res.status(201).json({ message: "Your enquiry has been received. We will contact you soon.", bookingId: booking.id });
});

app.post("/api/admin/login", loginLimiter, (req, res) => {
  const username = clean(req.body.username, 80);
  const password = String(req.body.password || "");
  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  const expectedPassword = process.env.ADMIN_PASSWORD || "";
  if (!expectedPassword || username !== expectedUser || password !== expectedPassword) {
    return res.status(401).json({ error: "Incorrect username or password." });
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Could not start admin session." });
    req.session.isAdmin = true;
    res.json({ message: "Login successful." });
  });
});
app.post("/api/admin/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out." }));
});
app.get("/api/admin/me", (req, res) => res.json({ authenticated: Boolean(req.session && req.session.isAdmin) }));

app.get("/api/admin/bookings", requireAdmin, (_req, res) => res.json(bookings));
app.patch("/api/admin/bookings/:id", requireAdmin, (req, res) => {
  const allowed = ["New", "Contacted", "Confirmed", "Completed", "Cancelled"];
  const status = clean(req.body.status, 20);
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid booking status." });
  const booking = bookings.find(item => item.id === req.params.id);
  if (!booking) return res.status(404).json({ error: "Booking not found." });
  booking.status = status;
  writeJson(BOOKINGS_FILE, bookings);
  res.json(booking);
});
app.get("/api/admin/tours", requireAdmin, (_req, res) => res.json(tours));
app.post("/api/admin/tours", requireAdmin, (req, res) => {
  const name = clean(req.body.name, 100);
  const category = clean(req.body.category, 40);
  const description = clean(req.body.description, 500);
  const price = Number(req.body.price);
  const duration = clean(req.body.duration, 50);
  const image = clean(req.body.image, 500);
  if (!name || !category || !description || !duration || !Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: "Please provide a name, category, description, duration and valid price." });
  }
  const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 45)}-${Date.now().toString().slice(-5)}`;
  const tour = { id, name, category, description, price, duration, image: image || "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85", featured: false };
  tours.push(tour);
  writeJson(TOURS_FILE, tours);
  res.status(201).json(tour);
});
app.delete("/api/admin/tours/:id", requireAdmin, (req, res) => {
  const nextTours = tours.filter(t => t.id !== req.params.id);
  if (nextTours.length === tours.length) return res.status(404).json({ error: "Tour not found." });
  tours = nextTours;
  writeJson(TOURS_FILE, tours);
  res.json({ message: "Tour deleted." });
});

app.get("/admin", (_req, res) => res.sendFile(path.join(ROOT, "admin.html")));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(ROOT, "index.html"));
});
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

app.listen(PORT, () => console.log(`Coorg Tours & Travels running at http://localhost:${PORT}`));
