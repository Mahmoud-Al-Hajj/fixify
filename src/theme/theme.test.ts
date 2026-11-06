import { expect, test } from '@jest/globals';

import { resolveFontFamily, resolveShadow } from './theme';

test('a shadow token becomes one boxShadow with its opacity in the color', () => {
  expect(resolveShadow('lg')).toEqual([
    { offsetX: 0, offsetY: 4, blurRadius: 64, color: 'rgba(0, 0, 0, 0.16)' },
  ]);
});

test("a type variant's weight picks its Inter family", () => {
  expect(resolveFontFamily('bodyM')).toBe('Inter_400Regular');
  expect(resolveFontFamily('captionM')).toBe('Inter_500Medium');
  expect(resolveFontFamily('heading2')).toBe('Inter_600SemiBold');
  expect(resolveFontFamily('heading7Bold')).toBe('Inter_700Bold');
});
