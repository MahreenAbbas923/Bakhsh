import {beforeEach,describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {VerificationSubmissionPage} from './VerificationSubmissionPage';
import {getMyVerification,submitVerification,type Verification} from '../../services/api/verification';
vi.mock('../../services/api/verification',()=>({getMyVerification:vi.fn(),submitVerification:vi.fn(),uploadVerificationDocument:vi.fn()}));
const result:Verification={id:'v-1',status:'PENDING',userId:'u-1',organizationId:null,subjectOwnerId:'u-1',supportingText:'My identity document is valid.',notes:null,reviewerId:null,reviewedAt:null,createdAt:'2026-12-16T00:00:00.000Z',documents:[],submissions:[],decisions:[]};
describe('verification submission UI',()=>{
 beforeEach(()=>vi.resetAllMocks());
 it('requires supporting text and submits through the API service',async()=>{
  vi.mocked(getMyVerification).mockResolvedValue({data:{status:'NOT_SUBMITTED',verification:null}});
  vi.mocked(submitVerification).mockResolvedValue({data:result});
  render(<MemoryRouter><VerificationSubmissionPage/></MemoryRouter>);
  const field=await screen.findByPlaceholderText(/describe your identity/i);
  fireEvent.change(field,{target:{value:'My identity document is valid.'}});
  fireEvent.click(screen.getByRole('button',{name:/submit verification/i}));
  await waitFor(()=>expect(submitVerification).toHaveBeenCalledWith('My identity document is valid.'));
  expect(await screen.findByText(/verification submitted/i)).toBeInTheDocument();
 });
 it('displays reviewer requests when more information is required',async()=>{
  vi.mocked(getMyVerification).mockResolvedValue({data:{status:'NEEDS_INFO',verification:{...result,status:'NEEDS_INFO',notes:'Provide a valid certificate.'}}});
  render(<MemoryRouter><VerificationSubmissionPage/></MemoryRouter>);
  expect(await screen.findByText(/provide a valid certificate/i)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:/resubmit verification/i})).toBeInTheDocument();
 });
});