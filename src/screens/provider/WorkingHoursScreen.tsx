import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Typography } from '@/components/ui/Typography';
import { WEEKDAYS, windowLabel } from '@/lib/workingHours';
import { HoursTimeRow } from '@/screens/provider/HoursTimeRow';
import { workingHoursFormStore } from '@/stores/WorkingHoursFormStore';
import { theme } from '@/theme/theme';

// Back to the home once the server stored the hours; it shows them.
async function save(): Promise<void> {
  if (await workingHoursFormStore.submit()) {
    router.back();
  }
}

// What saving would lose of the stored hours, in the current mode.
function lossNote(sameEveryDay: boolean): string {
  return sameEveryDay
    ? ' Your days had different hours. Saving sets these hours for every day you pick.'
    : ' One of your days had two sets of hours. Saving keeps the first.';
}

// One window for the days picked as chips.
const SharedHours = observer(function SharedHours() {
  const store = workingHoursFormStore;
  return (
    <>
      <Section title="Days you work">
        <View style={styles.days}>
          {WEEKDAYS.map(({ weekday, label }) => (
            <Chip
              key={weekday}
              label={label}
              selected={store.isWorkDay(weekday)}
              onPress={() => store.toggleDay(weekday)}
            />
          ))}
        </View>
        {store.days.length === 0 ? (
          <Typography variant="bodySmall" color="textMuted.default">
            With no days, customers can&apos;t book you.
          </Typography>
        ) : null}
      </Section>

      <Section title="Hours">
        <ListGroup>
          <HoursTimeRow field="start" label="Start" time={store.startTime} />
          <HoursTimeRow field="end" label="End" time={store.endTime} />
        </ListGroup>
      </Section>
    </>
  );
});

// The week, one row per day, each opening that day's hours.
const WeekHours = observer(function WeekHours() {
  const store = workingHoursFormStore;
  return (
    <Section title="Your week">
      <ListGroup>
        {WEEKDAYS.map(({ weekday, name }) => {
          const window = store.perDay[weekday];
          const hours = window ? windowLabel(window) : 'Closed';
          return (
            <ListRow
              key={weekday}
              leadingIcon="calendar-outline"
              title={name}
              value={hours}
              actionLabel="Change"
              onPress={() =>
                router.push({ pathname: '/hours-day', params: { weekday: String(weekday) } })
              }
              accessibilityLabel={`${name}, ${hours}. Change`}
            />
          );
        })}
      </ListGroup>
    </Section>
  );
});

// The provider's working hours: one window for the days they work, or each
// day's own. No design exists; it borrows the booking form's sections and the
// Account's switch row. Opened once per visit, so coming back from a day or a
// time list keeps the draft.
export const WorkingHoursScreen = observer(function WorkingHoursScreen() {
  useEffect(() => {
    workingHoursFormStore.open();
  }, []);

  const store = workingHoursFormStore;
  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <ScrollView contentContainerStyle={styles.content}>
        <Typography variant="body" color="textMuted.default">
          Customers can book times inside these hours.
          {store.losesStoredHours ? lossNote(store.sameEveryDay) : ''}
        </Typography>

        <ListGroup>
          <SwitchRow
            label="Same hours every day"
            supporting={
              store.sameEveryDay
                ? 'Turn off to set each day on its own.'
                : 'Turning on uses one set of hours for every day.'
            }
            value={store.sameEveryDay}
            onValueChange={(on) => store.setSameEveryDay(on)}
          />
        </ListGroup>

        {store.sameEveryDay ? <SharedHours /> : <WeekHours />}

        {store.error ? <Notice message={store.error} /> : null}
        <Button label="Save hours" fullWidth loading={store.isSubmitting} onPress={save} />
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
