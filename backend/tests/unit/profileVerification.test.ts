import {describe,it,expect,vi} from 'vitest';
import {ManageProfiles} from '../../src/application/use-cases/ManageProfiles.js';
import {ManageVerification} from '../../src/application/use-cases/ManageVerification.js';
import type {ProfileRepository,CompleteProfile} from '../../src/domain/repositories/ProfileRepository.js';
import type {VerificationRepository,VerificationDetails,VerificationDocumentInfo,StoredDocument} from '../../src/domain/repositories/VerificationRepository.js';
import type {PrivateFileStorage} from '../../src/application/interfaces/PrivateFileStorage.js';
import type {Actor} from '../../src/domain/services/authorization.js';
const donor:Actor={id:'user-1',role:'DONOR',sessionId:'session-1'};
const ngo:Actor={id:'user-2',role:'NGO',sessionId:'session-2'};
const volunteer:Actor={id:'user-3',role:'VOLUNTEER',sessionId:'session-3'};
const admin:Actor={id:'user-4',role:'ADMIN',sessionId:'session-4'};
function profile(role:CompleteProfile['user']['role']='DONOR'):CompleteProfile{
 return {user:{id:'user-1',fullName:'Test User',email:'test@example.com',phone:'+923001234567',address:null,city:null,role},donorType:role==='DONOR'?'INDIVIDUAL':null,organization:null,volunteer:role==='VOLUNTEER'?{availability:false,vehicleType:null}:null};
}
function verification():VerificationDetails{
 return {id:'verification-1',status:'PENDING',userId:'user-1',organizationId:null,subjectOwnerId:'user-1',supportingText:'Identity details',notes:null,reviewerId:null,reviewedAt:null,createdAt:new Date().toISOString(),documents:[],submissions:[],decisions:[]};
}
describe('profile and verification application rules',()=>{
 it('reads own profile and returns permitted fields',async()=>{
  const repo:ProfileRepository={get:vi.fn(async()=>profile()),update:vi.fn(async()=>profile())};
  expect((await new ManageProfiles(repo).get(donor)).user.email).toBe('test@example.com');
 });
 it('does not allow an admin to alter an organization',async()=>{
  const repo:ProfileRepository={get:vi.fn(async()=>profile('ADMIN')),update:vi.fn(async()=>profile('ADMIN'))};
  await expect(new ManageProfiles(repo).update(admin,{organization:{name:'Bad change'}})).rejects.toMatchObject({statusCode:403});
  expect(repo.update).not.toHaveBeenCalled();
 });
 it('does not allow donor to change volunteer information',async()=>{
  const repo:ProfileRepository={get:vi.fn(async()=>profile()),update:vi.fn(async()=>profile())};
  await expect(new ManageProfiles(repo).update(donor,{volunteer:{availability:true}})).rejects.toMatchObject({statusCode:403});
  expect(repo.update).not.toHaveBeenCalled();
 });
 it('uses authenticated identity for updates',async()=>{
  const repo:ProfileRepository={get:vi.fn(async()=>profile()),update:vi.fn(async()=>profile())};
  await new ManageProfiles(repo).update(donor,{fullName:'Updated donor'});
  expect(repo.update).toHaveBeenCalledWith('user-1','DONOR',{fullName:'Updated donor'});
 });
 function fixture(){
  const current=verification();
  const doc:StoredDocument={id:'doc-1',verificationId:current.id,storageName:'some-file.pdf',subjectOwnerId:donor.id,filename:'test.pdf',mimeType:'application/pdf',sizeBytes:8,uploadedAt:new Date().toISOString()};
  const repo:VerificationRepository={
   getMine:vi.fn(async id=>id===donor.id?current:null),
   submit:vi.fn(async()=>current),
   getDetails:vi.fn(async()=>current),
   attachDocument:vi.fn(async():Promise<VerificationDocumentInfo|null>=>({...doc})),
   findDocument:vi.fn(async()=>doc),
  };
  const files:PrivateFileStorage={save:vi.fn(async()=>({filename:'test.pdf',storageName:'some-file.pdf',mimeType:'application/pdf',sizeBytes:8})),read:vi.fn(async()=>Buffer.from('private')),remove:vi.fn(async()=>{})};
  return {service:new ManageVerification(repo,files),repo,files,current};
 }
 it('submits for donor and blocks administrator submission',async()=>{
  const f=fixture();expect((await f.service.submit(donor,'Supporting identification')).status).toBe('PENDING');
  await expect(f.service.submit(admin,'Supporting identification')).rejects.toMatchObject({statusCode:403});
  expect(f.repo.submit).toHaveBeenCalledTimes(1);
 });
 it('rejects upload without file, missing submission, and wrong role',async()=>{
  const f=fixture();
  await expect(f.service.upload(donor,undefined)).rejects.toMatchObject({statusCode:400});
  await expect(f.service.upload(volunteer,{originalname:'a.pdf',mimetype:'application/pdf',buffer:Buffer.from('xxx'),size:3})).rejects.toMatchObject({statusCode:409});
  await expect(f.service.upload(admin,{originalname:'a.pdf',mimetype:'application/pdf',buffer:Buffer.from('xxx'),size:3})).rejects.toMatchObject({statusCode:403});
  expect(f.files.save).not.toHaveBeenCalled();
 });
 it('removes an uploaded file if database attachment fails',async()=>{
  const f=fixture();vi.mocked(f.repo.attachDocument).mockResolvedValueOnce(null);
  await expect(f.service.upload(donor,{originalname:'a.pdf',mimetype:'application/pdf',buffer:Buffer.from('testdata'),size:8})).rejects.toMatchObject({statusCode:409});
  expect(f.files.remove).toHaveBeenCalledWith('some-file.pdf');
 });
 it('rejects other users from document download',async()=>{
  const f=fixture();
  await expect(f.service.download(ngo,'verification-1','doc-1')).rejects.toMatchObject({statusCode:403});
  expect(f.files.read).not.toHaveBeenCalled();
 });
 it('allows owner and administrator to download a private document',async()=>{
  const f=fixture();
  expect((await f.service.download(donor,'verification-1','doc-1')).data.toString()).toBe('private');
  expect((await f.service.download(admin,'verification-1','doc-1')).data.toString()).toBe('private');
 });
});
