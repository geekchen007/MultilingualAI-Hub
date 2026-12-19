import test from 'node:test';
import assert from 'node:assert/strict';
import { paperIdentity, extractReferences, visibleMessage, mergePapers, historyCategories } from '../scripts/history-core.mjs';

test('arXiv PDF、版本和镜像入口统一为规范论文 ID', () => {
  assert.deepEqual(paperIdentity('https://arxiv.org/pdf/2409.03280v2.pdf'), { id: 'arxiv:2409.03280', url: 'https://arxiv.org/abs/2409.03280', provider: 'arXiv' });
  assert.equal(paperIdentity('https://huggingface.co/papers/2409.03280').id, 'arxiv:2409.03280');
  assert.equal(paperIdentity('https://github.com/user/repo'), null);
  assert.equal(paperIdentity('https://arxiv.org/search/?query=speech'), null);
  assert.equal(paperIdentity('https://doi.org/10.48550/arXiv.2409.12191†doi.org').id, 'arxiv:2409.12191');
});

test('文本级文档翻译与图像风格迁移不误归为图像语言翻译', () => {
  assert.deepEqual(historyCategories('Document translation with machine translation'), ['text']);
  assert.deepEqual(historyCategories('Unpaired Image-to-Image Translation with CycleGAN'), []);
  assert.ok(historyCategories('Scientific PDF document translation preserving layouts').includes('image'));
  assert.deepEqual(historyCategories('Omnilingual ASR: Speech Recognition'), ['asr']);
});

test('合并跨来源论文保留收藏 ID 与代码链接，采用已核对的元数据', () => {
  const items = mergePapers([{ id: 'old-id', url: 'https://arxiv.org/pdf/2409.03280.pdf', title: 'old', codeUrl: 'https://github.com/a/b', categories: ['asr'] }], [{ id: 'arxiv:2409.03280', url: 'https://arxiv.org/abs/2409.03280', title: 'verified title', categories: ['asr'], collection: 'local' }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].id, 'old-id');
  assert.equal(items[0].title, 'verified title');
  assert.equal(items[0].codeUrl, 'https://github.com/a/b');
  assert.equal(items[0].collection, 'local');
});

test('合并时保留在线来源，不将其误标为 Hub 归档', () => {
  const result = mergePapers([{ id: 'online:1', url: 'https://example.com/paper', title: 'Online', collection: 'online' }], []);
  assert.equal(result[0].collection, 'online');
});

test('仅读取用户及助手的可见文字，不把工具调用和日志作为聊天', () => {
  assert.equal(visibleMessage({ type: 'response_item', payload: { type: 'function_call_output', output: 'secret' } }), '');
  assert.equal(visibleMessage({ type: 'response_item', payload: { type: 'message', role: 'developer', content: [{ text: 'internal' }] } }), '');
  assert.equal(visibleMessage({ type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Paper' }] } }), 'Paper');
});

test('提取多语言论文链接及标题，不输出聊天原文', () => {
  const result = extractReferences('[Moshi: a speech-text foundation model for real-time dialogue](https://arxiv.org/abs/2410.00037)\n全双工语音模型。');
  assert.equal(result.length, 1);
  assert.match(result[0].title, /Moshi/u);
  assert.ok(result[0].categories.includes('omni'));
  assert.equal(result[0].context, undefined);
});

test('识别 ACL 论文，剔除非论文网页并保留不明确的候选', () => {
  const result = extractReferences('机器翻译：[Translation Study](https://aclanthology.org/2024.acl-long.1.pdf)\nhttps://example.com/login?token=private');
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'acl:2024.acl-long.1');
  assert.ok(result[0].categories.includes('text'));
  assert.equal(extractReferences('https://arxiv.org/abs/2409.03280')[0].title, '');
});
