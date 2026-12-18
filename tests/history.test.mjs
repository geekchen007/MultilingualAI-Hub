import test from 'node:test';
import assert from 'node:assert/strict';
import { paperIdentity, extractReferences, visibleMessage } from '../scripts/history-core.mjs';

test('arXiv PDF、版本和镜像入口统一为规范论文 ID', () => {
  assert.deepEqual(paperIdentity('https://arxiv.org/pdf/2409.03280v2.pdf'), { id: 'arxiv:2409.03280', url: 'https://arxiv.org/abs/2409.03280', provider: 'arXiv' });
  assert.equal(paperIdentity('https://huggingface.co/papers/2409.03280').id, 'arxiv:2409.03280');
  assert.equal(paperIdentity('https://github.com/user/repo'), null);
  assert.equal(paperIdentity('https://arxiv.org/search/?query=speech'), null);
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
