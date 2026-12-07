import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import CoverImage from './CoverImage';

const original = 'https://upload.wikimedia.org/wikipedia/commons/4/43/Miami_Beach_Convention_Center.jpg';
const thumb1280 = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Miami_Beach_Convention_Center.jpg/1280px-Miami_Beach_Convention_Center.jpg';
const thumb960 = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Miami_Beach_Convention_Center.jpg/960px-Miami_Beach_Convention_Center.jpg';

test('uses a 1280px Wikimedia thumbnail for a large cover', () => {
  render(<CoverImage src={original} alt="Miami" width={1600} height={900} />);
  expect(screen.getByRole('img', { name: 'Miami' })).toHaveAttribute('src', thumb1280);
});

test('uses a 960px Wikimedia thumbnail for smaller cover slots', () => {
  render(<CoverImage src={original} alt="Miami" width={400} height={300} />);
  expect(screen.getByRole('img', { name: 'Miami' })).toHaveAttribute('src', thumb960);
});

test('falls back to the original image if its thumbnail is unavailable', () => {
  render(<CoverImage src={original} alt="Miami" width={1600} height={900} />);
  const image = screen.getByRole('img', { name: 'Miami' });
  fireEvent.error(image);
  expect(screen.getByRole('img', { name: 'Miami' })).toHaveAttribute('src', original);
});

test('leaves non-Wikimedia image URLs unchanged', () => {
  const source = 'https://images.example.com/cover.jpg';
  render(<CoverImage src={source} alt="Example" width={1600} height={900} />);
  expect(screen.getByRole('img', { name: 'Example' })).toHaveAttribute('src', source);
});
