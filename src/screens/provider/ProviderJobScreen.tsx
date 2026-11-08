import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChatBubble } from '@/components/ui/ChatBubble';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { Notice } from '@/components/ui/Notice';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import { confidenceLabel } from '@/lib/confidence';
import { choosePhotoSource, confirmAction, confirmDestructive } from '@/lib/confirm';
import { formatDate, formatDay, formatDuration, formatTime } from '@/lib/dateTime';
import { PHOTO_KIND, REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { jobStatusView, visitStatusLabel } from '@/lib/jobStatus';
import { formatPrice } from '@/lib/price';
import { DetailRow } from '@/screens/shared/DetailRow';
import { JobPhotoGroups } from '@/screens/shared/JobPhotoGroups';
import { JobTimeline } from '@/screens/shared/JobTimeline';
import { PartRows } from '@/screens/shared/PartRows';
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

const ADD_PHOTO_KINDS = [
  { kind: PHOTO_KIND.BEFORE, name: 'before' },
  { kind: PHOTO_KIND.AFTER, name: 'after' },
] as const;

function addPhotos({ kind, name }: (typeof ADD_PHOTO_KINDS)[number]): void {
  choosePhotoSource({
    title: `Add ${name} photos`,
    onCamera: () => jobPhotosStore.addFromCamera(kind),
    onLibrary: () => jobPhotosStore.addFromLibrary(kind),
  });
}

// The provider's before and after photos of the job, and adding more: one
// batch at a time, with one sending state.
const PhotosSection = observer(function PhotosSection() {
  const photos = jobPhotosStore;
  return (
    <Section title="Photos">
      {photos.photos.length > 0 ? (
        <JobPhotoGroups
          photosByKind={photos.photosByKind}
          photoSource={(url) => photos.photoSource(url)}
        />
      ) : photos.isLoading ? (
        <Spinner accessibilityLabel="Loading the job's photos" />
      ) : (
        <Typography variant="bodyM" color="textMuted.default">
          {photos.error ?? 'No photos yet. Show the customer the job before and after.'}
        </Typography>
      )}
      <View style={styles.photoActions}>
        {ADD_PHOTO_KINDS.map((add) => (
          <View key={add.kind} style={styles.grow}>
            <Button
              label={`Add ${add.name}`}
              variant="outlinePrimary"
              fullWidth
              loading={photos.sendingKind === add.kind}
              disabled={!photos.canAdd}
              onPress={() => addPhotos(add)}
            />
          </View>
        ))}
      </View>
      {photos.sendError ? (
        <Typography variant="bodyM" color="status.error">
          {photos.sendError}
        </Typography>
      ) : null}
    </Section>
  );
});

interface FooterActionProps {
  jobId: string;
}

// The one next step for the provider, fixed below the scroll in thumb reach
// like the profile's Book bar: quote a pending job, start a booked one,
// complete one under way, then record the cash. Nothing once it's all done.
const FooterAction = observer(function FooterAction({ jobId }: FooterActionProps) {
  const button = nextStepButton(jobId);
  return button === null ? null : <View style={styles.footer}>{button}</View>;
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
        onPress={() => store.start()}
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
        onPress={() => store.markPaid()}
      />
    );
  }
  return null;
}

interface SectionProps {
  title: string;
  children: ReactNode;
}

// A section's title, styled as the customer's job screen, which follows its
// Figma frame.
function SectionTitle({ title }: { title: string }) {
  return (
    <Typography variant="heading7Bold" color="text.heading">
      {title}
    </Typography>
  );
}

// A titled white card: how the screen groups what belongs together.
function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <SectionTitle title={title} />
      <Card variant="flat">
        <View style={styles.card}>{children}</View>
      </Card>
    </View>
  );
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
  const isCurrent = jobId !== null && store.jobId === jobId;
  const job = isCurrent ? store.job : null;

  if (jobId === null || job === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <View style={styles.state}>
          {jobId === null ? (
            <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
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

  const status = jobStatusView(job.status, job.priceStatus, REQUEST_ACTOR_ROLE.PROVIDER);
  const { diagnosis, customerMessages, priceSummary } = store;
  const when: ProfileStat[] =
    job.requestedStart === null
      ? []
      : [
          { value: formatDay(job.requestedStart), label: 'Asked for', icon: 'calendar-outline' },
          { value: formatTime(job.requestedStart), label: 'Time', icon: 'time-outline' },
        ];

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

        <View style={styles.top}>
          <StatusBand label={status.label} color={status.color} background={status.background} />
          <ProfileHeader name={job.otherPartyName} subtitle={job.categoryName} stats={when} />
        </View>

        <Section title="Where">
          <View style={styles.iconRow}>
            <Icon name="location-outline" size="sm" color="textMuted.subtle" />
            <View style={styles.grow}>
              <Typography variant="bodyM" color="text.heading">
                {job.addressText}
              </Typography>
            </View>
          </View>
          {job.isUrgent ? <DetailRow label="Urgency" value="Urgent" /> : null}
        </Section>

        <Section title="The problem">
          <Typography variant="bodyM" color="text.secondary">
            {job.description}
          </Typography>
        </Section>

        {diagnosis !== null ? (
          <Section title="AI diagnosis">
            <Typography variant="captionM" color="secondary.ink">
              {store.isLateDiagnosis
                ? 'AI suggestion, arrived after booking'
                : 'AI suggestion, check it on site'}
            </Typography>
            <Typography variant="heading6" color="text.heading">
              {diagnosis.title}
            </Typography>
            <DetailRow label="Confidence" value={confidenceLabel(diagnosis.confidence)} />
            <DetailRow label="Suggested trade" value={diagnosis.category ?? 'None fits'} />
            <DetailRow label="Time on site" value={formatDuration(diagnosis.durationMinutes)} />
            {diagnosis.isUrgent ? <DetailRow label="Urgency" value="Urgent" /> : null}
            <Typography variant="bodyM" color="text.secondary">
              {diagnosis.explanation}
            </Typography>
            {diagnosis.safetyNote !== null ? <Notice message={diagnosis.safetyNote} /> : null}
          </Section>
        ) : null}

        {customerMessages.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle title="From the customer" />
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
          </View>
        ) : null}

        {job.visits.length > 0 ? (
          <Section title="Visits">
            {job.visits.map((visit) => (
              <DetailRow
                key={visit.id}
                label={`${formatDay(visit.scheduledStart)}, ${formatTime(visit.scheduledStart)} – ${formatTime(visit.scheduledEnd)}`}
                value={visitStatusLabel(visit.status)}
              />
            ))}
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
          <Section title="Parts">
            {store.parts.length > 0 ? (
              <PartRows items={store.parts} />
            ) : (
              <Typography variant="bodyM" color="textMuted.default">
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
          <Section title="Price">
            <View style={styles.spread}>
              <Typography variant="bodyM" color="textMuted.default">
                {priceSummary.label}
              </Typography>
              <Typography variant="heading6Semibold" color="primary.default">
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

        {store.actionError ? <Notice message={store.actionError} /> : null}

        {jobTimelineStore.isEmpty ? null : (
          <Section title="Timeline">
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
      </ScrollView>

      <FooterAction jobId={job.id} />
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
  top: {
    gap: theme.spacing.sm,
  },
  section: {
    gap: theme.spacing.sm,
  },
  card: {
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
  spread: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
});
