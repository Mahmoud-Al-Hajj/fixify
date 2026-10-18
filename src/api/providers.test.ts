import { beforeEach, expect, jest, test } from '@jest/globals';

import { apiRequest } from '@/lib/apiClient';
import { PROVIDER_SORT } from '@/lib/enums';

import { listProviders } from './providers';

jest.mock('@/lib/apiClient', () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

beforeEach(() => {
  jest.resetAllMocks();
  apiRequestMock.mockResolvedValue({ providers: [] });
});

test('sends every given parameter, encoded', async () => {
  await listProviders({
    categoryId: 3,
    area: 'West Bekaa',
    durationMinutes: 120,
    sort: PROVIDER_SORT.PRICE,
  });

  expect(apiRequestMock).toHaveBeenCalledWith(
    '/providers?categoryId=3&area=West%20Bekaa&durationMinutes=120&sort=price',
  );
});

test('leaves out the parameters not given', async () => {
  await listProviders({ categoryId: 3 });

  expect(apiRequestMock).toHaveBeenCalledWith('/providers?categoryId=3');
});
