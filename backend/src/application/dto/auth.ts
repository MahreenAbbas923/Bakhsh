import { z } from 'zod';
import { passwordSchema } from './user.js';
export const loginSchema=z.strictObject({
 email:z.email().trim().toLowerCase().max(254),
 password:z.string().min(1),
});
export type LoginInput=z.infer<typeof loginSchema>;
export const forgotPasswordSchema=z.strictObject({email:z.email().trim().toLowerCase().max(254)});
export type ForgotPasswordInput=z.infer<typeof forgotPasswordSchema>;
export const resetPasswordSchema=z.strictObject({
 token:z.string().regex(/^[a-f0-9]{64}$/i,'Invalid reset token'),
 password:passwordSchema,
 confirmPassword:z.string(),
}).refine(v=>v.password===v.confirmPassword,{path:['confirmPassword'],message:'Passwords do not match'});
export type ResetPasswordInput=z.infer<typeof resetPasswordSchema>;
