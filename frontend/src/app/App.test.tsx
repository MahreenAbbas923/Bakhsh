import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';
describe('Bakhsh frontend', () => {
  it('shows the mission headline', () => {
    render(<MemoryRouter><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /a little extra/i })).toBeInTheDocument();
  });
  it('shows a not-found page', () => {
    render(<MemoryRouter initialEntries={['/missing']}><App/></MemoryRouter>);
    expect(screen.getByText(/page took a different route/i)).toBeInTheDocument();
  });
});