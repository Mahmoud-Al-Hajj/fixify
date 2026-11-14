import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChatBubble } from '@/components/ui/ChatBubble';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { LoadState } from '@/components/ui/LoadState';
import { Footer } from '@/components/ui/Footer';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import { confidenceLabel } from '@/lib/confidence';
import { confirmAction, confirmDestructive } from '@/lib/confirm';
import { formatDate, formatDay, formatDuration, formatTime } from '@/lib/dateTime';
import { PHOTO_KIND, REQUEST_ACTOR_ROLE, type PhotoKind } from '@/lib/enums';
import { jobStatusView } from '@/lib/jobStatus';
import { formatPrice } from '@/lib/price';
import { DetailRow } from '@/screens/shared/DetailRow';
import { DetailSkeleton } from '@/screens/shared/DetailSkeleton';
import { VisitRows } from '@/screens/shared/VisitRows';
import { JobPhotoGroups } from '@/screens/shared/JobPhotoGroups';
import { JobTimeline } from '@/screens/shared/JobTimeline';
import { NextStepCard } from '@/screens/shared/NextStepCard';
import { PartRows } from '@/screens/shared/PartRows';
import { jobPhotosStore, MAX_JOB_PHOTOS } from '@/stores/JobPhotosStore';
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

// Completing can't be undone, and it opens the job to the customer's review.
function confirmComplete(): void {
  confirmAction({
    title: 'Mark this job complete?',
    message: 'The customer can then review it.',
    confirmLabel: 'Mark complete',
    keepLabel: 'Not yet',
    onConfirm: () => providerJobStore.complete(),
  });
}

// Starting can't be undone and the customer sees it at once, so a start on
// another day than the booking asks first; on the day it starts straight away.
function confirmStart(): void {
  const start = providerJobStore.offDayStart();
  if (start === null) {
    void providerJobStore.start();
    return;
  }
  confirmAction({
    title: 'Start this job now?',
    message: `It's booked for ${formatDay(start)}, ${formatTime(start)}. The customer will see it as in progress.`,
    confirmLabel: 'Start now',
    keepLabel: 'Not yet',
    onConfirm: () => providerJobStore.start(),
  });
}

// Recorded once, with no undo, so it names who and how much.
function confirmMarkPaid(): void {
  const store = providerJobStore;
  const name = store.job?.otherPartyName ?? 'the customer';
  const price = store.job?.price ?? null;
  const amount = price === null ? '' : ` ${formatPrice(price)}`;
  confirmAction({
    title: 'Mark as paid?',
    message: `Only once ${name} has paid you${amount} in cash. This can't be undone.`,
    confirmLabel: 'Mark paid',
    keepLabel: 'Not yet',
    onConfirm: () => store.markPaid(),
  });
}

const ADD_PHOTO_KINDS = [PHOTO_KIND.BEFORE, PHOTO_KIND.AFTER] as const;

const PHOTO_KIND_NAMES: Record<PhotoKind, string> = {
  [PHOTO_KIND.BEFORE]: 'before',
  [PHOTO_KIND.AFTER]: 'after',
  [PHOTO_KIND.EXTRA]: 'extra',
};

// Where a new batch comes from, in a sheet in thumb reach, as M3 lists a few
// actions (approved 2026-11-14, step 3a).
const PhotoSourceSheet = observer(function PhotoSourceSheet() {
  const photos = jobPhotosStore;
  const kind = photos.sourceKind;
  return (
    <Sheet
      visible={kind !== null}
      onClose={() => photos.closeSource()}
      title={kind === null ? '' : `Add ${PHOTO_KIND_NAMES[kind]} photos`}>
      {kind !== null ? (
        <ListGroup>
          <ListRow
            leadingIcon="camera-outline"
            title="Take a photo"
            accessibilityLabel="Take a photo"
            onPress={() => void photos.addFromCamera(kind)}
          />
          <ListRow
            leadingIcon="images-outline"
            title="Choose from library"
            accessibilityLabel="Choose from library"
            onPress={() => void photos.addFromLibrary(kind)}
          />
        </ListGroup>
      ) : null}
    </Sheet>
  );
});

