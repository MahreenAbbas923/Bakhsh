import { ApiError, apiPost } from './client';
import type { RegistrationInput } from '../../features/authentication/registrationTypes';
export type RegistrationResult={data:{id:string;fullName:string;email:string;phone:string;role:string}};
export const registerAccount=(input:RegistrationInput)=>apiPost<RegistrationResult>('/auth/register',input);
export {ApiError};