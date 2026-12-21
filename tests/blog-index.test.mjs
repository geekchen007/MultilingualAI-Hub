import test from 'node:test';
import assert from 'node:assert/strict';
import { blogCategories, filterBlogPosts, normalizeBlogSort, sortBlogPosts } from '../blog-index.mjs';

const posts = [
  { id: 'b', titleZh: '翻译模型 10', titleEn: 'Translation 10', categoryZh: '文本', categoryEn: 'Text',
    summaryZh: '数据工程', summaryEn: 'data', topics: ['训练'], publishedAt: '2026-12-20' },
  { id: 'a', titleZh: '翻译模型 2', titleEn: 'Translation 2', categoryZh: '文本', categoryEn: 'Text',
    summaryZh: '对齐', summaryEn: 'alignment', topics: ['评测'], publishedAt: '2026-12-18' },
  { id: 'c', titleZh: '语音模型', titleEn: 'Speech', categoryZh: '语音', categoryEn: 'Speech',
    summaryZh: '合成', summaryEn: 'synthesis', topics: ['TTS'], publishedAt: '2026-12-19' },
];

test('博客可按发表时间和本地化标题稳定排序', () => {
  assert.deepEqual(sortBlogPosts(posts, { sort: 'newest' }).map(post => post.id), ['b', 'c', 'a']);
  assert.deepEqual(sortBlogPosts(posts, { sort: 'oldest' }).map(post => post.id), ['a', 'c', 'b']);
  assert.deepEqual(sortBlogPosts(posts, { sort: 'title-asc' }).map(post => post.id), ['a', 'b', 'c']);
  assert.deepEqual(sortBlogPosts(posts, { sort: 'title-desc' }).map(post => post.id), ['c', 'b', 'a']);
  const withUndated = [...posts, { id: 'd', titleZh: '未标日期' }];
  assert.equal(sortBlogPosts(withUndated, { sort: 'newest' }).at(-1).id, 'd');
  assert.equal(sortBlogPosts(withUndated, { sort: 'oldest' }).at(-1).id, 'd');
});

test('博客搜索、分类和排序可以组合', () => {
  const result = filterBlogPosts(posts, { query: '训练', category: '文本', sort: 'oldest' });
  assert.deepEqual(result.map(post => post.id), ['b']);
  assert.deepEqual(blogCategories(posts, 'zh'), ['文本', '语音']);
  assert.equal(normalizeBlogSort('unknown'), 'newest');
});
