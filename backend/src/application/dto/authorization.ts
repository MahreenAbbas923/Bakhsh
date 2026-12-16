import {z} from 'zod';
import {phoneSchema} from './user.js';
export const uuidParam=z.object({id:z.uuid()});
export const donorUpdateSchema=z.strictObject({
 fullName:z.string().trim().min(2).max(120).optional(),
 phone:phoneSchema.optional(),
}).refine(x=>Object.keys(x).length>0,'At least one permitted field is required');
export const organizationUpdateSchema=z.strictObject({
 name:z.string().trim().min(2).max(160).optional(),
 contactPhone:phoneSchema.optional(),
 address:z.string().trim().min(5).max(500).optional(),
 city:z.string().trim().min(2).max(100).optional(),
}).refine(x=>Object.keys(x).length>0,'At least one permitted field is required');
export const volunteerUpdateSchema=z.strictObject({availability:z.boolean()});
export const verificationDecisionSchema=z.strictObject({
 decision:z.enum(['APPROVED','REJECTED','NEEDS_INFO']),
 notes:z.string().trim().min(3).max(1000),
});
