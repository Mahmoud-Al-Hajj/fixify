import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '@/theme/theme';

export type ScreenEdge = 'top' | 'right' | 'bottom' | 'left';

const ALL_EDGES: readonly ScreenEdge[] = ['top', 'right', 'bottom', 'left'];

export interface ScreenProps {
  children: ReactNode;
  // The edges this screen pads for the system bars. A screen under a native
  // header leaves out 'top', and one above the tab bar leaves out 'bottom':
  // the header and the tab bar already pad for those.
  edges?: readonly ScreenEdge[];
}

export function Screen({ children, edges = ALL_EDGES }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.safeArea}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.surface.default,
  },
});
