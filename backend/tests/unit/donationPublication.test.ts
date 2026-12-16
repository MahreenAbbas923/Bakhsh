import {describe,it,expect} from 'vitest';
import {assessPublication,type PublicationSnapshot} from '../../src/domain/services/donationPublication.js';

const now=new Date('2030-05-01T08:00:00.000Z');
const base:PublicationSnapshot={
 id:'donation',donorId:'owner',status:'DRAFT',donorActive:true,donorRole:'DONOR',
 verificationStatus:'APPROVED',
 title:'Rice and vegetables',foodCategory:'COOKED_MEALS',description:null,
 quantity:15,unit:'PORTIONS',dietaryType:'VEGETARIAN',
 allergens:['Wheat'],allergenDisclosure:'DECLARED',
 preparedAt:new Date('2030-05-01T07:00:00.000Z'),
 safeUseBy:new Date('2030-05-02T08:00:00.000Z'),
 storageCondition:'REFRIGERATED',storageDetails:null,packagingCondition:'SEALED',
 packagingDetails:null,handlingDeclaredAt:new Date('2030-05-01T07:30:00.000Z'),
 pickupLocation:'Community gate',pickupCity:'Islamabad',pickupAddress:'F-8, Islamabad',
 pickupStartAt:new Date('2030-05-01T10:00:00.000Z'),pickupEndAt:new Date('2030-05-01T12:00:00.000Z'),
 pickupContactPerson:'Coordinator',pickupContactPhone:'+923001234567',pickupInstructions:null,
};
describe('donation publication completeness and matching policy',()=>{
 it('separates ready-to-publish from currently matching eligible',()=>{
  expect(assessPublication(base,now)).toMatchObject({readyToPublish:true,matchingEligible:false,foodSafetyComplete:true,donorEligible:true,issues:[]});
  expect(assessPublication({...base,status:'AVAILABLE'},now)).toMatchObject({readyToPublish:false,matchingEligible:true,issues:[]});
 });
 it('rejects missing critical details independently of form-step completion',()=>{
  for(const change of [
   {title:''},{foodCategory:null},{quantity:0},{quantity:-1},{unit:null},{dietaryType:null},
   {preparedAt:null},{safeUseBy:null},{storageCondition:null},{packagingCondition:null},{handlingDeclaredAt:null},
   {pickupLocation:null},{pickupCity:null},{pickupAddress:null},{pickupStartAt:null},{pickupEndAt:null},
   {pickupContactPerson:null},{pickupContactPhone:null},
  ]){
   const result=assessPublication({...base,...change},now);
   expect(result.readyToPublish).toBe(false);
   expect(assessPublication({...base,...change,status:'AVAILABLE'},now).matchingEligible).toBe(false);
  }
 });
 it('requires explicit allergen declaration without falsely inferring it',()=>{
  for(const [allergens,allergenDisclosure] of [
   [[],null],[[], 'UNKNOWN'],[[], 'DECLARED'],[['Milk'],'NONE_KNOWN'],
  ] as const){
   const result=assessPublication({...base,allergens:[...allergens],allergenDisclosure},now);
   expect(result.readyToPublish).toBe(false);
  }
  expect(assessPublication({...base,allergens:[],allergenDisclosure:'NONE_KNOWN'},now).readyToPublish).toBe(true);
 });
 it('does not claim independent safety certification',()=>{
  const result=assessPublication({...base,handlingDeclaredAt:null},now);
  expect(result.foodSafetyComplete).toBe(false);
  expect(result.matchingEligible).toBe(false);
 });
 it('rejects expired deadline, invalid pickup window and preparation ordering',()=>{
  for(const change of [
   {safeUseBy:new Date('2030-04-30T12:00:00.000Z')},
   {safeUseBy:new Date('2030-05-01T06:00:00.000Z')},
   {pickupEndAt:new Date('2030-05-01T09:00:00.000Z')},
   {pickupStartAt:new Date('2030-05-01T13:00:00.000Z')},
   {pickupEndAt:new Date('2030-05-02T09:00:00.000Z')},
   {pickupStartAt:new Date('2030-05-01T06:00:00.000Z')},
  ]){
   expect(assessPublication({...base,...change},now).readyToPublish).toBe(false);
  }
 });
 it('requires approved donor verification and active donor role',()=>{
  for(const change of [{verificationStatus:'PENDING' as const},{verificationStatus:null},{donorActive:false},{donorRole:'NGO'}]){
   expect(assessPublication({...base,...change},now).readyToPublish).toBe(false);
  }
 });
 it('prevents cancelled, rejected, completed or allocated donation from matching',()=>{
  for(const status of ['CANCELLED','REJECTED','EXPIRED','COMPLETED','ALLOCATED','PENDING_REVIEW'] as const){
   expect(assessPublication({...base,status},now).matchingEligible).toBe(false);
   expect(assessPublication({...base,status},now).readyToPublish).toBe(false);
  }
 });
});
