import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { Alert, Breadcrumbs } from '../components/UI';

export default function GroupsPage() {
  const { user } = useAuth();

  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Group form state
  const [groupName, setGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [groupsRes, usersRes] = await Promise.all([api.getGroups(), api.getUsers()]);
      setGroups(groupsRes.groups || []);
      setUsers(usersRes.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load groups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function toggleMember(memberId) {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = groupName.trim();
    if (!trimmedName) {
      setError('Please enter a group name.');
      return;
    }

    if (selectedMemberIds.length === 0) {
      setError('Please select at least 1 other member (a group needs at least 2 members).');
      return;
    }

    setCreating(true);
    try {
      const res = await api.createGroup(trimmedName, selectedMemberIds);
      setGroups((prev) => [res.group, ...prev]);
      setGroupName('');
      setSelectedMemberIds([]);
      setSuccess(`Group "${res.group.name}" created successfully.`);
    } catch (err) {
      setError(err.message || 'Could not create group.');
    } finally {
      setCreating(false);
    }
  }

  const otherUsers = users.filter((u) => u._id !== user?._id);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page-content">
        <Breadcrumbs items={[{ label: 'Home', to: '/groups' }, { label: 'My Groups' }]} />
        <div className="page-header">
          <div>
            <h1>My Groups</h1>
            <p className="muted">Create a trip group or open an existing one to split expenses.</p>
          </div>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} onClose={() => setSuccess('')} />

        <div className="grid-two">
          <section className="card">
            <h2 className="card-title">Your Groups</h2>

            {loading ? (
              <div className="inline-loading">
                <div className="spinner spinner-sm" />
                <span className="muted">Loading groups...</span>
              </div>
            ) : groups.length === 0 ? (
              <div className="empty-state">
                <p>You aren&apos;t in any groups yet.</p>
                <p className="muted">Create your first group using the form.</p>
              </div>
            ) : (
              <ul className="group-list">
                {groups.map((group) => (
                  <li key={group._id}>
                    <Link to={`/groups/${group._id}`} className="group-item">
                      <div>
                        <h3>{group.name}</h3>
                        <p className="muted">
                          {group.members.map((m) => m.name).join(', ')}
                        </p>
                      </div>
                      <span className="group-arrow" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="card-title">Create Group</h2>
            <form onSubmit={handleCreateGroup} className="form" noValidate>
              <div className="field">
                <label htmlFor="group-name">Group name</label>
                <input
                  id="group-name"
                  type="text"
                  placeholder="e.g., Goa Trip"
                  maxLength={100}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  disabled={creating || loading}
                  required
                />
              </div>

              <div className="field">
                <label>Members (you are always included)</label>
                <div className="checkbox-list">
                  {user && (
                    <label className="checkbox-item checkbox-locked">
                      <input type="checkbox" checked disabled />
                      <span>
                        <strong>{user.name}</strong> <span className="muted">(You)</span>
                      </span>
                    </label>
                  )}

                  {otherUsers.map((candidate) => (
                    <label key={candidate._id} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={selectedMemberIds.includes(candidate._id)}
                        onChange={() => toggleMember(candidate._id)}
                        disabled={creating || loading}
                      />
                      <span>
                        {candidate.name}{' '}
                        <span className="muted">({candidate.email})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={creating || loading}
              >
                {creating ? 'Creating group...' : 'Create group'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
