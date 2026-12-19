const test = require('node:test');
const assert = require('node:assert/strict');
const {
  splitEqually,
  calculateBalances,
  calculateSettlementSuggestions,
} = require('../src/services/splitService');

test('splitEqually divides evenly when divisible', () => {
  const result = splitEqually(90000, ['u1', 'u2', 'u3']);
  assert.deepEqual(result, [
    { user: 'u1', amount: 30000 },
    { user: 'u2', amount: 30000 },
    { user: 'u3', amount: 30000 },
  ]);
  const total = result.reduce((sum, item) => sum + item.amount, 0);
  assert.equal(total, 90000);
});

test('splitEqually distributes remainder paise deterministically (₹100 among 3)', () => {
  const result = splitEqually(10000, ['u3', 'u1', 'u2']);
  assert.deepEqual(result, [
    { user: 'u1', amount: 3334 },
    { user: 'u2', amount: 3333 },
    { user: 'u3', amount: 3333 },
  ]);
  const total = result.reduce((sum, item) => sum + item.amount, 0);
  assert.equal(total, 10000);
});

test('splitEqually handles remainder of 2 across 3 members', () => {
  const result = splitEqually(10001, ['a', 'b', 'c']);
  assert.deepEqual(result, [
    { user: 'a', amount: 3334 },
    { user: 'b', amount: 3334 },
    { user: 'c', amount: 3333 },
  ]);
  const total = result.reduce((sum, item) => sum + item.amount, 0);
  assert.equal(total, 10001);
});

test('splitEqually handles minimum amount ₹1 (100 paise) across 3 members', () => {
  const result = splitEqually(100, ['a', 'b', 'c']);
  assert.deepEqual(result, [
    { user: 'a', amount: 34 },
    { user: 'b', amount: 33 },
    { user: 'c', amount: 33 },
  ]);
  assert.equal(result.reduce((s, r) => s + r.amount, 0), 100);
});

test('splitEqually throws on invalid amounts or duplicates', () => {
  assert.throws(() => splitEqually(0, ['a', 'b']));
  assert.throws(() => splitEqually(-100, ['a', 'b']));
  assert.throws(() => splitEqually(100.5, ['a', 'b']));
  assert.throws(() => splitEqually(100, []));
  assert.throws(() => splitEqually(100, ['a', 'a']));
});

test('calculateBalances computes accurate positive and negative net balances', () => {
  const members = [
    { _id: 'a', name: 'Amit', email: 'amit@demo.local' },
    { _id: 'b', name: 'Riya', email: 'riya@demo.local' },
    { _id: 'c', name: 'Kabir', email: 'kabir@demo.local' },
  ];

  // Amit pays ₹900 split equally (₹300 each)
  const expenses = [
    {
      amount: 90000,
      paidBy: 'a',
      splits: splitEqually(90000, ['a', 'b', 'c']),
    },
  ];

  const balances = calculateBalances(members, expenses);
  const byId = Object.fromEntries(balances.map((b) => [b.user._id, b.balance]));

  assert.equal(byId.a, 60000); // Others owe Amit ₹600.00
  assert.equal(byId.b, -30000); // Riya owes ₹300.00
  assert.equal(byId.c, -30000); // Kabir owes ₹300.00
  assert.equal(balances.reduce((s, b) => s + b.balance, 0), 0);
});

test('calculateBalances maintains zero-sum invariant across multiple uneven expenses', () => {
  const members = [
    { _id: 'a', name: 'Amit' },
    { _id: 'b', name: 'Riya' },
    { _id: 'c', name: 'Kabir' },
  ];

  const expenses = [
    { amount: 10000, paidBy: 'a', splits: splitEqually(10000, ['a', 'b', 'c']) }, // a:+6666, b:-3333, c:-3333
    { amount: 50000, paidBy: 'b', splits: splitEqually(50000, ['a', 'b', 'c']) }, // a:-16667, b:+33333, c:-16666
    { amount: 100, paidBy: 'c', splits: splitEqually(100, ['a', 'b', 'c']) }, // a:-34, b:-33, c:+67
  ];

  const balances = calculateBalances(members, expenses);
  const byId = Object.fromEntries(balances.map((b) => [b.user._id, b.balance]));

  assert.equal(byId.a, 6666 - 16667 - 34);
  assert.equal(byId.b, -3333 + 33333 - 33);
  assert.equal(byId.c, -3333 - 16666 + 67);
  assert.equal(balances.reduce((s, b) => s + b.balance, 0), 0);
});

test('calculateBalances incorporates settlements correctly', () => {
  const members = [
    { _id: 'a', name: 'Amit' },
    { _id: 'b', name: 'Riya' },
    { _id: 'c', name: 'Kabir' },
  ];

  const expenses = [
    { amount: 90000, paidBy: 'a', splits: splitEqually(90000, ['a', 'b', 'c']) },
  ];
  const settlements = [{ fromUser: 'b', toUser: 'a', amount: 30000 }];

  const balances = calculateBalances(members, expenses, settlements);
  const byId = Object.fromEntries(balances.map((b) => [b.user._id, b.balance]));

  assert.equal(byId.a, 30000);
  assert.equal(byId.b, 0);
  assert.equal(byId.c, -30000);
  assert.equal(balances.reduce((s, b) => s + b.balance, 0), 0);
});

test('calculateSettlementSuggestions returns minimal who-pays-whom transfers', () => {
  const balances = [
    { user: { _id: 'a', name: 'Amit' }, balance: 60000 },
    { user: { _id: 'b', name: 'Riya' }, balance: -30000 },
    { user: { _id: 'c', name: 'Kabir' }, balance: -30000 },
  ];

  const suggestions = calculateSettlementSuggestions(balances);
  assert.equal(suggestions.length, 2);
  assert.deepEqual(suggestions, [
    { from: { _id: 'b', name: 'Riya' }, to: { _id: 'a', name: 'Amit' }, amount: 30000 },
    { from: { _id: 'c', name: 'Kabir' }, to: { _id: 'a', name: 'Amit' }, amount: 30000 },
  ]);
});
