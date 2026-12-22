const mongoose = require('mongoose');
const { AppError } = require('../middleware/errorMiddleware');
const { MIN_AMOUNT_PAISE, MAX_AMOUNT_PAISE } = require('../models/Expense');

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && new mongoose.Types.ObjectId(id).toString() === id;
}

function assertValidObjectId(id, label = 'ID') {
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid ${label}: "${id}"`, 400);
  }
}

function validateLoginInput(body = {}) {
  const { email, password } = body;
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError('Email is required', 400);
  }
  if (typeof password !== 'string' || !password) {
    throw new AppError('Password is required', 400);
  }
  return {
    email: email.trim().toLowerCase(),
    password,
  };
}

function validateCreateGroupInput(body = {}) {
  const { name, memberIds } = body;
  if (typeof name !== 'string' || !name.trim()) {
    throw new AppError('Group name is required', 400);
  }
  if (name.trim().length > 100) {
    throw new AppError('Group name must be at most 100 characters', 400);
  }
  if (!Array.isArray(memberIds)) {
    throw new AppError('memberIds must be an array of user IDs', 400);
  }
  for (const id of memberIds) {
    assertValidObjectId(id, 'memberId');
  }
  return {
    name: name.trim(),
    memberIds,
  };
}

function validateCreateExpenseInput(body = {}) {
  const { description, amount, paidBy } = body;

  if (typeof description !== 'string' || !description.trim()) {
    throw new AppError('Expense description is required', 400);
  }
  if (description.trim().length > 200) {
    throw new AppError('Expense description must be at most 200 characters', 400);
  }
  if (typeof amount !== 'number' || !Number.isInteger(amount)) {
    throw new AppError('Amount must be an integer in paise (e.g., 90000 for ₹900.00)', 400);
  }
  if (amount < MIN_AMOUNT_PAISE || amount > MAX_AMOUNT_PAISE) {
    throw new AppError(
      'Amount must be between ₹1.00 (100 paise) and ₹1,00,000.00 (10000000 paise)',
      400
    );
  }
  assertValidObjectId(paidBy, 'paidBy userId');

  return {
    description: description.trim(),
    amount,
    paidBy,
  };
}

function validateCreateSettlementInput(body = {}) {
  const { fromUser, toUser, amount, note } = body;

  assertValidObjectId(fromUser, 'fromUser ID');
  assertValidObjectId(toUser, 'toUser ID');

  if (fromUser === toUser) {
    throw new AppError('fromUser and toUser must be different group members', 400);
  }
  if (typeof amount !== 'number' || !Number.isInteger(amount)) {
    throw new AppError('Settlement amount must be an integer in paise', 400);
  }
  if (amount < 1 || amount > MAX_AMOUNT_PAISE) {
    throw new AppError('Settlement amount must be between 1 paisa and 10000000 paise (₹1,00,000.00)', 400);
  }

  const trimmedNote = typeof note === 'string' ? note.trim() : '';
  if (trimmedNote.length > 200) {
    throw new AppError('Note must be at most 200 characters', 400);
  }

  return {
    fromUser,
    toUser,
    amount,
    note: trimmedNote,
  };
}

module.exports = {
  isValidObjectId,
  assertValidObjectId,
  validateLoginInput,
  validateCreateGroupInput,
  validateCreateExpenseInput,
  validateCreateSettlementInput,
};
