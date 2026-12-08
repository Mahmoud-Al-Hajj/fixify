import { StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/ui/Icon';
import { MetaRow } from '@/components/ui/MetaRow';
import { theme } from '@/theme/theme';

export interface DiagnosisFact {
  icon: IconName;
  text: string;
  // Read by TalkBack in place of the text, naming what it is.
  accessibilityLabel: string;
}

export interface DiagnosisFactsProps {
  items: readonly DiagnosisFact[];
}

// A diagnosis's short facts in one wrapping line, each an icon and a word or
// two, scanned at a glance instead of read as a table.
export function DiagnosisFacts({ items }: DiagnosisFactsProps) {
  return (
    <View style={styles.row}>
      {items.map(({ icon, text, accessibilityLabel }) => (
        <View key={accessibilityLabel} accessible accessibilityLabel={accessibilityLabel}>
          <MetaRow icon={icon} text={text} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: theme.spacing.md,
    rowGap: theme.spacing.xs,
  },
});
