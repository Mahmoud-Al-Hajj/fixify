import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { PIN_LIFT_SPRING } from '@/lib/motion';
import { theme } from '@/theme/theme';

export interface MapPinProps {
  // The map is moving: the pin is held above the point.
  lifted: boolean;
}

// The map picker's centre pin over a dot on the exact point. Both sit centred
// in the space they're given; the pin is padded by its own height, so its tip
// meets the dot when it settles (M1b, approved 2026-11-15).
export function MapPin({ lifted }: MapPinProps) {
  const lift = useSharedValue(0);

  useEffect(() => {
    lift.set(withSpring(lifted ? -theme.spacing.sm : 0, PIN_LIFT_SPRING));
  }, [lifted, lift]);

  const pinStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.get() }] }));

  return (
    <View style={styles.container}>
      <View style={styles.dot} />
      <Animated.View style={[styles.pin, pinStyle]}>
        <Icon name="location" size="xl" color="primary.default" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Overlapping the pin: both are centred on the same point.
  dot: {
    position: 'absolute',
    width: theme.mapPinDot,
    height: theme.mapPinDot,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.primary.default,
  },
  pin: {
    paddingBottom: theme.iconSizes.xl,
  },
});
