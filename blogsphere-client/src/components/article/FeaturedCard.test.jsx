import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FeaturedCard from './FeaturedCard';

const article = {
  id: 'editor-pick-1',
  slug: 'editor-pick-1',
  title: 'An editor pick',
  excerpt: 'A short summary.',
  cover: 'https://images.example.com/editor-pick.jpg',
  category: { slug: 'technology', name: 'Technology', icon: 'technology', color: '#2563eb' },
  author: { username: 'writer', name: 'A Writer', avatar: '' },
  publishedAt: '2026-12-01T00:00:00.000Z',
  readTime: 4,
};

const renderImage = (props = {}) => {
  const { container } = render(
    <MemoryRouter>
      <FeaturedCard article={article} size="sm" {...props} />
    </MemoryRouter>
  );
  return container.querySelector('.featured-card__bg img');
};

test('eagerly loads and prioritizes the first editor-pick image', () => {
  const image = renderImage({ priority: true });

  expect(image).toHaveAttribute('loading', 'eager');
  expect(image).toHaveAttribute('fetchpriority', 'high');
});

test('keeps other small featured-card images lazy', () => {
  const image = renderImage();

  expect(image).toHaveAttribute('loading', 'lazy');
  expect(image).not.toHaveAttribute('fetchpriority');
});
