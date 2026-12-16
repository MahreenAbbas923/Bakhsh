import {z} from 'zod';
import {phoneSchema} from './user.js';
const address=z.string().trim().min(5).max(500).nullable();
const city=z.string().trim().min(2).max(100).nullable();
export const profileUpdateSchema=z.strictObject({
 fullName:z.string().trim().min(2).max(120).optional(),
 phone:phoneSchema.optional(),
 address:address.optional(),
 city:city.optional(),
 organization:z.strictObject({
  name:z.string().trim().min(2).max(160).optional(),
  contactPerson:z.string().trim().min(2).max(120).optional(),
  contactPhone:phoneSchema.optional(),
  address:z.string().trim().min(5).max(500).optional(),
  city:z.string().trim().min(2).max(100).optional(),
  registrationNumber:z.string().trim().max(100).nullable().optional(),
 }).refine(o=>Object.keys(o).length>0,'Organization changes required').optional(),
 volunteer:z.strictObject({
  availability:z.boolean().optional(),
  vehicleType:z.string().trim().min(2).max(50).nullable().optional(),
 }).refine(o=>Object.keys(o).length>0,'Volunteer changes required').optional(),
}).refine(o=>Object.keys(o).length>0,'At least one field is required');
export type ProfileUpdate=z.infer<typeof profileUpdateSchema>;
