const DashboardPage = {
  user: null,

  render() {
    return `
    <div class="dashboard-layout page-enter">
      <nav class="topbar">
        <div class="topbar-logo">
          <div class="topbar-logo-mark">
            <svg viewBox="0 0 14 14" fill="none" stroke="#0A1628" stroke-width="2" stroke-linecap="round">
              <rect x="2" y="6" width="10" height="7" rx="2"/><path d="M4 6V4a3 3 0 016 0v2"/>
            </svg>
          </div>
          <span class="topbar-logo-text">Vault</span>
        </div>
        <div class="topbar-right">
          <span class="badge badge-success">Session active</span>
          <div class="avatar" id="user-avatar" title="Profile">?</div>
          <button class="btn btn-ghost" style="height:36px;padding:0 14px;font-size:13px" onclick="DashboardPage.logout()">
            Sign out
          </button>
        </div>
      </nav>
      <main class="dashboard-main">
        <div class="dashboard-greeting">
          <h1 class="display-title">Hello, <span id="greeting-name">—</span></h1>
          <p class="subtitle">Your session is active. Tokens are valid and rotating.</p>
        </div>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon blue">⚡</div>
            <div class="stat-value">15m</div>
            <div class="stat-label">Access token TTL</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon green">🔄</div>
            <div class="stat-value">7d</div>
            <div class="stat-label">Refresh token TTL</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon green">✓</div>
            <div class="stat-value" style="font-size:1.2rem">Active</div>
            <div class="stat-label">Session status</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon amber">🛡</div>
            <div class="stat-value" style="font-size:1.2rem">HS256</div>
            <div class="stat-label">JWT algorithm</div>
          </div>
        </div>
        <div class="profile-section">
          <div class="info-card">
            <div class="info-card-header">
              <div class="info-card-icon">👤</div>
              <h3>Profile</h3>
            </div>
            <div class="info-card-body">
              <div class="info-row"><span class="info-row-label">Name</span><span class="info-row-value" id="info-name">—</span></div>
              <div class="info-row"><span class="info-row-label">Email</span><span class="info-row-value text-accent" id="info-email">—</span></div>
              <div class="info-row"><span class="info-row-label">User ID</span><span class="info-row-value text-sm" id="info-id" style="font-family:monospace;font-size:11px">—</span></div>
              <div class="info-row"><span class="info-row-label">Joined</span><span class="info-row-value" id="info-joined">—</span></div>
            </div>
          </div>
          <div class="info-card">
            <div class="info-card-header">
              <div class="info-card-icon">🕐</div>
              <h3>Session details</h3>
            </div>
            <div class="info-card-body">
              <div class="info-row"><span class="info-row-label">Status</span><span class="info-row-value text-success">● Active</span></div>
              <div class="info-row"><span class="info-row-label">Access expires</span><span class="info-row-value" id="info-exp">~15 min</span></div>
              <div class="info-row"><span class="info-row-label">Issuer</span><span class="info-row-value">jwt-auth-system</span></div>
              <div class="info-row"><span class="info-row-label">Signed</span><span class="info-row-value">HMAC SHA-256</span></div>
            </div>
          </div>
        </div>
        <div class="token-section">
          <div class="token-card">
            <div class="token-card-header">
              <div class="flex items-center gap-3">
                <h3 style="font-family:var(--font-display);font-size:14px;font-weight:600;letter-spacing:-0.01em">Live tokens</h3>
              </div>
              <button class="btn btn-ghost" style="height:34px;padding:0 14px;font-size:12px;gap:6px" onclick="DashboardPage.refreshTokens()">
                🔄 <span>Refresh tokens</span>
              </button>
            </div>
            <div class="token-card-body">
              <div class="token-row">
                <div class="token-row-label">⚡ Access token <span style="margin-left:6px;padding:2px 8px;background:var(--accent-dim);border-radius:10px;font-size:10px;color:var(--accent);font-weight:500">expires in 15m</span></div>
                <div class="token-display" id="access-token-display" onclick="DashboardPage.copyToken('access')" title="Click to copy">Loading…</div>
              </div>
              <div class="token-row">
                <div class="token-row-label">🔄 Refresh token <span style="margin-left:6px;padding:2px 8px;background:var(--success-dim);border-radius:10px;font-size:10px;color:var(--success);font-weight:500">expires in 7d</span></div>
                <div class="token-display" id="refresh-token-display" onclick="DashboardPage.copyToken('refresh')" title="Click to copy">Loading…</div>
              </div>
              <div class="flex gap-3" style="margin-top:4px">
                <button class="btn btn-danger" style="height:36px;padding:0 16px;font-size:13px" onclick="DashboardPage.logoutAll()">
                  Revoke all sessions
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>`;
  },

  async init() {
    const res = await Auth.fetchMe();
    if (!res.ok) {
      toast('Session expired. Please sign in again.', 'error');
      Auth.clear();
      Router.go('login');
      return;
    }
    this.user = res.data.user;
    this.populate();
  },

  populate() {
    const u = this.user;
    if (!u) return;
    const initials = (u.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('user-avatar').textContent = initials;
    document.getElementById('greeting-name').textContent = (u.name || '').split(' ')[0];
    document.getElementById('info-name').textContent = u.name || '—';
    document.getElementById('info-email').textContent = u.email || '—';
    document.getElementById('info-id').textContent = u.id || '—';
    const d = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) : '—';
    document.getElementById('info-joined').textContent = d;
    this.renderTokens();
  },

  renderTokens() {
    const truncate = t => t ? t.slice(0, 30) + '…' + t.slice(-14) : '—';
    const atEl = document.getElementById('access-token-display');
    const rtEl = document.getElementById('refresh-token-display');
    if (atEl) atEl.textContent = truncate(Auth.getAccess());
    if (rtEl) rtEl.textContent = truncate(Auth.getRefresh());
  },

  copyToken(type) {
    const token = type === 'access' ? Auth.getAccess() : Auth.getRefresh();
    if (!token) return;
    navigator.clipboard.writeText(token)
      .then(() => toast(`${type === 'access' ? 'Access' : 'Refresh'} token copied!`, 'success'))
      .catch(() => toast('Copy failed', 'error'));
  },

  async refreshTokens() {
    const ok = await Auth.refreshTokens();
    if (ok) { this.renderTokens(); toast('Tokens refreshed successfully', 'success'); }
    else     { toast('Could not refresh — please sign in again', 'error'); Router.go('login'); }
  },

  async logout() {
    await API.logout(Auth.getRefresh());
    Auth.clear();
    toast('Signed out', 'info');
    Router.go('login');
  },

  async logoutAll() {
    await API.logoutAll(Auth.getAccess());
    Auth.clear();
    toast('All sessions revoked', 'info');
    Router.go('login');
  },
};
window.DashboardPage = DashboardPage;
