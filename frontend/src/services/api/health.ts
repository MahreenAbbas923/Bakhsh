import { apiGet } from './client';
export interface HealthResponse { status: string; service: string; timestamp: string; }
export const getHealth = () => apiGet<HealthResponse>('/health');