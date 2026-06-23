const express    = require('express');
const cors       = require('cors');
const morgan     = require('morgan');
const path       = require('path');
const rateLimit  = require('express-rate-limit');
const helmet     = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
require('dotenv').config();

const connectDB       = require('./config/db');
const errorMiddleware = require('./middleware/errorMiddleware');

const authRoutes     = require('./routes/authRoutes');
const userRoutes     = require('./routes/userRoutes');
const productRoutes  = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes    = require('./routes/orderRoutes');
const weatherRoutes  = require('./routes/weatherRoutes');
const adminRoutes    = require('./routes/adminRoutes');
const flashSaleRoutes = require('./routes/flashSaleRoutes');
const postRoutes     = require('./routes/postRoutes');
const supportRoutes  = require('./routes/supportRoutes');

connectDB();

const app = express();

// Secure HTTP headers (allow inline scripts for development/compat)
app.use(helmet({ contentSecurityPolicy: false }));

// Sanitize user-supplied data to prevent MongoDB Operator Injection
app.use(mongoSanitize());

// ── Rate limiting ────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Quá nhiều request, thử lại sau 15 phút.' },
});
app.use('/api', limiter);

// Stricter rate limiting for authentication to prevent brute force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Quá nhiều yêu cầu đăng nhập/đăng ký. Vui lòng thử lại sau 15 phút.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ── CORS — allow frontend dev server ────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:10000',   // Node.js Backend Port (Serving static frontend)
  'http://127.0.0.1:10000',
  'http://localhost:5500',   // VS Code Live Server
  'http://127.0.0.1:5500',
  'http://localhost:8080',   // Custom http-server
  'http://127.0.0.1:8080',
  'http://localhost',        // XAMPP Default
  'http://127.0.0.1',
].filter(Boolean);

app.use(cors({
  origin: function (origin, cb) {
    // Allow requests with no origin (curl, Postman)
    if (!origin) return cb(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) return cb(null, true);
    // Block CORS gracefully without throwing a 500 Internal Server Error
    cb(null, false);
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ── Static: uploaded product images ─────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── OPTIONAL: Serve frontend from backend (single-origin mode)
// Uncomment these 3 lines if you want backend to serve frontend
// so storage.js / helpers.js load from same origin (fixes CORS + 404):

const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIR));
app.use('/pages', express.static(path.join(FRONTEND_DIR, 'pages')));

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/products',   productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders',     orderRoutes);
app.use('/api/weather',    weatherRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/flash-sale', flashSaleRoutes);
app.use('/api/posts',      postRoutes);
app.use('/api/support',    supportRoutes);

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'WeatherClear API is running 🌤️',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── 404 ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} không tồn tại`,
  });
});

app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server: http://localhost:${PORT}`);
  console.log(`🌍 Mode:   ${process.env.NODE_ENV}`);
});
