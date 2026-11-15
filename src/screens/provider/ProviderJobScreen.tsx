import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChatBubble } from '@/components/ui/ChatBubble';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import { confidenceLabel } from '@/lib/confidence';
import { confirmDestructive } from '@/lib/confirm';
import { formatDate, formatDay, formatDuration, formatTime } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { jobStatusView } from '@/lib/jobStatus';
import { formatPrice } from '@/lib/price';
import { JobCompletedSheet } from '@/screens/provider/JobCompletedSheet';
import { JobFooterAction } from '@/screens/provider/JobFooterAction';
import { JobPhotosSection } from '@/screens/provider/JobPhotosSection';
import { DetailRow } from '@/screens/shared/DetailRow';
import { DetailSkeleton } from '@/screens/shared/DetailSkeleton';
import { VisitRows } from '@/screens/shared/VisitRows';
import { JobTimeline } from '@/screens/shared/JobTimeline';
import { NextStepCard } from '@/screens/shared/NextStepCard';
import { PartRows } from '@/screens/shared/PartRows';
import { PinMap } from '@/screens/shared/PinMap';
import { VisitProposal } from '@/screens/shared/VisitProposal';
import { jobPhotosStore } from '@/stores/JobPhotosStore';
import { jobTimelineStore } from '@/stores/JobTimelineStore';
import { providerJobStore, REQUEST_NOT_FOUND_MESSAGE } from '@/stores/ProviderJobStore';
import { theme } from '@/theme/theme';

export interface ProviderJobScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

function confirmDecline(): void {
  confirmDestructive({
    title: 'Decline this request?',
    message: "The customer will see that you can't take this job.",
    confirmLabel: 'Decline',
    keepLabel: 'Keep request',
    onConfirm: () => providerJobStore.reject(),
  });
}

function confirmCancel(): void {
  confirmDestructive({
    title: 'Cancel this job?',
    message: 'The customer will see that you cancelled.',
    confirmLabel: 'Cancel job',
    keepLabel: 'Keep job',
    onConfirm: () => providerJobStore.cancel(),
  });
}

