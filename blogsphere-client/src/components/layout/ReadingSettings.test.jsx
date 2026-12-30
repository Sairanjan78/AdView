import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ReadingSettings from './ReadingSettings';

const root = document.documentElement;
const mount = () => render(<MemoryRouter><ReadingSettings /></MemoryRouter>);
const button = name => screen.getByRole('button', { name });
const open = () => fireEvent.click(button('Reading settings'));
const select = name => fireEvent.click(screen.getByRole('radio', { name }));
const matchMedia = window.matchMedia;

afterEach(() => {
  jest.restoreAllMocks();
  window.matchMedia = matchMedia;
  localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.readingFont;
  root.style.removeProperty('--reading-scale');
});

test('Auto follows device changes until the reader selects a theme', () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  window.matchMedia = () => media;
  mount();
  expect(root.dataset.theme).toBe('dark');
  expect(localStorage.getItem('bsm-reading')).toBeNull();
  open();
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(root.dataset.theme).toBe('light');
  select('Reading');
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(root.dataset.theme).toBe('reading');
  select('Auto');
  expect(root.dataset.theme).toBe('dark');
  select('Light');
  expect(root.dataset.theme).toBe('light');
});

test('theme and article text preferences persist independently and reset together', () => {
  const initial = mount();
  open();
  select('Sans serif');
  fireEvent.click(button('Increase text size'));
  select('Dark');
  initial.unmount();
  mount();
  open();
  expect(root.dataset.theme).toBe('dark');
  expect(root.dataset.readingFont).toBe('sans');
  expect(root.style.getPropertyValue('--reading-scale')).toBe('1.1');
  expect(screen.getByText('110%')).toBeInTheDocument();
  fireEvent.click(button('Reset'));
  expect(localStorage.getItem('bsm-reading')).toBeNull();
  expect(root.dataset.readingFont).toBe('serif');
  expect(screen.getByText('100%')).toBeInTheDocument();
});

test('malformed preferences do not break the controls or size limits', () => {
  localStorage.setItem('bsm-reading', '{"theme":"missing","font":2,"size":10000}');
  mount();
  open();
  expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();
  fireEvent.click(button('Decrease text size'));
  expect(button('Decrease text size')).toBeDisabled();
  for (let i = 0; i < 6; i++) fireEvent.click(button('Increase text size'));
  expect(button('Increase text size')).toBeDisabled();
  expect(screen.getByText('150%')).toBeInTheDocument();
});

test('settings still work in memory when browser storage is blocked', () => {
  const blocked = () => { throw new Error('Storage unavailable'); };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  mount();
  open();
  select('Dark');
  expect(root.dataset.theme).toBe('dark');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(button('Reading settings')).toHaveFocus();
  expect(button('Reading settings')).toHaveAttribute('aria-expanded', 'false');
  open();
  fireEvent.pointerDown(document.body);
  expect(button('Reading settings')).toHaveAttribute('aria-expanded', 'false');
});

test('another tab can update or clear the preference', () => {
  mount();
  localStorage.setItem('bsm-reading', '{"theme":"reading","size":130}');
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'bsm-reading' })));
  expect(root.dataset.theme).toBe('reading');
  expect(root.style.getPropertyValue('--reading-scale')).toBe('1.3');
  localStorage.clear();
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: null })));
  expect(root.dataset.theme).toBe('light');
});
