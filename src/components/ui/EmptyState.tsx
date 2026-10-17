import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';

export interface EmptyStateProps {
  message: string;
}

// A load that succeeded with nothing in it. A failed load is ErrorState.
export function EmptyState({ message }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Typography variant="bodyM" color="textMuted.default" align="center">
        {message}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
  },
});
