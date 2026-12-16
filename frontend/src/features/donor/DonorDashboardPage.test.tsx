import {beforeEach,describe,expect,it,vi} from 'vitest';
import {render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {DonorDashboardPage} from './DonorDashboardPage';
import {getDonorDashboard,type DonorDashboardResult} from '../../services/api/donorDashboard';
vi.mock('../../services/api/donorDashboard',()=>({getDonorDashboard:vi.fn()}));
const empty:DonorDashboardResult={stats:{total:0,available:0,allocated:0,completed:0},actions:[],recentActivity:[]};
describe('Donor dashboard page',()=>{
 beforeEach(()=>vi.resetAllMocks());
 it('renders real empty states and zero counts',async()=>{
  vi.mocked(getDonorDashboard).mockResolvedValue({data:empty});
  render(<MemoryRouter><DonorDashboardPage/></MemoryRouter>);
  expect(screen.getByRole('status')).toHaveTextContent(/loading your donation/i);
  expect(await screen.findByText('No donations recorded yet')).toBeInTheDocument();
  expect(screen.getByText('No donation activity has been recorded yet.')).toBeInTheDocument();
  expect(screen.getByText('Nothing currently needs your attention.')).toBeInTheDocument();
  expect(screen.getByText('Total donations').closest('article')).toHaveTextContent('0');
 });
 it('renders persisted statistics, pending actions and activity',async()=>{
  vi.mocked(getDonorDashboard).mockResolvedValue({data:{
   stats:{total:4,available:1,allocated:1,completed:1},
   actions:[{id:'a1',kind:'SAFE_USE_DEADLINE',title:'Fresh bread',donationId:'d1',dueAt:'2026-12-17T00:00:00.000Z'}],
   recentActivity:[{id:'e1',donationId:'d1',donationTitle:'Fresh bread',type:'CREATED',occurredAt:'2026-12-16T00:00:00.000Z'}],
  }});
  render(<MemoryRouter><DonorDashboardPage/></MemoryRouter>);
  expect(await screen.findByText('Safe-use deadline approaching')).toBeInTheDocument();
  expect(screen.getByText('Available donations').closest('article')).toHaveTextContent('1');
  expect(screen.getByText('Donation created')).toBeInTheDocument();
  expect(screen.getAllByText('Fresh bread')).toHaveLength(2);
 });
 it('renders an API error without inventing data',async()=>{
  vi.mocked(getDonorDashboard).mockRejectedValue(new Error('down'));
  render(<MemoryRouter><DonorDashboardPage/></MemoryRouter>);
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Could not load dashboard'));
  expect(screen.queryByText('Total donations')).not.toBeInTheDocument();
 });
});