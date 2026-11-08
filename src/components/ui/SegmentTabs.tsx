import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';

export interface SegmentTab {
  key: string;
  label: string;
  accessibilityLabel: string;
}

export interface SegmentTabsProps {
  tabs: readonly SegmentTab[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

const RIPPLE = { color: resolveColor('surface.subtle') };

// Views of one list, side by side, as the "Current / Past" tabs in "Scheduled
// appointments with tasker.png" and Material 3's secondary tabs: equal widths
// over a hairline, the chosen one in brand blue with a bar beneath it.
export function SegmentTabs({ tabs, selectedKey, onSelect }: SegmentTabsProps) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const selected = tab.key === selectedKey;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            android_ripple={RIPPLE}
            accessibilityRole="tab"
            accessibilityLabel={tab.accessibilityLabel}
            accessibilityState={{ selected }}
            style={styles.tab}>
            <Typography
              variant="bodyLMedium"
              color={selected ? 'primary.default' : 'textMuted.default'}
              align="center">
              {tab.label}
            </Typography>
            <View style={[styles.underline, selected && styles.underlineSelected]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border.default,
  },
  tab: {
    flex: 1,
    minHeight: 44, // iOS/Android minimum touch target — a platform constant, not a design token
    justifyContent: 'flex-end',
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
  },
  underline: {
    height: theme.tabUnderline,
  },
  underlineSelected: {
    backgroundColor: theme.colors.primary.default,
  },
});
