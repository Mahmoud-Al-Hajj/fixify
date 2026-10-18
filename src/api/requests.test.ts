import { beforeEach, expect, jest, test } from '@jest/globals';

import { apiRequest } from '@/lib/apiClient';

import { createRequest } from './requests';

jest.mock('@/lib/apiClient', () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

beforeEach(() => {
  jest.resetAllMocks();
});

test('createRequest posts the booking as it is', async () => {
  const body = {
    providerId: '31d0c1ab-a655-4ee2-a2a5-ba79420f64cb',
    categoryId: 1,
    description: 'Kitchen socket sparks',
    addressText: 'Hamra, Bliss St',
    requestedStart: '2026-10-19T14:00:00.000',
    estimatedDurationMinutes: 60,
    isUrgent: false,
  };

  await createRequest(body);

  expect(apiRequestMock).toHaveBeenCalledWith('/requests', { method: 'POST', body });
});
