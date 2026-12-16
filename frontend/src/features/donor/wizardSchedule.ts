import type {FoodSafetyDetails,FoodSafetyInput,PickupDetails} from '../../services/api/donationDrafts';
export type SafetyFields={
 preparedDate:string;preparedTime:string;safeUseLocal:string;
 storageCondition:FoodSafetyInput['storageCondition'];storageDetails:string;
 packagingCondition:FoodSafetyInput['packagingCondition'];packagingDetails:string;
 handlingConfirmed:boolean;
};
export type PickupFields={
 pickupLocation:string;city:string;address:string;
 pickupStartLocal:string;pickupEndLocal:string;
 contactPerson:string;contactPhone:string;instructions:string;
};
export const emptySafety:SafetyFields={preparedDate:'',preparedTime:'',safeUseLocal:'',storageCondition:'REFRIGERATED',storageDetails:'',packagingCondition:'SEALED',packagingDetails:'',handlingConfirmed:false};
export const emptyPickup:PickupFields={pickupLocation:'',city:'',address:'',pickupStartLocal:'',pickupEndLocal:'',contactPerson:'',contactPhone:'',instructions:''};
/** Explicit offset is included in the payload; don't strip/guess donor timezone on the server. */
export function localToOffset(local:string):string{
 const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
 if(!match)throw new Error('Enter a valid date and time.');
 const [,y,m,d,h,min]=match;
 const date=new Date(Number(y),Number(m)-1,Number(d),Number(h),Number(min));
 if(date.getFullYear()!==Number(y)||date.getMonth()+1!==Number(m)||date.getDate()!==Number(d)||date.getHours()!==Number(h)||date.getMinutes()!==Number(min))throw new Error('Invalid local date or time.');
 const offset=-date.getTimezoneOffset();
 const sign=offset<0?'-':'+',abs=Math.abs(offset);
 return `${local}:00${sign}${String(Math.floor(abs/60)).padStart(2,'0')}:${String(abs%60).padStart(2,'0')}`;
}
export const savedSafetyToFields=(saved:FoodSafetyDetails):SafetyFields=>({
 preparedDate:saved.preparedAt.slice(0,10),preparedTime:saved.preparedAt.slice(11,16),
 safeUseLocal:saved.safeUseBy.slice(0,16),storageCondition:saved.storageCondition,
 storageDetails:saved.storageDetails??'',packagingCondition:saved.packagingCondition,
 packagingDetails:saved.packagingDetails??'',handlingConfirmed:true,
});
export const savedPickupToFields=(saved:PickupDetails):PickupFields=>({
 pickupLocation:saved.pickupLocation,city:saved.city,address:saved.address,
 pickupStartLocal:saved.pickupStartAt.slice(0,16),pickupEndLocal:saved.pickupEndAt.slice(0,16),
 contactPerson:saved.contactPerson,contactPhone:saved.contactPhone,instructions:saved.instructions??'',
});
export function safetyPayload(s:SafetyFields):FoodSafetyInput{
 if(!s.preparedDate||!s.preparedTime||!s.safeUseLocal)throw new Error('Preparation date/time and safe-use deadline are required.');
 const preparedAt=localToOffset(`${s.preparedDate}T${s.preparedTime}`);
 const safeUseBy=localToOffset(s.safeUseLocal);
 if(new Date(safeUseBy).getTime()<=new Date(preparedAt).getTime())throw new Error('Safe-use deadline must be later than preparation.');
 if(!s.handlingConfirmed)throw new Error('Confirm the donor handling declaration.');
 if(s.storageCondition==='OTHER'&&!s.storageDetails.trim())throw new Error('Describe the storage conditions.');
 if(s.packagingCondition==='OTHER'&&!s.packagingDetails.trim())throw new Error('Describe the packaging condition.');
 return {preparedAt,safeUseBy,storageCondition:s.storageCondition,storageDetails:s.storageDetails.trim()||null,packagingCondition:s.packagingCondition,packagingDetails:s.packagingDetails.trim()||null,handlingConfirmed:true};
}
export function pickupPayload(p:PickupFields,s:FoodSafetyDetails):PickupDetails{
 if(!p.pickupLocation.trim()||!p.city.trim()||!p.address.trim())throw new Error('Pickup location, city and address/landmark are required.');
 if(!p.contactPerson.trim()||!/^\+[1-9]\d{7,14}$/.test(p.contactPhone))throw new Error('Contact person and a valid international phone are required.');
 const pickupStartAt=localToOffset(p.pickupStartLocal),pickupEndAt=localToOffset(p.pickupEndLocal);
 const start=new Date(pickupStartAt).getTime(),end=new Date(pickupEndAt).getTime();
 if(end<=start)throw new Error('Pickup end must be after the start.');
 if(end<=Date.now())throw new Error('The pickup window has already expired.');
 if(start<new Date(s.preparedAt).getTime())throw new Error('Pickup cannot start before preparation.');
 if(end>new Date(s.safeUseBy).getTime())throw new Error('Pickup must finish by the safe-use deadline.');
 return {pickupLocation:p.pickupLocation.trim(),city:p.city.trim(),address:p.address.trim(),pickupStartAt,pickupEndAt,contactPerson:p.contactPerson.trim(),contactPhone:p.contactPhone,instructions:p.instructions.trim()||null};
}
