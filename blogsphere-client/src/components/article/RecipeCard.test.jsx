import { quantity } from './RecipeCard';
import { recipeGraph } from '../../utils/articleExtras';

test('batch scaling preserves time, cut size and original instructions', () => {
  expect(quantity('Dal — 1 cup, about 200 g, soaked 20 minutes', 2)).toBe('Dal — 2 cup, about 400 g, soaked 20 minutes');
  expect(quantity('Vegetables in 1-inch pieces — 2½–3 cups', 2)).toBe('Vegetables in 1-inch pieces — 5–6 cups');
  expect(quantity('Soak for 1–2 hours', .5)).toBe('Soak for 1–2 hours');
});
test('recipe markup is omitted after a writer changes the original content', () => {
  const slug = Object.keys(require('../../config/recipes.json'))[0];
  expect(recipeGraph({ slug, content: 'new recipe' }, '/article/' + slug)).toEqual([]);
});
