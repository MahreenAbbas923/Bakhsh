import {describe,expect,it} from 'vitest';
import {assertCanCancelDonation,canCancelDonation,canEditDonation,isEffectivelyExpired} from '../../src/domain/services/donationLifecycle.js';
import type {ManagedDonationStatus} from '../../src/domain/services/donationLifecycle.js';
describe('Donation management policies',()=>{
 it('allows draft editing only, forbids edits that would silently affect commitments',()=>{
  expect(canEditDonation('DRAFT')).toBe(true);
  for(const status of ['AVAILABLE','PENDING_REVIEW','ALLOCATED','COMPLETED','CANCELLED','REJECTED','EXPIRED'] as ManagedDonationStatus[])
   expect(canEditDonation(status)).toBe(false);
 });
 it('cancels only donor drafts and unallocated available listings',()=>{
  for(const status of ['DRAFT','AVAILABLE'] as const){
   expect(canCancelDonation(status)).toBe(true);
   expect(()=>assertCanCancelDonation(status)).not.toThrow();
  }
  for(const status of ['ALLOCATED','COMPLETED','CANCELLED','REJECTED','EXPIRED','PENDING_REVIEW'] as ManagedDonationStatus[]){
   expect(canCancelDonation(status)).toBe(false);
   expect(()=>assertCanCancelDonation(status)).toThrow();
  }
  expect(()=>assertCanCancelDonation('ALLOCATED')).toThrow(/controlled allocation/);
  expect(()=>assertCanCancelDonation('COMPLETED')).toThrow(/Completed/);
 });
 it('does not falsely mark expired drafts or cancelled records as available',()=>{
  const now=new Date('2030-01-02T00:00:00.000Z');
  const yesterday=new Date('2030-01-01T00:00:00.000Z');
  expect(isEffectivelyExpired('AVAILABLE',yesterday,now)).toBe(true);
  expect(isEffectivelyExpired('DRAFT',yesterday,now)).toBe(false);
  expect(isEffectivelyExpired('CANCELLED',yesterday,now)).toBe(false);
  expect(isEffectivelyExpired('AVAILABLE',null,now)).toBe(false);
 });
});