// The provider's before and after photos of the job, and adding more: one
// batch at a time, with one sending state.
const PhotosSection = observer(function PhotosSection() {
  const photos = jobPhotosStore;
  return (
    <Section title="Photos" variant="card">
      <PhotoSourceSheet />
      {photos.photos.length > 0 ? (
        <JobPhotoGroups
          photosByKind={photos.photosByKind}
          photoSource={(url) => photos.photoSource(url)}
        />
      ) : photos.isLoading ? (
        <Spinner accessibilityLabel="Loading the job's photos" />
      ) : (
        <Typography variant="body" color="textMuted.default">
          {photos.error ?? 'No photos yet. Show the customer the job before and after.'}
        </Typography>
      )}
      <View style={styles.photoActions}>
        {ADD_PHOTO_KINDS.map((kind) => (
          <View key={kind} style={styles.grow}>
            <Button
              label={`Add ${PHOTO_KIND_NAMES[kind]}`}
              variant="outlinePrimary"
              fullWidth
              loading={photos.sendingKind === kind}
              disabled={!photos.canAdd}
              onPress={() => photos.chooseSource(kind)}
            />
          </View>
        ))}
      </View>
      {photos.isFull ? (
        <Typography variant="body" color="textMuted.default" align="center">
          A job can hold up to {MAX_JOB_PHOTOS} photos.
        </Typography>
      ) : null}
      {photos.sendError ? <Notice message={photos.sendError} /> : null}
    </Section>
  );
});

// The server took Mark as complete (approved 2026-11-14, step 5d): the sheet
// hands over the next step, the cash to collect, which stays the footer's
// Mark as paid, asked about first.
const CompletedSheet = observer(function CompletedSheet() {
  const store = providerJobStore;
  const name = store.job?.otherPartyName ?? 'The customer';
  const price = store.job?.price ?? null;
  const amount = price === null ? '' : ` ${formatPrice(price)}`;
  return (
    <Sheet
      visible={store.completed}
      onClose={() => store.dismissCompleted()}
      title="Job complete"
      variant="success"
      closeLabel="Done">
      <Typography variant="body" color="text.heading" align="center">
        {name} can now review your work.
      </Typography>
      <Typography variant="body" color="textMuted.default" align="center">
        When {name} pays you{amount} in cash, mark it as paid.
      </Typography>
    </Sheet>
  );
});

interface FooterActionProps {
  jobId: string;
}

// The one next step for the provider, fixed below the scroll in thumb reach
// like the profile's Book bar: quote a pending job, start a booked one,
// complete one under way, then record the cash. Nothing once it's all done.
// An action's error shows here, next to the button that failed and in view
// whatever the scroll; decline and cancel end the scroll just above it.
const FooterAction = observer(function FooterAction({ jobId }: FooterActionProps) {
  const error = providerJobStore.actionError;
  if (!providerJobStore.hasFooterAction) return null;
  return (
    <Footer>
      {error !== null ? <Notice message={error} /> : null}
      {nextStepButton(jobId)}
    </Footer>
  );
});

function nextStepButton(jobId: string): ReactNode {
  const store = providerJobStore;
  const busy = store.actionInFlight !== null;
  if (store.canQuote) {
    return (
      <Button
        label={store.quoteButtonLabel}
        fullWidth
        disabled={busy}
        onPress={() => router.push({ pathname: '/quote/[id]', params: { id: jobId } })}
      />
    );
  }
  if (store.canStart) {
    return (
      <Button
        label={store.startLabel}
        fullWidth
        disabled={busy}
        loading={store.actionInFlight === 'start'}
        onPress={confirmStart}
      />
    );
  }
  if (store.canComplete) {
    return (
      <Button
        label="Mark as complete"
        fullWidth
        disabled={busy}
        loading={store.actionInFlight === 'complete'}
        onPress={confirmComplete}
      />
    );
  }
  if (store.canMarkPaid) {
    return (
      <Button
        label="Mark as paid (cash)"
        fullWidth
        disabled={busy}
        loading={store.actionInFlight === 'markPaid'}
        onPress={confirmMarkPaid}
      />
    );
  }
  return null;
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
  const { diagnosis, customerMessages, priceSummary, askedFor } = store;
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
            <NextStepCard text={store.nextStep} tone={store.isYourTurn ? 'action' : 'default'} />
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
          {job.isUrgent ? <DetailRow label="Urgency" value="Urgent" /> : null}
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
            <VisitRows visits={job.visits} next={store.nextVisit} />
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

        {store.canAddPhotos ? <PhotosSection /> : null}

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

        {store.canReject ? (
          <Button
            label="Decline this request"
            variant="destructive"
            leftIcon={<Icon name="close" color="status.error" />}
            fullWidth
            loading={store.actionInFlight === 'reject'}
            disabled={store.actionInFlight !== null}
            onPress={confirmDecline}
          />
        ) : null}
        {store.canCancel ? (
          <Button
            label="Cancel this job"
            variant="destructive"
            leftIcon={<Icon name="close" color="status.error" />}
            fullWidth
            loading={store.actionInFlight === 'cancel'}
            disabled={store.actionInFlight !== null}
            onPress={confirmCancel}
          />
        ) : null}
      </Page>

      <FooterAction jobId={job.id} />
      <CompletedSheet />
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
  photoActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  figure: {
    gap: theme.spacing.xs,
  },
});
