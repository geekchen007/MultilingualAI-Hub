import { categories, safeUrl } from './core.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/gu, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function globalAtlas(items, locale, archiveHref = '#results') {
  const regions = [
    { id: 'us', point: [166, 157], elbow: [126, 190], label: [24, 180], width: 112, zh: '美国 · US', en: 'US · 美国' },
    { id: 'eu', point: [361, 139], elbow: [329, 109], label: [225, 88], width: 132, zh: '欧洲 · EUROPE', en: 'EUROPE · 欧洲' },
    { id: 'ru', point: [490, 122], elbow: [522, 92], label: [515, 66], width: 122, zh: '俄罗斯 · RU', en: 'RUSSIA · 俄罗斯' },
    { id: 'ar', point: [408, 218], elbow: [370, 242], label: [247, 233], width: 160, zh: '阿拉伯地区 · ARAB WORLD', en: 'ARAB WORLD · 阿拉伯地区' },
    { id: 'cn', point: [516, 183], elbow: [554, 180], label: [559, 164], width: 126, zh: '中国 · CHINA', en: 'CHINA · 中国' },
    { id: 'sea', point: [541, 253], elbow: [570, 274], label: [570, 267], width: 136, zh: '东南亚 · SE ASIA', en: 'SE ASIA · 东南亚' },
  ];
  const markers = regions.map(region => {
    const [x, y] = region.point;
    const [elbowX, elbowY] = region.elbow;
    const [labelX, labelY] = region.label;
    const label = locale === 'zh' ? region.zh : region.en;
    return `<g class="atlas-region atlas-region-${region.id}"><path class="atlas-leader" d="M${x} ${y} L${elbowX} ${elbowY} L${labelX + 6} ${elbowY}"/><circle class="atlas-pin-halo" cx="${x}" cy="${y}" r="10"/><circle class="atlas-pin" cx="${x}" cy="${y}" r="4"/><rect class="atlas-label-bg" x="${labelX}" y="${labelY}" width="${region.width}" height="24" rx="4"/><text class="atlas-label" x="${labelX + 8}" y="${labelY + 16}">${esc(label)}</text></g>`;
  }).join('');
  const papers = items.filter(item => item.kind === 'paper').length;
  const projects = items.filter(item => item.kind === 'project').length;
  const headline = locale === 'zh'
    ? '让语言，<br>连接世界。'
    : 'Intelligence<br>across languages.';
  const greetings = locale === 'zh'
    ? ['你好', 'Hello', 'Hola', 'สวัสดี', 'Привет', 'مرحبًا']
    : ['Hello', '你好', 'Hola', 'สวัสดี', 'Привет', 'مرحبًا'];
  return `<section class="global-atlas" aria-labelledby="atlas-title">
    <div class="atlas-copy">
      <span class="atlas-kicker"><i aria-hidden="true"></i>${locale === 'zh' ? '多语言智能 · 全球研究图谱' : 'MULTILINGUAL INTELLIGENCE · GLOBAL RESEARCH ATLAS'}</span>
      <h2 id="atlas-title">${headline}<span>${locale === 'zh' ? 'Research without borders.' : '让研究跨越边界。'}</span></h2>
      <p>${locale === 'zh' ? '从语音识别到全双工交互，追踪不同语言与地区中的研究进展。' : 'Track research across languages and regions, from speech recognition to real-time interaction.'}</p>
      <div class="atlas-greetings" aria-label="${locale === 'zh' ? '多语言问候' : 'Greetings in multiple languages'}">${greetings.map(greeting => `<span>${greeting}</span>`).join('')}</div>
      <a class="atlas-cta" href="${esc(archiveHref)}">${locale === 'zh' ? '探索研究资料' : 'Explore the research'} <span aria-hidden="true">↗</span></a>
      <div class="atlas-metrics"><div><strong>${papers}</strong><span>${locale === 'zh' ? '篇论文' : 'PAPERS'}</span></div><div><strong>${projects}</strong><span>${locale === 'zh' ? '个开源项目' : 'OPEN PROJECTS'}</span></div><div><strong>${categories.length}</strong><span>${locale === 'zh' ? '个研究方向' : 'RESEARCH AREAS'}</span></div></div>
    </div>
    <figure class="atlas-map">
      <svg viewBox="0 0 720 390" role="img" aria-labelledby="atlas-map-desc">
        <desc id="atlas-map-desc">${locale === 'zh' ? '示意地图标出美国、欧洲、俄罗斯、阿拉伯地区、中国和东南亚。位置不代表论文或项目的实际归属。' : 'Illustrative map marking the United States, Europe, Russia, the Arab region, China, and Southeast Asia. Pins do not indicate research provenance.'}</desc>
        <defs><radialGradient id="atlas-glow"><stop stop-color="#56e0c2" stop-opacity=".16"/><stop offset="1" stop-color="#56e0c2" stop-opacity="0"/></radialGradient></defs>
        <ellipse class="atlas-glow" cx="373" cy="197" rx="330" ry="190" fill="url(#atlas-glow)"/>
        <g class="atlas-graticule"><ellipse cx="374" cy="196" rx="318" ry="163"/><ellipse cx="374" cy="196" rx="208" ry="163"/><ellipse cx="374" cy="196" rx="98" ry="163"/><path d="M57 196h634M78 135h592M78 257h592M139 87h470M139 305h470"/></g>
        <g class="atlas-land">
          <path d="m91 121 31-35 53-18 28 15 34 2 28 19-10 20-27 9-7 26-23 11-18 31-20-9-17-25-25-8-12-21-24-1-13-16zM206 200l31 6 20 23-5 23 20 23-9 30-17 20-12 37-13-17-3-27-17-26 7-33-13-27z"/>
          <path d="m320 110 24-21 32 6 20 16-14 18-22 1-10 16-20-9-18-13zM365 112l28-19 49 4 33-9 52 10 31 19 47 7 27 23-10 17-38 3-22 16-32-8-22 17-26-5-15 22-31-10-16 13-20-18-26 8-19-18-19-5-13-20 19-16-12-16z"/>
          <path d="m391 193 23 4 12 22-7 23-14 22-5 31-17 27-10-24-14-17 7-25-9-21 10-20-2-16zM511 242l15 5 20 2 12 15-7 13-28-5-17-15zM557 271l27 6 11 13-15 11-23-7z"/>
        </g>
        <g class="atlas-routes"><path d="M166 157Q286 52 361 139T516 183M166 157Q288 277 408 218T541 253M361 139Q383 175 408 218M490 122Q454 108 361 139M408 218Q476 224 516 183"/><path class="route-alt" d="M166 157Q358 42 516 183M361 139Q468 297 541 253"/></g>
        ${markers}
      </svg>
      <figcaption><span>${locale === 'zh' ? '区域示意 · 不代表研究来源地' : 'REGIONS SHOWN FOR CONTEXT · NOT PAPER ORIGIN'}</span><span><i></i>${locale === 'zh' ? '跨语言研究连接' : 'CROSS-LANGUAGE RESEARCH LINKS'}</span></figcaption>
    </figure>
  </section>`;
}

export function productBriefSection(items, locale) {
  const briefs = items.filter(item => item.kind === 'news' && item.collection === 'product' && safeUrl(item.url))
    .sort((a, b) => (b.archivedOn || '').localeCompare(a.archivedOn || ''));
  if (!briefs.length) return '';
  const zh = locale === 'zh';
  return `<section class="home-products" aria-labelledby="home-products-title">
    <header>
      <h2 id="home-products-title">${zh ? '产品观察' : 'Product briefs'}</h2>
      <a href="#news?source=product">${zh ? '查看全部' : 'View all'} ${briefs.length} ${zh ? '条' : 'briefs'} <span aria-hidden="true">↗</span></a>
    </header>
    <ul>${briefs.slice(0, 3).map(brief => {
      const title = zh ? (brief.titleZh || brief.title) : (brief.titleEn || brief.title);
      const summary = zh ? brief.summaryZh : brief.summaryEn;
      const query = new URLSearchParams({ source: 'product', q: title });
      return `<li><article>
        <span class="product-publisher">${esc(brief.venue)}</span>
        <h3><a href="#news?${esc(query)}">${esc(title)}</a></h3>
        <p>${esc(summary)}</p>
      </article></li>`;
    }).join('')}</ul>
  </section>`;
}
