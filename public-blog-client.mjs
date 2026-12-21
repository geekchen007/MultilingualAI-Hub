import { normalizeBlogSort, sortBlogPosts } from './blog-index.mjs';

const sortControl = document.querySelector('#blog-sort');

function sortShelf(shelf) {
  const list = shelf.querySelector('.blog-index-list');
  const rows = [...list.children];
  const posts = rows.map(row => ({
    id: row.dataset.postId,
    titleZh: row.dataset.titleZh,
    publishedAt: row.dataset.publishedAt,
  }));
  const order = new Map(sortBlogPosts(posts, { sort: sortControl.value }).map((post, index) => [post.id, index]));
  rows.sort((left, right) => order.get(left.dataset.postId) - order.get(right.dataset.postId));
  list.append(...rows);
}

sortControl.addEventListener('change', () => {
  sortControl.value = normalizeBlogSort(sortControl.value);
  for (const shelf of document.querySelectorAll('.blog-shelf')) sortShelf(shelf);
});
