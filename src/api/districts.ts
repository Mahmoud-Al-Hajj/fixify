import { apiRequest } from '@/lib/apiClient';

// A district is one of the server's fixed names (Lebanon's 25 districts plus
// Beirut); the client keeps no copy of the list.
export interface DistrictsResponse {
  districts: string[];
}

// GET /districts — public. Shaped by fixify-server
// src/controllers/districts.ts:4-6 from src/libraries/districts.ts:5.
export function listDistricts(): Promise<DistrictsResponse> {
  return apiRequest<DistrictsResponse>('/districts', { authenticated: false });
}
