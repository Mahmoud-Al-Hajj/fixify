/**
 * Design tokens extracted from Figma node 23:641 ("Login/Signup + Onboarding"),
 * file Lh6ZmllxF1t4Sxi8aC1Prm. Source: bound color/typography variables plus
 * observed corner-radius, auto-layout spacing, and shadow values.
 *
 * One-off values found in the file that did not fit a real scale are listed
 * in `theme.inconsistencies` below instead of being promoted to tokens.
 */

import type { ColorPath, FontSizeToken } from './types';

export const theme = {
  colors: {
    primary: {
      default: '#006BAA', // Primary/Primary
      deep: '#00578A', // Primary/600 — Home header band (node 32:5579)
      ink: '#00436A', // Primary/700 — dark brand text (node 32:5579's banner; the AI's name)
      // Light fill behind primary content: the "Completed" band in "Scheduled
      // appointments with tasker.png", sampled from the PNG (approved 2026-11-06).
      tint: '#E8F5FC',
    },
    secondary: {
      default: '#6BAA00', // Secondary/Secondary
      dark: '#578A00', // Secondary/600
      // Light fill behind active content: the "Booked" band in "Scheduled
      // appointments with tasker.png", sampled from the PNG (approved 2026-11-06).
      tint: '#F5FCE8',
      // Green text on `tint`: 5.2:1, WCAG AA (PRODUCT.md). Computed for that
      // contrast, not a Figma variable (approved 2026-11-06).
      ink: '#4A7500',
    },
    surface: {
      default: '#FFFFFF', // System Background/Light/Primary
      subtle: '#EDEFF0', // Neutral/200
      inverse: '#080808', // "Continue with Apple" button fill — one-off dark tone,
      // explicitly added as a token (not text.primary #000000) per product decision
      background: '#F5F7F9', // Neutral/100 — Home page background (node 32:5579)
      // Behind a sheet: M3's scrim, black at 32% (approved 2026-11-14, step 3a).
      scrim: 'rgba(0, 0, 0, 0.32)',
      // Behind white text laid over a photo: black at 55% keeps text.inverse
      // at 4.7:1 even over a white photo (WCAG 1.4.3; approved 2026-11-20, BA1).
      overlay: 'rgba(0, 0, 0, 0.55)',
    },
    text: {
      primary: '#000000', // Label Color/Light/Primary
      heading: '#131313', // Neutral/950 ("...Text")
      secondary: '#2A2F32', // Neutral/900
      inverse: '#FFFFFF', // Neutral/50 ("...text light")
    },
    textMuted: {
      strong: '#383E43', // Neutral/800
      default: '#545E64', // Neutral/700
      subtle: '#67737B', // Neutral/600 darkened to 4.5:1 on surface.background (V1)
      faint: '#828D94', // Neutral/500
      disabled: '#C9CED1', // Neutral/400
    },
    border: {
      default: '#DBDFE1', // Neutral/300 ("..._Stroke")
    },
    status: {
      error: '#D32F2F', // Status/error/Error main
      success: '#4CAF50', // Status/success/Success light
      // The AI's safety note (decision C, UP6), from the same MUI palette as
      // error and success: the border, 3.1:1 on white (non-text, WCAG 1.4.11),
      warning: '#ED6C02',
      // and the text, MUI's warning-alert text, 9.5:1 on white.
      warningInk: '#663C00',
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },

  radii: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 100,
  },

  // Named by role, matching the semantic groups above. All are Inter —
  // the file's SF Pro text only appears on mockup chrome (status bar clock,
  // on-screen system keyboard), never on real app content, so no SF Pro
  // variants or fontFamilies token were added.
  fontSizes: {
    // The Account header's name ("C · Personal hub", approved 2026-11-07).
    display: 30,
    // Section labels over a list group, shown in capitals (approved 2026-11-07).
    overline: 13,
    // The type scale (approved 2026-11-11): steps of 24, 19, 17, 15 and 13
    // replace node 23:641's 16 text styles, a departure from the file.
    headline: 24,
    title: 19,
    titleSmall: 17,
    label: 15,
    body: 15,
    labelSmall: 13,
    bodySmall: 13,
    // The tab bar's count only: badge.count is 16 high.
    badge: 11,
  },

  fontWeights: {
    display: 800,
    overline: 700,
    headline: 600,
    title: 600,
    titleSmall: 600,
    label: 600,
    body: 400,
    labelSmall: 500,
    bodySmall: 400,
    badge: 400,
  },

  // Inter, one family per weight (approved 2026-11-06). Android can't pick a
  // weight out of a custom font, so the family carries it and text sets no
  // fontWeight. Loaded by stores/FontStore before anything renders.
  fontFamilies: {
    400: 'Inter_400Regular',
    500: 'Inter_500Medium',
    600: 'Inter_600SemiBold',
    700: 'Inter_700Bold',
    800: 'Inter_800ExtraBold',
  },

  lineHeights: {
    display: 36,
    overline: 18,
    headline: 30,
    title: 24,
    titleSmall: 22,
    label: 20,
    body: 22,
    labelSmall: 18,
    bodySmall: 18,
    badge: 16,
  },

  // Extra space between letters, for the variants that have it. The overline's
  // capitals are spaced, as in "C · Now" and "P2 · Pro badge" (approved
  // 2026-11-07).
  letterSpacings: {
    overline: 1,
    // Inter is spaced for text sizes; its dynamic-metrics formula tightens it
    // to about -0.02em at 24 and 30 (approved 2026-11-11; M3 keeps 0 here).
    display: -0.6,
    headline: -0.5,
  },

  // Variants set in Inter's tabular figures, so a price or time keeps its
  // width as its digits change and stacked figures line up (approved
  // 2026-11-12, step 1d).
  tabularVariants: ['headline', 'title', 'titleSmall'],

  // Estimated from the 1x PNG exports (C1-1), not measured in Figma.
  iconSizes: {
    sm: 16,
    md: 20,
    lg: 24,
    xl: 32, // Home tab bar and trade tiles (node 32:5579)
  },

  // Initials circles. sm (review card) and lg (profile header) are from node
  // 24:6002; md (provider list card) is estimated from "Tasker list.png".
  avatarSizes: {
    sm: 30,
    md: 40,
    // The Account header ("C · Personal hub", approved 2026-11-07).
    xlm: 56,
    lg: 80,
  },

  // The Home header's pill-shaped field (node 32:5579).
  fieldHeight: 48,

  // The least a row in a list group stands, as Material's one-line list item
  // ("C · Personal hub", approved 2026-11-07).
  listRowMinHeight: 56,

  // The least a touchable stands and spans: Android's 48dp is met by padding
  // or hit slop, this is the floor (Apple HIG 44pt, WCAG 2.5.8; P2).
  touchTarget: 44,

  // The map picker's dot on the exact point under the pin's tip (M1b,
  // approved 2026-11-15): small enough to read as a point, not a marker.
  mapPinDot: 8,

  // The booking's pinned-location preview, a still map (M2, approved
  // 2026-11-15): tall enough to show the streets around the pin.
  mapPreviewHeight: 140,

  // A control that can't be used, and one under the finger (P2).
  opacity: {
    disabled: 0.5,
    pressed: 0.8,
  },

  // The edge of an outlined control, card or input (P2).
  borderWidth: 1,

  // The onboarding step bars (approved 2026-11-07, U9).
  progressHeight: 4,

  // The Home banner (node 32:5579): card height, and the photo's width over
  // its height as exported (home-banner.png, 572x507).
  banner: {
    height: 150,
    imageAspectRatio: 572 / 507,
  },

  // The tinted pill behind the active tab's icon, as Material's navigation
  // bar ("C · Now", approved 2026-11-07).
  tabIndicator: {
    width: 64,
    height: 32,
  },

  // The bar under the chosen top tab, as Material 3's secondary tabs (2dp;
  // approved 2026-11-08, N2).
  tabUnderline: 2,

  // The bar at the top of a sheet that shows it can be dragged, as M3's drag
  // handle (32x4dp; approved 2026-11-14, step 3b).
  sheetHandle: {
    width: 32,
    height: 4,
  },

  // The count over a tab's icon, as Material 3's large badge (16dp high;
  // approved 2026-11-10, V3).
  badge: {
    count: 16,
  },

  // The square a photo thumbnail fills, in the chat composer and bubbles.
  // A product decision (C1-5); no design exists for the chat.
  photoThumbnail: 72,

  // A job's before and after photos, one over the other (BA1, approved
  // 2026-11-20): a 4:3 frame, as a phone's camera shoots, and a divider wide
  // enough to see over a photo.
  photoCompare: {
    aspectRatio: 4 / 3,
    divider: 2,
  },

  // Where the AI saw something in a photo (PB2, approved 2026-11-21): each of
  // the box's two rings, white inside surface.overlay, as wide as the divider
  // above so it reads over any photo.
  photoBox: {
    stroke: 2,
  },

  // Fixify.png (the wordmark asset) is 2161x437 intrinsic — widths below match
  // the two sizes actually used in the design (LoginScreen entry vs. WelcomeScreen).
  logo: {
    aspectRatio: 2161 / 437,
    widths: {
      md: 164,
      lg: 189,
    },
  },

  /**
   * Values observed in the file that look like one-off inconsistencies
   * rather than real tokens. Kept here for visibility, not for use.
   */
  inconsistencies: {
    radii: [0.5, 1, 2, 2.94, 3.92, 4.6, 35], // fractional/irregular, mostly on vector icon paths
    spacing: [2, 5, 6, 11, 23, 46], // auto-layout gaps off the 4px scale
    padding: [2],
    shadows: [
      // drop shadow with opacity 0 (offset 0/4, blur 68.4) — effectively invisible, likely unused
      { offsetX: 0, offsetY: 4, blur: 68.4, color: '#000000', opacity: 0 },
    ],
    // Unbound fill colors: illustration/avatar tones, a brand-icon red, and
    // near-duplicate grays that drift from the Neutral scale.
    colors: [
      '#A0616A',
      '#FFB7B7',
      '#FFB6B6',
      '#FFB8B8', // illustration skin tones
      '#EA4335', // Google icon red
      '#DADADA',
      '#E5E5E5',
      '#E6E6E6',
      '#F2F2F2',
      '#CBCBCB',
      '#CACACA',
      '#D1D3D9',
      '#ABB0BC', // near-duplicate grays
    ],
    // Text overrides that don't match any named type style
    typography: [
      { size: 48, weight: 900, note: 'Inter Black, one-off large numeral' },
      { size: 25, lineHeight: 'AUTO', note: 'one-off, no matching scale step' },
      { size: 10, lineHeight: 'AUTO', note: 'one-off, no matching scale step' },
    ],
  },
} as const;

export type { ColorToken, SpacingToken, FontSizeToken, IconSizeToken, ColorPath } from './types';

/** The Inter family for a type variant: its weight decides which one. */
export function resolveFontFamily(variant: FontSizeToken): string {
  return theme.fontFamilies[theme.fontWeights[variant]];
}

/** Resolves a "group.key" color path (e.g. "text.heading") to its hex value. */
export function resolveColor(path: ColorPath): string {
  const [group, key] = path.split('.') as [keyof typeof theme.colors, string];
  const groupTokens: Record<string, string> = theme.colors[group];
  return groupTokens[key];
}
