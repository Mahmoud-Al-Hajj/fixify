import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import { confirmDestructive } from '@/lib/confirm';
import { formatDate, formatDay, formatTime } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { jobStatusView, visitStatusLabel } from '@/lib/jobStatus';
import { DetailRow } from '@/screens/shared/DetailRow';
import { JobPhotoGroups } from '@/screens/shared/JobPhotoGroups';
import { JobTimeline } from '@/screens/shared/JobTimeline';
import { jobPhotosStore } from '@/stores/JobPhotosStore';
import { JOB_NOT_FOUND_MESSAGE, jobStore } from '@/stores/JobStore';
import { jobTimelineStore } from '@/stores/JobTimelineStore';
import { theme } from '@/theme/theme';

import { QuoteCard } from './QuoteCard';

export interface JobScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

function confirmCancel(): void {
  confirmDestructive({
    title: 'Cancel this job?',
    message: 'The provider will see that you cancelled.',
    confirmLabel: 'Cancel job',
    keepLabel: 'Keep job',
    onConfirm: () => jobStore.cancel(),
  });
}

// "Scheduled appointments with tasker.png", Task Info: who, what, when and
// where, then the visits, the price and the customer's actions; a quote waiting
// on the customer moves up under the status. Fetched again
// on every visit, on pull, and after every action.
export const JobScreen = observer(function JobScreen({ jobId }: JobScreenProps) {
  useFocusEffect(
    useCallback(() => {
      if (jobId !== null) {
        jobStore.open(jobId);
        jobPhotosStore.open(jobId);
        jobTimelineStore.open(jobId);
      }
    }, [jobId]),
  );

  const store = jobStore;
  // Until open() runs, the store may still hold the previous job.
  const isCurrent = jobId !== null && store.jobId === jobId;
  const job = isCurrent ? store.job : null;

  if (jobId === null || job === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <View style={styles.state}>
          {jobId === null ? (
            <EmptyState message={JOB_NOT_FOUND_MESSAGE} />
          ) : isCurrent && store.error ? (
            <ErrorState
              message={store.error}
              onRetry={() => store.refresh()}
              retrying={store.isLoading}
            />
          ) : (
            <Spinner accessibilityLabel="Loading the job" />
          )}
        </View>
      </Screen>
    );
  }

  const status = jobStatusView(job.status, job.priceStatus, REQUEST_ACTOR_ROLE.CUSTOMER);
  const price = store.quotedPrice;
  const { actionInFlight } = store;
  const quoteBusy =
    actionInFlight === 'accept' || actionInFlight === 'decline' ? actionInFlight : null;
  // A price waiting on the customer is the one decision here, so it leads,
  // with the answer's error under it; an agreed price stays with the record.
  const quoteFirst = store.canRespondToQuote;
  const quote =
    price !== null ? (
      <QuoteCard
        price={price}
        isRevision={store.isRevisedQuote}
        reason={job.revisionReason}
        parts={store.parts}
        canRespond={quoteFirst}
        requestedStart={job.requestedStart}
        busy={quoteBusy}
        slotTakenMessage={store.slotTaken ? store.actionError : null}
        onAccept={() => store.acceptQuote()}
        onDecline={() => store.declineQuote()}
        onPickTime={() =>
          router.push({
            pathname: '/providers/[id]',
            params: {
              id: job.providerId,
              categoryId: String(job.categoryId),
              retimeJobId: job.id,
            },
          })
        }
      />
    ) : null;
  // The slot-taken message is in the quote card, next to its way out.
  const actionNotice =
    store.actionError && !store.slotTaken ? <Notice message={store.actionError} /> : null;

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={store.isLoading}
            onRefresh={() => {
              store.refresh();
              jobPhotosStore.load();
              jobTimelineStore.load();
            }}
          />
        }>
        {store.error ? <Notice message={store.error} /> : null}
        <StatusBand label={status.label} color={status.color} background={status.background} />
        {/* Keyed by its text, so each confirmed change fades in and is read out. */}
        {store.headline !== null ? (
          <View accessibilityLiveRegion="polite">
            <Card key={store.headline} variant="flat">
              <View style={styles.section}>
                <Typography variant="bodyLMedium" color="text.heading">
                  {store.headline}
                </Typography>
                {store.canReview ? (
                  <Button
                    label="Leave a review"
                    fullWidth
                    onPress={() =>
                      router.push({ pathname: '/review/[id]', params: { id: job.id } })
                    }
                  />
                ) : null}
              </View>
            </Card>
          </View>
        ) : null}
        {quoteFirst ? quote : null}
        {quoteFirst ? actionNotice : null}

        <View style={styles.section}>
          <View style={styles.person}>
            <Avatar name={job.otherPartyName} size="sm" />
            <Typography variant="bodyLMedium" color="text.heading">
              {job.otherPartyName}
            </Typography>
          </View>
          <Typography variant="heading6Semibold" color="text.heading">
            {job.categoryName}
          </Typography>
          {job.requestedStart !== null ? (
            <>
              <DetailRow label="Asked for" value={formatDay(job.requestedStart)} />
              <DetailRow label="Time" value={formatTime(job.requestedStart)} />
            </>
          ) : null}
          <DetailRow label="Address" value={job.addressText} />
          {job.isUrgent ? <DetailRow label="Urgency" value="Urgent" /> : null}
        </View>

        <View style={styles.section}>
          <Typography variant="heading7Bold" color="text.heading">
            Job details
          </Typography>
          <Typography variant="bodyM" color="text.secondary">
            {job.description}
          </Typography>
        </View>

        {job.visits.length > 0 ? (
          <View style={styles.section}>
            <Typography variant="heading7Bold" color="text.heading">
              Visits
            </Typography>
            {job.visits.map((visit) => (
              <DetailRow
                key={visit.id}
                label={`${formatDay(visit.scheduledStart)}, ${formatTime(visit.scheduledStart)} – ${formatTime(visit.scheduledEnd)}`}
                value={visitStatusLabel(visit.status)}
              />
            ))}
          </View>
        ) : null}

        {/* The provider's before and after photos, once there are any. */}
        {jobPhotosStore.photos.length > 0 ? (
          <View style={styles.section}>
            <Typography variant="heading7Bold" color="text.heading">
              Photos
            </Typography>
            <JobPhotoGroups
              photosByKind={jobPhotosStore.photosByKind}
              photoSource={(url) => jobPhotosStore.photoSource(url)}
            />
          </View>
        ) : null}

        {quoteFirst ? null : quote}
        {job.paidAt !== null ? (
          <DetailRow label="Paid in cash" value={formatDate(job.paidAt)} />
        ) : null}

        {quoteFirst ? null : actionNotice}

        {jobTimelineStore.isEmpty ? null : (
          <View style={styles.section}>
            <Typography variant="heading7Bold" color="text.heading">
              Timeline
            </Typography>
            <JobTimeline
              rows={store.timeline}
              isLoading={jobTimelineStore.isLoading}
              error={jobTimelineStore.error}
            />
          </View>
        )}

        <View style={styles.section}>
          <Button
            label="Call"
            accessibilityLabel={`Call ${job.otherPartyName}`}
            variant="outlinePrimary"
            leftIcon={<Icon name="call-outline" color="primary.default" />}
            fullWidth
            onPress={() => store.call()}
          />
          {store.callError ? (
            <Typography variant="bodyM" color="status.error">
              {store.callError}
            </Typography>
          ) : null}
          {store.canCancel ? (
            <Button
              label="Cancel this job"
              variant="destructive"
              leftIcon={<Icon name="close" color="status.error" />}
              fullWidth
              loading={actionInFlight === 'cancel'}
              disabled={actionInFlight !== null}
              onPress={confirmCancel}
            />
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  section: {
    gap: theme.spacing.sm,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
});
