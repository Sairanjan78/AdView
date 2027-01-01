// Public fields shared by the build and the live homepage.
const brief = ({ _id, slug, title, excerpt, category, coverImage, publishedAt, readTime, author, views }) =>
    ({ _id, slug, title, excerpt, category, coverImage, publishedAt, readTime, views,
      author: { name: author?.name, username: author?.username, avatar: author?.avatar } });
module.exports = { brief };
