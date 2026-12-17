import React from 'react';
import { render, screen } from '@testing-library/react';
import HealthDisclaimer from './HealthDisclaimer';

test('shows the not-medical-advice line', () => {
  render(<HealthDisclaimer />);
  expect(screen.getByRole('note')).toHaveTextContent('not medical advice');
  expect(screen.getByRole('note')).toHaveTextContent('blood thinners');
});
