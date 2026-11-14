import { apiRequest } from '@/lib/apiClient';

// Mirrors Category in fixify-server src/models-db/categories.ts.
export interface Category {
  id: number;
  name: string;
}

export interface CategoriesResponse {
  categories: Category[];
}

// GET /categories — public, sorted by name.
export function listCategories(): Promise<CategoriesResponse> {
  return apiRequest<CategoriesResponse>('/categories', { authenticated: false });
}
