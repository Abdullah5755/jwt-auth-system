const Auth = (() => {
  const KEYS = { access: 'vault_access', refresh: 'vault_refresh' };

  function save(access, refresh) {
    sessionStorage.setItem(KEYS.access, access);
    sessionStorage.setItem(KEYS.refresh, refresh);
  }

  function clear() {
    sessionStorage.removeItem(KEYS.access);
    sessionStorage.removeItem(KEYS.refresh);
  }

  function getAccess()  { return sessionStorage.getItem(KEYS.access); }
  function getRefresh() { return sessionStorage.getItem(KEYS.refresh); }
  function isLoggedIn() { return !!getAccess(); }

  async function refreshTokens() {
    const rf = getRefresh();
    if (!rf) return false;
    const res = await API.refresh(rf);
    if (res.ok) {
      save(res.data.accessToken, res.data.refreshToken);
      return true;
    }
    clear();
    return false;
  }

  async function fetchMe() {
    let res = await API.me(getAccess());
    if (res.status === 401 && res.data.error === 'TOKEN_EXPIRED') {
      const ok = await refreshTokens();
      if (ok) res = await API.me(getAccess());
    }
    return res;
  }

  return { save, clear, getAccess, getRefresh, isLoggedIn, refreshTokens, fetchMe };
})();

window.Auth = Auth;
