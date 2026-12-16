import {describe,it,expect} from 'vitest';
import {localToOffset,safetyPayload,pickupPayload,emptySafety,emptyPickup,savedSafetyToFields} from './wizardSchedule';
describe('client wizard schedule validation',()=>{
 it('round trips an explicit local time without silently shifting the selected hour',()=>{
  const selected='2030-06-01T10:15';
  expect(localToOffset(selected)).toMatch(/^2030-06-01T10:15:00(?:Z|[+-]\d{2}:\d{2})$/);
  expect(()=>localToOffset('2030-02-30T10:00')).toThrow();
 });
 it('requires a declaration and a deadline after preparation',()=>{
  const s={...emptySafety,preparedDate:'2030-06-01',preparedTime:'10:00',safeUseLocal:'2030-06-01T18:00'};
  expect(()=>safetyPayload(s)).toThrow(/Confirm/);
  expect(safetyPayload({...s,handlingConfirmed:true}).preparedAt).toContain('2030-06-01T10:00');
  expect(()=>safetyPayload({...s,handlingConfirmed:true,safeUseLocal:'2030-06-01T09:00'})).toThrow(/later/);
 });
 it('does not infer a changed preparation time on reopen',()=>{
  const safety={...safetyPayload({...emptySafety,preparedDate:'2030-06-01',preparedTime:'10:15',safeUseLocal:'2030-06-01T18:30',handlingConfirmed:true}),handlingDeclaredAt:'2030-06-01T00:00:00Z'};
  const reopened=savedSafetyToFields(safety);
  expect(reopened.preparedTime).toBe('10:15');
 });
 it('prevents missing location and invalid pickup windows',()=>{
  const s={...safetyPayload({...emptySafety,preparedDate:'2030-06-01',preparedTime:'10:00',safeUseLocal:'2030-06-01T18:00',handlingConfirmed:true}),handlingDeclaredAt:'2030-06-01T00:00:00Z'};
  const p={...emptyPickup,pickupLocation:'Main entrance',city:'Islamabad',address:'Building 2, Street 4',contactPerson:'Coordinator',contactPhone:'+923001234567',pickupStartLocal:'2030-06-01T14:00',pickupEndLocal:'2030-06-01T16:00'};
  expect(pickupPayload(p,s).city).toBe('Islamabad');
  expect(()=>pickupPayload({...p,pickupEndLocal:'2030-06-01T13:00'},s)).toThrow(/after/);
  expect(()=>pickupPayload({...p,pickupEndLocal:'2030-06-01T19:00'},s)).toThrow(/safe-use/);
  expect(()=>pickupPayload({...p,pickupLocation:''},s)).toThrow(/location/);
 });
});
