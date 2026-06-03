const API_BASE = '/api/auth';

async function request(path, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(API_BASE + path, opts);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

const API = {
  register: (name, email, password) =>
    request('/register', 'POST', { name, email, password }),
  login: (email, password) =>
    request('/login', 'POST', { email, password }),
  me: (token) =>
    request('/me', 'GET', null, token),
  refresh: (refreshToken) =>
    request('/refresh', 'POST', { refreshToken }),
  logout: (refreshToken) =>
    request('/logout', 'POST', { refreshToken }),
  logoutAll: (token) =>
    request('/logout-all', 'POST', null, token),
};

window.API = API;
