import { apiRequest } from '@/lib/apiClient';

import type { User } from './users';

// Mirrors registerSchema and loginSchema in fixify-server
// src/routes/auth.schema.ts.
export interface RegisterBody {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  becomeProvider?: {
    categoryIds: number[];
    bio?: string;
    yearsExperience?: number;
  };
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// POST /auth/register → 201
export function register(body: RegisterBody): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body,
    authenticated: false,
  });
}

// POST /auth/login → 200
export function login(body: LoginBody): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body,
    authenticated: false,
  });
}
