// Shared by React, the build renderer and Cloudflare Pages.
const recipes = require('../config/recipes.json');
const sizes = require('../config/imageWidths.json');

function imageSet(src) {
  const name = /^https:\/\/blogspheremag\.com\/images\/(?:editorial|posts)\/([\w-]+\.webp)$/.exec(src || '')?.[1];
  if (!name || !sizes[name]) return '';
  const [small, full] = sizes[name];
  return '/images/small/' + name + ' ' + small + 'w, ' + src + ' ' + full + 'w';
}

function responsiveBody(html) {
  return html.replace(/<img\b[^>]*>/gi, tag => {
    const set = imageSet(tag.match(/\ssrc="([^"]+)"/i)?.[1]);
    if (!set || /srcset=/i.test(tag)) return tag;
    return tag.replace('<img ', '<img srcset="' + set + '" sizes="(max-width: 640px) 94vw, 760px" decoding="async" ');
  });
}

function signature(content) {
  let v = 0;
  for (let i = 0; i < content.length; i++) v = (Math.imul(v, 31) + content.charCodeAt(i)) >>> 0;
  return v.toString(36);
}

function recipeFor(a) {
  const recipe = recipes[a.slug];
  // Never show old quantities after a writer changes the recipe.
  return recipe && signature(a.content || '') === recipe.version ? recipe : null;
}

function recipeGraph(a, url) {
  const recipe = recipeFor(a);
  if (!recipe) return [];
  return [{
    '@type': 'Recipe', '@id': url + '#recipe', name: recipe.name,
    image: [a.coverImage || a.cover], description: a.excerpt,
    author: { '@type': 'Person', name: a.author.name },
    datePublished: a.publishedAt, recipeCuisine: 'Indian',
    recipeYield: recipe.yieldText || undefined,
    totalTime: recipe.minutes ? 'PT' + recipe.minutes + 'M' : undefined,
    recipeIngredient: recipe.ingredients,
    recipeInstructions: recipe.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
    mainEntityOfPage: url
  }];
}
module.exports = { signature, recipeGraph, recipeFor, imageSet, responsiveBody };
