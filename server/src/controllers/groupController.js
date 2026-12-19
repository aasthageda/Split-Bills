const Group = require('../models/Group');
const User = require('../models/User');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  splitEqually,
  calculateBalances,
  calculateSettlementSuggestions,
} = require('../services/splitService');
const {
  assertValidObjectId,
  validateCreateGroupInput,
  validateCreateExpenseInput,
  validateCreateSettlementInput,
} = require('../validators/validators');

function isMemberOfGroup(group, userId) {
  return group.members.some((member) => {
    const id = (member._id || member).toString();
    return id === userId.toString();
  });
}

async function computeGroupSummary(groupId, members) {
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: groupId })
      .sort({ createdAt: -1 })
      .populate('paidBy', '_id name email')
      .populate('splits.user', '_id name email')
      .lean(),
    Settlement.find({ group: groupId })
      .sort({ createdAt: -1 })
      .populate('fromUser', '_id name email')
      .populate('toUser', '_id name email')
      .lean(),
  ]);

  const balances = calculateBalances(members, expenses, settlements);
  const settlementSuggestions = calculateSettlementSuggestions(balances);

  return { expenses, settlements, balances, settlementSuggestions };
}

/**
 * POST /groups
 * Creates a new group. Creator is always included as a member.
 * Requires at least 2 unique valid users.
 */
const createGroup = asyncHandler(async (req, res) => {
  const { name, memberIds } = validateCreateGroupInput(req.body);

  // Deduplicate and always include the logged-in creator
  const uniqueMemberIdSet = new Set(memberIds.map((id) => id.toString()));
  uniqueMemberIdSet.add(req.user.id);
  const uniqueMemberIds = Array.from(uniqueMemberIdSet);

  if (uniqueMemberIds.length < 2) {
    throw new AppError('A group must have at least 2 unique members (including you)', 400);
  }

  // Verify every member ID refers to an existing user
  const existingUsers = await User.find({ _id: { $in: uniqueMemberIds } })
    .select('_id')
    .lean();

  if (existingUsers.length !== uniqueMemberIds.length) {
    throw new AppError('One or more selected memberIds do not exist', 400);
  }

  const group = await Group.create({
    name,
    members: uniqueMemberIds,
    createdBy: req.user._id,
  });

  const populatedGroup = await Group.findById(group._id)
    .populate('members', '_id name email')
    .populate('createdBy', '_id name email')
    .lean();

  res.status(201).json({ group: populatedGroup });
});

/**
 * GET /groups
 * Returns all groups that the logged-in user belongs to.
 */
const getMyGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find({ members: req.user._id })
    .populate('members', '_id name email')
    .populate('createdBy', '_id name email')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ groups });
});

/**
 * GET /groups/:id
 * Returns group details, expenses (newest first), member balances,
 * settlements (newest first), and simple "who pays whom" suggestions.
 */
const getGroupDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id, 'group ID');

  const group = await Group.findById(id)
    .populate('members', '_id name email')
    .populate('createdBy', '_id name email')
    .lean();

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (!isMemberOfGroup(group, req.user.id)) {
    throw new AppError('Access denied. You are not a member of this group.', 403);
  }

  const { expenses, settlements, balances, settlementSuggestions } =
    await computeGroupSummary(group._id, group.members);

  res.status(200).json({
    group,
    expenses,
    settlements,
    balances,
    settlementSuggestions,
  });
});

/**
 * POST /groups/:id/expenses
 * Adds an expense split equally among all group members using exact integer paise.
 */
const addExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id, 'group ID');

  const { description, amount, paidBy } = validateCreateExpenseInput(req.body);

  const group = await Group.findById(id)
    .populate('members', '_id name email')
    .lean();

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (!isMemberOfGroup(group, req.user.id)) {
    throw new AppError('Access denied. Only group members can add expenses.', 403);
  }

  if (!isMemberOfGroup(group, paidBy)) {
    throw new AppError('paidBy must be a member of this group', 400);
  }

  const memberIds = group.members.map((m) => m._id.toString());
  const splits = splitEqually(amount, memberIds);

  const expense = await Expense.create({
    group: group._id,
    description,
    amount,
    paidBy,
    splits,
  });

  const populatedExpense = await Expense.findById(expense._id)
    .populate('paidBy', '_id name email')
    .populate('splits.user', '_id name email')
    .lean();

  const { balances, settlementSuggestions } = await computeGroupSummary(
    group._id,
    group.members
  );

  res.status(201).json({
    expense: populatedExpense,
    balances,
    settlementSuggestions,
  });
});

/**
 * POST /groups/:id/settlements (Bonus Feature)
 * Records a payment from one group member to another, updating balances.
 */
const addSettlement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id, 'group ID');

  const { fromUser, toUser, amount, note } = validateCreateSettlementInput(req.body);

  const group = await Group.findById(id)
    .populate('members', '_id name email')
    .lean();

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (!isMemberOfGroup(group, req.user.id)) {
    throw new AppError('Access denied. Only group members can record settlements.', 403);
  }

  if (!isMemberOfGroup(group, fromUser)) {
    throw new AppError('fromUser must be a member of this group', 400);
  }

  if (!isMemberOfGroup(group, toUser)) {
    throw new AppError('toUser must be a member of this group', 400);
  }

  const settlement = await Settlement.create({
    group: group._id,
    fromUser,
    toUser,
    amount,
    note,
  });

  const populatedSettlement = await Settlement.findById(settlement._id)
    .populate('fromUser', '_id name email')
    .populate('toUser', '_id name email')
    .lean();

  const { balances, settlementSuggestions } = await computeGroupSummary(
    group._id,
    group.members
  );

  res.status(201).json({
    settlement: populatedSettlement,
    balances,
    settlementSuggestions,
  });
});

module.exports = {
  createGroup,
  getMyGroups,
  getGroupDetails,
  addExpense,
  addSettlement,
};
