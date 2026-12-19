const mongoose = require('mongoose');

const MIN_AMOUNT_PAISE = 100; // ₹1.00
const MAX_AMOUNT_PAISE = 10000000; // ₹1,00,000.00

const splitItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 0,
        message: 'Split amount must be a non-negative integer in paise',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [1, 'Description cannot be empty'],
      maxlength: [200, 'Description must be at most 200 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      validate: {
        validator: (value) =>
          Number.isInteger(value) && value >= MIN_AMOUNT_PAISE && value <= MAX_AMOUNT_PAISE,
        message: 'Amount must be an integer between 100 paise (₹1.00) and 10000000 paise (₹1,00,000.00)',
      },
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'paidBy is required'],
    },
    splits: {
      type: [splitItemSchema],
      required: true,
      validate: {
        validator(splits) {
          if (!Array.isArray(splits) || splits.length === 0) return false;
          const total = splits.reduce((sum, item) => sum + item.amount, 0);
          return total === this.amount;
        },
        message: 'Split shares must sum exactly to the total expense amount',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Speeds up GET /groups/:id (expenses for a group, newest first)
expenseSchema.index({ group: 1, createdAt: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.MIN_AMOUNT_PAISE = MIN_AMOUNT_PAISE;
module.exports.MAX_AMOUNT_PAISE = MAX_AMOUNT_PAISE;
