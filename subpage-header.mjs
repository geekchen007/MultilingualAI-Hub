import { icon } from './icons.mjs';
import { t } from './i18n.mjs';

export function subpageHeader({ base, locale = 'zh', active, action = '' }) {
  const label = (zh, en) => locale === 'en' ? en : zh;
  const home = `${base}#overview`;
  const blog = `${base}blog/?v=shared1`;
  const nav = ['overview', 'news', 'insights', 'ranking', 'papers', 'projects', 'blog'];
  return `<header class="header subpage-bar">
    <a class="brand" href="${home}"><span class="brand-mark" aria-hidden="true">MFI</span>
      <span>${t(locale, 'brand')}${locale === 'zh' ? '<span class="brand-en">MULTILINGUAL FRONTIER INSIGHTS</span>' : ''}</span>
    </a>
    <nav class="top-nav" aria-label="${label('站点导航', 'Site navigation')}">${nav.map(view =>
      `<a href="${view === 'blog' ? blog : `${base}#${view}`}"${view === active ? ' class="active" aria-current="true"' : ''}>${t(locale, view)}</a>`).join('')}</nav>
    <div class="header-end subpage-actions">
      <button type="button" class="theme-toggle" data-subpage-theme aria-label="${label('切换到暗色主题', 'Switch to dark theme')}">
        <span class="theme-moon">${icon('moon')}</span><span class="theme-sun">${icon('sun')}</span><span data-theme-label>${label('暗色', 'Dark')}</span>
      </button>
      <label class="subpage-setting">${label('字号', 'Text size')}
        <select data-reading-size><option value="small">${label('小', 'Small')}</option><option value="default">${label('标准', 'Standard')}</option><option value="large">${label('大', 'Large')}</option></select>
      </label>
      ${action}
    </div>
  </header>`;
}
