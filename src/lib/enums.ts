// The server's enum vocabularies the client uses, mirrored in one place. Each
// cites the fixify-server constant it copies.

// fixify-server src/constants/provider-sort.ts:3-9. Query values for
// GET /providers?sort=.
export const PROVIDER_SORT = {
  RATING: 'rating',
  PRICE: 'price',
  AVAILABILITY: 'availability',
} as const;

export type ProviderSort = (typeof PROVIDER_SORT)[keyof typeof PROVIDER_SORT];
