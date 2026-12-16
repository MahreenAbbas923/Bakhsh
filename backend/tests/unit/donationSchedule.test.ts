import {describe,it,expect,vi} from 'vitest';
import {foodSafetySchema,pickupSchema} from '../../src/application/dto/donationSchedule.js';
import {parseDonorDateTime,formatDonorDateTime,assertPickupTimes,assertSafetyTimes} from '../../src/domain/services/donationSchedule.js';
import {ManageDonationSchedule} from '../../src/application/use-cases/ManageDonationSchedule.js';
import type {DonationDraftRepository,FoodSafetyDetails,PickupDetails} from '../../src/domain/repositories/DonationDraftRepository.js';
const safety={
 preparedAt:'2030-06-01T10:15:00+05:00',safeUseBy:'2030-06-01T18:30:00+05:00',
 storageCondition:'REFRIGERATED',storageDetails:'Kept cold',
 packagingCondition:'SEALED',packagingDetails:null,handlingConfirmed:true,
} as const;
const pickup={
 pickupLocation:'Main lobby',city:'Islamabad',address:'Street 22, Blue Area',
 pickupStartAt:'2030-06-01T14:00:00+05:00',pickupEndAt:'2030-06-01T16:00:00+05:00',
 contactPerson:'Test contact',contactPhone:'+923001234567',instructions:null,
};
const fullSafety:FoodSafetyDetails={...safety,handlingDeclaredAt:'2030-06-01T00:00:00Z'};
describe('donor supplied timestamps and food safety',()=>{
 it('converts explicit local offset to UTC and round-trips the original time',()=>{
  const p=parseDonorDateTime('2030-06-01T10:15:00+05:00');
  expect(p.instant.toISOString()).toBe('2030-06-01T05:15:00.000Z');
  expect(p.offsetMinutes).toBe(300);
  expect(formatDonorDateTime(p.instant,p.offsetMinutes)).toBe('2030-06-01T10:15:00+05:00');
 });
 it('rejects impossible calendar dates, missing offsets and malformed times',()=>{
  for(const bad of ['2030-02-30T10:00:00+05:00','2030-06-01T25:00:00+05:00','2030-06-01T10:00:00','2030-06-01T10:00:00+15:00']){
   expect(()=>parseDonorDateTime(bad)).toThrow();
  }
 });
 it('validates declaration and preparation before safe-use deadline',()=>{
  expect(foodSafetySchema.safeParse(safety).success).toBe(true);
  expect(foodSafetySchema.safeParse({...safety,handlingConfirmed:false}).success).toBe(false);
  expect(foodSafetySchema.safeParse({...safety,preparedAt:'2030-06-01T20:00:00+05:00'}).success).toBe(false);
  expect(()=>assertSafetyTimes(safety.safeUseBy,safety.preparedAt)).toThrow();
  expect(foodSafetySchema.safeParse({...safety,storageCondition:'OTHER',storageDetails:null}).success).toBe(false);
 });
 it('rejects missing pickup address/contact and invalid phone',()=>{
  expect(pickupSchema.safeParse(pickup).success).toBe(true);
  for(const bad of [{pickupLocation:''},{address:''},{contactPerson:''},{contactPhone:'123'}]){
   expect(pickupSchema.safeParse({...pickup,...bad}).success).toBe(false);
  }
 });
 it('checks pickup end ordering, expiry and safe-use deadline',()=>{
  const now=new Date('2030-06-01T06:00:00.000Z');
  expect(()=>assertPickupTimes(pickup,fullSafety,now)).not.toThrow();
  expect(()=>assertPickupTimes({...pickup,pickupEndAt:pickup.pickupStartAt},fullSafety,now)).toThrow(/later than pickup start/);
  expect(()=>assertPickupTimes({...pickup,pickupEndAt:'2030-06-01T19:00:00+05:00'},fullSafety,now)).toThrow(/safe-use/);
  expect(()=>assertPickupTimes(pickup,fullSafety,new Date('2030-06-01T17:00:00.000Z'))).toThrow(/expired/);
  expect(()=>assertPickupTimes({...pickup,pickupStartAt:'2030-06-01T09:00:00+05:00'},fullSafety,now)).toThrow(/preparation/);
 });
 it('denies non-donors and cannot save pickup without safety',async()=>{
  const repository={getOwned:vi.fn(async()=>({foodSafety:null}))} as unknown as DonationDraftRepository;
  const useCase=new ManageDonationSchedule(repository);
  await expect(useCase.saveSafety({id:'n',role:'NGO',sessionId:'s'},'d',safety)).rejects.toMatchObject({statusCode:403});
  await expect(useCase.savePickup({id:'d',role:'DONOR',sessionId:'s'},'d',pickup)).rejects.toMatchObject({statusCode:409});
 });
});