// A job as its provider reads it. No provider design exists, so it borrows
// the customer's: the profile card ("Tasker's Profile.png") for who and when,
// then Task Info's titled sections ("Scheduled appointments with tasker.png")
// for where, the problem, the AI's read, the customer's photos and the
// visits. The AI part is labelled a suggestion, with its confidence.
// Fetched again on every visit, on pull, and after every action.
export const ProviderJobScreen = observer(function ProviderJobScreen({
  jobId,
}: ProviderJobScreenProps) {
  useFocusEffect(
    useCallback(() => {
      if (jobId !== null) {
        providerJobStore.open(jobId);
        jobPhotosStore.open(jobId);
        jobTimelineStore.open(jobId);
      }
    }, [jobId]),
  );

  const store = providerJobStore;
  // Until open() runs, the store may still hold the previous job.
  const isCurrent = store.isOpen(jobId);
  const job = isCurrent ? store.job : null;

  if (jobId === null || job === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {jobId === null ? (
          <LoadState>
            <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
          </LoadState>
        ) : isCurrent && store.error ? (
          <LoadState>
            <ErrorState
              message={store.error}
              onRetry={() => store.refresh()}
              retrying={store.isLoading}
            />
          </LoadState>
        ) : (
          <DetailSkeleton accessibilityLabel="Loading the job" lead="profile" />
        )}
      </Screen>
    );
  }

  const status = jobStatusView(job.status, job.priceStatus, REQUEST_ACTOR_ROLE.PROVIDER);
  const { diagnosis, customerMessages, priceSummary, askedFor, pin } = store;
  const when: ProfileStat[] =
    askedFor === null
      ? []
      : [
          { value: formatDay(askedFor), label: 'Asked for', icon: 'calendar-outline' },
          { value: formatTime(askedFor), label: 'Time', icon: 'time-outline' },
        ];

  return (
    <Screen
      // The footer pads the bottom inset while it shows.
      edges={store.hasFooterAction ? ['right', 'left'] : ['right', 'bottom', 'left']}
      background="surface.background"
      entering="none">
      {/* Which job this is, still in view once the header card scrolls away. */}
      <Stack.Screen options={{ title: job.categoryName }} />
      <Page
        refreshing={store.pull.isPulling}
        onRefresh={() =>
          store.pull.run(() =>
            Promise.all([store.refresh(), jobPhotosStore.load(), jobTimelineStore.load()]),
          )
        }>
        {store.error ? <Notice message={store.error} /> : null}

        <View style={styles.top}>
          <StatusBand label={status.label} color={status.color} background={status.background} />
          {store.nextStep !== null ? (
            <NextStepCard text={store.nextStep} tone={store.nextStepTone} />
          ) : null}
          <ProfileHeader name={job.otherPartyName} subtitle={job.categoryName} stats={when} />
        </View>

        <Section title="Where" variant="card">
          <View style={styles.iconRow}>
            <Icon name="location-outline" size="sm" color="textMuted.subtle" />
            <View style={styles.grow}>
              <Typography variant="body" color="text.heading">
                {job.addressText}
              </Typography>
            </View>
          </View>
          {job.addressDetails !== null ? (
            <Typography variant="body" color="text.secondary">
              {job.addressDetails}
            </Typography>
          ) : null}
          {job.isUrgent ? <DetailRow label="Urgency" value="Urgent" /> : null}
          {/* Only a booking with a pin: older ones show the address alone. */}
          {pin !== null ? (
            <>
              <PinMap
                pin={pin}
                press={{
                  onPress: () => store.openDirections(),
                  accessibilityLabel: "Map of the job's location. Opens directions",
                }}
              />
              <Button
                label="Directions"
                variant="outlinePrimary"
                fullWidth
                leftIcon={<Icon name="navigate-outline" size="sm" color="primary.default" />}
                onPress={() => store.openDirections()}
                accessibilityLabel="Directions in Google Maps"
              />
              {store.directionsError ? <Notice message={store.directionsError} /> : null}
            </>
          ) : null}
        </Section>

        <Section title="The problem" variant="card">
          <Typography variant="body" color="text.secondary">
            {job.description}
          </Typography>
        </Section>

        {diagnosis !== null ? (
          <Section title="AI diagnosis" variant="card">
            <Typography variant="labelSmall" color="secondary.ink">
              {store.isLateDiagnosis
                ? 'AI suggestion, arrived after booking'
                : 'AI suggestion, check it on site'}
            </Typography>
            <Typography variant="titleSmall" color="text.heading">
              {diagnosis.title}
            </Typography>
            <DetailRow label="Confidence" value={confidenceLabel(diagnosis.confidence)} />
            <DetailRow label="Suggested trade" value={diagnosis.category ?? 'None fits'} />
            <DetailRow label="Time on site" value={formatDuration(diagnosis.durationMinutes)} />
            {diagnosis.isUrgent ? <DetailRow label="Urgency" value="Urgent" /> : null}
            <Typography variant="body" color="text.secondary">
              {diagnosis.explanation}
            </Typography>
            {diagnosis.safetyNote !== null ? <Notice message={diagnosis.safetyNote} /> : null}
          </Section>
        ) : null}

        {customerMessages.length > 0 ? (
          <Section title="From the customer">
            {customerMessages.map((message) => (
              <ChatBubble
                key={message.id}
                side="start"
                text={message.body}
                photos={message.photos.map((photo) => ({
                  key: String(photo.id),
                  source: store.photoSource(photo.url),
                }))}
                time={formatTime(message.createdAt)}
              />
            ))}
          </Section>
        ) : null}

        {job.visits.length > 0 ? (
          <Section title="Visits" variant="card">
            <VisitRows
              visits={job.visits}
              next={store.nextVisit}
              onAddToCalendar={store.canAddToCalendar ? () => store.addToCalendar() : undefined}
              calendarError={store.calendarError}
            />
            {store.canProposeTime ? (
              <Link
                label="Propose a new time"
                disabled={store.actionInFlight !== null}
                onPress={() =>
                  router.push({ pathname: '/move-visit/[id]', params: { id: job.id } })
                }
              />
            ) : null}
            {store.proposal !== null ? (
              <VisitProposal
                proposal={store.proposal}
                name={job.otherPartyName}
                busy={store.timeAnswerBusy}
                disabled={store.actionInFlight !== null}
                error={store.timeError}
                onAccept={() => store.acceptTime()}
                onDecline={() => store.declineTime()}
                onWithdraw={() => store.withdrawTime()}
              />
            ) : null}
            {store.canAddFollowUp ? (
              <Link
                label="Add a follow-up visit"
                disabled={store.actionInFlight !== null}
                onPress={() => router.push({ pathname: '/follow-up/[id]', params: { id: job.id } })}
              />
            ) : null}
          </Section>
        ) : null}

        {store.canEditParts || store.parts.length > 0 ? (
          <Section title="Parts" variant="card">
            {store.parts.length > 0 ? (
              <PartRows items={store.parts} />
            ) : (
              <Typography variant="body" color="textMuted.default">
                No parts listed yet.
              </Typography>
            )}
            {store.canEditParts ? (
              <Link
                label="Edit parts list"
                disabled={store.actionInFlight !== null}
                onPress={() => router.push({ pathname: '/parts/[id]', params: { id: job.id } })}
              />
            ) : null}
          </Section>
        ) : null}

        {store.canAddPhotos ? <JobPhotosSection /> : null}

        {priceSummary !== null ? (
          <Section title="Price" variant="card">
            {/* The price leads, as on the customer's quote card (approved 2026-11-11). */}
            <View style={styles.figure}>
              <Typography variant="overline" color="textMuted.default">
                {priceSummary.label}
              </Typography>
              <Typography variant="headline" color="primary.default">
                {formatPrice(priceSummary.price)}
              </Typography>
            </View>
            {store.revisionSent !== null ? (
              <DetailRow label="New price sent" value={formatPrice(store.revisionSent)} />
            ) : null}
            {job.paidAt !== null ? (
              <DetailRow label="Paid in cash" value={formatDate(job.paidAt)} />
            ) : null}
            {/* Extra work found mid-job; Mark as complete stays the main action. */}
            {store.canRevise ? (
              <Link
                label="Revise the price"
                disabled={store.actionInFlight !== null}
                onPress={() => router.push({ pathname: '/quote/[id]', params: { id: job.id } })}
              />
            ) : null}
          </Section>
        ) : null}

        {jobTimelineStore.isEmpty ? null : (
          <Section title="Timeline" variant="card">
            <JobTimeline
              rows={store.timeline}
              isLoading={jobTimelineStore.isLoading}
              error={jobTimelineStore.error}
            />
          </Section>
        )}

        {/* Can't be undone, so it is quiet; it still asks first. */}
        {store.canReject ? (
          <Link
            label={store.actionInFlight === 'reject' ? 'Declining…' : 'Decline this request'}
            variant="destructive"
            disabled={store.actionInFlight !== null}
            onPress={confirmDecline}
          />
        ) : null}
        {store.canCancel ? (
          <Link
            label={store.actionInFlight === 'cancel' ? 'Cancelling…' : 'Cancel this job'}
            variant="destructive"
            disabled={store.actionInFlight !== null}
            onPress={confirmCancel}
          />
        ) : null}
      </Page>

      <JobFooterAction jobId={job.id} />
      <JobCompletedSheet />
    </Screen>
  );
});

const styles = StyleSheet.create({
  top: {
    gap: theme.spacing.sm,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
  },
  grow: {
    flex: 1,
  },
  figure: {
    gap: theme.spacing.xs,
  },
});
