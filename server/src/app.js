const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const groupRoutes = require('./routes/groupRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Middleware
app.use(
  cors({
    origin: env.clientUrl === '*' ? true : [env.clientUrl, 'http://127.0.0.1:5173', 'http://localhost:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'INT-03 Split Bills API' });
});

// Routes (mounted at root to match INT-03 specification paths directly)
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/groups', groupRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
