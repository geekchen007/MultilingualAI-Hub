import { research } from '../research.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { technicalMaps } from '../technical-maps.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputDirectory = path.join(root, 'docs', 'technical-maps');
const colors = {
  title: '#1e40af',
  accent: '#3b82f6',
  body: '#374151',
  line: '#94a3b8',
  panels: ['#dbe4ff', '#e5dbff', '#d3f9d8', '#ffd8a8'],
  nodes: ['#a5d8ff', '#d3f9d8', '#e5dbff', '#fff3bf'],
  note: '#fff3bf'
};

let seed = 7101;
const nextSeed = () => {
  seed = (seed * 48271) % 2147483647;
  return seed;
};

function visualLength(value) {
  return [...value].reduce((total, char) => total + (/[\u0000-\u00ff]/u.test(char) ? 0.56 : 1), 0);
}

function wrapText(value, maximumUnits) {
  const lines = [];
  let line = '';
  let units = 0;
  for (const char of value) {
    const next = /[\u0000-\u00ff]/u.test(char) ? 0.56 : 1;
    if (unitBreak(char) && units + next > maximumUnits && line) {
      lines.push(line.trimEnd());
      line = '';
      units = 0;
    }
    line += char;
    units += next;
  }
  if (line) lines.push(line.trimEnd());
  return lines.join('\n');
}

function unitBreak(char) {
  return !/\s/u.test(char);
}

function common(id, type, x, y, width, height, options = {}) {
  return {
    id,
    type,
    x,
    y,
    width,
    height,
    angle: 0,
    strokeColor: options.strokeColor || colors.body,
    backgroundColor: options.backgroundColor || 'transparent',
    fillStyle: 'solid',
    strokeWidth: options.strokeWidth || 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: options.opacity ?? 100,
    groupIds: [],
    roundness: type === 'rectangle' ? { type: 3 } : null,
    seed: nextSeed(),
    version: 1,
    isDeleted: false,
    boundElements: null,
    updated: 1,
    link: null,
    locked: false
  };
}

function rectangle(id, x, y, width, height, options = {}) {
  return common(id, 'rectangle', x, y, width, height, options);
}

function text(id, x, y, width, height, value, fontSize, options = {}) {
  return {
    ...common(id, 'text', x, y, width, height, options),
    text: value,
    fontSize,
    fontFamily: 5,
    textAlign: options.textAlign || 'left',
    verticalAlign: options.verticalAlign || 'middle',
    containerId: null,
    originalText: value,
    autoResize: true,
    lineHeight: 1.25
  };
}

function arrow(id, x, y, dx, dy = 0) {
  return {
    ...common(id, 'arrow', x, y, Math.abs(dx), Math.abs(dy), { strokeColor: colors.accent, strokeWidth: 2 }),
    points: [[0, 0], [dx, dy]],
    startArrowhead: null,
    endArrowhead: 'arrow'
  };
}

function centeredText(id, x, y, width, height, value, fontSize, options = {}) {
  const lines = String(value).split('\n').length;
  const textWidth = Math.max(80, visualLength(value) * fontSize);
  const textHeight = lines * fontSize * 1.25;
  return text(
    id,
    x + (width - textWidth) / 2,
    y + (height - textHeight) / 2,
    textWidth,
    textHeight,
    value,
    fontSize,
    { ...options, textAlign: 'center', verticalAlign: 'middle' }
  );
}

