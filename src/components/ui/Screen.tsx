import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { resolveColor } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export type ScreenEdge = 'top' | 'right' | 'bottom' | 'left';

const ALL_EDGES: readonly ScreenEdge[] = ['top', 'right', 'bottom', 'left'];

export interface ScreenProps {
  children: ReactNode;
  // The edges this screen pads for the system bars. A screen under a native
  // header leaves out 'top', and one above the tab bar leaves out 'bottom':
  // the header and the tab bar already pad for those.
  edges?: readonly ScreenEdge[];
  background?: ColorPath;
  // 'none' on a screen that follows its own skeleton: what arrives with the
  // screen appears in place, without its entering animation; what mounts
  // later still animates (V5b).
  entering?: 'default' | 'none';
}

export function Screen({
  children,
  edges = ALL_EDGES,
  background = 'surface.default',
  entering = 'default',
}: ScreenProps) {
  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: resolveColor(background) }]}>
      {entering === 'none' ? (
        <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
});
