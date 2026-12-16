import {z} from 'zod';
export const donationListQuery=z.strictObject({
 status:z.enum(['ALL','DRAFT','PENDING_REVIEW','AVAILABLE','ALLOCATED','COMPLETED','CANCELLED','REJECTED','EXPIRED']).default('ALL'),
 search:z.string().trim().max(160).default(''),
 limit:z.coerce.number().int().min(1).max(50).default(20),
 offset:z.coerce.number().int().min(0).max(100000).default(0),
});
export const cancellationSchema=z.strictObject({reason:z.string().trim().min(5,'Provide a cancellation reason').max(500)});
