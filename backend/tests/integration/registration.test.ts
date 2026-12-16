import {describe,it,expect,vi} from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import {createApp} from '../../src/app.js';
import {RegisterUser} from '../../src/application/use-cases/RegisterUser.js';
import type {NewUser,UserRecord,UserRepository} from '../../src/domain/repositories/UserRepository.js';
const base={fullName:'Example Donor',email:'PERSON@EXAMPLE.COM',phone:'+923001234567',password:'SecurePassword1!',confirmPassword:'SecurePassword1!',role:'DONOR',donorKind:'INDIVIDUAL'};
const org={name:'Food Kitchen',contactPerson:'Example Contact',contactPhone:'+923001234567',address:'Street 10 Sector F',city:'Islamabad',registrationNumber:'REG123'};
function setup({duplicate=false,fail=false}={}){
 const created:NewUser[]=[];
 const repo:UserRepository={
  findByEmail:vi.fn(async(email:string):Promise<UserRecord|null>=>duplicate?{id:'old',email,fullName:'Existing',phone:base.phone,role:'DONOR',passwordHash:'hash'}:null),
  createRegistration:vi.fn(async user=>{
   if(fail)throw new Error('Simulated transaction failure');
   created.push(user);
   return{id:'new',email:user.email,fullName:user.fullName,phone:user.phone,role:user.role,passwordHash:user.passwordHash} as UserRecord;
  }),
 };
 return{app:createApp({FRONTEND_URL:'http://localhost:5173'},{registerUser:new RegisterUser(repo)}),created,repo};
}
describe('POST /api/auth/register',()=>{
 it('registers individual donor and hashes password',async()=>{
  const {app,created}=setup();const r=await request(app).post('/api/auth/register').send(base);
  expect(r.status).toBe(201);expect(r.body.data.role).toBe('DONOR');expect(r.body.data.email).toBe('person@example.com');
  expect(r.body.data.passwordHash).toBeUndefined();expect(r.body.data.confirmPassword).toBeUndefined();
  expect(created[0]?.organization).toBeUndefined();
  expect(await bcrypt.compare(base.password,created[0]!.passwordHash)).toBe(true);
 });
 it('registers organization donor',async()=>{
  const {app,created}=setup();const r=await request(app).post('/api/auth/register').send({...base,donorKind:'ORGANIZATION',organization:org});
  expect(r.status).toBe(201);expect(created[0]?.organization).toMatchObject(org);
 });
 it('registers NGO with organization',async()=>{
  const {app,created}=setup();const r=await request(app).post('/api/auth/register').send({...base,role:'NGO',donorKind:undefined,organization:org});
  expect(r.status).toBe(201);expect(created[0]?.role).toBe('NGO');expect(created[0]?.organization?.city).toBe('Islamabad');
 });
 it('registers volunteer profile account',async()=>{
  const {app,created}=setup();const r=await request(app).post('/api/auth/register').send({...base,role:'VOLUNTEER',donorKind:undefined});
  expect(r.status).toBe(201);expect(created[0]?.role).toBe('VOLUNTEER');expect(created[0]?.organization).toBeUndefined();
 });
 it('rejects duplicate email',async()=>{
  const r=await request(setup({duplicate:true}).app).post('/api/auth/register').send(base);
  expect(r.status).toBe(409);expect(r.body.error.message).toMatch(/email/i);
 });
 it.each([
  [{email:'invalid-email'},'invalid email'],
  [{phone:'03001234567'},'invalid phone'],
  [{password:'weak',confirmPassword:'weak'},'weak password'],
  [{confirmPassword:'incorrect'},'password mismatch'],
  [{role:'ADMIN'},'administrator registration'],
  [{role:'SUPERADMIN'},'unknown role'],
  [{fullName:''},'missing required full name'],
  [{role:'NGO',donorKind:undefined},'missing NGO organization'],
  [{donorKind:'ORGANIZATION'},'missing donor organization'],
  [{role:'NGO',donorKind:undefined,organization:{...org,contactPhone:'bad'}},'invalid organization phone'],
 ])('rejects %s (%s)',async(override,_label)=>{
  const {app,repo}=setup();const r=await request(app).post('/api/auth/register').send({...base,...override});
  expect(r.status).toBe(400);expect(repo.createRegistration).not.toHaveBeenCalled();
 });
 it('rejects missing required fields',async()=>{
  const r=await request(setup().app).post('/api/auth/register').send({});
  expect(r.status).toBe(400);
 });
 it('rejects client-supplied admin flag',async()=>{
  const r=await request(setup().app).post('/api/auth/register').send({...base,isAdmin:true});
  expect(r.status).toBe(400);
 });
 it('does not claim successful registration on transaction failure',async()=>{
  const r=await request(setup({fail:true}).app).post('/api/auth/register').send(base);
  expect(r.status).toBe(500);expect(JSON.stringify(r.body)).not.toMatch(/simulated|transaction failure|stack/i);
 });
});