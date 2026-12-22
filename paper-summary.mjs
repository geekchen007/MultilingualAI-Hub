// Handwritten synopses from the linked proceedings fill gaps in the local archive.
const supplements = {
  'acl:p16-1009': {
    zh: '作者把目标语单语文本反向翻译成源语，再将合成句对加入神经机器翻译训练。论文在英德互译和低资源土耳其语到英语任务上验证了这一方法。',
    en: 'The authors back-translate target-language monolingual text to create synthetic training pairs for neural machine translation. They evaluate the approach on English–German and low-resource Turkish–English translation.',
  },
  'doi:10.1609/aaai.v38i16.29733': {
    zh: 'DiG-SST 将处理不完整语音的翻译模型与自适应读写策略结合。策略根据新增语音可能带来的译文变化，决定继续等待还是立即输出。',
    en: 'DiG-SST pairs a translation model for partial speech with an adaptive read/write policy. The policy uses expected changes in the translation to choose between waiting for more audio and emitting text.',
  },
};

function substantive(value) {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  if (/^新近收录论文，英文摘要节选见详情|^涉及.+方向。题名与作者已从.+核对；方法、实验与结论请阅读原文。?$/u.test(text)) return '';
  return text;
}

export function paperSummary(item, locale) {
  if (item.editorialSummary !== undefined) {
    const text = substantive(item.editorialSummary);
    return text ? { text, lang: /\p{Script=Han}/u.test(text) ? 'zh-CN' : 'en', excerpt: false } : null;
  }
  const supplement = supplements[item.id];
  const excerpt = substantive(item.abstractExcerptEn);
  const generic = substantive(item.summary);
  const genericIsChinese = /\p{Script=Han}/u.test(generic);
  const zh = [item.insight?.summaryZh, item.summaryZh, supplement?.zh, genericIsChinese && generic]
    .map(substantive).find(Boolean);
  const en = [item.insight?.summaryEn, supplement?.en, item.summaryEn, excerpt, !genericIsChinese && generic]
    .map(substantive).find(Boolean);
  if (zh && (locale === 'zh' || !en)) return { text: zh, lang: 'zh-CN', excerpt: false };
  if (!en) return null;
  return { text: en, lang: 'en', excerpt: en === excerpt || Boolean(item.excerptOnly && en === substantive(item.summaryEn)) };
}
