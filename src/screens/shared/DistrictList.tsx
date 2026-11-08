import { observer } from 'mobx-react-lite';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SelectRow } from '@/components/ui/SelectRow';
import { Spinner } from '@/components/ui/Spinner';
import { districtStore } from '@/stores/DistrictStore';
import { theme } from '@/theme/theme';

interface DistrictListProps {
  selected: string | null;
  onSelect: (district: string) => void;
}

// The server's districts as a single-choice list, for the customer's search
// district and the provider's own. The screen loads districtStore on focus.
export const DistrictList = observer(function DistrictList({
  selected,
  onSelect,
}: DistrictListProps) {
  if (districtStore.error) {
    return (
      <View style={styles.state}>
        <ErrorState
          message={districtStore.error}
          onRetry={() => districtStore.load()}
          retrying={districtStore.isLoading}
        />
      </View>
    );
  }
  if (!districtStore.hasLoaded) {
    return (
      <View style={styles.state}>
        <Spinner accessibilityLabel="Loading districts" />
      </View>
    );
  }
  if (districtStore.isEmpty) {
    return (
      <View style={styles.state}>
        <EmptyState message="No districts are available right now." />
      </View>
    );
  }
  return (
    <FlatList
      data={districtStore.districts}
      extraData={selected}
      keyExtractor={(district) => district}
      renderItem={({ item }) => (
        <SelectRow label={item} selected={item === selected} onPress={() => onSelect(item)} />
      )}
    />
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
});
