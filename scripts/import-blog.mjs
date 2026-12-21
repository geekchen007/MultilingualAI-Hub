import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sourceRoot = process.argv[2];

if (!sourceRoot) {
  throw new Error('Pass the root folder containing the source Markdown articles.');
}

let existingPosts = [];
try {
  existingPosts = JSON.parse(await readFile(path.join(root, 'data/blog-posts.json'), 'utf8')).posts || [];
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const publishedDates = new Map(existingPosts.map(post => [post.id, post.publishedAt]));
const importedOn = new Date().toISOString().slice(0, 10);

const candidates = [
  {
    match: /多语言ASR_TTS调研报告/u,
    titleZh: '多语言 ASR / TTS 技术调研报告（2023–2026）',
    titleEn: 'Multilingual ASR & TTS: A Technical Survey (2023–2026)',
    categoryZh: '语音技术综述', categoryEn: 'Speech technology review',
    summaryZh: '梳理多语言 ASR 与 TTS 的技术路线、数据集、评测体系和开源项目，并专题讨论如何用大模型评测 TTS。',
    summaryEn: 'A structured review of multilingual ASR and TTS architectures, datasets, evaluation, open-source systems, and LLM-based TTS assessment.',
    topics: ['ASR', 'TTS', 'Speech evaluation'],
  },
  {
    match: /多语言 TTS 评测方法咨询/u,
    titleZh: '多语言 TTS 评测：从自然度到跨语言音色',
    titleEn: 'Evaluating Multilingual TTS: Naturalness, Intelligibility & Voice',
    categoryZh: '专题研究', categoryEn: 'Special topic',
    summaryZh: '围绕多语言原生合成、跨语言音色克隆和情感表达，整理与能力主张相匹配的评测维度。',
    summaryEn: 'A task-aligned evaluation framework for native multilingual TTS, cross-lingual voice cloning, and expressive speech.',
    topics: ['TTS', 'MOS', 'Voice cloning'],
  },
  {
    match: /多语言图像文字渲染技术综述/u,
    titleZh: '多语言图像文字渲染技术综述',
    titleEn: 'A Review of Multilingual Text Rendering in Images',
    categoryZh: '多模态综述', categoryEn: 'Multimodal review',
    summaryZh: '梳理图像内多语言文字识别、翻译、重绘与版式保持的关键技术链路。',
    summaryEn: 'A review of the pipeline for recognizing, translating, and rendering multilingual text in images while preserving layout.',
    topics: ['Image translation', 'OCR', 'Rendering'],
  },
  {
    match: /翻译技术发展综述/u,
    titleZh: '翻译技术发展综述',
    titleEn: 'The Evolution of Machine Translation Technology',
    categoryZh: '技术综述', categoryEn: 'Technology review',
    summaryZh: '从统计机器翻译到大语言模型，回顾机器翻译范式变化与多语言应用的技术演进。',
    summaryEn: 'A historical and technical overview of machine translation, from statistical methods to multilingual foundation models.',
    topics: ['Machine translation', 'LLM', 'Multilingual'],
  },
  {
    match: /翻译模型核心技术/u,
    titleZh: '翻译模型核心技术',
    titleEn: 'Core Technologies Behind Translation Models',
    categoryZh: '专题研究', categoryEn: 'Special topic',
    summaryZh: '聚焦翻译模型中的数据、建模、对齐、解码和质量保障等核心问题。',
    summaryEn: 'A focused study of data, modeling, alignment, decoding, and quality assurance in translation systems.',
    topics: ['Translation models', 'Alignment', 'Quality'],
  },
  {
    match: /翻译模型训练策略与数据工程调研/u,
    titleZh: '翻译模型训练策略与数据工程调研',
    titleEn: 'Training Strategies & Data Engineering for Translation Models',
    categoryZh: '专题研究', categoryEn: 'Special topic',
    summaryZh: '从语料建设、数据筛选与合成，到训练配比和评测闭环，讨论翻译模型的数据工程。',
    summaryEn: 'A deep dive into corpus construction, filtering, synthetic data, training mixtures, and evaluation loops for translation models.',
    topics: ['Data engineering', 'Training', 'Machine translation'],
  },
  {
    match: /类Qwen与Seed多语言大模型调研/u,
    titleZh: 'Qwen 与 Seed 类多语言大模型调研',
    titleEn: 'A Survey of Qwen- and Seed-Style Multilingual Models',
    categoryZh: '模型综述', categoryEn: 'Model review',
    summaryZh: '比较多语言大模型的语言覆盖、训练范式、能力表现和产品化路径。',
    summaryEn: 'A comparative review of language coverage, training approaches, capabilities, and deployment patterns in multilingual models.',
    topics: ['LLM', 'Qwen', 'Multilingual'],
  },
];

async function findFile(directory, matcher) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('ref-')) {
      const found = await findFile(fullPath, matcher);
      if (found) return found;
    } else if (entry.isFile() && entry.name.endsWith('.md') && matcher.test(entry.name)) {
      return fullPath;
    }
  }
  return null;
}

const posts = [];
for (const [index, item] of candidates.entries()) {
  const file = await findFile(sourceRoot, item.match);
  if (!file || [1, 3].includes(index)) continue;
  const body = await readFile(file, 'utf8');
  const id = `field-notes-${String(index + 1).padStart(2, '0')}`;
  const { match: _match, ...metadata } = item;
  posts.push({
    id,
    ...metadata,
    publishedAt: publishedDates.get(id) || importedOn,
    language: 'zh',
    languageLabel: '中文原文 · Chinese original',
    source: path.relative(sourceRoot, file).split(path.sep).join('/'),
    body,
    wordCount: [...body.replace(/\s/gu, '')].length,
  });
}

const output = {
  generatedAt: new Date().toISOString(),
  sourceCollection: 'Local Codex research workspace',
  posts,
};
await writeFile(path.join(root, 'data/blog-posts.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Imported ${posts.length} articles to data/blog-posts.json`);
