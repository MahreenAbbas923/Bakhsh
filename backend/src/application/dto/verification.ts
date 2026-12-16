import {z} from 'zod';
export const submitVerificationSchema=z.strictObject({supportingText:z.string().trim().min(10).max(2000)});
export type VerificationSubmission=z.infer<typeof submitVerificationSchema>;
