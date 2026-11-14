import { expect, test } from '@jest/globals';

import { resolveFontFamily } from './theme';

test("a type variant's weight picks its Inter family", () => {
  expect(resolveFontFamily('body')).toBe('Inter_400Regular');
  expect(resolveFontFamily('labelSmall')).toBe('Inter_500Medium');
  expect(resolveFontFamily('headline')).toBe('Inter_600SemiBold');
  expect(resolveFontFamily('overline')).toBe('Inter_700Bold');
  expect(resolveFontFamily('display')).toBe('Inter_800ExtraBold');
});