function buildElements(id, map) {
  const elements = [];
  const summary = wrapText(map.summary[0], 76);
  const summaryHeight = summary.split('\n').length * 18 * 1.25;
  elements.push(text(`${id}-title`, 50, 35, 780, 38, map.title[0], 28, { strokeColor: colors.title }));
  elements.push(text(`${id}-summary`, 50, 82, 1100, summaryHeight, summary, 18, { strokeColor: colors.body }));
  elements.push(arrow(`${id}-rule`, 50, 143, 1100, 0));

  const panelWidth = 250;
  const panelGap = 40;
  const panelX = index => 50 + index * (panelWidth + panelGap);
  map.stages.forEach((stage, stageIndex) => {
    const x = panelX(stageIndex);
    const panelId = `${id}-stage-${stageIndex + 1}`;
    elements.push(rectangle(`${panelId}-panel`, x, 163, panelWidth, 418, {
      backgroundColor: colors.panels[stageIndex],
      strokeColor: colors.line,
      opacity: 42
    }));
    elements.push(text(`${panelId}-index`, x + 17, 181, 50, 24, `0${stageIndex + 1}`, 16, {
      strokeColor: colors.accent
    }));
    elements.push(text(`${panelId}-label`, x + 17, 207, 210, 30, stage.label[0], 20, {
      strokeColor: colors.title
    }));
    elements.push(text(`${panelId}-english`, x + 17, 239, 210, 22, stage.label[1], 15, {
      strokeColor: colors.accent
    }));
    stage.nodes.forEach((node, nodeIndex) => {
      const y = 276 + nodeIndex * 72;
      const nodeId = `${panelId}-node-${nodeIndex + 1}`;
      elements.push(rectangle(nodeId, x + 17, y, 216, 56, {
        backgroundColor: colors.nodes[(stageIndex + nodeIndex) % colors.nodes.length],
        strokeColor: colors.accent,
        strokeWidth: 1.5
      }));
      elements.push(centeredText(`${nodeId}-text`, x + 17, y, 216, 56, node[0], 16, {
        strokeColor: colors.body
      }));
    });
    if (stageIndex < map.stages.length - 1) {
      elements.push(arrow(`${panelId}-arrow`, x + panelWidth - 4, 193, panelGap - 4));
    }
  });

  elements.push(text(`${id}-notes-title`, 50, 604, 380, 28, '选型与验证关注', 20, {
    strokeColor: colors.title
  }));
  map.checks.forEach((check, index) => {
    const x = 50 + index * 370;
    const noteId = `${id}-note-${index + 1}`;
    elements.push(rectangle(noteId, x, 642, 346, 128, {
      backgroundColor: colors.note,
      strokeColor: '#d6a84b',
      strokeWidth: 1.5
    }));
    const noteText = wrapText(`0${index + 1}  ${check[0]}`, 24);
    elements.push(text(`${noteId}-text`, x + 13, 654, 320, 102, noteText, 14, {
      strokeColor: colors.body
    }));
  });
  return elements;
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/gu, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  })[char]);
}

