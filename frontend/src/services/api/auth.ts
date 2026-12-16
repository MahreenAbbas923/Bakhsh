import {apiGet,apiPost} from './client';
export interface AuthUser {id:string;email:string;phone:string;fullName:string;role:'DONOR'|'NGO'|'VOLUNTEER'|'ADMIN'}
export interface LoginResult {data:{accessToken:string;tokenType:'Bearer';expiresAt:string;user:AuthUser}}
export interface CurrentUserResult {data:AuthUser}
export interface MessageResult {data:{message:string}}
export const loginAccount=(email:string,password:string)=>apiPost<LoginResult>('/auth/login',{email,password});
export const currentUser=()=>apiGet<CurrentUserResult>('/auth/me');
export const logoutAccount=()=>apiPost<void>('/auth/logout',{});
export const forgotPassword=(email:string)=>apiPost<MessageResult>('/auth/forgot-password',{email});
export const resetPassword=(token:string,password:string,confirmPassword:string)=>apiPost<MessageResult>('/auth/reset-password',{token,password,confirmPassword});
