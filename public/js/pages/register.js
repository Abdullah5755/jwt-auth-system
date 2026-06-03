const RegisterPage = {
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
          <h1 class="display-title">Join Vault<br><span style="color:var(--accent)">today.</span></h1>
          <p>Passwords are hashed before they ever touch the database. Zero plaintext, ever.</p>
        </div>
        <div class="panel-features">
          <div class="panel-feature">
            <div class="feature-icon">🔐</div>
            <div class="feature-text"><strong>bcrypt hashing</strong><span>12 rounds, salt included</span></div>
          </div>
          <div class="panel-feature">
            <div class="feature-icon" style="background:var(--success-dim);color:var(--success)">⏱</div>
            <div class="feature-text"><strong>Short-lived tokens</strong><span>15 min access · 7 day refresh</span></div>
          </div>
        </div>
      </div>
      <div class="auth-form-panel">
        <div class="auth-form-container">
          <div class="auth-form-header">
            <h2 class="section-title">Create account</h2>
            <p>Get started in seconds</p>
          </div>
          <form class="stagger" onsubmit="RegisterPage.submit(event)">
            <div class="form-group">
              <label for="reg-name">Full name</label>
              <div class="input-wrapper">
                <span class="input-icon">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="7" r="3"/><path d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>
                </span>
                <input class="form-input" type="text" id="reg-name" placeholder="Alice Smith" required />
              </div>
              <div class="field-error" id="err-reg-name"></div>
            </div>
            <div class="form-group">
              <label for="reg-email">Email address</label>
              <div class="input-wrapper">
                <span class="input-icon">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="16" height="12" rx="2"/><path d="M2 7l8 5 8-5"/></svg>
                </span>
                <input class="form-input" type="email" id="reg-email" placeholder="you@example.com" autocomplete="email" required />
              </div>
              <div class="field-error" id="err-reg-email"></div>
            </div>
            <div class="form-group">
              <label for="reg-password">Password</label>
              <div class="input-wrapper">
                <span class="input-icon">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="9" width="14" height="10" rx="2"/><path d="M7 9V6a3 3 0 016 0v3"/></svg>
                </span>
                <input class="form-input" type="password" id="reg-password" placeholder="Min. 8 characters"
                  oninput="RegisterPage.checkStrength(this.value)" autocomplete="new-password" required />
                <button type="button" class="pw-toggle" onclick="RegisterPage.togglePw()">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="10" cy="10" rx="7" ry="4"/><circle cx="10" cy="10" r="2"/></svg>
                </button>
              </div>
              <div class="pw-strength visible" id="pw-strength">
                <div class="pw-strength-bar"><div class="pw-strength-fill" id="pw-fill"></div></div>
                <div class="pw-strength-label" id="pw-label">Enter a password</div>
              </div>
              <div class="field-error" id="err-reg-password"></div>
            </div>
            <button class="btn btn-primary w-full" type="submit" id="reg-submit">
              <div class="btn-spinner"></div>
              <span class="btn-text">Create account</span>
            </button>
          </form>
          <div class="auth-switch">
            Already have an account? <a class="auth-link" onclick="Router.go('login')" href="#login">Sign in</a>
          </div>
        </div>
      </div>
    </div>`;
  },

  togglePw() {
    const inp = document.getElementById('reg-password');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  },

  checkStrength(val) {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const pct   = [0, 25, 50, 75, 100][score];
    const color = ['', '#f87171', '#fbbf24', '#60a5fa', '#4ade80'][score];
    const label = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'][score];
    const fill  = document.getElementById('pw-fill');
    const lbl   = document.getElementById('pw-label');
    if (fill) { fill.style.width = pct + '%'; fill.style.background = color; }
    if (lbl)  { lbl.textContent = label; lbl.style.color = color; }
  },

  async submit(e) {
    e.preventDefault();
    const name     = document.getElementById('reg-name').value.trim();
    const email    = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    document.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; el.classList.remove('visible'); });

    const errors = [];
    if (name.length < 2)                        errors.push(['reg-name', 'Name must be at least 2 characters']);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push(['reg-email', 'Enter a valid email address']);
    if (password.length < 8)                    errors.push(['reg-password', 'Password must be at least 8 characters']);

    if (errors.length) {
      errors.forEach(([field, msg]) => {
        const el = document.getElementById('err-' + field);
        if (el) { el.textContent = msg; el.classList.add('visible'); }
        document.getElementById(field)?.classList.add('error');
      });
      return;
    }

    const btn = document.getElementById('reg-submit');
    btn.classList.add('loading'); btn.disabled = true;

    const res = await API.register(name, email, password);
    btn.classList.remove('loading'); btn.disabled = false;

    if (res.ok) {
      toast('Account created! Please sign in.', 'success');
      Router.go('login');
    } else {
      const msg = res.data.message || 'Registration failed';
      if (res.status === 409) {
        const el = document.getElementById('err-reg-email');
        el.textContent = msg; el.classList.add('visible');
        document.getElementById('reg-email').classList.add('error');
      } else {
        toast(msg, 'error');
      }
    }
  }
};
window.RegisterPage = RegisterPage;
