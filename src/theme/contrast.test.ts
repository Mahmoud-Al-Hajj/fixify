import { describe, expect, it } from '@jest/globals';

import { resolveColor, type ColorPath } from './theme';

// WCAG 2.2 contrast for the colour pairs the primitives draw. Text needs
// 4.5:1 (1.4.3); an icon or indicator someone needs to see needs 3:1 against
// what is next to it (1.4.11). The pairs are listed by hand: a new pairing in
// a primitive or screen gets its row here.

type Rgb = [number, number, number];

// "#RRGGBB" or "rgba(r, g, b, a)", the two forms theme.ts uses.
function parse(color: string): { rgb: Rgb; alpha: number } {
  if (color.startsWith('#')) {
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as Rgb;
    return { rgb, alpha: 1 };
  }
  const parts = color.slice(color.indexOf('(') + 1, -1).split(',');
  const [r, g, b, a] = parts.map((part) => Number(part.trim()));
  return { rgb: [r, g, b], alpha: a };
}

// A see-through colour as it shows over an opaque one.
function over(top: string, bottom: string): Rgb {
  const { rgb, alpha } = parse(top);
  const base = parse(bottom).rgb;
  return rgb.map((channel, i) => channel * alpha + base[i] * (1 - alpha)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function ratio(fg: Rgb, bg: Rgb): number {
  const [light, dark] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function rgbOf(path: ColorPath): Rgb {
  return parse(resolveColor(path)).rgb;
}

const TEXT = 4.5;
const NON_TEXT = 3;

// [foreground, background, where it is drawn]
const TEXT_PAIRS: [ColorPath, ColorPath, string][] = [
  ['text.heading', 'surface.default', 'body text on cards'],
  ['text.heading', 'surface.background', 'body text on the grey page'],
  ['text.primary', 'surface.subtle', "ChatBubble's customer message, Button secondary"],
  ['textMuted.default', 'surface.default', 'supporting text on cards'],
  ['textMuted.default', 'surface.background', 'supporting text on the grey page'],
  ['textMuted.default', 'surface.subtle', 'the ended status band, the grey Avatar'],
  ['textMuted.subtle', 'surface.default', 'placeholders (TextInput, ChatComposer)'],
  ['textMuted.subtle', 'surface.background', 'Link muted on the grey page'],
  ['text.inverse', 'primary.default', 'Button primary, Chip and DayChip selected, ChatBubble'],
  ['text.inverse', 'primary.deep', 'HeaderBand, HeroHeader'],
  ['text.inverse', 'status.error', "PillTabBar's count badge"],
  ['primary.default', 'surface.default', 'Link, Button outlinePrimary and ghost, tabs'],
  ['primary.default', 'surface.background', 'Link on the grey page'],
  ['primary.default', 'primary.tint', 'the completed status band'],
  ['primary.ink', 'primary.tint', "the blue Avatar's initials"],
  ['primary.ink', 'surface.default', "Banner's title, the AI's name in ChatBubble"],
  ['secondary.ink', 'secondary.tint', 'the active status band, StatusStamp, the green Avatar'],
  ['status.error', 'surface.default', 'Notice, destructive Button and Link, Urgent'],
  ['status.error', 'surface.background', 'a field error on the grey page'],
  ['status.warningInk', 'surface.default', 'Notice warning (the AI safety note)'],
];

const NON_TEXT_PAIRS: [ColorPath, ColorPath, string][] = [
  ['secondary.dark', 'surface.default', 'filled stars (Stars, Rating, StarInput)'],
  ['secondary.dark', 'secondary.tint', "SuccessMark's check"],
  ['textMuted.faint', 'surface.default', "SwitchRow's off track, StarInput's empty star"],
  ['textMuted.subtle', 'surface.default', "ListRow's icon, StatusSteps' step ahead"],
  ['status.warning', 'surface.default', "Notice warning's border"],
];

// Known failures, each to fix and then move up. The test fails once one
// passes, so the list can't go stale.
const KNOWN_FAILURES: [ColorPath, ColorPath, string][] = [
  ['status.success', 'primary.deep', "NotificationBell's unread dot (2.8:1)"],
  ['textMuted.disabled', 'surface.default', "Stars' empty star (1.6:1)"],
  ['secondary.default', 'surface.default', "ProgressSteps' current step (2.9:1)"],
];

// Not checked, as WCAG allows: the disabled state; decoration such as
// EmptyState's icon and Sheet's handle; StatusStamp's dot (its label says the
// state) and IconBadge's unread dot (the unread row's text is also bold).

describe('colour contrast (WCAG 2.2 AA)', () => {
  it.each(TEXT_PAIRS)('text %s on %s (%s) is at least 4.5:1', (fg, bg) => {
    expect(ratio(rgbOf(fg), rgbOf(bg))).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(NON_TEXT_PAIRS)('indicator %s on %s (%s) is at least 3:1', (fg, bg) => {
    expect(ratio(rgbOf(fg), rgbOf(bg))).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it('white text on the photo overlay is at least 4.5:1 over a white photo (PhotoCompare)', () => {
    const behind = over(resolveColor('surface.overlay'), resolveColor('surface.default'));
    expect(ratio(rgbOf('text.inverse'), behind)).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(KNOWN_FAILURES)('known failure %s on %s (%s) is still under 3:1', (fg, bg) => {
    expect(ratio(rgbOf(fg), rgbOf(bg))).toBeLessThan(NON_TEXT);
  });
});
