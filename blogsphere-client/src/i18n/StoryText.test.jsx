import React from 'react';
import { render } from '@testing-library/react';
import { LANGUAGES } from './languages';
import { readDuration, storyDate, storyText } from './StoryText';
import translations from './storyText.json';

jest.mock('./languages', () => ({
  ...jest.requireActual('./languages'),
  locale: 'or',
  localText: { lang: 'or', translate: 'no', dir: 'ltr' },
}));

const tulsi = 'Tulsi (Holy Basil): Benefits, Uses and Safety';

test('renders the mobile lead in Odia without loading Google Translate', () => {
  const { container } = render(<section>
    <h1>{storyText(tulsi)}</h1>
    {storyText('Health & Wellness')}
    {storyText('Sairanjan Biswal')}
    {storyDate('2026-12-27T10:00:00Z')}
    {readDuration(9)}
  </section>);
  expect(container.querySelector('h1')).toHaveTextContent('ତୁଳସୀ');
  expect(container).toHaveTextContent('ସ୍ୱାସ୍ଥ୍ୟ');
  expect(container).toHaveTextContent('ମିନିଟ୍');
  expect(container.textContent).not.toMatch(/[a-z]/i);
  expect(container.querySelectorAll('.notranslate[translate="no"][lang="or"]')).toHaveLength(5);
});

test('leaves fresh or edited wording available for automatic translation', () => {
  expect(storyText(tulsi + ' (updated)')).toBe(tulsi + ' (updated)');
  expect(storyText('A newly published article')).toBe('A newly published article');
  expect(storyDate('invalid')).toBe('');
});

test.each(LANGUAGES.filter(([code]) => code !== 'en'))('has featured titles, summaries and metadata for %s', code => {
  const fields = ['Health & Wellness', 'Food & Cooking', '# min read', 'Sairanjan Biswal',
    tulsi, "Dalma Recipe: Odisha's Dal and Vegetable Dish", "Chhena Poda: Odisha's Baked Cheese Dessert"];
  for (const prefix of ['What tulsi ', 'How to make Odisha', 'Chhena poda,']) {
    fields.push(Object.keys(translations).find(key => key.startsWith(prefix)));
  }
  for (const field of fields) {
    const value = translations[field][code];
    expect(value).toBeTruthy();
    expect(value).not.toMatch(/[a-z]/i);
  }
});
