import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Button } from './Button';
import { SuccessMark } from './SuccessMark';
import { Typography } from './Typography';
import {
  PRESS_SPRING,
  SHEET_CLOSE,
  SHEET_DISMISS_FRACTION,
  SHEET_DISMISS_VELOCITY,
  SHEET_OPEN,
} from '@/lib/motion';
import { theme } from '@/theme/theme';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  // Read out when the sheet opens, and shown at its top.
  title: string;
  children: ReactNode;
  // 'success': a SuccessMark, announcing the title, over the title centred in
  // `title`, for a confirmed success (5c).
  variant?: 'default' | 'success';
  // A full-width button that closes the sheet with its slide-out.
  closeLabel?: string;
}

// A modal bottom sheet, as M3's: it rises over a scrim and holds the screen
// until it is closed, by the scrim, Android's back, dragging it down, or a
// choice inside it. Built on RN's Modal, a separate window that keeps screen
// readers inside it, so it needs its own gesture root (3a, 3b;
// @gorhom/bottom-sheet doesn't support Reanimated 4, docs/decisions.md).
// A close the user makes slides it out first; a parent that sets visible to
// false closes it at once.
export function Sheet({
  visible,
  onClose,
  title,
  children,
  variant = 'default',
  closeLabel,
}: SheetProps) {
  const success = variant === 'success';
  const { bottom } = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  // How far the panel sits below its place: the window's height while closed.
  const offset = useSharedValue(windowHeight);
  const panelHeight = useSharedValue(windowHeight);

  useEffect(() => {
    if (!visible) return;
    offset.set(windowHeight);
    offset.set(withTiming(0, SHEET_OPEN));
  }, [visible, windowHeight, offset]);

  function slideOut(): void {
    'worklet';
    offset.set(
      withTiming(panelHeight.get(), SHEET_CLOSE, (finished) => {
        if (finished) scheduleOnRN(onClose);
      }),
    );
  }

  // Down only, from the panel; a tap on a row inside still presses it.
  const drag = Gesture.Pan()
    .activeOffsetY(10)
    .onUpdate(({ translationY }) => {
      offset.set(Math.max(0, translationY));
    })
    .onEnd(({ translationY, velocityY }) => {
      if (
        translationY > panelHeight.get() * SHEET_DISMISS_FRACTION ||
        velocityY > SHEET_DISMISS_VELOCITY
      ) {
        slideOut();
      } else {
        offset.set(withSpring(0, PRESS_SPRING));
      }
    });

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));
  // The scrim lightens as the panel goes down, so a drag shows it will close.
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      offset.get(),
      [0, Math.max(panelHeight.get(), 1)],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={slideOut}>
      <GestureHandlerRootView style={styles.window}>
        {/* Absolute because the panel lies over it. */}
        <Animated.View style={[styles.scrim, scrimStyle]}>
          <Pressable
            onPress={slideOut}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.fill}
          />
        </Animated.View>
        <GestureDetector gesture={drag}>
          <Animated.View
            accessibilityViewIsModal
            onLayout={({ nativeEvent }) => panelHeight.set(nativeEvent.layout.height)}
            // The inset is per device: the one dynamic value here.
            style={[styles.panel, { paddingBottom: theme.spacing.lg + bottom }, panelStyle]}>
            {/* M3's drag handle; decorative, as the scrim closes for screen readers. */}
            <View style={styles.handle} accessible={false} importantForAccessibility="no" />
            {success ? <SuccessMark announcement={title} /> : null}
            <Typography
              variant={success ? 'title' : 'titleSmall'}
              color="text.heading"
              align={success ? 'center' : 'left'}>
              {title}
            </Typography>
            {children}
            {closeLabel !== undefined ? (
              <Button label={closeLabel} fullWidth onPress={slideOut} />
            ) : null}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  window: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.surface.scrim,
  },
  fill: {
    flex: 1,
  },
  panel: {
    backgroundColor: theme.colors.surface.default,
    borderTopLeftRadius: theme.radii.xl,
    borderTopRightRadius: theme.radii.xl,
    paddingTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: theme.sheetHandle.width,
    height: theme.sheetHandle.height,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.textMuted.disabled,
  },
});
