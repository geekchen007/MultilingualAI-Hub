export const paperTerms = {
  duplex: ['全双工', 'Full duplex', /full[\s-]duplex|全双工/iu],
  streaming: ['流式', 'Streaming', /streaming|流式/iu],
  simultaneous: ['同声传译', 'Simultaneous translation', /simultaneous.{0,18}translat|同传|同声传译/iu],
  lowResource: ['低资源', 'Low-resource', /low[\s-]resource|低资源/iu],
  codeSwitching: ['语码切换', 'Code-switching', /code[\s-]switch|语码切换|混语/iu],
  asr: ['语音识别', 'Speech recognition', /\basr\b|speech recognition|语音识别/iu],
  tts: ['语音合成', 'Text-to-speech', /\btts\b|text[\s-]to[\s-]speech|speech synthesis|语音合成/iu],
  editing: ['图像编辑', 'Image editing', /image[\s-]edit|图像编辑|图像修图/iu],
  ocr: ['OCR', 'OCR', /\bocr\b|text recognition|文字识别/iu],
  benchmark: ['评测基准', 'Benchmarks', /benchmark|评测基准|基准测试/iu],
  alignment: ['对齐', 'Alignment', /alignment|对齐/iu],
  translation: ['机器翻译', 'Machine translation', /machine translation|机器翻译/iu],
  llm: ['大语言模型', 'Large language models', /\bllms?\b|large language model|大语言模型|大模型/iu],
  multimodal: ['多模态', 'Multimodal', /multi[\s-]?modal|多模态/iu],
  distillation: ['蒸馏', 'Distillation', /distill|蒸馏/iu],
  speech: ['语音到语音', 'Speech-to-speech', /speech[\s-]to[\s-]speech|语音到语音/iu],
  reasoning: ['推理', 'Reasoning', /reasoning|推理/iu],
  zeroShot: ['零样本', 'Zero-shot', /zero[\s-]shot|零样本/iu],
};

const day = 86_400_000;
export const isPaperDate = value => /^\d{4}-\d{2}-\d{2}$/u.test(value || '') && Number.isFinite(Date.parse(value));

export function matchesPaperTrend(paper, { from, through, term }) {
  if (paper.kind !== 'paper' || !isPaperDate(paper.date)
      || !['publication', 'arxiv-announced'].includes(paper.dateType)) return false;
  if (from && paper.date < from || through && paper.date > through) return false;
  const pattern = paperTerms[term]?.[2];
  return !pattern || pattern.test([paper.title, paper.titleEn, paper.titleZh].join(' '));
}

export function paperTrend(items, categories, days, today = new Date().toISOString().slice(0, 10)) {
  const eligible = items.filter(paper => matchesPaperTrend(paper, { through: today }));
  const through = eligible.map(paper => paper.date).sort().at(-1);
  if (!through) return null;
  const offset = days => new Date(Date.parse(through) - days * day).toISOString().slice(0, 10);
  const from = offset(days - 1);
  const previousFrom = offset(days * 2 - 1);
  const recent = eligible.filter(paper => paper.date >= from);
  const previous = eligible.filter(paper => paper.date >= previousFrom && paper.date < from);
  const directions = categories.map(({ id, color }) => ({
    id, color,
    current: recent.filter(paper => paper.categories.includes(id)).length,
    previous: previous.filter(paper => paper.categories.includes(id)).length,
  })).sort((a,b) => b.current - a.current);
  const terms = Object.keys(paperTerms).map(id => ({
    id, count: recent.filter(paper => matchesPaperTrend(paper, { term: id })).length,
  })).filter(term => term.count).sort((a,b) => b.count - a.count);
  return { from, through, recent: recent.length, previous: previous.length, directions, terms };
}
