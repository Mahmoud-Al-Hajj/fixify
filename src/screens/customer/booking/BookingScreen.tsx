import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Link } from '@/components/ui/Link';
import { ListGroup } from '@/components/ui/ListGroup';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { SuccessMark } from '@/components/ui/SuccessMark';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDuration, formatTime, formatTimeRange } from '@/lib/dateTime';
import { BookingPinPreview } from '@/screens/customer/booking/BookingPinPreview';
import { BookingSummaryCard } from '@/screens/customer/booking/BookingSummaryCard';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';
import { bookingFormStore, MAX_DIRECTIONS_LENGTH } from '@/stores/booking/BookingFormStore';
import { theme } from '@/theme/theme';

// Booking the time chosen on a profile. No Figma frame; built from tokens.
// Success is shown only from the server's 201.
export const BookingScreen = observer(function BookingScreen() {
  const store = bookingFormStore;
  const { draft } = store;

  // Checks for a job this may be a return visit for. Reset on unmount, not on
  // Done: dismissAll() navigates only after the next commit, so resetting on
  // press re-rendered this screen as the no-draft state while it was still
  // showing.
  useEffect(() => {
    void bookingFormStore.loadReturnMatch();
    return () => bookingFormStore.leave();
  }, []);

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
            {store.sentLine}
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

        {/* A job with this provider in this trade finished under 24 h ago:
            the answer decides whether this asks for a return visit. */}
        {store.returnQuestion !== null ? (
          <Card variant="flat">
            <View style={styles.section}>
              <Typography variant="body" color="text.heading">
                {store.returnQuestion}
              </Typography>
              <ChipRow accessibilityLabel="Is this a return visit?" selection="single">
                <Chip
                  label="Yes, the work wasn't right"
                  selected={store.isReturnVisit === true}
                  selection="single"
                  onPress={() => store.answerReturnVisit(true)}
                />
                <Chip
                  label="No, something new"
                  selected={store.isReturnVisit === false}
                  selection="single"
                  onPress={() => store.answerReturnVisit(false)}
                />
              </ChipRow>
              {store.returnVisitError ? (
                <Typography variant="bodySmall" color="status.error">
                  {store.returnVisitError}
                </Typography>
              ) : null}
              {store.returnVisitHint !== null ? (
                <Typography variant="bodySmall" color="textMuted.default">
                  {store.returnVisitHint}
                </Typography>
              ) : null}
            </View>
          </Card>
        ) : null}
        {store.matchError !== null ? (
          <View style={styles.section}>
            <Typography variant="bodySmall" color="textMuted.default">
              {store.matchError}
            </Typography>
            <Link
              label="Try again"
              disabled={store.isCheckingMatch}
              onPress={() => store.loadReturnMatch()}
            />
          </View>
        ) : null}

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
          <Button
            label="Open that booking"
            variant="outlinePrimary"
            fullWidth
            onPress={() => {
              router.dismissAll();
              router.push({ pathname: '/jobs/[id]', params: { id: conflictRequestId } });
            }}
          />
        ) : null}
        <Button
          label="Send request"
          fullWidth
          loading={store.isSubmitting || store.isCheckingMatch}
          onPress={() => store.submit()}
        />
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
  section: {
    gap: theme.spacing.sm,
  },
});
