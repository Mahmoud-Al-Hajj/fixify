import { expect, test } from '@jest/globals';

import { readingLine } from './intakeText';

test.each([
  [1, 0, 'Reading your message'],
  [1, 1, 'Reading your message and 1 photo'],
  [2, 3, 'Reading your 2 messages and 3 photos'],
  [3, 0, 'Reading your 3 messages'],
])('%i messages and %i photos read as "%s"', (messages, photos, line) => {
  expect(readingLine(messages, photos)).toBe(line);
});
