import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPaiseToRupees, parseRupeesToPaise } from '../utils/currency';
import Navbar from '../components/Navbar';
import { Alert, Breadcrumbs } from '../components/UI';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function GroupDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [balances, setBalances] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add Expense form state
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [addingExpense, setAddingExpense] = useState(false);

  // Settle Up form state (Bonus feature)
  const [settleFrom, setSettleFrom] = useState('');
  const [settleTo, setSettleTo] = useState('');
  const [settleAmountInput, setSettleAmountInput] = useState('');
  const [settleNote, setSettleNote] = useState('');
  const [settling, setSettling] = useState(false);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getGroupDetails(id);
      setGroup(data.group);
      setExpenses(data.expenses || []);
      setSettlements(data.settlements || []);
      setBalances(data.balances || []);
      setSuggestions(data.settlementSuggestions || []);

      const members = data.group?.members || [];
      if (members.length > 0) {
        const defaultPayer = members.find((m) => m._id === user?._id)?._id || members[0]._id;
        setPaidBy((prev) => prev || defaultPayer);
        setSettleFrom((prev) => prev || defaultPayer);
        const other = members.find((m) => m._id !== defaultPayer)?._id || members[0]._id;
        setSettleTo((prev) => prev || other);
      }
    } catch (err) {
      setError(err.message || 'Failed to load group details.');
    } finally {
      setLoading(false);
    }
  }, [id, user?._id]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  async function handleAddExpense(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      setError('Please enter an expense description.');
      return;
    }

    const amountPaise = parseRupeesToPaise(amountInput);
    if (amountPaise === null) {
      setError('Please enter a valid rupee amount (up to 2 decimal places).');
      return;
    }
    if (amountPaise < 100 || amountPaise > 10000000) {
      setError('Amount must be between ₹1.00 and ₹1,00,000.00.');
      return;
    }
    if (!paidBy) {
      setError('Please select who paid.');
      return;
    }

    setAddingExpense(true);
    try {
      const res = await api.addExpense(id, {
        description: trimmedDesc,
        amount: amountPaise,
        paidBy,
      });
      setExpenses((prev) => [res.expense, ...prev]);
      setBalances(res.balances || []);
      setSuggestions(res.settlementSuggestions || []);
      setDescription('');
      setAmountInput('');
      setSuccess(
        `Added "${res.expense.description}" (${formatPaiseToRupees(res.expense.amount)}).`
      );
    } catch (err) {
      setError(err.message || 'Failed to add expense.');
    } finally {
      setAddingExpense(false);
    }
  }

  function applySuggestion(suggestion) {
    setSettleFrom(suggestion.from._id);
    setSettleTo(suggestion.to._id);
    const rupees = Math.floor(suggestion.amount / 100);
    const paise = String(suggestion.amount % 100).padStart(2, '0');
    setSettleAmountInput(paise === '00' ? String(rupees) : `${rupees}.${paise}`);
    setSettleNote('Settling up');
    setError('');
  }

  async function handleSettleUp(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!settleFrom || !settleTo || settleFrom === settleTo) {
      setError('Please select two different members to settle up.');
      return;
    }

    const amountPaise = parseRupeesToPaise(settleAmountInput);
    if (amountPaise === null || amountPaise < 1 || amountPaise > 10000000) {
      setError('Settlement amount must be between ₹0.01 and ₹1,00,000.00.');
      return;
    }

    setSettling(true);
    try {
      const res = await api.addSettlement(id, {
        fromUser: settleFrom,
        toUser: settleTo,
        amount: amountPaise,
        note: settleNote.trim(),
      });
      setSettlements((prev) => [res.settlement, ...prev]);
      setBalances(res.balances || []);
      setSuggestions(res.settlementSuggestions || []);
      setSettleAmountInput('');
      setSettleNote('');
      setSuccess(
        `Recorded settlement: ${res.settlement.fromUser.name} paid ${res.settlement.toUser.name} ${formatPaiseToRupees(res.settlement.amount)}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to record settlement.');
    } finally {
      setSettling(false);
    }
  }

  const busy = addingExpense || settling;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page-content">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/groups' },
            { label: 'My Groups', to: '/groups' },
            { label: group ? group.name : 'Group Details' },
          ]}
        />
        <div className="page-header">
          <div>
            <h1>{group ? group.name : 'Group Details'}</h1>
            {group && (
              <p className="muted">
                Members: {group.members.map((m) => m.name).join(', ')}
              </p>
            )}
          </div>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} onClose={() => setSuccess('')} />

        {loading ? (
          <div className="card inline-loading">
            <div className="spinner spinner-sm" />
            <span className="muted">Loading group details...</span>
          </div>
        ) : !group ? (
          <div className="card empty-state">
            <p>Unable to view this group.</p>
            <Link to="/groups" className="btn btn-secondary">Return to My Groups</Link>
          </div>
        ) : (
          <>
            <div className="grid-two">
              {/* Balances & Suggestions */}
              <section className="card">
                <h2 className="card-title">Member Balances</h2>
                <p className="muted small-text">
                  Positive means others owe them. Negative means they owe others.
                </p>
                <ul className="balance-list">
                  {balances.map((entry) => {
                    const cls =
                      entry.balance > 0
                        ? 'amount-positive'
                        : entry.balance < 0
                        ? 'amount-negative'
                        : 'amount-zero';
                    const label =
                      entry.balance > 0
                        ? 'is owed'
                        : entry.balance < 0
                        ? 'owes'
                        : 'settled up';
                    return (
                      <li key={entry.user._id} className="balance-item">
                        <div>
                          <strong>
                            {entry.user.name}
                            {entry.user._id === user?._id && (
                              <span className="muted"> (You)</span>
                            )}
                          </strong>
                          <span className="balance-label"> · {label}</span>
                        </div>
                        <span className={`balance-amount ${cls}`}>
                          {entry.balance > 0 ? '+' : ''}
                          {formatPaiseToRupees(entry.balance)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="suggestions-box">
                  <h3 className="subsection-title">Who Pays Whom</h3>
                  {suggestions.length === 0 ? (
                    <p className="muted small-text">Everyone is settled up!</p>
                  ) : (
                    <ul className="suggestion-list">
                      {suggestions.map((s, idx) => (
                        <li key={`${s.from._id}-${s.to._id}-${idx}`} className="suggestion-item">
                          <span>
                            <strong>{s.from.name}</strong> pays <strong>{s.to.name}</strong>{' '}
                            <span className="suggestion-amount">
                              {formatPaiseToRupees(s.amount)}
                            </span>
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => applySuggestion(s)}
                            disabled={busy}
                          >
                            Use
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              {/* Add Expense & Settle Up Forms */}
              <div className="stack">
                <section className="card">
                  <h2 className="card-title">Add Expense</h2>
                  <form onSubmit={handleAddExpense} className="form" noValidate>
                    <div className="field">
                      <label htmlFor="expense-desc">Description</label>
                      <input
                        id="expense-desc"
                        type="text"
                        placeholder="e.g., Dinner at Baga"
                        maxLength={200}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        disabled={busy}
                        required
                      />
                    </div>

                    <div className="form-row">
                      <div className="field">
                        <label htmlFor="expense-amount">Amount (₹)</label>
                        <input
                          id="expense-amount"
                          type="number"
                          step="0.01"
                          min="1"
                          max="100000"
                          placeholder="900.00"
                          value={amountInput}
                          onChange={(e) => setAmountInput(e.target.value)}
                          disabled={busy}
                          required
                        />
                      </div>

                      <div className="field">
                        <label htmlFor="expense-payer">Paid by</label>
                        <select
                          id="expense-payer"
                          value={paidBy}
                          onChange={(e) => setPaidBy(e.target.value)}
                          disabled={busy}
                          required
                        >
                          {group.members.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name}{m._id === user?._id ? ' (You)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <p className="muted small-text">
                      Split equally among all {group.members.length} members. Stored as integer paise.
                    </p>

                    <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                      {addingExpense ? 'Adding expense...' : 'Add expense'}
                    </button>
                  </form>
                </section>

                <section className="card">
                  <h2 className="card-title">Settle Up</h2>
                  <form onSubmit={handleSettleUp} className="form" noValidate>
                    <div className="form-row">
                      <div className="field">
                        <label htmlFor="settle-from">From (payer)</label>
                        <select
                          id="settle-from"
                          value={settleFrom}
                          onChange={(e) => setSettleFrom(e.target.value)}
                          disabled={busy}
                        >
                          {group.members.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field">
                        <label htmlFor="settle-to">To (receiver)</label>
                        <select
                          id="settle-to"
                          value={settleTo}
                          onChange={(e) => setSettleTo(e.target.value)}
                          disabled={busy}
                        >
                          {group.members.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="field">
                        <label htmlFor="settle-amount">Amount (₹)</label>
                        <input
                          id="settle-amount"
                          type="number"
                          step="0.01"
                          min="0.01"
                          max="100000"
                          placeholder="300.00"
                          value={settleAmountInput}
                          onChange={(e) => setSettleAmountInput(e.target.value)}
                          disabled={busy}
                        />
                      </div>

                      <div className="field">
                        <label htmlFor="settle-note">Note (optional)</label>
                        <input
                          id="settle-note"
                          type="text"
                          placeholder="UPI transfer"
                          maxLength={200}
                          value={settleNote}
                          onChange={(e) => setSettleNote(e.target.value)}
                          disabled={busy}
                        />
                      </div>
                    </div>

                    <button type="submit" className="btn btn-secondary btn-full" disabled={busy}>
                      {settling ? 'Recording payment...' : 'Record settlement'}
                    </button>
                  </form>
                </section>
              </div>
            </div>

            {/* Expense List */}
            <section className="card section-gap">
              <h2 className="card-title">Expenses (Newest First)</h2>
              {expenses.length === 0 ? (
                <div className="empty-state">
                  <p>No expenses yet. Add your first expense above.</p>
                </div>
              ) : (
                <ul className="expense-list">
                  {expenses.map((expense) => (
                    <li key={expense._id} className="expense-item">
                      <div className="expense-main">
                        <div>
                          <h3>{expense.description}</h3>
                          <p className="muted small-text">
                            Paid by <strong>{expense.paidBy?.name || 'Member'}</strong> ·{' '}
                            {formatTimestamp(expense.createdAt)}
                          </p>
                        </div>
                        <div className="expense-amount">
                          {formatPaiseToRupees(expense.amount)}
                        </div>
                      </div>

                      {Array.isArray(expense.splits) && expense.splits.length > 0 && (
                        <div className="split-chips">
                          {expense.splits.map((split) => (
                            <span key={split.user?._id || split.user} className="chip">
                              {split.user?.name || 'Member'}: {formatPaiseToRupees(split.amount)}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Settlements History */}
            {settlements.length > 0 && (
              <section className="card section-gap">
                <h2 className="card-title">Settlements History</h2>
                <ul className="expense-list">
                  {settlements.map((s) => (
                    <li key={s._id} className="expense-item">
                      <div className="expense-main">
                        <div>
                          <p>
                            <strong>{s.fromUser?.name}</strong> paid{' '}
                            <strong>{s.toUser?.name}</strong>
                            {s.note ? <span className="muted"> — {s.note}</span> : null}
                          </p>
                          <p className="muted small-text">{formatTimestamp(s.createdAt)}</p>
                        </div>
                        <div className="expense-amount amount-positive">
                          {formatPaiseToRupees(s.amount)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
