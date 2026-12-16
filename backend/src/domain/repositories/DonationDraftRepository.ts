export const foodCategories=['COOKED_MEALS','BAKERY','FRUITS','VEGETABLES','DAIRY','PACKAGED_FOOD','OTHER'] as const;
export const foodUnits=['KILOGRAMS','GRAMS','LITRES','MILLILITRES','PIECES','PACKS','PORTIONS'] as const;
export const dietaryTypes=['VEGETARIAN','NON_VEGETARIAN'] as const;
export type FoodCategory=(typeof foodCategories)[number];
export type FoodUnit=(typeof foodUnits)[number];
export type DietaryType=(typeof dietaryTypes)[number];
export interface FoodDetails {
 foodName:string;
 foodCategory:FoodCategory;
 description:string|null;
 quantity:number;
 unit:FoodUnit;
 dietaryType:DietaryType;
 dietaryDetails:string|null;
 allergens:string[];
}
export interface DonationImageMetadata {id:string;filename:string;mimeType:string;sizeBytes:number}
export interface DonationDraft extends FoodDetails {
 id:string;status:'DRAFT';createdAt:string;updatedAt:string;
 image:DonationImageMetadata|null;
}
export interface StoredDonationImage {storageName:string;filename:string;mimeType:string;sizeBytes:number}
export interface DonationDraftRepository {
 create(donorId:string,details:FoodDetails):Promise<DonationDraft>;
 getOwned(donorId:string,id:string):Promise<DonationDraft|null>;
 updateOwned(donorId:string,id:string,details:FoodDetails):Promise<DonationDraft|null>;
 setImage(donorId:string,id:string,image:{storageName:string;filename:string;mimeType:string;sizeBytes:number}):Promise<{draft:DonationDraft;oldStorageName:string|null}|null>;
 getOwnedImage(donorId:string,id:string):Promise<StoredDonationImage|null>;
}
