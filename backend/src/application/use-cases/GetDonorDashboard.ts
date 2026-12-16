import {DomainError} from '../../domain/errors/DomainError.js';
import type {Actor} from '../../domain/services/authorization.js';
import type {DonorDashboardData,DonorDashboardRepository} from '../../domain/repositories/DonorDashboardRepository.js';
export class GetDonorDashboard {
 constructor(private readonly repository:DonorDashboardRepository){}
 async execute(actor:Actor|undefined,now=new Date()):Promise<DonorDashboardData>{
  if(!actor)throw new DomainError('Authentication required',401);
  if(actor.role!=='DONOR')throw new DomainError('Insufficient permission',403);
  // Never accept a donor ID from a URL, query or submitted JSON.
  return this.repository.getDashboard(actor.id,now);
 }
}
