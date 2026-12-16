import type { RoleName } from '../enums/role.js';
import { DomainError } from '../errors/DomainError.js';
export interface Actor { id:string;role:RoleName;sessionId:string }
export function assertRole(actor:Actor|undefined,allowed:readonly RoleName[]):void {
 if(!actor)throw new DomainError('Authentication required',401);
 if(!allowed.includes(actor.role))throw new DomainError('Insufficient permission',403);
}
export function assertOwnership(actor:Actor|undefined,ownerId:string):void {
 if(!actor)throw new DomainError('Authentication required',401);
 if(actor.id!==ownerId)throw new DomainError('Resource is not accessible',403);
}
export function assertVerificationDecision(actor:Actor|undefined,subjectOwnerId:string):void {
 assertRole(actor,['ADMIN']);
 if(actor!.id===subjectOwnerId)throw new DomainError('You cannot review your own verification',403);
}
