import jwt,{type SignOptions} from 'jsonwebtoken';
import type {RoleName} from '../../domain/enums/role.js';
import type {TokenIssuer,VerifiedToken} from '../../application/interfaces/TokenIssuer.js';
export class JwtTokenIssuer implements TokenIssuer{
 constructor(private secret:string,private expiresIn:SignOptions['expiresIn']){}
 issue(userId:string,role:RoleName,sessionId:string){
  const token=jwt.sign({role},this.secret,{algorithm:'HS256',subject:userId,jwtid:sessionId,expiresIn:this.expiresIn,issuer:'bakhsh-api',audience:'bakhsh-web'});
  const payload=jwt.decode(token);
  if(!payload||typeof payload==='string'||!payload.exp)throw new Error('Failed to sign access token');
  return {accessToken:token,expiresAt:new Date(payload.exp*1000)};
 }
 verify(token:string):VerifiedToken{
  const payload=jwt.verify(token,this.secret,{algorithms:['HS256'],issuer:'bakhsh-api',audience:'bakhsh-web'});
  if(typeof payload==='string'||typeof payload.sub!=='string'||typeof payload.jti!=='string'||!['DONOR','NGO','VOLUNTEER','ADMIN'].includes(String(payload.role)))throw new Error('Invalid token claims');
  return {sub:payload.sub,jti:payload.jti,role:payload.role as RoleName};
 }
}
