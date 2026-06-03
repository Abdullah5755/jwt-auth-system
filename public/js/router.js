const Router = {
  routes: {
    login:     () => LoginPage.render(),
    register:  () => RegisterPage.render(),
    dashboard: () => DashboardPage.render(),
  },

  go(name) {
    const app = document.getElementById('app');
    const render = this.routes[name];
    if (!render) return;
    app.innerHTML = render();
    if (name === 'dashboard') DashboardPage.init();
    window.location.hash = name;
  },

  init() {
    const hash = window.location.hash.slice(1) || 'login';
    const target = (hash === 'dashboard' && Auth.isLoggedIn()) ? 'dashboard'
                 : (hash === 'register') ? 'register'
                 : 'login';
    this.go(target);
  }
};
window.Router = Router;
