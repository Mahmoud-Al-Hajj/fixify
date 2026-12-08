import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { LoadState } from '@/components/ui/LoadState';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { StatusBand } from '@/components/ui/StatusBand';
import { StatusSteps } from '@/components/ui/StatusSteps';
import { Typography } from '@/components/ui/Typography';
import { chooseAction, confirmDestructive, notify } from '@/lib/confirm';
import { formatDate, formatDay, formatTime } from '@/lib/dateTime';
import { DETAIL_STATE } from '@/lib/detailState';
import { JOB_STEPS, jobStep } from '@/lib/jobStatus';
import { formatPrice } from '@/lib/price';
import { JobCompletedSheet } from '@/screens/provider/jobs/JobCompletedSheet';
import { JobFooterAction } from '@/screens/provider/jobs/JobFooterAction';
import { JobPhotosSection } from '@/screens/provider/jobs/JobPhotosSection';
import { CallButton } from '@/screens/shared/pieces/CallButton';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';
import { DetailSkeleton } from '@/screens/shared/pieces/DetailSkeleton';
import { DiagnosisSection } from '@/screens/shared/diagnosis/DiagnosisSection';
import { VisitRows } from '@/screens/shared/jobs/VisitRows';
import { JobRecordCard } from '@/screens/shared/jobs/JobRecordCard';
import { JobTimeline } from '@/screens/shared/jobs/JobTimeline';
import { MessageBubble } from '@/screens/shared/jobs/MessageBubble';
import { NextStepCard } from '@/screens/shared/jobs/NextStepCard';
import { PartRows } from '@/screens/shared/jobs/PartRows';
import { PinMap } from '@/screens/shared/map/PinMap';
import { VisitProposal } from '@/screens/shared/jobs/VisitProposal';
import { WhereSection } from '@/screens/shared/jobs/WhereSection';
import { jobPhotosStore } from '@/stores/jobs/JobPhotosStore';
import { jobTimelineStore } from '@/stores/jobs/JobTimelineStore';
import {
  providerJobStore,
  REQUEST_NOT_FOUND_MESSAGE,
} from '@/stores/provider-jobs/ProviderJobStore';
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
    onConfirm: () => void providerJobStore.reject(),
  });
}

// A job under way first asks whether any work was done.
function confirmCancel(): void {
  if (providerJobStore.asksWorkDone) {
    chooseAction({
      title: 'Was any work done?',
      message:
        'If you did some of the work, mark the job complete instead, so it can be paid and reviewed.',
      keepLabel: 'Keep job',
      choices: [
        { label: 'Yes, some was done', onPress: suggestComplete },
        { label: 'No, cancel it', onPress: confirmCancelJob },
      ],
    });
    return;
  }
  confirmCancelJob();
}

// Work was done: complete the job, after a new price if it changed.
function suggestComplete(): void {
  const store = providerJobStore;
  const blocker = store.completeBlocker;
  if (blocker !== null) {
    notify('Mark it complete instead', blocker);
    return;
  }
  // This dialog is the complete's confirm, so it says what the footer's does.
  const complete = { label: 'Mark complete', onPress: () => void store.complete() };
  const jobId = store.job?.id;
  chooseAction({
    title: 'Mark it complete instead?',
    message: store.canRevise
      ? "If the price changed, send the new price first. Once complete, the customer can review it. This can't be undone."
      : "The customer can then review it. This can't be undone.",
    keepLabel: 'Not yet',
    choices:
      store.canRevise && jobId !== undefined
        ? [
            {
              label: 'Send a new price',
              onPress: () => router.push({ pathname: '/quote/[id]', params: { id: jobId } }),
            },
            complete,
          ]
        : [complete],
  });
}

