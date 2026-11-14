import { ActivityIndicator } from 'react-native';

import { resolveColor } from '@/theme/theme';

export interface SpinnerProps {
  accessibilityLabel: string;
}

export function Spinner({ accessibilityLabel }: SpinnerProps) {
  return (
    <ActivityIndicator
      size="large"
      color={resolveColor('primary.default')}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
    />
  );
}
