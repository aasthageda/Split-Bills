const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'split_bills_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (_err) {
    throw new Error('Unable to reach the server. Please make sure the backend is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch (_err) {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  getMe: () => request('/auth/me'),
  getUsers: () => request('/users'),
  getGroups: () => request('/groups'),
  createGroup: (name, memberIds) =>
    request('/groups', { method: 'POST', body: { name, memberIds } }),
  getGroupDetails: (groupId) => request(`/groups/${groupId}`),
  addExpense: (groupId, { description, amount, paidBy }) =>
    request(`/groups/${groupId}/expenses`, {
      method: 'POST',
      body: { description, amount, paidBy },
    }),
  addSettlement: (groupId, { fromUser, toUser, amount, note }) =>
    request(`/groups/${groupId}/settlements`, {
      method: 'POST',
      body: { fromUser, toUser, amount, note },
    }),
};
