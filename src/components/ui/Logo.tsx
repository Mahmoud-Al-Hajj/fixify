import { Image, StyleSheet } from 'react-native';

export type LogoSize = 'md' | 'lg';

export interface LogoProps {
  size?: LogoSize;
}

// Fixify.png is 2161x437
const ASPECT_RATIO = 2161 / 437;
const WIDTH: Record<LogoSize, number> = { md: 164, lg: 189 };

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
  md: { width: WIDTH.md, height: WIDTH.md / ASPECT_RATIO },
  lg: { width: WIDTH.lg, height: WIDTH.lg / ASPECT_RATIO },
});
