const API_BASE_URL=import.meta.env.VITE_API_BASE_URL??'http://localhost:5000/api';
export interface ApiErrorDetails {path:string;message:string}
export class ApiError extends Error {constructor(public readonly status:number,message:string,public readonly details:ApiErrorDetails[]=[]){super(message);this.name='ApiError';}}
let accessToken:string|null=null;
let unauthorizedCallback:(()=>void)|null=null;
export function configureAuthorization(token:string|null){accessToken=token;}
export function onUnauthorized(callback:(()=>void)|null){unauthorizedCallback=callback;}
async function request<T>(path:string,method:'GET'|'POST'|'PATCH',payload?:unknown,download=false):Promise<T>{
 const headers:Record<string,string>={Accept:download?'application/octet-stream':'application/json'};
 if(payload!==undefined&&!(payload instanceof FormData))headers['Content-Type']='application/json';
 const sentToken=accessToken;
 if(sentToken)headers.Authorization=`Bearer ${sentToken}`;
 const response=await fetch(`${API_BASE_URL}${path}`,{method,headers,...(payload===undefined?{}:{body:payload instanceof FormData?payload:JSON.stringify(payload)})});
 if(response.status===204)return undefined as T;
 if(!response.ok){
  const body=await response.json().catch(()=>null) as {error?:{message?:string;details?:ApiErrorDetails[]}}|null;
  if(response.status===401&&sentToken&&sentToken===accessToken)unauthorizedCallback?.();
  throw new ApiError(response.status,body?.error?.message??'Request failed',body?.error?.details??[]);
 }
 if(download)return response.blob() as Promise<T>;
 return response.json() as Promise<T>;
}
export const apiGet=<T>(path:string)=>request<T>(path,'GET');
export const apiPost=<T>(path:string,payload:unknown)=>request<T>(path,'POST',payload);
export const apiPatch=<T>(path:string,payload:unknown)=>request<T>(path,'PATCH',payload);
export const apiDownload=(path:string)=>request<Blob>(path,'GET',undefined,true);
export const apiUpload=<T>(path:string,body:FormData)=>request<T>(path,'POST',body);
