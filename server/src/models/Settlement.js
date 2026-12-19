const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'fromUser is required'],
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'toUser is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 1 && value <= 10000000,
        message: 'Settlement amount must be a positive integer in paise (up to ₹1,00,000.00)',
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Note must be at most 200 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

settlementSchema.index({ group: 1, createdAt: -1 });

module.exports = mongoose.model('Settlement', settlementSchema);