function renderSvg(elements, width = 1200, height = 820) {
  const shapes = elements.map(element => {
    if (element.type === 'rectangle') {
      return `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" rx="16" fill="${element.backgroundColor}" fill-opacity="${element.opacity / 100}" stroke="${element.strokeColor}" stroke-width="${element.strokeWidth}"/>`;
    }
    if (element.type === 'arrow') {
      const [[startX, startY], [endX, endY]] = element.points;
      return `<line x1="${element.x + startX}" y1="${element.y + startY}" x2="${element.x + endX}" y2="${element.y + endY}" stroke="${element.strokeColor}" stroke-width="${element.strokeWidth}" marker-end="url(#arrowhead)"/>`;
    }
    if (element.type === 'text') {
      const lines = element.text.split('\n');
      const anchor = element.textAlign === 'center' ? 'middle' : 'start';
      const x = element.textAlign === 'center' ? element.x + element.width / 2 : element.x;
      const firstY = element.y + element.fontSize;
      const spans = lines.map((line, index) => `<tspan x="${x}" dy="${index ? element.fontSize * element.lineHeight : 0}">${escapeXml(line)}</tspan>`).join('');
      return `<text x="${x}" y="${firstY}" fill="${element.strokeColor}" font-family="Noto Sans SC, Microsoft YaHei UI, sans-serif" font-size="${element.fontSize}" font-weight="${element.fontSize >= 20 ? 650 : 500}" text-anchor="${anchor}">${spans}</text>`;
    }
    return '';
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><marker id="arrowhead" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="${colors.accent}"/></marker></defs>
  <rect width="${width}" height="${height}" fill="#ffffff"/>
  ${shapes}
  </svg>`;
}

function editArchitecture(map) {
  const elements = [
    text('title',40,25,1120,46,'多语言图像编辑  /  四条技术路线',32,{strokeColor:'#123959'}),
    text('summary',40,87,1120,50,wrapText(map.summary[0],62),17,{strokeColor:'#415e76'})
  ];
  const colors = ['#244f93','#08675f','#744795','#8b5021'];
  const tints = ['#edf4ff','#e4f7f2','#f5f0ff','#fff5e6'];
  map.stages.forEach((stage,j) => {
    const x = 40 + j*288;
    elements.push(text('head'+j,x,158,248,32,'0'+(j+1)+'   '+stage.label[0]+'  /  '+stage.label[1],17,{strokeColor:'#45647b'}));
    stage.nodes.forEach((node,i) => {
      const y=203+i*111;
      const key='route-'+i+'-'+j;
      elements.push(rectangle(key,x,y,244,88,{strokeColor:tints[i],backgroundColor:tints[i]}));
      elements.push(text(key+'-name',x+13,y+15,220,27,node[0],19,{strokeColor:colors[i]}));
      const work=research.edit.lanes.flatMap(l=>l.works).find(w=>w.id===map.routes[i]);
      const caption=j===2 ? work.name : node[1];
      elements.push({...text(key+'-note',x+13,y+50,220,24,caption,14,{strokeColor:'#435c71'}),link:j===2?'https://arxiv.org/abs/'+work.id:null});
      if(j<3) elements.push(arrow(key+'-arrow',x+250,y+44,25));
    });
  });
  elements.push(text('verify',40,672,1080,30,'验收时同时检查',20,{strokeColor:'#123959'}));
  map.checks.forEach((check,i) => {
    elements.push(text('check'+i,40+i*383,721,350,86,wrapText(check[0],21),15,{strokeColor:'#355572'}));
  });
  return elements;
}

function timeline(id, map) {
  const { lanes, takeaway } = research[id];
  const years = [...new Set(lanes.flatMap(l => l.works.map(w => w.year)))].sort();
  const width = 1470 / years.length;
  const out = [
    text('heading', 36, 26, 1080, 48, map.title[0].replace('技术地图', ' · 技术演进'), 34, { strokeColor: '#183550' }),
    text('sub', 38, 90, 1080, 30, '研究范式   /   代表工作与关键机制                                      首次发布年份  →', 18, { strokeColor: '#536880' }),
    arrow('time', 182, 170, 1460)
  ];
  years.forEach((year, i) => out.push(text('year'+i, 196 + i*width, 130, 100, 30, String(year), 22, {strokeColor:colors.title})));
  lanes.forEach((lane, i) => {
    const y = 195 + i*223;
    const ink = i === 2 ? "#72508f" : i === 3 ? "#8b5021" : i ? '#11695e' : '#334f9c';
    out.push(rectangle('lane'+i, 32, y, 1626, 209, {strokeColor:'#e7edf5',backgroundColor:['#f0f5ff','#edf9f6','#f6f2ff','#fff6ec'][i]}));
    out.push(text('label'+i, 48, y+86, 135, 32, lane.label[0], Math.min(21,Math.floor(130/lane.label[0].length)), {strokeColor:ink}));
    years.forEach((year, j) => {
      const x = 184 + j * width;
      const works = lane.works.filter(w => w.year === year);
      works.forEach((w,k) => {
        const top = y + (works.length === 1 ? 59 : 10+98*k);
        out.push(rectangle('box'+w.id,x,top,width-14,90,{strokeColor:'#dae6ee',backgroundColor:'#ffffff'}));
        out.push({...text('work'+w.id,x+12,top+12,width-38,30,w.name,Math.min(20,Math.floor((width-42)/visualLength(w.name))),{strokeColor:ink}), link:'https://arxiv.org/abs/'+w.id});
        out.push(text('path'+w.id,x+12,top+50,width-38,26,w.path[0],Math.min(17,Math.floor((width-42)/visualLength(w.path[0])))));
      });
    });
  });
  out.push(text('summary',38,221+lanes.length*223,1580,110,wrapText(takeaway[0],74),20,{strokeColor:'#324b64'}));
  return out;
}

await mkdir(outputDirectory, { recursive: true });
const timelines = process.argv.includes('--timelines');
const requested = new Set(process.argv.slice(2).filter(arg => arg !== '--timelines'));
for (const [id, map] of Object.entries(technicalMaps)) {
  if (requested.size && !requested.has(id)) continue;
  const elements = timelines ? timeline(id, map) : map.routes ? editArchitecture(map) : buildElements(id, map);
  const name = timelines ? id + '-timeline' : id;
  const document = {
    type: 'excalidraw',
    version: 2,
    source: 'https://excalidraw.com',
    elements,
    appState: {
      gridSize: null,
      viewBackgroundColor: '#ffffff'
    },
    files: {}
  };
  await writeFile(path.join(outputDirectory, `${name}.excalidraw`), `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  await writeFile(path.join(outputDirectory, `${name}.svg`), timelines ? renderSvg(elements, 1690, 351 + 223 * research[id].lanes.length) : renderSvg(elements), 'utf8');
  console.log(`${id}: ${elements.length} elements`);
}
