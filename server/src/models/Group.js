const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
      minlength: [1, 'Group name cannot be empty'],
      maxlength: [100, 'Group name must be at most 100 characters'],
    },
    members: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
      ],
      validate: {
        validator(members) {
          if (!Array.isArray(members) || members.length < 2) return false;
          const uniqueIds = new Set(members.map((id) => id.toString()));
          return uniqueIds.size === members.length && uniqueIds.size >= 2;
        },
        message: 'A group must have at least 2 unique members',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Speeds up GET /groups (finding groups where the logged-in user is a member)
groupSchema.index({ members: 1 });

module.exports = mongoose.model('Group', groupSchema);
