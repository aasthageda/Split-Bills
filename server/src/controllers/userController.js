const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /users
 * Returns safe user fields so the frontend "Create group" form can pick members.
 */
const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({})
    .select('_id name email')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({ users });
});

module.exports = { listUsers };
