import {describe,it,expect} from 'vitest';
import {assertDonationCanAllocate,assertCapacity,assertDeliveryConfirmation,assertQrUnused} from '../../src/domain/services/donationRules.js';
import {haversineKm} from '../../src/domain/services/distance.js';
describe('domain invariants',()=>{
  const future=new Date('2099-01-01T00:00:00Z');
  it('accepts valid allocation',()=>expect(()=>assertDonationCanAllocate(2,3,future)).not.toThrow());
  it('rejects over-allocation',()=>expect(()=>assertDonationCanAllocate(4,3,future)).toThrow());
  it('rejects zero quantity',()=>expect(()=>assertDonationCanAllocate(0,3,future)).toThrow());
  it('rejects expiry',()=>expect(()=>assertDonationCanAllocate(2,3,new Date('2000-01-01'))).toThrow());
  it('requires NGO capacity',()=>expect(()=>assertCapacity(11,10)).toThrow());
  it('requires delivery confirmation',()=>expect(()=>assertDeliveryConfirmation(true,false)).toThrow());
  it('rejects QR reuse',()=>expect(()=>assertQrUnused(new Date())).toThrow());
  it('returns zero distance between identical coords',()=>expect(haversineKm(33.7,73.1,33.7,73.1)).toBe(0));
});