import { render,screen,fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe,it,expect } from 'vitest';
import { RegistrationPage } from './RegistrationPage';
describe('registration page',()=>{
 it('renders common details and prevents admin selection',()=>{
  render(<MemoryRouter><RegistrationPage/></MemoryRouter>);
  expect(screen.getByRole('heading',{name:/good things start here/i})).toBeInTheDocument();
  expect(screen.queryByRole('option',{name:/admin/i})).not.toBeInTheDocument();
 });
 it('offers individual and organization donor choices',()=>{
  render(<MemoryRouter><RegistrationPage/></MemoryRouter>);
  expect(screen.getByRole('option',{name:/individual \/ household/i})).toBeInTheDocument();
  expect(screen.getByRole('option',{name:/organization \/ business/i})).toBeInTheDocument();
 });
 it('shows validation errors before proceeding',()=>{
  render(<MemoryRouter><RegistrationPage/></MemoryRouter>);
  fireEvent.click(screen.getByRole('button',{name:/continue/i}));
  expect(screen.getByText(/enter your full name/i)).toBeInTheDocument();
 });
});
