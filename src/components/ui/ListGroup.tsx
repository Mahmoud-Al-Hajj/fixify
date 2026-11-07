import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export interface ListGroupProps {
  // ListRows; null children are left out.
  children: ReactNode;
}

// Related rows in one white group with a hairline edge and no shadow, as
// Material groups a list ("C · Personal hub"). A divider between rows starts
// where the rows' text starts, past the leading icon.
export function ListGroup({ children }: ListGroupProps) {
  const rows = Children.toArray(children);
  return (
    <View style={styles.group}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 ? <View style={styles.divider} /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // overflow keeps a row's press ripple inside the rounded corners.
  group: {
    overflow: 'hidden',
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
  },
  // A row's padding, its icon and the gap after it.
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: theme.spacing.md + theme.iconSizes.lg + theme.spacing.md,
    backgroundColor: theme.colors.border.default,
  },
});
