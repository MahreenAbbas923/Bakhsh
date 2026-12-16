const API_BASE_URL=import.meta.env.VITE_API_BASE_URL??'http://localhost:5000/api';
export interface ApiErrorDetails {path:string;message:string}
export class ApiError extends Error {constructor(public readonly status:number,message:string,public readonly details:ApiErrorDetails[]=[]){super(message);this.name='ApiError';}}
async function parseResponse<T>(response:Response):Promise<T>{
 const body=await response.json().catch(()=>null) as {error?:{message?:string;details?:ApiErrorDetails[]}}|null;
 if(!response.ok)throw new ApiError(response.status,body?.error?.message??'Request failed',body?.error?.details??[]);
 return body as T;
}
export async function apiGet<T>(path:string):Promise<T>{return parseResponse<T>(await fetch(`${API_BASE_URL}${path}`,{headers:{Accept:'application/json'}}));}
export async function apiPost<T>(path:string,payload:unknown):Promise<T>{return parseResponse<T>(await fetch(`${API_BASE_URL}${path}`,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(payload)}));}