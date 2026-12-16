import {z} from 'zod';
import {foodCategories,foodUnits,dietaryTypes} from '../../domain/repositories/DonationDraftRepository.js';
export const foodDetailsSchema=z.strictObject({
 foodName:z.string().trim().min(2,'Food name is required').max(160),
 foodCategory:z.enum(foodCategories),
 description:z.string().trim().max(2000).nullable(),
 quantity:z.number().finite().positive().max(999999999.999).refine(n=>Math.round(n*1000)===n*1000,'Up to three decimal places'),
 unit:z.enum(foodUnits),
 dietaryType:z.enum(dietaryTypes),
 dietaryDetails:z.string().trim().max(1000).nullable(),
 allergens:z.array(z.string().trim().min(1).max(80)).max(20).refine(a=>new Set(a.map(s=>s.toLowerCase())).size===a.length,'Duplicate allergens are not allowed'),
});
export const donationIdSchema=z.object({id:z.uuid()});
export type FoodDetailsInput=z.infer<typeof foodDetailsSchema>;
