import { z } from 'zod';
/** E.164-style international phone: + and 8–15 digits, first digit nonzero. */
export const phoneSchema=z.string().regex(/^\+[1-9]\d{7,14}$/,'Use international phone format, e.g. +923001234567');
export const passwordSchema=z.string().min(12).max(128)
 .regex(/[a-z]/,'Include lowercase letter').regex(/[A-Z]/,'Include uppercase letter')
 .regex(/[0-9]/,'Include number').regex(/[^a-zA-Z0-9]/,'Include special character');
const organizationSchema=z.strictObject({
 name:z.string().trim().min(2).max(160),
 contactPerson:z.string().trim().min(2).max(120),
 contactPhone:phoneSchema,
 address:z.string().trim().min(5).max(500),
 city:z.string().trim().min(2).max(100),
 registrationNumber:z.string().trim().max(100).optional(),
});
export const registerUserSchema=z.strictObject({
 fullName:z.string().trim().min(2).max(120),
 email:z.email().trim().toLowerCase().max(254),
 phone:phoneSchema,password:passwordSchema,confirmPassword:z.string(),
 role:z.enum(['DONOR','NGO','VOLUNTEER']),
 donorKind:z.enum(['INDIVIDUAL','ORGANIZATION']).optional(),
 organization:organizationSchema.optional(),
}).superRefine((data,ctx)=>{
 if(data.password!==data.confirmPassword)ctx.addIssue({code:'custom',path:['confirmPassword'],message:'Passwords do not match'});
 if(data.role==='NGO'&&!data.organization)ctx.addIssue({code:'custom',path:['organization'],message:'NGO organization details are required'});
 if(data.role==='DONOR'&&!data.donorKind)ctx.addIssue({code:'custom',path:['donorKind'],message:'Choose a donor type'});
 if(data.role==='DONOR'&&data.donorKind==='ORGANIZATION'&&!data.organization)ctx.addIssue({code:'custom',path:['organization'],message:'Organization details required'});
 if(data.role==='DONOR'&&data.donorKind==='INDIVIDUAL'&&data.organization)ctx.addIssue({code:'custom',path:['organization'],message:'Individual donors must not submit organization details'});
 if(data.role==='VOLUNTEER'&&(data.donorKind||data.organization))ctx.addIssue({code:'custom',path:['organization'],message:'Volunteer registration cannot include organization details'});
 if(data.role==='NGO'&&data.donorKind)ctx.addIssue({code:'custom',path:['donorKind'],message:'Donor type only applies to donor'});
});
export type RegisterUserInput=z.infer<typeof registerUserSchema>;