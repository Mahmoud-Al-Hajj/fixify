import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { DistrictList } from '@/screens/shared/account/DistrictList';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';
import { districtStore } from '@/stores/app/DistrictStore';
import { theme } from '@/theme/theme';

// The provider's district, borrowed from the customer's district picker. The
// check mark is the saved value, so it moves only once the server confirms; a
// tap saves and goes back. A failed save returns to the list under the error.
export const ProviderAreaScreen = observer(function ProviderAreaScreen() {
  useFocusEffect(
    useCallback(() => {
      void districtStore.load();
      availabilityStore.openArea();
    }, []),
  );

  const store = availabilityStore;

  async function choose(district: string): Promise<void> {
    if (await store.setArea(district)) router.back();
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      {store.areaError ? (
        <View style={styles.notice}>
          <Notice message={store.areaError} />
        </View>
      ) : null}
      {store.isSavingArea ? (
        <View style={styles.saving}>
          <Spinner accessibilityLabel="Saving your district" />
        </View>
      ) : (
        <DistrictList selected={store.profile?.area ?? null} onSelect={choose} />
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  notice: {
    padding: theme.spacing.lg,
  },
  saving: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
});
