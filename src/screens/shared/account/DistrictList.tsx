import { observer } from 'mobx-react-lite';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { SelectRow } from '@/components/ui/SelectRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { LOAD_STATE } from '@/lib/loadState';
import { districtStore } from '@/stores/app/DistrictStore';
import { theme } from '@/theme/theme';

interface DistrictListProps {
  selected: string | null;
  onSelect: (district: string) => void;
}

const SKELETON_ROWS = [
  { key: 'first', width: 'long' },
  { key: 'second', width: 'short' },
  { key: 'third', width: 'long' },
  { key: 'fourth', width: 'short' },
  { key: 'fifth', width: 'long' },
  { key: 'sixth', width: 'short' },
  { key: 'seventh', width: 'long' },
  { key: 'eighth', width: 'short' },
] as const;

// The districts' first load: a line in each row's own padding, where the
// names will be. One stop for a screen reader.
function DistrictsSkeleton() {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading districts">
      {SKELETON_ROWS.map(({ key, width }) => (
        <View key={key} style={styles.row}>
          <Skeleton shape="line" variant="body" width={width} />
        </View>
      ))}
    </View>
  );
}

// The server's districts as a single-choice list, for the customer's search
// district and the provider's own. The screen loads districtStore on focus.
export const DistrictList = observer(function DistrictList({
  selected,
  onSelect,
}: DistrictListProps) {
  const state = districtStore.loadState;
  if (state === LOAD_STATE.ERROR && districtStore.error !== null) {
    return (
      <LoadState>
        <ErrorState
          message={districtStore.error}
          onRetry={() => districtStore.load()}
          retrying={districtStore.isLoading}
        />
      </LoadState>
    );
  }
  if (state === LOAD_STATE.LOADING) {
    return <DistrictsSkeleton />;
  }
  if (state === LOAD_STATE.EMPTY) {
    return (
      <LoadState>
        <EmptyState message="No districts are available right now." />
      </LoadState>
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

// SelectRow's own height and padding, so each line sits where a name will.
const styles = StyleSheet.create({
  row: {
    minHeight: theme.touchTarget,
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
});
