import type { ReactNode } from 'react';
import {
  RefreshControl as NativeRefreshControl,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { theme } from '@/theme/theme';

export interface RefreshControlProps {
  refreshing: boolean;
  onRefresh: () => void;
  // Set by ScrollView on Android, never by a screen: it clones this element
  // with the native scroll view (the screen's whole content) as its children
  // and its own layout style. Dropping them leaves the screen blank
  // (docs/decisions.md, "ui/RefreshControl forwards children and style").
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

// Pull-to-refresh for every scrolling screen. The spinner is brand blue
// because Android's default was the only uncoloured control left (approved
// 2026-11-14, step 2a; decision A).
export function RefreshControl({ refreshing, onRefresh, children, style }: RefreshControlProps) {
  return (
    <NativeRefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[theme.colors.primary.default]}
      style={style}>
      {children}
    </NativeRefreshControl>
  );
}
