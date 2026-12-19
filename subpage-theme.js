(() => {
  const root = document.documentElement;
  const key = 'lingua-theme';
  const sizeKey = 'lingua-reading-size';
  const sizes = ['small', 'default', 'large'];

  function syncControls() {
    const theme = document.querySelector('[data-subpage-theme]');
    const size = document.querySelector('select[data-reading-size]');
    if (theme) theme.value = root.dataset.theme;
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
  document.addEventListener('change', ({ target }) => {
    let setting;
    if (target.matches('[data-subpage-theme]')) {
      root.dataset.theme = target.value;
      setting = key;
    } else if (target.matches('[data-reading-size]')) {
      root.dataset.readingSize = target.value;
      setting = sizeKey;
    }
    if (setting) {
      try { localStorage.setItem(setting, target.value); } catch { /* Keep the current page interactive. */ }
    }
  });
})();
