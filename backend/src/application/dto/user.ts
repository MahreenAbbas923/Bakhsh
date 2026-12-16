import { z } from 'zod';
export const registerUserSchema = z.object({fullName:z.string().trim().min(2).max(120),email:z.email().toLowerCase(),password:z.string().min(12).max(128),role:z.enum(['DONOR','NGO','VOLUNTEER'])});
export type RegisterUserInput = z.infer<typeof registerUserSchema>;