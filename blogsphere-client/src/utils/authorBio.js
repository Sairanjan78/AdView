import brand from '../config/brand';

/** True when this author is the site's founder (brand.founder.username). */
export const isFounder = (author) => Boolean(brand.founder && author && author.username === brand.founder.username);

/** The bio to show for an author: the founder's bio from the brand config, otherwise the profile bio. */
export const authorBio = (author) => (isFounder(author) && brand.founder.bio) || author?.bio || '';
