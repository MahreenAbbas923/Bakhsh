import {apiDownload,apiGet,apiPatch,apiPost,apiUpload} from './client';
export const FOOD_CATEGORIES=['COOKED_MEALS','BAKERY','FRUITS','VEGETABLES','DAIRY','PACKAGED_FOOD','OTHER'] as const;
export const FOOD_UNITS=['KILOGRAMS','GRAMS','LITRES','MILLILITRES','PIECES','PACKS','PORTIONS'] as const;
export const DIETARY_TYPES=['VEGETARIAN','NON_VEGETARIAN'] as const;
export type FoodCategory=(typeof FOOD_CATEGORIES)[number];
export type FoodUnit=(typeof FOOD_UNITS)[number];
export type DietaryType=(typeof DIETARY_TYPES)[number];
export interface FoodDetailsInput{
 foodName:string;foodCategory:FoodCategory;description:string|null;quantity:number;unit:FoodUnit;
 dietaryType:DietaryType;dietaryDetails:string|null;allergens:string[];
}
export interface DonationDraft extends FoodDetailsInput{
 id:string;status:'DRAFT';createdAt:string;updatedAt:string;
 image:{id:string;filename:string;mimeType:string;sizeBytes:number}|null;
}
export const createDonationDraft=(data:FoodDetailsInput)=>apiPost<{data:DonationDraft}>('/donations/drafts',data);
export const updateDonationFoodDetails=(id:string,data:FoodDetailsInput)=>apiPatch<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}/food-details`,data);
export const getDonationDraft=(id:string)=>apiGet<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}`);
export const uploadDonationImage=(id:string,file:File)=>{
 const body=new FormData();body.append('image',file);
 return apiUpload<{data:DonationDraft}>(`/donations/${encodeURIComponent(id)}/image`,body);
};
export const getDonationImage=(id:string)=>apiDownload(`/donations/${encodeURIComponent(id)}/image`);
