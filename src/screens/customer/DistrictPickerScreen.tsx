import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { SelectRow } from '@/components/ui/SelectRow';
import { Spinner } from '@/components/ui/Spinner';
import { districtStore } from '@/stores/DistrictStore';
import { theme } from '@/theme/theme';

// No Figma frame; built from tokens. The list comes from the server, so it
// is fetched on every visit.
export const DistrictPickerScreen = observer(function DistrictPickerScreen() {
  useFocusEffect(
    useCallback(() => {
      districtStore.load();
    }, []),
  );

  function choose(district: string): void {
    districtStore.select(district);
    router.back();
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      {districtStore.error ? (
        <View style={styles.state}>
          <ErrorState
            message={districtStore.error}
            onRetry={() => districtStore.load()}
            retrying={districtStore.isLoading}
          />
        </View>
      ) : !districtStore.hasLoaded ? (
        <View style={styles.state}>
          <Spinner accessibilityLabel="Loading districts" />
        </View>
      ) : districtStore.isEmpty ? (
        <View style={styles.state}>
          <EmptyState message="No districts are available right now." />
        </View>
      ) : (
        <FlatList
          data={districtStore.districts}
          extraData={districtStore.selected}
          keyExtractor={(district) => district}
          renderItem={({ item }) => (
            <SelectRow
              label={item}
              selected={item === districtStore.selected}
              onPress={() => choose(item)}
            />
          )}
        />
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
});
