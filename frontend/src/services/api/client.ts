const API_BASE_URL=import.meta.env.VITE_API_BASE_URL??'http://localhost:5000/api';
export interface ApiErrorDetails {path:string;message:string}
export class ApiError extends Error {constructor(public readonly status:number,message:string,public readonly details:ApiErrorDetails[]=[]){super(message);this.name='ApiError';}}
let accessToken:string|null=null;
let unauthorizedCallback:(()=>void)|null=null;
export function configureAuthorization(token:string|null){accessToken=token;}
export function onUnauthorized(callback:(()=>void)|null){unauthorizedCallback=callback;}
async function request<T>(path:string,method:'GET'|'POST',payload?:unknown):Promise<T>{
 const headers:Record<string,string>={Accept:'application/json'};
 if(method==='POST')headers['Content-Type']='application/json';
 const sentToken=accessToken;
 if(sentToken)headers.Authorization=`Bearer ${sentToken}`;
 const response=await fetch(`${API_BASE_URL}${path}`,{method,headers,...(payload===undefined?{}:{body:JSON.stringify(payload)})});
 if(response.status===204)return undefined as T;
 const body=await response.json().catch(()=>null) as {error?:{message?:string;details?:ApiErrorDetails[]}}|null;
 if(!response.ok){
  // Never clear a newly signed-in session because an earlier in-flight request returned 401.
  if(response.status===401&&sentToken&&sentToken===accessToken)unauthorizedCallback?.();
  throw new ApiError(response.status,body?.error?.message??'Request failed',body?.error?.details??[]);
 }
 return body as T;
}
export const apiGet=<T>(path:string)=>request<T>(path,'GET');
export const apiPost=<T>(path:string,payload:unknown)=>request<T>(path,'POST',payload);
