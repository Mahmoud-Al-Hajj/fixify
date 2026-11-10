import { expect, test } from '@jest/globals';

import { resolveFontFamily } from './theme';

test("a type variant's weight picks its Inter family", () => {
  expect(resolveFontFamily('bodyM')).toBe('Inter_400Regular');
  expect(resolveFontFamily('captionM')).toBe('Inter_500Medium');
  expect(resolveFontFamily('heading2')).toBe('Inter_600SemiBold');
  expect(resolveFontFamily('heading7Bold')).toBe('Inter_700Bold');
});
