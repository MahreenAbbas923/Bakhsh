import {describe,expect,it,vi} from 'vitest';
import {GetDonorDashboard} from '../../src/application/use-cases/GetDonorDashboard.js';
import type {DonorDashboardData,DonorDashboardRepository} from '../../src/domain/repositories/DonorDashboardRepository.js';
const empty:DonorDashboardData={stats:{total:0,available:0,allocated:0,completed:0},actions:[],recentActivity:[]};
describe('Donor dashboard use case',()=>{
 it('uses the verified donor identity and returns repository data unchanged',async()=>{
  const repository:DonorDashboardRepository={getDashboard:vi.fn(async()=>empty)};
  const at=new Date('2026-12-16T10:00:00.000Z');
  const actor={id:'donor-1',role:'DONOR' as const,sessionId:'s1'};
  expect(await new GetDonorDashboard(repository).execute(actor,at)).toEqual(empty);
  expect(repository.getDashboard).toHaveBeenCalledWith('donor-1',at);
 });
 it('denies unauthenticated and non-donor actors without querying the repository',async()=>{
  const repository:DonorDashboardRepository={getDashboard:vi.fn(async()=>empty)};
  const useCase=new GetDonorDashboard(repository);
  await expect(useCase.execute(undefined)).rejects.toMatchObject({statusCode:401});
  for(const role of ['NGO','VOLUNTEER','ADMIN'] as const){
   await expect(useCase.execute({id:'id',role,sessionId:'s'})).rejects.toMatchObject({statusCode:403});
  }
  expect(repository.getDashboard).not.toHaveBeenCalled();
 });
});
