(() => {
  const root = document.documentElement;
  const key = 'lingua-theme';
  const sizeKey = 'lingua-reading-size';
  const sizes = ['small', 'default', 'large'];

  function syncControls() {
    const theme = document.querySelector('[data-subpage-theme]');
    const size = document.querySelector('select[data-reading-size]');
    if (theme) {
      const dark = root.dataset.theme === 'dark';
      const english = root.lang === 'en';
      theme.querySelector('[data-theme-label]').textContent = english
        ? (dark ? 'Light' : 'Dark') : (dark ? '浅色' : '暗色');
      theme.setAttribute('aria-label', english
        ? (dark ? 'Switch to light theme' : 'Switch to dark theme')
        : (dark ? '切换到浅色主题' : '切换到暗色主题'));
    }
    if (size) size.value = root.dataset.readingSize;
  }

  function syncSettings() {
    try {
      root.dataset.theme = localStorage.getItem(key) === 'dark' ? 'dark' : 'light';
      const size = localStorage.getItem(sizeKey);
      root.dataset.readingSize = sizes.includes(size) ? size : 'default';
    } catch { /* Use the current page settings when storage is unavailable. */ }
    syncControls();
  }

  root.dataset.readingSize = 'default';
  syncSettings();
  document.addEventListener('DOMContentLoaded', syncSettings);
  window.addEventListener('pageshow', syncSettings);
  window.addEventListener('storage', event => {
    if ([key, sizeKey, null].includes(event.key)) syncSettings();
  });
  document.addEventListener('click', ({ target }) => {
    if (!target.closest('button[data-subpage-theme]')) return;
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    syncControls();
    try { localStorage.setItem(key, theme); } catch { /* Keep the current page interactive. */ }
  });
  document.addEventListener('change', ({ target }) => {
    if (!target.matches('select[data-reading-size]')) return;
    root.dataset.readingSize = target.value;
    try { localStorage.setItem(sizeKey, target.value); } catch { /* Keep the current page interactive. */ }
  });
})();
