@AGENTS.md

# Fixify — mobile client

Stack: React Native (Expo), TypeScript, MobX. No Tailwind, no styled-components.

## Styling rules

- Never hardcode a color, spacing value, font size, or radius. Import from `src/theme/theme.ts`.
- If a design value has no matching token, STOP and ask. Do not add a token yourself.
- `StyleSheet.create` at the bottom of the file. No inline style objects except for
  genuinely dynamic values.
- Flexbox and gap only. No `position: absolute` unless elements actually overlap.
- Never import from the Expo template scaffolding. All UI comes from
  `src/components/ui/`. If something is missing, stop and say so.
- When building a screen, first state which Figma node you're matching
  and list the spacing and type values you're targeting.

## Component rules

- Before creating any component, list what already exists in `src/components/ui/`
  and reuse it. Say what you found.
- Primitives live in `src/components/ui/`. Screen-specific composition lives with the screen.
- Every component gets a typed props interface. No `any`, no implicit props.

## MobX rules

- Screens observe stores via `observer`. Stores live in `src/stores/`.
- Presentational components in `src/components/ui/` take props only and never touch stores.
