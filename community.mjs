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
  ['visitors', t('访客星球','Visitor planet')],
  ['feedback', t('反馈','Feedback')],
  ['thanks', t('致谢','Acknowledgements')],
  ['changes', t('更新日志','Changelog')],
  ['subscribe', t('邮件订阅','Email subscription')],
];
const regions = {
  AS: t('亚洲','Asia'), EU: t('欧洲','Europe'), AF: t('非洲','Africa'),
  NA: t('北美洲','North America'), SA: t('南美洲','South America'), OC: t('大洋洲','Oceania'),
};
document.documentElement.lang = t('zh-CN', 'en');
document.title = t('社区 · 多语言智能先知系统', 'Community · Multilingual Intelligence Foresight System');
try {
  document.documentElement.dataset.theme = localStorage.getItem('lingua-theme') || 'light';
} catch { /* Use the default theme when storage is disabled. */ }

main.innerHTML = `<header>
  <div class="community-top">${link('./',t('← 返回网站','← Back to the site'))}
  <a id="community-language" href="?lang=${t('en','zh')}">${t('English','中文')}</a></div>
  <h1>${t('社区与站点动态','Community and site updates')}</h1>
  <nav aria-label="${t('社区栏目','Community sections')}">${sections.map(([id, name]) => link('#'+id, name)).join('')}</nav>
</header>
<section id="visitors"><h2>${sections[0][1]}</h2>
  <p>${t('选择一个地区，用 GitHub 公开签到。每个账号计一位访客，地区由访客自行填写。此数字是自愿签到人数，不是网页浏览次数；本站不记录个人访问轨迹。','Choose a region and leave a public check-in on GitHub. Each account counts as one visitor; regions are self-reported. This is a voluntary check-in count, not page views. The site does not track individual browsing activity.')}</p>
  <div class="planet"><ul id="visitor-counts" class="visitor-counts"></ul></div>
  <form id="check-in">
    <label for="region">${t('签到地区','Your region')}</label>
    <select id="region" required><option value="">${t('请选择','Select a region')}</option>${Object.entries(regions).map(([code, label]) => `<option value="${code}">${label}</option>`).join('')}</select>
    <button type="submit">${t('去 GitHub 签到','Check in on GitHub')} ↗</button>
  </form>
</section>
<section id="feedback"><h2>${sections[1][1]}</h2>
  <p>${t('欢迎指出资料错误、报告页面问题，或推荐新的论文与开源项目。GitHub 反馈公开可见。','Report a data correction or a problem, or suggest a paper or an open-source project. GitHub issues are public.')}</p>
  <div class="community-actions">${link(issue('[Feedback] ', 'Page / 页面\n\nFeedback / 反馈\n\nExpected result or source / 预期结果或来源\n'),t('提交反馈','Send feedback')+' ↗')}
  ${link(repo+'/issues',t('查看反馈记录','Browse existing issues')+' ↗')}</div>
</section>
<section id="thanks"><h2>${sections[2][1]}</h2>
  <p>${t('感谢 RowanSu 和 Multimodal AI HOT 提供公开研究归档与产品参考，也感谢论文作者、开源项目维护者和提出反馈的读者。','Thanks to RowanSu and Multimodal AI HOT for their public research archive and product inspiration, and to paper authors, open-source maintainers and readers who share feedback.')}</p>
  <div class="community-actions">${link('https://mmaihot.com','Multimodal AI HOT ↗')}
  ${link('https://github.com/RowanSu/MultimodalAIHot-Hub',t('参考项目 GitHub','Reference repository')+' ↗')}
  ${link('./data/SOURCE-NOTICE.md',t('来源与许可说明','Sources and attribution'))}</div>
</section>
<section id="changes"><h2>${sections[3][1]}</h2>
  <p>${t('最近的 GitHub 提交在站点发布时同步。正式版本说明见 Releases。','Recent GitHub commits are refreshed when the site is published. Release notes are available on GitHub.')}</p>
  <div class="community-actions">${link(repo+'/commits/main',t('完整提交记录','All commits')+' ↗')} ${link(repo+'/releases','GitHub Releases ↗')}</div>
  <ol id="recent-changes"></ol>
</section>
<section id="subscribe"><h2>${sections[4][1]}</h2>
  <p>${t('通过 GitHub 邮件接收本站正式版本通知。需要登录 GitHub。','Get an email when a new site release is published. A GitHub account is required.')}</p>
  <ol><li>${t('在本站仓库选择 Watch → Custom → Releases 并保存。','In the site repository, choose Watch → Custom → Releases and save.')}</li>
  <li>${t('在通知设置中，为 Watching 启用电子邮件。取消订阅可在同一仓库的 Watch 菜单操作。','Enable email for Watching in notification settings. To unsubscribe, return to the repository’s Watch menu.')}</li></ol>
  <div class="community-actions">${link(repo,t('打开本站仓库','Open the site repository')+' ↗')}
  ${link('https://github.com/settings/notifications',t('邮件通知设置','Email notification settings')+' ↗')}</div>
</section>`;

function updateLanguageLink() {
  document.getElementById('community-language').href = '?lang=' + t('en','zh') + location.hash;
}
updateLanguageLink();
window.addEventListener('hashchange', updateLanguageLink);
document.getElementById('check-in').addEventListener('submit', event => {
  event.preventDefault();
  const region = document.getElementById('region').value;
  if (Object.hasOwn(regions, region)) {
    location.href = issue('[Visitor] ' + region, 'Public visitor check-in / 访客公开签到');
  }
});

let data = {};
try {
  const response = await fetch('./data/community.json', { signal: AbortSignal.timeout(6000) });
  if (response.ok) data = await response.json();
} catch { /* Links stay available without the snapshot. */ }
document.getElementById('visitor-counts').innerHTML = Object.entries(regions).map(([code, name]) =>
  `<li><span>${name}</span><strong>${data.visitorsAvailable ? Number(data.visitors?.[code] || 0) : '—'}</strong></li>`).join('');
document.getElementById('recent-changes').innerHTML = (data.changes || []).filter(([sha, date]) =>
  /^[a-f0-9]{40}$/u.test(sha) && /^\d{4}-\d{2}-\d{2}$/u.test(date)).map(([sha, date, subject]) =>
  `<li><time datetime="${date}">${date}</time>${link(repo+'/commit/'+sha,subject)}<code>${sha.slice(0,7)}</code></li>`).join('');
if (location.hash && /^#[a-z]+$/u.test(location.hash)) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
