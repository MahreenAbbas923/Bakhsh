import type {PublicationSnapshot,PublicationCheck} from '../services/donationPublication.js';
export interface DonationPublicationRepository {
 getOwnedSnapshot(donorId:string,id:string):Promise<PublicationSnapshot|null>;
 /** Performs locking, authoritative validation and status+event update atomically. */
 publishOwned(donorId:string,id:string,now:Date):Promise<PublicationCheck|null>;
 /** Future matching repository integration: not exposed as a public matching endpoint. */
 isMatchingEligible(donationId:string,now:Date):Promise<boolean>;
}
