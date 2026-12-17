import { categoryApi } from '../services/api';
import DEFAULT_CATEGORIES, { registerCategories } from '../config/categories';
import useApi from './useApi';

/** A category is shown in menus (home chips, /categories) only once it has this many published posts. */
export const MIN_POSTS_FOR_MENU = 3;
/** Used while the API is loading or unreachable, when live counts are not known yet. */
export const FALLBACK_MENU_SLUGS = ['food', 'arts', 'health'];

/** Keep categories with MIN_POSTS_FOR_MENU+ published posts. Category routes are not affected. */
export function menuCategories(list = [], liveCounts = false) {
  if (!liveCounts) return list.filter(c => FALLBACK_MENU_SLUGS.includes(c.slug));
  return list.filter(c => (c.count || 0) >= MIN_POSTS_FOR_MENU);
}

/**
 * Categories with live article counts from the API.
 * Falls back to the built-in category list (count 0) while loading or if the API is unreachable.
 */
export default function useCategories() {
  const { data, loading, error } = useApi(() =>
    categoryApi.getCategories().then(res => {
      const list = res?.data?.categories || [];
      registerCategories(list);
      return list;
    })
  );

  const live = Boolean(data && data.length);
  const categories = live ? data : DEFAULT_CATEGORIES;

  return {
    categories,
    menu: menuCategories(categories, live),
    loading,
    error,
  };
}