// The Cancel screen is the confirm: what is lost, why, a new time instead
// when the visit can still move.
function confirmCancelJob(): void {
  const id = providerJobStore.job?.id;
  if (id !== undefined) router.push({ pathname: '/cancel-job/[id]', params: { id } });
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
        void providerJobStore.open(jobId);
        void jobPhotosStore.open(jobId);
        void jobTimelineStore.open(jobId);
      }
      return () => providerJobStore.blur();
    }, [jobId]),
  );

  const store = providerJobStore;
  const job = store.jobFor(jobId);
  const viewState = store.viewState(jobId);

  if (job === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {viewState === DETAIL_STATE.MISSING ? (
          <LoadState>
            <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
          </LoadState>
        ) : viewState === DETAIL_STATE.ERROR && store.error !== null ? (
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

  const status = store.statusView;
  const step = jobStep(job.status);
  const pastTimeNotice = store.pastTimeNotice();
  const nextStep = store.nextStep();
  const slip = store.slip();
  const missed = store.isMissed();
  const cancelHint = store.cancelChoice.hint(job.otherPartyName);
  const { diagnosis, customerMessages, priceSummary, askedFor, pin, record, returnVisitRow } =
    store;
  const pair = jobPhotosStore.comparePair;
  // Done and paid, the before and after moves up into the record.
  const compare =
    record !== null && pair !== null
      ? {
          before: jobPhotosStore.photoSource(pair.before.url),
          after: jobPhotosStore.photoSource(pair.after.url),
        }
      : null;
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
      edges={store.hasFooterAction() ? ['right', 'left'] : ['right', 'bottom', 'left']}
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
          {status !== null ? (
            <StatusBand label={status.label} color={status.color} background={status.background} />
          ) : null}
          {step !== null ? <StatusSteps steps={JOB_STEPS} current={step} /> : null}
          {record !== null ? (
            <JobRecordCard record={record} compare={compare}>
              {job.hasReview ? (
                <MetaRow icon="checkmark-circle-outline" text="The customer left a review" />
              ) : null}
            </JobRecordCard>
          ) : nextStep !== null ? (
            <NextStepCard text={nextStep} tone={store.nextStepTone()}>
              {/* A missed visit's question: "Yes, start it now" is the footer's
                  button; the other answer moves it. */}
              {missed && store.canProposeTimeNow() ? (
                <Button
                  label="No, propose a new time"
                  variant="secondary"
                  fullWidth
                  disabled={store.isBusy}
                  onPress={() =>
                    router.push({ pathname: '/move-visit/[id]', params: { id: job.id } })
                  }
                />
              ) : null}
            </NextStepCard>
          ) : null}
          {pastTimeNotice !== null ? <Notice tone="warning" message={pastTimeNotice} /> : null}
          <ProfileHeader name={job.otherPartyName} subtitle={job.categoryName} stats={when} />
          <CallButton
            name={job.otherPartyName}
            onPress={() => void store.call()}
            error={store.callError}
          />
        </View>

        {/* The job this return visit is for: a request of its own. */}
        {returnVisitRow !== null ? (
          <ListGroup>
            <ListRow
              title={returnVisitRow.title}
              supporting={returnVisitRow.supporting}
              leadingIcon="return-up-back-outline"
              actionLabel="Open"
              accessibilityLabel={`${returnVisitRow.title}. Open that job`}
              onPress={() =>
                router.push({
                  pathname: '/requests/[id]',
                  params: { id: returnVisitRow.requestId },
                })
              }
            />
          </ListGroup>
        ) : null}

        <WhereSection
          address={job.addressText}
          directions={job.addressDetails}
          isUrgent={job.isUrgent}>
          {/* Only a booking with a pin: older ones show the address alone. */}
          {pin !== null ? (
            <>
              <PinMap
                pin={pin}
                press={{
                  onPress: () => void store.openDirections(),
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
        </WhereSection>

        <Section title="The problem" variant="card">
          <Typography variant="body" color="text.heading">
            {job.description}
          </Typography>
        </Section>

        {diagnosis !== null ? (
          <DiagnosisSection
            diagnosis={diagnosis}
            observations={store.observations}
            photoSource={(url) => store.photoSource(url)}
            spotHint="Show where in the customer's photo"
            note={
              store.isLateDiagnosis
                ? 'AI suggestion, arrived after booking'
                : 'AI suggestion, check it on site'
            }
          />
        ) : null}

        {customerMessages.length > 0 ? (
          <Section title="From the customer">
            {customerMessages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                side="start"
                photoSource={(url) => store.photoSource(url)}
                voiceNoteFor={(item) => store.voiceNoteFor(item)}
              />
            ))}
          </Section>
        ) : null}

        {job.visits.length > 0 ? (
          <Section title="Visits" variant="card">
            <VisitRows
              visits={job.visits}
              next={store.nextVisit}
              slip={slip}
              onAddToCalendar={store.canAddToCalendar ? () => store.addToCalendar() : undefined}
              calendarError={store.calendarError}
            />
            {store.canProposeTimeNow() ? (
              <Link
                label="Propose a new time"
                disabled={store.isBusy}
                onPress={() =>
                  router.push({ pathname: '/move-visit/[id]', params: { id: job.id } })
                }
              />
            ) : null}
            {store.proposal !== null ? (
              <VisitProposal
                proposal={store.proposal}
                expired={store.proposalExpired()}
                name={job.otherPartyName}
                busy={store.timeAnswerBusy}
                disabled={store.isBusy}
                error={store.timeError}
                onAccept={() => store.acceptTime()}
                onDecline={() => store.declineTime()}
                onWithdraw={() => store.withdrawTime()}
              />
            ) : null}
            {store.canAddFollowUp ? (
              <Link
                label="Add a follow-up visit"
                disabled={store.isBusy}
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
                disabled={store.isBusy}
                onPress={() => router.push({ pathname: '/parts/[id]', params: { id: job.id } })}
              />
            ) : null}
          </Section>
        ) : null}

        {store.canAddPhotos ? <JobPhotosSection showsCompare={record === null} /> : null}

        {priceSummary !== null ? (
          <Section title="Price" variant="card">
            {/* The price leads, as on the customer's quote card. */}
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
                disabled={store.isBusy}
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
            label={store.isRejecting ? 'Declining…' : 'Decline this request'}
            variant="destructive"
            disabled={store.isBusy}
            onPress={
              store.isReturnVisit
                ? () => router.push({ pathname: '/decline/[id]', params: { id: job.id } })
                : confirmDecline
            }
          />
        ) : null}
        {store.canCancel ? (
          <View style={styles.cancel}>
            <Link
              label={store.isCancelling ? 'Cancelling…' : 'Cancel this job'}
              variant="destructive"
              disabled={store.isBusy}
              onPress={confirmCancel}
            />
            {cancelHint !== null ? (
              <Typography variant="bodySmall" color="textMuted.default">
                {cancelHint}
              </Typography>
            ) : null}
          </View>
        ) : null}
      </Page>

      <JobFooterAction jobId={job.id} />
      <JobCompletedSheet />
    </Screen>
  );
});

const styles = StyleSheet.create({
  top: {
    gap: theme.spacing.md,
  },
  figure: {
    gap: theme.spacing.xs,
  },
  cancel: {
    gap: theme.spacing.xs,
  },
});
