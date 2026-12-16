import {DomainError} from '../errors/DomainError.js';
import type {FoodSafetyDetails,PickupDetails} from '../repositories/DonationDraftRepository.js';

const ISO_WITH_OFFSET=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/;

/** Require explicit UTC offset; reject calendar overflow and non-existent wall-clock input.
 * Offset is saved separately so a different browser timezone does not shift displayed donor time.
 */
export function parseDonorDateTime(value:string):{instant:Date;offsetMinutes:number}{
 const match=ISO_WITH_OFFSET.exec(value);
 if(!match)throw new DomainError('Date/time must include a valid explicit UTC offset',400);
 const [,year,month,day,hour,minute,second='00',millis='0',zone]=match;
 const offsetMinutes=zone==='Z'?0:(zone![0]==='-'?-1:1)*(Number(zone!.slice(1,3))*60+Number(zone!.slice(4,6)));
 const offsetHours=zone==='Z'?0:Number(zone!.slice(1,3));
 const offsetRemainder=zone==='Z'?0:Number(zone!.slice(4,6));
 if(offsetHours>14||offsetRemainder>59||(offsetHours===14&&offsetRemainder!==0))throw new DomainError('Invalid UTC offset',400);
 const timestamp=Date.parse(value);
 if(!Number.isFinite(timestamp))throw new DomainError('Invalid calendar date or time',400);
 const wall=new Date(timestamp+offsetMinutes*60000).toISOString();
 if(wall.slice(0,19)!==`${year}-${month}-${day}T${hour}:${minute}:${second}`||
  Number(wall.slice(20,23))!==Number(millis.padEnd(3,'0')))
  throw new DomainError('Invalid calendar date or time',400);
 return {instant:new Date(timestamp),offsetMinutes};
}
export function formatDonorDateTime(date:Date,offsetMinutes:number|null):string{
 const offset=offsetMinutes??0;
 const localIso=new Date(date.getTime()+offset*60000).toISOString();
 const wall=localIso.slice(20,23)==='000'?localIso.slice(0,19):localIso.slice(0,23);
 const sign=offset<0?'-':'+',n=Math.abs(offset);
 return `${wall}${sign}${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
}
export function assertSafetyTimes(prepared:string,safeUse:string):void{
 const a=parseDonorDateTime(prepared).instant,b=parseDonorDateTime(safeUse).instant;
 if(b.getTime()<=a.getTime())throw new DomainError('Safe-use deadline must be later than preparation time',400);
}
export function assertPickupTimes(pickup:PickupDetails,safety:FoodSafetyDetails,now:Date):void{
 const start=parseDonorDateTime(pickup.pickupStartAt).instant;
 const end=parseDonorDateTime(pickup.pickupEndAt).instant;
 const preparation=parseDonorDateTime(safety.preparedAt).instant;
 const deadline=parseDonorDateTime(safety.safeUseBy).instant;
 if(end.getTime()<=start.getTime())throw new DomainError('Pickup end must be later than pickup start',400);
 if(end.getTime()<=now.getTime())throw new DomainError('Pickup window is already expired',400);
 if(start.getTime()<preparation.getTime())throw new DomainError('Pickup cannot start before food preparation',400);
 if(end.getTime()>deadline.getTime())throw new DomainError('Pickup must finish by the safe-use deadline',400);
 if(deadline.getTime()<=now.getTime())throw new DomainError('Safe-use deadline is in the past',400);
}
