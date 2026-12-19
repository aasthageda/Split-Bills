/**
 * Pure financial calculation helpers.
 * All amounts are strictly integers in paise (e.g., 90000 = ₹900.00).
 * No floating-point arithmetic is used anywhere in this module.
 */

/**
 * Splits an integer amount (in paise) equally among memberIds.
 * Any remainder paise are distributed +1 paisa each to the first `remainder`
 * members in deterministic ascending userId order.
 *
 * Example: splitEqually(10000, ['u1', 'u2', 'u3'])
 * -> [{ user: 'u1', amount: 3334 }, { user: 'u2', amount: 3333 }, { user: 'u3', amount: 3333 }]
 */
function splitEqually(amountPaise, memberIds) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new Error('Amount must be a positive integer in paise');
  }
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    throw new Error('At least one member is required to split an expense');
  }

  const sortedIds = memberIds.map((id) => id.toString()).sort();
  const uniqueIds = new Set(sortedIds);
  if (uniqueIds.size !== sortedIds.length) {
    throw new Error('Duplicate member IDs are not allowed in a split');
  }

  const count = sortedIds.length;
  const baseShare = Math.floor(amountPaise / count);
  const remainder = amountPaise % count;

  return sortedIds.map((userId, index) => ({
    user: userId,
    amount: index < remainder ? baseShare + 1 : baseShare,
  }));
}

/**
 * Calculates each member's net balance in paise from expenses and settlements.
 *
 * Convention (matches INT-03 spec):
 *   positive (+ve) = others owe this member
 *   negative (-ve) = this member owes others
 *
 * Invariant: sum of all member balances across a group is ALWAYS exactly 0.
 */
function calculateBalances(members, expenses = [], settlements = []) {
  const balanceMap = new Map();
  const memberInfoMap = new Map();

  for (const member of members) {
    const id = (member._id || member.id || member).toString();
    balanceMap.set(id, 0);
    if (member && typeof member === 'object' && member.name) {
      memberInfoMap.set(id, {
        _id: id,
        name: member.name,
        email: member.email || '',
      });
    } else {
      memberInfoMap.set(id, { _id: id });
    }
  }

  // Apply expenses: payer is credited full amount; each split participant is debited their share
  for (const expense of expenses) {
    const payerId = (expense.paidBy._id || expense.paidBy).toString();
    if (balanceMap.has(payerId)) {
      balanceMap.set(payerId, balanceMap.get(payerId) + expense.amount);
    }

    const splits = Array.isArray(expense.splits) ? expense.splits : [];
    for (const split of splits) {
      const userId = (split.user._id || split.user).toString();
      if (balanceMap.has(userId)) {
        balanceMap.set(userId, balanceMap.get(userId) - split.amount);
      }
    }
  }

  // Apply settlements (bonus): fromUser paid toUser
  // Paying reduces what fromUser owes (+amount) and reduces what toUser is owed (-amount)
  for (const settlement of settlements) {
    const fromId = (settlement.fromUser._id || settlement.fromUser).toString();
    const toId = (settlement.toUser._id || settlement.toUser).toString();
    if (balanceMap.has(fromId)) {
      balanceMap.set(fromId, balanceMap.get(fromId) + settlement.amount);
    }
    if (balanceMap.has(toId)) {
      balanceMap.set(toId, balanceMap.get(toId) - settlement.amount);
    }
  }

  return Array.from(balanceMap.entries()).map(([userId, balance]) => ({
    user: memberInfoMap.get(userId),
    balance,
  }));
}

/**
 * Generates simple "who pays whom" suggestions using a deterministic greedy algorithm.
 * Matches largest debtor with largest creditor until all balances settle to 0.
 */
function calculateSettlementSuggestions(balances) {
  const debtors = [];
  const creditors = [];

  for (const entry of balances) {
    if (entry.balance < 0) {
      debtors.push({ user: entry.user, amount: Math.abs(entry.balance) });
    } else if (entry.balance > 0) {
      creditors.push({ user: entry.user, amount: entry.balance });
    }
  }

  // Deterministic ordering: highest amount first, then user ID ascending
  const sortFn = (a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    const idA = (a.user._id || a.user).toString();
    const idB = (b.user._id || b.user).toString();
    return idA.localeCompare(idB);
  };

  debtors.sort(sortFn);
  creditors.sort(sortFn);

  const suggestions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleAmount = Math.min(debtor.amount, creditor.amount);

    if (settleAmount > 0) {
      suggestions.push({
        from: debtor.user,
        to: creditor.user,
        amount: settleAmount,
      });
      debtor.amount -= settleAmount;
      creditor.amount -= settleAmount;
    }

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return suggestions;
}

module.exports = {
  splitEqually,
  calculateBalances,
  calculateSettlementSuggestions,
};
