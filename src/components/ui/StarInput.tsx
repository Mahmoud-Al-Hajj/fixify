import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { STAR_COUNT } from '@/lib/stars';
import { theme } from '@/theme/theme';

export interface StarInputProps {
  // 1–5, or null before a pick.
  value: number | null;
  onChange: (rating: number) => void;
  error?: string;
}

const RATINGS = Array.from({ length: STAR_COUNT }, (_, index) => index + 1);

// Five stars to pick a rating with ("Final payment.png", Leave a Review),
// one row for the one rating the server takes. Empty stars are on
// textMuted.faint, not Stars' lighter gray, so they stay visible as controls.
export function StarInput({ value, onChange, error }: StarInputProps) {
  return (
    <View style={styles.field}>
      <View style={styles.row} accessibilityRole="radiogroup">
        {RATINGS.map((rating) => {
          const filled = value !== null && rating <= value;
          return (
            <Pressable
              key={rating}
              onPress={() => onChange(rating)}
              accessibilityRole="radio"
              accessibilityLabel={`${rating} out of ${STAR_COUNT} stars`}
              accessibilityState={{ checked: rating === value }}
              style={({ pressed }) => [styles.star, pressed && styles.pressed]}>
              <Icon
                name={filled ? 'star' : 'star-outline'}
                size="xl"
                color={filled ? 'secondary.default' : 'textMuted.faint'}
              />
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Typography variant="captionS" color="status.error">
          {error}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  star: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44, // iOS/Android minimum touch target — a platform constant, not a design token
    minHeight: 44, // iOS/Android minimum touch target — a platform constant, not a design token
  },
  pressed: {
    opacity: 0.8,
  },
});
