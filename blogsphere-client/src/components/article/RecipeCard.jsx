import React, { useState } from 'react';
import { LuPrinter } from 'react-icons/lu';
import './RecipeCard.css';

const fractions = { '¼': .25, '½': .5, '¾': .75, '⅓': 1/3, '⅔': 2/3, '⅛': .125 };
function scale(value, factor) {
  if (factor === 1) return value;
  return value.replace(/(?:\d+(?:\.\d+)?[¼½¾⅓⅔⅛]?|[¼½¾⅓⅔⅛])/g, part => {
    const fraction = fractions[part.slice(-1)];
    const number = fraction ? Number(part.slice(0, -1)) + fraction : Number(part);
    return String(Math.round(number * factor * 100) / 100);
  });
}
export function quantity(line, factor) {
  // Leave durations and the size of each cut unchanged.
  return line.split(/(\d+(?:[–-]\d+)?\s*(?:minutes?|hours?)|\d+-inch pieces)/i)
    .map((part, i) => i % 2 ? part : scale(part, factor)).join('');
}
export default function RecipeCard({ recipe }) {
  const [factor, setFactor] = useState(1);
  return <section lang="en" dir="ltr" className="cooking" id="recipe" aria-label="Recipe card">
    <div className="cooking-heading">
      <h2>{recipe.name}</h2>
      <button type="button" onClick={() => window.print()}><LuPrinter aria-hidden="true" /> Print recipe</button>
    </div>
    <p aria-live="polite">{recipe.yieldText ? scale(recipe.yieldText, factor) : factor + ' × original batch'}
      {recipe.minutes > 0 && ' · About ' + recipe.minutes + ' min for the original batch'}</p>
    <div role="group" aria-label="Batch size">
      {[0.5, 1, 2].map(n => <button type="button" key={n} aria-pressed={factor === n} onClick={() => setFactor(n)}>{n === .5 ? 'Half' : n === 1 ? 'Original' : 'Double'}</button>)}
    </div>
    <h3>Ingredients</h3>
    <ul>{recipe.ingredients.map((line, i) => <li key={i}>{quantity(line, factor)}</li>)}</ul>
    <h3>Method</h3>
    {factor !== 1 && <p><strong>Use the adjusted quantities above.</strong> The steps and timings describe the original batch.</p>}
    <ol>{recipe.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
  </section>;
}
