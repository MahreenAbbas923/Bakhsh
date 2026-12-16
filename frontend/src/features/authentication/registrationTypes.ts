export type PublicRole='DONOR'|'NGO'|'VOLUNTEER';
export type DonorKind='INDIVIDUAL'|'ORGANIZATION';
export interface OrganizationInput {name:string;contactPerson:string;contactPhone:string;address:string;city:string;registrationNumber?:string}
export interface RegistrationInput {fullName:string;email:string;phone:string;password:string;confirmPassword:string;role:PublicRole;donorKind?:DonorKind;organization?:OrganizationInput}
export const phonePattern=/^\+[1-9]\d{7,14}$/;
export function validateCommon(input:RegistrationInput):Record<string,string>{
 const errors:Record<string,string>={};
 if(input.fullName.trim().length<2)errors.fullName='Enter your full name (at least 2 characters).';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))errors.email='Enter a valid email address.';
 if(!phonePattern.test(input.phone))errors.phone='Use international format, e.g. +923001234567.';
 if(input.password.length<12||input.password.length>128||!/[a-z]/.test(input.password)||!/[A-Z]/.test(input.password)||!/[0-9]/.test(input.password)||!/[^a-zA-Z0-9]/.test(input.password))errors.password='Use 12+ characters with uppercase, lowercase, number and symbol.';
 if(input.password!==input.confirmPassword)errors.confirmPassword='Passwords do not match.';
 if(!['DONOR','NGO','VOLUNTEER'].includes(input.role))errors.role='Choose an account type.';
 if(input.role==='DONOR'&&!input.donorKind)errors.donorKind='Choose individual or organization.';
 return errors;
}
export function validateOrganization(input:OrganizationInput):Record<string,string>{
 const errors:Record<string,string>={};
 if(input.name.trim().length<2)errors.name='Organization name is required.';
 if(input.contactPerson.trim().length<2)errors.contactPerson='Contact person is required.';
 if(!phonePattern.test(input.contactPhone))errors.contactPhone='Use international phone format.';
 if(input.address.trim().length<5)errors.address='Enter a complete address.';
 if(input.city.trim().length<2)errors.city='Enter a city.';
 return errors;
}