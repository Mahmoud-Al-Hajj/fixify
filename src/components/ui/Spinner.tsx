import { ActivityIndicator } from 'react-native';

import { resolveColor } from '@/theme/theme';

export interface SpinnerProps {
  accessibilityLabel: string;
  // 'small' beside a line of text (the AI's name while it reads); large alone.
  size?: 'small' | 'large';
}

export function Spinner({ accessibilityLabel, size = 'large' }: SpinnerProps) {
  return (
    <ActivityIndicator
      size={size}
      color={resolveColor('primary.default')}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
    />
  );
}
