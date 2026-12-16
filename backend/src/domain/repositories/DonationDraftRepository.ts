export const foodCategories=['COOKED_MEALS','BAKERY','FRUITS','VEGETABLES','DAIRY','PACKAGED_FOOD','OTHER'] as const;
export const foodUnits=['KILOGRAMS','GRAMS','LITRES','MILLILITRES','PIECES','PACKS','PORTIONS'] as const;
export const dietaryTypes=['VEGETARIAN','NON_VEGETARIAN'] as const;
export type FoodCategory=(typeof foodCategories)[number];
export type FoodUnit=(typeof foodUnits)[number];
export type DietaryType=(typeof dietaryTypes)[number];
export const allergenDisclosures=['DECLARED','NONE_KNOWN','UNKNOWN'] as const;
export type AllergenDisclosure=(typeof allergenDisclosures)[number];
export interface FoodDetails {
 foodName:string;
 foodCategory:FoodCategory;
 description:string|null;
 quantity:number;
 unit:FoodUnit;
 dietaryType:DietaryType;
 dietaryDetails:string|null;
 allergens:string[];
 allergenDisclosure:AllergenDisclosure|null;
}
export interface DonationImageMetadata {id:string;filename:string;mimeType:string;sizeBytes:number}
export const storageConditions=['REFRIGERATED','FROZEN','ROOM_TEMPERATURE','OTHER'] as const;
export const packagingConditions=['SEALED','PROPERLY_PACKED','OPEN_CONTAINER','OTHER'] as const;
export type StorageCondition=(typeof storageConditions)[number];
export type PackagingCondition=(typeof packagingConditions)[number];
export interface FoodSafetyDetails {
 preparedAt:string;safeUseBy:string;
 storageCondition:StorageCondition;storageDetails:string|null;
 packagingCondition:PackagingCondition;packagingDetails:string|null;
 handlingDeclaredAt:string;
}
export interface FoodSafetyInput extends Omit<FoodSafetyDetails,'handlingDeclaredAt'>{handlingConfirmed:true}
export interface PickupDetails {
 pickupLocation:string;city:string;address:string;
 pickupStartAt:string;pickupEndAt:string;
 contactPerson:string;contactPhone:string;instructions:string|null;
}
export interface DonationDraft extends FoodDetails {
 id:string;status:'DRAFT';createdAt:string;updatedAt:string;
 image:DonationImageMetadata|null;
 foodSafety:FoodSafetyDetails|null;
 pickup:PickupDetails|null;
}
export interface StoredDonationImage {storageName:string;filename:string;mimeType:string;sizeBytes:number}
export interface DonationDraftRepository {
 create(donorId:string,details:FoodDetails):Promise<DonationDraft>;
 getOwned(donorId:string,id:string):Promise<DonationDraft|null>;
 updateSafety(donorId:string,id:string,safety:FoodSafetyInput):Promise<DonationDraft|null>;
 updatePickup(donorId:string,id:string,pickup:PickupDetails):Promise<DonationDraft|null>;
 updateOwned(donorId:string,id:string,details:FoodDetails):Promise<DonationDraft|null>;
 setImage(donorId:string,id:string,image:{storageName:string;filename:string;mimeType:string;sizeBytes:number}):Promise<{draft:DonationDraft;oldStorageName:string|null}|null>;
 getOwnedImage(donorId:string,id:string):Promise<StoredDonationImage|null>;
}
