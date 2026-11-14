import { Image, StyleSheet } from 'react-native';

import { theme } from '@/theme/theme';

export type LogoSize = keyof typeof theme.logo.widths;

export interface LogoProps {
  size?: LogoSize;
}

export function Logo({ size = 'md' }: LogoProps) {
  return (
    <Image
      source={require('@/assets/images/Fixify.png')}
      style={styles[size]}
      resizeMode="contain"
      accessibilityLabel="Fixify"
    />
  );
}

const styles = StyleSheet.create({
  md: {
    width: theme.logo.widths.md,
    height: theme.logo.widths.md / theme.logo.aspectRatio,
  },
  lg: {
    width: theme.logo.widths.lg,
    height: theme.logo.widths.lg / theme.logo.aspectRatio,
  },
});
