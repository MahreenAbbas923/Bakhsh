import {afterEach,describe,expect,it} from 'vitest';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalVerificationStorage,detectDocumentType} from '../../src/infrastructure/files/LocalVerificationStorage.js';
const pdf=Buffer.from('%PDF-1.4\ncontent\n%%EOF');
const png=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
describe('private verification storage',()=>{
 const folders:string[]=[];
 afterEach(async()=>{for(const folder of folders.splice(0))await rm(folder,{recursive:true,force:true});});
 it('accepts PDF and PNG signatures',()=>{expect(detectDocumentType(pdf)?.mimeType).toBe('application/pdf');expect(detectDocumentType(png)?.mimeType).toBe('image/png');});
 it('rejects a fake PDF by file extension alone',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'bakhsh-'));folders.push(dir);
  const storage=new LocalVerificationStorage(dir);
  await expect(storage.save({originalname:'fake.pdf',buffer:Buffer.from('not a pdf'),mimetype:'application/pdf',size:9})).rejects.toMatchObject({statusCode:400});
 });
 it('rejects MIME mismatch and oversize files',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'bakhsh-'));folders.push(dir);
  const storage=new LocalVerificationStorage(dir);
  await expect(storage.save({originalname:'image.jpg',buffer:pdf,mimetype:'image/jpeg',size:pdf.length})).rejects.toMatchObject({statusCode:400});
  await expect(storage.save({originalname:'a.pdf',buffer:pdf,mimetype:'application/pdf',size:5*1024*1024+1})).rejects.toMatchObject({statusCode:400});
 });
 it('uses random safe storage names, reads and deletes privately',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'bakhsh-'));folders.push(dir);
  const storage=new LocalVerificationStorage(dir);
  const uploaded=await storage.save({originalname:'../../private.pdf',buffer:pdf,mimetype:'application/pdf',size:pdf.length});
  expect(uploaded.storageName).toMatch(/^[a-f0-9-]{36}\.pdf$/);
  expect(uploaded.filename).toBe('private.pdf');
  expect((await storage.read(uploaded.storageName)).equals(pdf)).toBe(true);
  await storage.remove(uploaded.storageName);
  await expect(storage.read(uploaded.storageName)).rejects.toThrow();
 });
 it('rejects path traversal when reading',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'bakhsh-'));folders.push(dir);
  await expect(new LocalVerificationStorage(dir).read('../../backend/.env')).rejects.toMatchObject({statusCode:400});
 });
});
