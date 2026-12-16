import {describe,it,expect} from 'vitest';
import {registerUserSchema} from '../../src/application/dto/user.js';
const base={fullName:'Jane Example',email:'Jane@Example.com',phone:'+923001234567',password:'SecurePassword1!',confirmPassword:'SecurePassword1!',role:'DONOR',donorKind:'INDIVIDUAL'};
describe('registration DTO',()=>{
 it('normalizes email consistently',()=>{const data=registerUserSchema.parse(base);expect(data.email).toBe('jane@example.com');});
 it('rejects forged admin account',()=>expect(registerUserSchema.safeParse({...base,role:'ADMIN'}).success).toBe(false));
 it('requires org for NGO',()=>expect(registerUserSchema.safeParse({...base,role:'NGO',donorKind:undefined}).success).toBe(false));
 it('rejects org for individual donor',()=>expect(registerUserSchema.safeParse({...base,organization:{name:'Example',contactPerson:'Example',contactPhone:base.phone,city:'Islamabad',address:'Example Road'}}).success).toBe(false));
 it('rejects extra privilege fields',()=>expect(registerUserSchema.safeParse({...base,isAdmin:true}).success).toBe(false));
});