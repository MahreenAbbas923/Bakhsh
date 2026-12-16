import {describe,expect,it,vi} from 'vitest';
import {foodDetailsSchema} from '../../src/application/dto/donationDraft.js';
import {ManageDonationDraft} from '../../src/application/use-cases/ManageDonationDraft.js';
import type {DonationDraftRepository} from '../../src/domain/repositories/DonationDraftRepository.js';
import type {PrivateFileStorage} from '../../src/application/interfaces/PrivateFileStorage.js';
const good={foodName:'Rice meals',foodCategory:'COOKED_MEALS',description:null,quantity:1.5,unit:'PORTIONS',dietaryType:'VEGETARIAN',dietaryDetails:null,allergens:['Wheat']};
describe('food-details request validation',()=>{
 it('accepts valid input',()=>expect(foodDetailsSchema.safeParse(good).success).toBe(true));
 it('rejects missing food name, category, zero, negative, missing unit',()=>{
  for(const change of [{foodName:''},{foodCategory:'BAD'},{quantity:0},{quantity:-1},{unit:undefined}]){
   expect(foodDetailsSchema.safeParse({...good,...change}).success).toBe(false);
  }
 });
 it('rejects duplicate allergens, extra fields and excessive precision',()=>{
  for(const change of [{allergens:['milk','Milk']},{role:'ADMIN'},{quantity:0.0001}]){
   expect(foodDetailsSchema.safeParse({...good,...change}).success).toBe(false);
  }
 });
 it('never accesses storage when identity is not authorized',async()=>{
  const repository={getOwned:vi.fn(async()=>null)} as unknown as DonationDraftRepository;
  const files={save:vi.fn()} as unknown as PrivateFileStorage;
  const service=new ManageDonationDraft(repository,files);
  await expect(service.uploadImage({id:'u',role:'NGO',sessionId:'s'},'d',undefined)).rejects.toMatchObject({statusCode:403});
  await expect(service.uploadImage({id:'u',role:'DONOR',sessionId:'s'},'d',{originalname:'a.png',mimetype:'image/png',size:8,buffer:Buffer.alloc(8)})).rejects.toMatchObject({statusCode:404});
  expect(files.save).not.toHaveBeenCalled();
 });
});
