import { expect, test } from '@jest/globals';

import { AVATAR_TONE, avatarTone } from './avatarTone';

test('the same name always gets the same tone', () => {
  expect(avatarTone('Samuel Grant')).toBe(avatarTone('Samuel Grant'));
});

test('spacing and case do not change the tone', () => {
  expect(avatarTone('  samuel   GRANT ')).toBe(avatarTone('Samuel Grant'));
});

test('an empty or blank name is grey', () => {
  expect(avatarTone('')).toBe(AVATAR_TONE.grey);
  expect(avatarTone('   ')).toBe(AVATAR_TONE.grey);
});

test.each([
  ['c', AVATAR_TONE.blue],
  ['a', AVATAR_TONE.green],
  ['b', AVATAR_TONE.grey],
])('every tone is reachable: %p is %p', (name, tone) => {
  expect(avatarTone(name)).toBe(tone);
});
