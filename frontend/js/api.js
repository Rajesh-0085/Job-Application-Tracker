/**
 * Frontend REST API Client & JWT Session Manager
 * Communicates with the Express.js + MongoDB backend using fetch().
 */

(() => {
  const TOKEN_KEY = 'applytrack_jwt_token';
  const USER_KEY = 'applytrack_auth_user';

  const API_BASE =
    window.location.protocol === 'file:'
      ? 'http://localhost:5000/api'
      : '/api';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function requireAuth() {
    const token = getToken();
    if (!token) {
      window.location.replace('login.html');
      return false;
    }
    return true;
  }

  async function request(endpoint, options = {}) {
    const token = getToken();
    const headers = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (response.status === 401 && !options.skipAuthRedirect) {
      clearSession();
      window.location.replace('login.html');
      throw new Error(payload?.message || 'Session expired. Please log in again.');
    }

    if (!response.ok) {
      const error = new Error(payload?.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.errors = payload?.errors;
      throw error;
    }

    return payload;
  }

  async function register({ name, email, password }) {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
      skipAuthRedirect: true,
    });
    setSession(data.token, data.user);
    return data;
  }

  async function login({ email, password }) {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    });
    setSession(data.token, data.user);
    return data;
  }

  async function getApplications({ status = '', search = '' } = {}) {
    const params = new URLSearchParams();
    if (status && status !== 'All') params.set('status', status);
    if (search && search.trim()) params.set('search', search.trim());

    const qs = params.toString();
    return request(`/applications${qs ? `?${qs}` : ''}`);
  }

  async function getApplicationById(id) {
    return request(`/applications/${encodeURIComponent(id)}`);
  }

  async function createApplication(payload) {
    return request('/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async function updateApplication(id, payload) {
    return request(`/applications/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async function deleteApplication(id) {
    return request(`/applications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  window.ApiClient = {
    VALID_STATUSES: ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'],
    getToken,
    setSession,
    clearSession,
    getUser,
    requireAuth,
    register,
    login,
    getApplications,
    getApplicationById,
    createApplication,
    updateApplication,
    deleteApplication,
  };
})();
