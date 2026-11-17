import { RefreshControl as NativeRefreshControl } from 'react-native';

import { theme } from '@/theme/theme';

export interface RefreshControlProps {
  refreshing: boolean;
  onRefresh: () => void;
}

// Pull-to-refresh for every scrolling screen. The spinner is brand blue
// because Android's default was the only uncoloured control left (approved
// 2026-11-14, step 2a; decision A).
export function RefreshControl({ refreshing, onRefresh }: RefreshControlProps) {
  return (
    <NativeRefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[theme.colors.primary.default]}
    />
  );
}
