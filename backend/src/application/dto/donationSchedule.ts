import {z} from 'zod';
import {phoneSchema} from './user.js';
import {packagingConditions,storageConditions} from '../../domain/repositories/DonationDraftRepository.js';
import {parseDonorDateTime,assertSafetyTimes} from '../../domain/services/donationSchedule.js';
const dateTime=z.string().max(40).superRefine((value,ctx)=>{
 try{parseDonorDateTime(value);}catch{ctx.addIssue({code:'custom',message:'Enter a valid date/time with an explicit UTC offset'});}
});
export const foodSafetySchema=z.strictObject({
 preparedAt:dateTime,
 safeUseBy:dateTime,
 storageCondition:z.enum(storageConditions),
 storageDetails:z.string().trim().max(500).nullable(),
 packagingCondition:z.enum(packagingConditions),
 packagingDetails:z.string().trim().max(500).nullable(),
 handlingConfirmed:z.literal(true,{error:'Confirm the handling declaration'}),
}).superRefine((s,ctx)=>{
 if(!s.preparedAt||!s.safeUseBy)return;
 try{assertSafetyTimes(s.preparedAt,s.safeUseBy);}catch(e){ctx.addIssue({code:'custom',path:['safeUseBy'],message:e instanceof Error?e.message:'Invalid deadline'});}
 if(s.storageCondition==='OTHER'&&!s.storageDetails?.trim())ctx.addIssue({code:'custom',path:['storageDetails'],message:'Describe other storage conditions'});
 if(s.packagingCondition==='OTHER'&&!s.packagingDetails?.trim())ctx.addIssue({code:'custom',path:['packagingDetails'],message:'Describe other packaging'});
});
export const pickupSchema=z.strictObject({
 pickupLocation:z.string().trim().min(2).max(160),
 city:z.string().trim().min(2).max(100),
 address:z.string().trim().min(5).max(500),
 pickupStartAt:dateTime,
 pickupEndAt:dateTime,
 contactPerson:z.string().trim().min(2).max(120),
 contactPhone:phoneSchema,
 instructions:z.string().trim().max(1000).nullable(),
});
export type FoodSafetyRequest=z.infer<typeof foodSafetySchema>;
export type PickupRequest=z.infer<typeof pickupSchema>;
