import { beforeEach, expect, jest, test } from '@jest/globals';

import { apiRequest } from '@/lib/apiClient';
import { PROVIDER_SORT } from '@/lib/enums';

import {
  getProvider,
  listProviders,
  listProviderSlots,
  replaceOwnAvailability,
  replaceOwnCategories,
  updateOwnProvider,
} from './providers';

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

const PROVIDER_ID = '31d0c1ab-a655-4ee2-a2a5-ba79420f64cb';

test('getProvider asks for the one provider', async () => {
  await getProvider(PROVIDER_ID);

  expect(apiRequestMock).toHaveBeenCalledWith(`/providers/${PROVIDER_ID}`);
});

test('listProviderSlots asks for slots of the given length', async () => {
  await listProviderSlots(PROVIDER_ID, 180);

  expect(apiRequestMock).toHaveBeenCalledWith(
    `/providers/${PROVIDER_ID}/slots?durationMinutes=180`,
  );
});

test('updateOwnProvider patches only whether the provider takes new jobs', async () => {
  await updateOwnProvider({ isAccepting: false });

  expect(apiRequestMock).toHaveBeenCalledWith('/providers/me', {
    method: 'PATCH',
    body: { isAccepting: false },
  });
});

test('replaceOwnCategories puts the whole set', async () => {
  const categories = [{ categoryId: 2, baseRate: '35.00' }];

  await replaceOwnCategories({ categories });

  expect(apiRequestMock).toHaveBeenCalledWith('/providers/me/categories', {
    method: 'PUT',
    body: { categories },
  });
});

test('replaceOwnAvailability puts the whole week', async () => {
  const availability = [{ weekday: 1, startTime: '09:00', endTime: '17:30' }];

  await replaceOwnAvailability({ availability });

  expect(apiRequestMock).toHaveBeenCalledWith('/providers/me/availability', {
    method: 'PUT',
    body: { availability },
  });
});

test('an id is encoded into the path', async () => {
  await getProvider('a/b');

  expect(apiRequestMock).toHaveBeenCalledWith('/providers/a%2Fb');
});
