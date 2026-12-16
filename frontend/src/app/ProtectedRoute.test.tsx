import {render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {describe,it,expect,beforeEach} from 'vitest';
import {App} from './App';
describe('authenticated route',()=>{
 beforeEach(()=>sessionStorage.clear());
 it('redirects guests from account to login',async()=>{
  render(<MemoryRouter initialEntries={['/account']}><App/></MemoryRouter>);
  await waitFor(()=>expect(screen.getByRole('heading',{name:/sign in to/i})).toBeInTheDocument());
 });
 it('renders forgot-password page',()=>{
  render(<MemoryRouter initialEntries={['/forgot-password']}><App/></MemoryRouter>);
  expect(screen.getByRole('heading',{name:/forgot your password/i})).toBeInTheDocument();
 });
 it('shows a missing-token warning',()=>{
  render(<MemoryRouter initialEntries={['/reset-password']}><App/></MemoryRouter>);
  expect(screen.getByText(/missing reset token/i)).toBeInTheDocument();
 });
});
