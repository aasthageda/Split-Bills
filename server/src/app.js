const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');
const { login, getMe } = require('./controllers/authController');
const User = require('./models/User');
const groupRoutes = require('./routes/groupRoutes');
const { requireAuth } = require('./middleware/authMiddleware');
const { asyncHandler, notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.use(
  cors({
    origin: env.clientUrl === '*' ? true : [env.clientUrl, 'http://127.0.0.1:5173', 'http://localhost:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Auth routes
app.post('/auth/login', login);
app.get('/auth/me', requireAuth, getMe);

// Safe user list for the Create Group member picker
app.get(
  '/users',
  requireAuth,
  asyncHandler(async (req, res) => {
    const users = await User.find({}).select('_id name email').sort({ name: 1 }).lean();
    res.status(200).json({ users });
  })
);

// Group routes
app.use('/groups', groupRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
