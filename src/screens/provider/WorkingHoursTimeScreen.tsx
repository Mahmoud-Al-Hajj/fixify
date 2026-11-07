import { router, Stack } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SelectRow } from '@/components/ui/SelectRow';
import { timeLabel } from '@/lib/workingHours';
import { workingHoursFormStore } from '@/stores/WorkingHoursFormStore';
import { theme } from '@/theme/theme';

export interface WorkingHoursTimeScreenProps {
  // Null when the route's field isn't start or end.
  field: 'start' | 'end' | null;
}

// A working-hours time, picked from a list as the district is
// (DistrictPickerScreen). End lists only times after Start. Opens at the
// current time; picking one goes back to the form.
export const WorkingHoursTimeScreen = observer(function WorkingHoursTimeScreen({
  field,
}: WorkingHoursTimeScreenProps) {
  const listRef = useRef<FlatList<string>>(null);
  const store = workingHoursFormStore;

  if (field === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <View style={styles.state}>
          <EmptyState message="Pick a start or end time on the working hours screen." />
        </View>
      </Screen>
    );
  }

  const isStart = field === 'start';
  const options = isStart ? store.startOptions : store.endOptions;
  const selected = isStart ? store.startTime : store.endTime;

  function choose(time: string): void {
    if (isStart) store.setStart(time);
    else store.setEnd(time);
    router.back();
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <Stack.Screen options={{ title: isStart ? 'Start time' : 'End time' }} />
      <FlatList
        ref={listRef}
        data={options}
        extraData={selected}
        keyExtractor={(time) => time}
        initialScrollIndex={Math.max(0, options.indexOf(selected))}
        // Rows are one height, so the average places the current time exactly.
        onScrollToIndexFailed={({ index, averageItemLength }) =>
          listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false })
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

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
});
