import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import { Screen } from '@/components/ui/Screen';
import { DistrictList } from '@/screens/shared/account/DistrictList';
import { districtStore } from '@/stores/app/DistrictStore';

// No Figma frame; built from tokens. The list comes from the server, so it
// is fetched on every visit.
export const DistrictPickerScreen = observer(function DistrictPickerScreen() {
  useFocusEffect(
    useCallback(() => {
      void districtStore.load();
    }, []),
  );

  function choose(district: string): void {
    districtStore.select(district);
    router.back();
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <DistrictList selected={districtStore.selected} onSelect={choose} />
    </Screen>
  );
});
