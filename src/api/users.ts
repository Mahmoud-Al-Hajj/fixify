import { apiRequest } from '@/lib/apiClient';

// Mirrors the server's PublicUser (fixify-server src/models-db/users.ts). A
// provider is a user with a provider profile, so the role is isProvider.
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  isProvider: boolean;
}

export interface CurrentUserResponse {
  user: User;
}

// GET /users/me
export function getCurrentUser(): Promise<CurrentUserResponse> {
  return apiRequest<CurrentUserResponse>('/users/me');
}

// src/routes/users.schema.ts updateCurrentUserSchema. Strict, at least one field.
export type UpdateCurrentUserBody = { fullName?: string; phone?: string };

// PATCH /users/me — answers with the updated user.
export function updateCurrentUser(body: UpdateCurrentUserBody): Promise<CurrentUserResponse> {
  return apiRequest<CurrentUserResponse>('/users/me', { method: 'PATCH', body });
}
