const sortOrder = ['newest', 'oldest', 'title-asc', 'title-desc'];

export const blogSortLabels = {
  zh: {
    newest: '最新发布',
    oldest: '最早发布',
    'title-asc': '标题 A–Z',
    'title-desc': '标题 Z–A',
  },
  en: {
    newest: 'Newest first',
    oldest: 'Oldest first',
    'title-asc': 'Title A–Z',
    'title-desc': 'Title Z–A',
  },
};

export function normalizeBlogSort(value) {
  return sortOrder.includes(value) ? value : 'newest';
}

function blogTitle(post, locale) {
  return locale === 'en' ? post.titleEn || post.titleZh || '' : post.titleZh || post.titleEn || '';
}

export function sortBlogPosts(posts, options = {}) {
  const locale = options.locale === 'en' ? 'en' : 'zh';
  const sort = normalizeBlogSort(options.sort);
  const collator = new Intl.Collator(locale === 'en' ? 'en' : 'zh-CN', {
    numeric: true,
    sensitivity: 'base',
  });
  const ordered = posts.map((post, index) => ({ post, index }));
  ordered.sort((left, right) => {
    let result = 0;
    if (sort.startsWith('title-')) {
      result = collator.compare(blogTitle(left.post, locale), blogTitle(right.post, locale));
      if (sort === 'title-desc') result *= -1;
    } else {
      const leftDate = String(left.post.publishedAt || '');
      const rightDate = String(right.post.publishedAt || '');
      if (!leftDate || !rightDate) {
        result = leftDate ? -1 : rightDate ? 1 : 0;
      } else {
        result = sort === 'oldest'
          ? leftDate.localeCompare(rightDate)
          : rightDate.localeCompare(leftDate);
      }
    }
    return result || left.index - right.index;
  });
  return ordered.map(({ post }) => post);
}

export function filterBlogPosts(posts, filters = {}) {
  const locale = filters.locale === 'en' ? 'en' : 'zh';
  const query = String(filters.query || '').trim().toLocaleLowerCase(locale === 'en' ? 'en' : 'zh-CN');
  const category = filters.category || 'all';
  const filtered = posts.filter(post => {
    const postCategory = locale === 'zh' ? post.categoryZh : post.categoryEn;
    const searchable = [
      post.titleZh,
      post.titleEn,
      post.summaryZh,
      post.summaryEn,
      ...(post.topics || []),
    ].join(' ').toLocaleLowerCase(locale === 'en' ? 'en' : 'zh-CN');
    return (category === 'all' || postCategory === category)
      && (!query || searchable.includes(query));
  });
  return sortBlogPosts(filtered, { locale, sort: filters.sort });
}

export function blogCategories(posts, locale = 'zh') {
  return [...new Set(posts.map(post => (
    locale === 'en' ? post.categoryEn : post.categoryZh
  )))];
}
