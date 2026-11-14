import { beforeEach, expect, jest, test } from '@jest/globals';
import { Linking } from 'react-native';

import { openDialer } from './phone';

const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  openURL.mockReset().mockResolvedValue(true);
});

test.each([
  ['+961 3 555 012', 'tel:+9613555012'],
  ['70123456', 'tel:70123456'],
  ['(01) 234-567', 'tel:01234567'],
])('dials %p as %p', async (phone, url) => {
  await openDialer(phone);

  expect(openURL).toHaveBeenCalledWith(url);
});

test('a failure to open the dialer reaches the caller', async () => {
  openURL.mockRejectedValue(new Error('No Activity found to handle Intent'));

  await expect(openDialer('70123456')).rejects.toThrow('No Activity found');
});

test.each(['', ' - ', '+'])('refuses %p, which has no digits', async (phone) => {
  await expect(openDialer(phone)).rejects.toThrow('Not a phone number');
  expect(openURL).not.toHaveBeenCalled();
});
