import { icon } from './icons.mjs';

const repo = 'https://github.com/geekchen007/MultilingualAI-Hub';
const main = document.querySelector('main');
const english = new URLSearchParams(location.search).get('lang') === 'en';
const t = (zh, en) => english ? en : zh;
const esc = value => String(value).replace(/[&<>"']/gu, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const link = (url, title) => `<a href="${esc(url)}">${esc(title)}</a>`;
const issue = (title, body) => repo + '/issues/new?' + new URLSearchParams({ title, body });
const sections = [
  ['feedback', t('反馈','Feedback')],
  ['thanks', t('致谢','Acknowledgements')],
  ['changes', t('更新日志','Changelog')],
  ['subscribe', t('邮件订阅','Email subscription')],
];
document.documentElement.lang = t('zh-CN', 'en');
document.title = t('社区 · 多语言智能先知系统', 'Community · Multilingual Intelligence Foresight System');
main.insertAdjacentHTML('beforebegin', `<header class="subpage-bar">
  <a class="subpage-brand" href="./?v=ui4#overview"><span class="subpage-mark" aria-hidden="true">MIFS</span>
    ${t('多语言智能先知系统', 'Multilingual Intelligence Foresight System')}</a>
  <div class="subpage-actions">
    <button type="button" class="theme-toggle" data-subpage-theme>
      <span class="theme-moon">${icon('moon')}</span><span class="theme-sun">${icon('sun')}</span><span data-theme-label>${t('暗色', 'Dark')}</span>
    </button>
    <label class="subpage-setting">${t('字号', 'Text size')}
      <select data-reading-size><option value="small">${t('小', 'Small')}</option><option value="default" selected>${t('标准', 'Standard')}</option><option value="large">${t('大', 'Large')}</option></select>
    </label>
    <a id="community-language" href="?lang=${t('en','zh')}">${t('English','中文')}</a>
  </div>
</header>`);

main.innerHTML = `<header>
  <h1>${t('社区与站点动态','Community and site updates')}</h1>
  <nav aria-label="${t('社区栏目','Community sections')}">${sections.map(([id, name]) => link('#'+id, name)).join('')}</nav>
</header>
<section id="feedback"><h2>${sections[0][1]}</h2>
  <p>${t('欢迎指出资料错误、报告页面问题，或推荐新的论文与开源项目。GitHub 反馈公开可见。','Report a data correction or a problem, or suggest a paper or an open-source project. GitHub issues are public.')}</p>
  <div class="community-actions">${link(issue('[Feedback] ', 'Page / 页面\n\nFeedback / 反馈\n\nExpected result or source / 预期结果或来源\n'),t('提交反馈','Send feedback')+' ↗')}
  ${link(repo+'/issues',t('查看反馈记录','Browse existing issues')+' ↗')}</div>
</section>
<section id="thanks"><h2>${sections[1][1]}</h2>
  <p>${t('感谢 RowanSu 和 Multimodal AI HOT 提供公开研究归档与产品参考，也感谢论文作者、开源项目维护者和提出反馈的读者。','Thanks to RowanSu and Multimodal AI HOT for their public research archive and product inspiration, and to paper authors, open-source maintainers and readers who share feedback.')}</p>
  <div class="community-actions">${link('https://mmaihot.com','Multimodal AI HOT ↗')}
  ${link('https://github.com/RowanSu/MultimodalAIHot-Hub',t('参考项目 GitHub','Reference repository')+' ↗')}
  ${link('./data/SOURCE-NOTICE.md',t('来源与许可说明','Sources and attribution'))}</div>
</section>
<section id="changes"><h2>${sections[2][1]}</h2>
  <p>${t('最近的 GitHub 提交在站点发布时同步。正式版本说明见 Releases。','Recent GitHub commits are refreshed when the site is published. Release notes are available on GitHub.')}</p>
  <div class="community-actions">${link(repo+'/commits/main',t('完整提交记录','All commits')+' ↗')} ${link(repo+'/releases','GitHub Releases ↗')}</div>
  <ol id="recent-changes"></ol>
</section>
<section id="subscribe"><h2>${sections[3][1]}</h2>
  <p>${t('通过 GitHub 邮件接收本站正式版本通知。需要登录 GitHub。','Get an email when a new site release is published. A GitHub account is required.')}</p>
  <ol><li>${t('在本站仓库选择 Watch → Custom → Releases 并保存。','In the site repository, choose Watch → Custom → Releases and save.')}</li>
  <li>${t('在通知设置中，为 Watching 启用电子邮件。取消订阅可在同一仓库的 Watch 菜单操作。','Enable email for Watching in notification settings. To unsubscribe, return to the repository’s Watch menu.')}</li></ol>
  <div class="community-actions">${link(repo,t('打开本站仓库','Open the site repository')+' ↗')}
  ${link('https://github.com/settings/notifications',t('邮件通知设置','Email notification settings')+' ↗')}</div>
</section>`;

function updateLanguageLink() {
  document.getElementById('community-language').href = '?lang=' + t('en','zh') + '&v=ui4' + location.hash;
}
updateLanguageLink();
window.addEventListener('hashchange', updateLanguageLink);
let data = {};
try {
  const response = await fetch('./data/community.json', { signal: AbortSignal.timeout(6000) });
  if (response.ok) data = await response.json();
} catch { /* Links stay available without the snapshot. */ }
document.getElementById('recent-changes').innerHTML = (data.changes || []).filter(([sha, date]) =>
  /^[a-f0-9]{40}$/u.test(sha) && /^\d{4}-\d{2}-\d{2}$/u.test(date)).map(([sha, date, subject]) =>
  `<li><time datetime="${date}">${date}</time>${link(repo+'/commit/'+sha,subject)}<code>${sha.slice(0,7)}</code></li>`).join('');
if (location.hash && /^#[a-z]+$/u.test(location.hash)) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
