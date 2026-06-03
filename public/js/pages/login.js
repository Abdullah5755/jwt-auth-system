const LoginPage = {
  render() {
    return `
    <div class="auth-layout page-enter">
      <div class="auth-panel">
        <div class="panel-logo">
          <div class="panel-logo-mark">
            <svg viewBox="0 0 18 18" fill="none" stroke="#0A1628" stroke-width="2" stroke-linecap="round">
              <rect x="3" y="8" width="12" height="9" rx="2"/><path d="M6 8V5a3 3 0 016 0v3"/>
            </svg>
          </div>
          <span class="panel-logo-text">Vault</span>
        </div>
        <div class="panel-headline">
          <h1 class="display-title">Secure auth,<br><span style="color:var(--accent)">done right.</span></h1>
          <p>JWT sessions with bcrypt hashing, token rotation, and instant revocation.</p>
        </div>
        <div class="panel-features">
          <div class="panel-feature">
            <div class="feature-icon">🔄</div>
            <div class="feature-text"><strong>Token rotation</strong><span>Fresh pair on every refresh call</span></div>
          </div>
          <div class="panel-feature">
            <div class="feature-icon">🛡️</div>
            <div class="feature-text"><strong>Replay protection</strong><span>Reuse detection, session wipe</span></div>
          </div>
        </div>
      </div>
      <div class="auth-form-panel">
        <div class="auth-form-container">
          <div class="auth-form-header">
            <h2 class="section-title">Welcome back</h2>
            <p>Sign in to your account to continue</p>
          </div>
          <form class="stagger" onsubmit="LoginPage.submit(event)">
            <div class="form-group">
              <label for="login-email">Email address</label>
              <div class="input-wrapper">
                <span class="input-icon">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="16" height="12" rx="2"/><path d="M2 7l8 5 8-5"/></svg>
                </span>
                <input class="form-input" type="email" id="login-email" placeholder="you@example.com" autocomplete="email" required />
              </div>
              <div class="field-error" id="err-login-email"></div>
            </div>
            <div class="form-group">
              <label for="login-password">Password</label>
              <div class="input-wrapper">
                <span class="input-icon">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="9" width="14" height="10" rx="2"/><path d="M7 9V6a3 3 0 016 0v3"/></svg>
                </span>
                <input class="form-input" type="password" id="login-password" placeholder="Your password" autocomplete="current-password" required />
                <button type="button" class="pw-toggle" onclick="LoginPage.togglePw()" id="login-pw-toggle">
                  <svg id="eye-icon-login" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="10" cy="10" rx="7" ry="4"/><circle cx="10" cy="10" r="2"/></svg>
                </button>
              </div>
              <div class="field-error" id="err-login-password"></div>
            </div>
            <div style="margin-top:8px">
              <button class="btn btn-primary w-full" type="submit" id="login-submit">
                <div class="btn-spinner"></div>
                <span class="btn-text">Sign in</span>
              </button>
            </div>
          </form>
          <div class="auth-switch">
            Don't have an account? <a class="auth-link" onclick="Router.go('register')" href="#register">Create one</a>
          </div>
        </div>
      </div>
    </div>`;
  },

  togglePw() {
    const inp = document.getElementById('login-password');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  },

  async submit(e) {
    e.preventDefault();
    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    document.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; el.classList.remove('visible'); });
    document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));

    const btn = document.getElementById('login-submit');
    btn.classList.add('loading'); btn.disabled = true;

    const res = await API.login(email, password);
    btn.classList.remove('loading'); btn.disabled = false;

    if (res.ok) {
      Auth.save(res.data.accessToken, res.data.refreshToken);
      toast('Signed in successfully', 'success');
      Router.go('dashboard');
    } else {
      const msg = res.data.message || 'Login failed';
      if (res.status === 401) {
        const errEl = document.getElementById('err-login-password');
        errEl.textContent = msg; errEl.classList.add('visible');
        document.getElementById('login-password').classList.add('error');
      } else {
        toast(msg, 'error');
      }
    }
  }
};
window.LoginPage = LoginPage;
