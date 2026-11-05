import { expect, test } from '@jest/globals';

import { tradeIcon } from './tradeIcons';

test.each([
  ['Electrician', 'flash-outline'],
  ['AC & Refrigeration', 'snow-outline'],
  ['Welding & Metalwork', 'flame-outline'],
])('gives %s the %s glyph', (name, expected) => {
  expect(tradeIcon(name)).toBe(expected);
});

test.each(['Roofing', '', 'electrician', 'toString', 'constructor'])(
  'gives an unknown trade %p the generic glyph',
  (name) => {
    expect(tradeIcon(name)).toBe('construct-outline');
  },
);
