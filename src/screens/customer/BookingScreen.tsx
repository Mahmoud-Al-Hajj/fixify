import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { ListGroup } from '@/components/ui/ListGroup';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { SuccessMark } from '@/components/ui/SuccessMark';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDuration, formatTime, formatTimeRange } from '@/lib/dateTime';
import { BookingPinPreview } from '@/screens/customer/BookingPinPreview';
import { BookingSummaryCard } from '@/screens/customer/BookingSummaryCard';
import { DetailRow } from '@/screens/shared/DetailRow';
import { bookingFormStore, MAX_DIRECTIONS_LENGTH } from '@/stores/BookingFormStore';
import { theme } from '@/theme/theme';

// Booking the time chosen on a profile. No Figma frame; built from tokens.
// Success is shown only from the server's 201.
export const BookingScreen = observer(function BookingScreen() {
  const store = bookingFormStore;
  const { draft } = store;

  // Reset on unmount, not on Done: dismissAll() navigates only after the next
  // commit, so resetting on press re-rendered this screen as the no-draft
  // state while it was still showing.
  useEffect(() => () => bookingFormStore.leave(), []);

  if (draft === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <View style={styles.state}>
          <EmptyState message="Choose a time on the provider's profile first." />
          <Button
            label="Go back"
            fullWidth
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        </View>
      </Screen>
    );
  }

  const { created, conflictRequestId } = store;
  if (created !== null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        {/* Scrolls only when a large font makes it taller than the screen. */}
        <ScrollView contentContainerStyle={styles.state}>
          <View style={styles.centered}>
            <SuccessMark announcement="Request sent" />
          </View>
          <Typography variant="title" color="text.heading" align="center">
            Request sent
          </Typography>
          <Typography variant="body" color="textMuted.default" align="center">
            {draft.providerName} will reply with a quote.
          </Typography>
          <Card variant="flat">
            <BookingSummaryCard providerName={draft.providerName} categoryName={draft.categoryName}>
              {created.requestedStart !== null ? (
                <>
                  <DetailRow label="Day" value={formatDay(created.requestedStart)} />
                  <DetailRow label="Time" value={formatTime(created.requestedStart)} />
                </>
              ) : null}
              <DetailRow label="Address" value={created.addressText} />
              {/* From the server's 201: the pin it stored, not the form's (move 2). */}
              {created.latitude !== null ? (
                <MetaRow icon="location-outline" text="Pinned on the map" />
              ) : null}
            </BookingSummaryCard>
          </Card>
          <Button
            label="See your job"
            fullWidth
            onPress={() => {
              router.dismissAll();
              router.push({ pathname: '/jobs/[id]', params: { id: created.id } });
            }}
          />
          <Button
            label="Done"
            variant="outlinePrimary"
            fullWidth
            onPress={() => router.dismissAll()}
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <FormScrollView align="top">
        <Card>
          <BookingSummaryCard providerName={draft.providerName} categoryName={draft.categoryName}>
            <DetailRow label="Day" value={formatDay(draft.start)} />
            <DetailRow label="Time" value={formatTimeRange(draft.start, draft.end)} />
            <DetailRow label="Length" value={formatDuration(draft.durationMinutes)} />
          </BookingSummaryCard>
        </Card>

        {/* From a session, the customer's own messages are the description. */}
        {store.isFromSession ? null : (
          <TextInput
            label="Describe the problem"
            placeholder="What's wrong, and where in your home?"
            value={store.description}
            onChangeText={(value) => store.setDescription(value)}
            error={store.descriptionError}
            multiline
          />
        )}
        <TextInput
          label="Address"
          placeholder="Area, street, building, floor"
          value={store.address}
          onChangeText={(value) => store.setAddress(value)}
          error={store.addressError}
        />
        <BookingPinPreview pin={store.pin} onPress={() => router.push('/book-pin')} />
        <TextInput
          label="Directions for the provider"
          placeholder="Building, floor, a landmark"
          value={store.addressDetails}
          onChangeText={(value) => store.setAddressDetails(value)}
          error={store.addressDetailsError}
          helperText={store.directionsCount}
          maxLength={MAX_DIRECTIONS_LENGTH}
          multiline
        />
        <ListGroup>
          <SwitchRow
            label="Urgent"
            supporting="Tells the provider this can't wait"
            value={store.isUrgent}
            onValueChange={() => store.toggleUrgent()}
          />
        </ListGroup>

        {store.error ? <Notice message={store.error} /> : null}
        {conflictRequestId !== null ? (
          // Sending again would be refused the same way: the way out is that
          // booking, or another time.
          <>
            <Button
              label="Open that booking"
              fullWidth
              onPress={() => {
                router.dismissAll();
                router.push({ pathname: '/jobs/[id]', params: { id: conflictRequestId } });
              }}
            />
            <Button
              label="Choose another time"
              variant="outlinePrimary"
              fullWidth
              onPress={() => router.back()}
            />
          </>
        ) : (
          <Button
            label="Send request"
            fullWidth
            loading={store.isSubmitting}
            onPress={() => store.submit()}
          />
        )}
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
  },
  centered: {
    alignItems: 'center',
  },
});
