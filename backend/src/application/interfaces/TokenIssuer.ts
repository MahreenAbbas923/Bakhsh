import type { RoleName } from '../../domain/enums/role.js';
export interface VerifiedToken { sub:string;jti:string;role:RoleName }
export interface TokenIssuer {
 issue(userId:string,role:RoleName,sessionId:string):{accessToken:string;expiresAt:Date};
 verify(token:string):VerifiedToken;
}
