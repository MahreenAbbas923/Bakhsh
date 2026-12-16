import {render,screen} from '@testing-library/react';
import {MemoryRouter,Route,Routes} from 'react-router-dom';
import {describe,it,expect,vi} from 'vitest';
import {RoleProtectedRoute} from './RoleProtectedRoute';
import {useAuth} from '../context/AuthContext';
vi.mock('../context/AuthContext',()=>({useAuth:vi.fn()}));
const mocked=vi.mocked(useAuth);
function renderGuard(){return render(<MemoryRouter initialEntries={['/workspace/admin']}><Routes>
 <Route element={<RoleProtectedRoute allowed={['ADMIN']}/>}><Route path="/workspace/admin" element={<div>Admin content</div>}/></Route>
 <Route path="/account" element={<div>Account fallback</div>}/>
 <Route path="/login" element={<div>Login fallback</div>}/>
 </Routes></MemoryRouter>);}
describe('role-aware frontend routes',()=>{
 it('allows administrator',()=>{mocked.mockReturnValue({user:{id:'1',fullName:'A',email:'a@b.test',phone:'+923001234567',role:'ADMIN'},loading:false,login:async()=>{},logout:async()=>{}});renderGuard();expect(screen.getByText('Admin content')).toBeInTheDocument();});
 it('redirects wrong role',()=>{mocked.mockReturnValue({user:{id:'2',fullName:'B',email:'b@b.test',phone:'+923001234567',role:'DONOR'},loading:false,login:async()=>{},logout:async()=>{}});renderGuard();expect(screen.getByText('Account fallback')).toBeInTheDocument();});
 it('redirects guest',()=>{mocked.mockReturnValue({user:null,loading:false,login:async()=>{},logout:async()=>{}});renderGuard();expect(screen.getByText('Login fallback')).toBeInTheDocument();});
});
