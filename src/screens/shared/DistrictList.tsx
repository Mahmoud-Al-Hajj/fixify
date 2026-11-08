import { observer } from 'mobx-react-lite';
import { FlatList } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { SelectRow } from '@/components/ui/SelectRow';
import { Spinner } from '@/components/ui/Spinner';
import { districtStore } from '@/stores/DistrictStore';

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
      <LoadState>
        <ErrorState
          message={districtStore.error}
          onRetry={() => districtStore.load()}
          retrying={districtStore.isLoading}
        />
      </LoadState>
    );
  }
  if (!districtStore.hasLoaded) {
    return (
      <LoadState>
        <Spinner accessibilityLabel="Loading districts" />
      </LoadState>
    );
  }
  if (districtStore.isEmpty) {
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
