import { router, Stack } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { FlatList } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { LoadState } from '@/components/ui/LoadState';
import { Screen } from '@/components/ui/Screen';
import { SelectRow } from '@/components/ui/SelectRow';
import { timeLabel } from '@/lib/workingHours';
import {
  workingHoursFormStore,
  type HoursField,
} from '@/stores/provider-profile/WorkingHoursFormStore';

export interface WorkingHoursTimeScreenProps {
  // Null when the route's field isn't start or end.
  field: HoursField | null;
  // The day whose time this is; undefined for the time every day shares, null
  // when the route's weekday isn't 0–6.
  weekday?: number | null;
}

// A working-hours time, picked from a list as the district is
// (DistrictPickerScreen). End lists only times after Start. Opens at the
// current time; picking one goes back to the form.
export const WorkingHoursTimeScreen = observer(function WorkingHoursTimeScreen({
  field,
  weekday,
}: WorkingHoursTimeScreenProps) {
  const listRef = useRef<FlatList<string>>(null);
  const store = workingHoursFormStore;
  // Null for a bad route or a closed day.
  const selected = field === null || weekday === null ? null : store.selectedTime(field, weekday);

  if (field === null || weekday === null || selected === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <LoadState>
          <EmptyState message="Pick a start or end time on the working hours screen." />
        </LoadState>
      </Screen>
    );
  }

  // Narrowed past null here, so the picker below keeps the types.
  const day = weekday;
  const which = field;
  const options = store.timeOptions(which, day);
  const selectedIndex = Math.max(0, options.indexOf(selected));

  function choose(time: string): void {
    store.setTime(which, day, time);
    router.back();
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <Stack.Screen options={{ title: which === 'start' ? 'Start time' : 'End time' }} />
      <FlatList
        ref={listRef}
        data={options}
        extraData={selected}
        keyExtractor={(time) => time}
        // Every row rendered from the start, then scrolled to the current time:
        // initialScrollIndex without getItemLayout left the rows above it
        // unrendered. Rows are one height, so the average places it exactly.
        initialNumToRender={options.length}
        onContentSizeChange={(_, height) =>
          listRef.current?.scrollToOffset({
            offset: (height / options.length) * selectedIndex,
            animated: false,
          })
        }
        renderItem={({ item }) => (
          <SelectRow
            label={timeLabel(item)}
            selected={item === selected}
            onPress={() => choose(item)}
          />
        )}
      />
    </Screen>
  );
});
