const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateLoginInput } = require('../validators/validators');
const { env } = require('../config/env');

/**
 * POST /auth/login
 * Authenticates one of the seeded demo users and returns a signed JWT.
 * Registration is intentionally not implemented per INT-03 requirements.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLoginInput(req.body);

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  res.status(200).json({
    token,
    user: {
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
    },
  });
});

/**
 * GET /auth/me
 * Returns the currently authenticated user's profile (no password hash).
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: {
      _id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
  });
});

module.exports = { login, getMe };
