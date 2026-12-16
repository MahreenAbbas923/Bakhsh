import { describe,it,expect } from 'vitest';
import {validateCommon,validateOrganization,type RegistrationInput} from './registrationTypes';
const valid:RegistrationInput={fullName:'Example User',email:'person@example.com',phone:'+923001234567',password:'SecurePassword1!',confirmPassword:'SecurePassword1!',role:'DONOR',donorKind:'INDIVIDUAL'};
describe('registration validation',()=>{
 it('accepts complete input',()=>expect(validateCommon(valid)).toEqual({}));
 it('rejects invalid email',()=>expect(validateCommon({...valid,email:'not-email'}).email).toBeDefined());
 it('rejects invalid phone',()=>expect(validateCommon({...valid,phone:'03001234567'}).phone).toBeDefined());
 it('rejects weak password',()=>expect(validateCommon({...valid,password:'123'}).password).toBeDefined());
 it('rejects mismatched passwords',()=>expect(validateCommon({...valid,confirmPassword:'different'}).confirmPassword).toBeDefined());
 it('rejects forged admin',()=>expect(validateCommon({...valid,role:'ADMIN' as RegistrationInput['role']}).role).toBeDefined());
 it('validates organization details',()=>expect(validateOrganization({name:'',contactPerson:'',contactPhone:'',address:'',city:''}).name).toBeDefined());
});
