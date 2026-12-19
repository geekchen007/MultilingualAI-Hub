(() => {
  const root = document.documentElement;
  const key = 'lingua-theme';

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const button = document.querySelector('[data-subpage-theme]');
    if (!button) return;
    const english = root.lang === 'en';
    const dark = theme === 'dark';
    button.textContent = dark ? (english ? 'Light' : '浅色') : (english ? 'Dark' : '深色');
    button.setAttribute('aria-label', dark
      ? (english ? 'Switch to light theme' : '切换到浅色主题')
      : (english ? 'Switch to dark theme' : '切换到深色主题'));
    button.hidden = false;
  }

  function syncTheme() {
    try {
      applyTheme(localStorage.getItem(key) === 'dark' ? 'dark' : 'light');
    } catch {
      applyTheme(root.dataset.theme || 'light');
    }
  }

  syncTheme();
  document.addEventListener('DOMContentLoaded', syncTheme);
  window.addEventListener('pageshow', syncTheme);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) syncTheme();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-subpage-theme]')) return;
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem(key, theme); } catch { /* Keep the current page interactive. */ }
  });
})();
