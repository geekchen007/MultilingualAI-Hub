const mobile = matchMedia('(max-width:760px)');
const english = () => document.documentElement.lang === 'en';

function enhance() {
  const results = document.querySelector('#results');
  if (mobile.matches && results && !results.querySelector('.mobile-filter')) {
    const details = document.createElement('details');
    details.className = 'mobile-filter';
    details.open = !mobile.matches;
    const summary = document.createElement('summary');
    summary.textContent = english() ? 'Filters' : '筛选 · 方向 / 来源 / 收录日期';
    details.append(summary);
    const keywords = results.querySelector('.search-keywords');
    keywords.before(details);
    const sort = results.querySelector('#sort');
    const sortRow = document.createElement('label');
    sortRow.className = 'mobile-sort';
    sortRow.append(english() ? 'Sort ' : '排序 ', sort);
    details.before(sortRow);
    for (const selector of ['.search-keywords', '.filter-bar', '.collection-range', '#collected-range-error']) {
      details.append(results.querySelector(selector));
    }
    const directions = document.querySelector('.sidebar nav')?.cloneNode(true);
    if (directions) details.append(directions);
    const today = document.querySelector('#today-collection');
    if (today) {
      const daily = document.createElement('a');
      daily.className = 'mobile-daily';
      daily.href = './blog/#builder-daily';
      daily.textContent = 'AI Builder 日报 →';
      today.after(daily);
    }
    const pinned = document.querySelector('#pinned-recommendations');
    if (pinned) {
      const toggle = document.createElement('button');
      toggle.className = 'recommend-toggle';
      toggle.textContent = english() ? 'Show all recommendations' : '展开全部推荐';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.onclick = () => {
        const expanded = pinned.classList.toggle('expanded');
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.textContent = expanded ? (english() ? 'Show less' : '收起推荐') : (english() ? 'Show all recommendations' : '展开全部推荐');
      };
      pinned.append(toggle);
    }
  }
  if (!document.querySelector('.mobile-nav') && !document.querySelector('.article-body')) {
    const blog = Boolean(document.querySelector('.blog-index'));
    const base = blog ? '../' : '';
    const nav = document.createElement('nav');
    nav.className = 'mobile-nav';
    nav.setAttribute('aria-label', english() ? 'Main navigation' : '主要导航');
    const links = [['overview','首页','Home'],['papers','论文','Papers'],['projects','开源项目','Projects'],['blog','技术博客','Blog']];
    for (const [key, zh, en] of links) {
      const a = document.createElement('a');
      a.href = key === 'blog' ? (blog ? './' : './blog/') : `${base}#${key}`;
      a.textContent = english() ? en : zh;
      if (blog ? key === 'blog' : (location.hash.split('?')[0] || '#overview') === `#${key}`) a.setAttribute('aria-current','page');
      nav.append(a);
    }
    const more = document.createElement('button');
    more.textContent = english() ? 'More' : '更多';
    more.onclick = () => {
      const menu = document.querySelector('.menu-toggle');
      if (menu) menu.click();
      else {
        const dialog = document.createElement('dialog');
        for (const [route, label] of [['news','热点新闻'],['insights','产品洞察'],['ranking','完整热点榜'],['saved','KUN 推荐']]) {
          const link = document.createElement('a');
          link.href = `../#${route}`;
          link.textContent = label;
          link.style.cssText = 'display:block;padding:12px';
          dialog.append(link);
        }
        const close = document.createElement('button');
        close.textContent = '关闭';
        close.onclick = () => dialog.close();
        dialog.append(close);
        dialog.addEventListener('close', () => dialog.remove());
        document.body.append(dialog);
        dialog.showModal();
      }
    };
    nav.append(more);
    document.body.append(nav);
  }
}

enhance();
const app = document.querySelector('#app');
if (app) new MutationObserver(enhance).observe(app, { childList:true });
mobile.addEventListener('change', () => { enhance(); for (const details of document.querySelectorAll('.mobile-filter,.article-toc details')) details.open = !mobile.matches; });
window.addEventListener('hashchange', () => { document.querySelector('.mobile-nav')?.remove(); enhance(); });

const layout = document.querySelector('.blog-index-layout');
if (layout) {
  function selectTab() {
    const tab = location.hash === '#other-articles' ? 'other-articles' : 'builder-daily';
    layout.dataset.mobileTab = tab;
    for (const link of document.querySelectorAll('.blog-index-topics a')) {
      if (link.hash === `#${tab}`) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
  }
  selectTab();
  window.addEventListener('hashchange', selectTab);
}
const toc = document.querySelector('.article-toc');
if (toc) {
  const details = document.createElement('details');
  details.open = !mobile.matches;
  const summary = document.createElement('summary');
  summary.append(toc.querySelector('p'));
  details.append(summary, toc.querySelector('ol'));
  toc.append(details);
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden','true');
  const top = document.createElement('a');
  top.className = 'back-top';
  top.href = '#top';
  top.textContent = '↑ 顶部';
  document.body.append(progress, top);
  let last = scrollY;
  window.addEventListener('scroll', () => {
    progress.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
    document.body.classList.toggle('reading-down', scrollY > last && scrollY > 120);
    last = scrollY;
  }, {passive:true});
}
