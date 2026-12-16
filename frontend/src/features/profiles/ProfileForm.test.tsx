import {beforeEach,describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {ProfileForm} from './ProfileForm';
import {MemoryRouter} from 'react-router-dom';
import {getMyProfile,updateMyProfile,type Profile} from '../../services/api/profiles';
vi.mock('../../services/api/profiles',()=>({getMyProfile:vi.fn(),updateMyProfile:vi.fn()}));
const example:Profile={user:{id:'u-1',fullName:'Donor Example',email:'donor@example.com',phone:'+923001234567',address:'123 Main Road',city:'Islamabad',role:'DONOR'},donorType:'INDIVIDUAL',organization:null,volunteer:null};
describe('profile forms',()=>{
 beforeEach(()=>vi.resetAllMocks());
 it('loads donor identity, displays read-only email and saves own editable fields',async()=>{
  vi.mocked(getMyProfile).mockResolvedValue({data:example});
  vi.mocked(updateMyProfile).mockResolvedValue({data:{...example,user:{...example.user,fullName:'Updated Donor'}}});
  render(<MemoryRouter><ProfileForm role="DONOR"/></MemoryRouter>);
  expect(await screen.findByDisplayValue('Donor Example')).toBeInTheDocument();
  expect(screen.getByDisplayValue('donor@example.com')).toBeDisabled();
  fireEvent.change(screen.getByDisplayValue('Donor Example'),{target:{value:'Updated Donor'}});
  fireEvent.click(screen.getByRole('button',{name:/save profile/i}));
  await waitFor(()=>expect(updateMyProfile).toHaveBeenCalledWith(expect.objectContaining({fullName:'Updated Donor'})));
  expect(await screen.findByText('Profile updated successfully.')).toBeInTheDocument();
 });
 it('displays linked NGO organization information',async()=>{
  const ngo:Profile={...example,user:{...example.user,role:'NGO'},donorType:null,organization:{id:'org-1',name:'Helping Hands',type:'NGO',contactPerson:'Coordinator',contactPhone:'+923001234567',address:'123 Main Road',city:'Islamabad',registrationNumber:'REG-2',capacityKg:'100'}};
  vi.mocked(getMyProfile).mockResolvedValue({data:ngo});
  render(<MemoryRouter><ProfileForm role="NGO"/></MemoryRouter>);
  expect(await screen.findByDisplayValue('Helping Hands')).toBeInTheDocument();
  expect(screen.getByDisplayValue('REG-2')).toBeInTheDocument();
  expect(screen.getByDisplayValue('100')).toBeDisabled();
 });
 it('rejects a backend role mismatch rather than displaying an unrelated profile',async()=>{
  vi.mocked(getMyProfile).mockResolvedValue({data:example});
  render(<MemoryRouter><ProfileForm role="ADMIN"/></MemoryRouter>);
  expect(await screen.findByText(/does not match your account role/i)).toBeInTheDocument();
 });
});