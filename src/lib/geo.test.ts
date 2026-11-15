import { expect, test } from '@jest/globals';

import { BEIRUT, directionsUrl, isInLebanonBounds, roundPoint } from './geo';

test('directions open Google Maps at the point', () => {
  expect(directionsUrl({ latitude: 33.8961, longitude: 35.4783 })).toBe(
    'https://www.google.com/maps/search/?api=1&query=33.8961,35.4783',
  );
});

test.each([
  ['Beirut', BEIRUT],
  ['Tripoli', { latitude: 34.4367, longitude: 35.8497 }],
  ['Tyre', { latitude: 33.2705, longitude: 35.2038 }],
  ['Baalbek', { latitude: 34.0058, longitude: 36.2181 }],
  ['the south-west corner', { latitude: 33.0, longitude: 35.05 }],
  ['the north-east corner', { latitude: 34.75, longitude: 36.7 }],
])('%s is inside the bounds', (_name, point) => {
  expect(isInLebanonBounds(point)).toBe(true);
});

test.each([
  ['Cyprus', { latitude: 34.9, longitude: 33.4 }],
  ['Haifa', { latitude: 32.794, longitude: 34.9896 }],
  ['Homs', { latitude: 34.7324, longitude: 36.7137 }],
  ['Latakia', { latitude: 35.5317, longitude: 35.7901 }],
  ['0, 0', { latitude: 0, longitude: 0 }],
])('%s is outside the bounds', (_name, point) => {
  expect(isInLebanonBounds(point)).toBe(false);
});

test('a point is kept to 6 decimals', () => {
  expect(roundPoint({ latitude: 33.89380049, longitude: 35.50179951 })).toEqual({
    latitude: 33.8938,
    longitude: 35.5018,
  });
  expect(roundPoint({ latitude: 33.1234565, longitude: 35.9876544 })).toEqual({
    latitude: 33.123457,
    longitude: 35.987654,
  });
});
