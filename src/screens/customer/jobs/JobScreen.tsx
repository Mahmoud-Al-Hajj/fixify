import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Link } from '@/components/ui/Link';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { LoadState } from '@/components/ui/LoadState';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { PhotoGrid } from '@/components/ui/PhotoGrid';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { StatusBand } from '@/components/ui/StatusBand';
import { StatusSteps } from '@/components/ui/StatusSteps';
import { Typography } from '@/components/ui/Typography';
import { confirmDestructive } from '@/lib/confirm';
import { formatDay, formatDayAtTime, formatTime } from '@/lib/dateTime';
import { DETAIL_STATE } from '@/lib/detailState';
import { JOB_STEPS, jobStep } from '@/lib/jobStatus';
import { formatPrice } from '@/lib/price';
import { CallButton } from '@/screens/shared/pieces/CallButton';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';
import { DetailSkeleton } from '@/screens/shared/pieces/DetailSkeleton';
import { DiagnosisSection } from '@/screens/shared/diagnosis/DiagnosisSection';
import { VisitRows } from '@/screens/shared/jobs/VisitRows';
import { JobPhotoGroups } from '@/screens/shared/jobs/JobPhotoGroups';
import { JobRecordCard } from '@/screens/shared/jobs/JobRecordCard';
import { JobTimeline } from '@/screens/shared/jobs/JobTimeline';
import { NextStepCard } from '@/screens/shared/jobs/NextStepCard';
import { openIntake } from '@/screens/customer/intake/openIntake';
import { VisitProposal } from '@/screens/shared/jobs/VisitProposal';
import { WhereSection } from '@/screens/shared/jobs/WhereSection';
import { jobPhotosStore } from '@/stores/jobs/JobPhotosStore';
import { JOB_NOT_FOUND_MESSAGE, jobStore } from '@/stores/jobs/JobStore';
import { jobTimelineStore } from '@/stores/jobs/JobTimelineStore';
import { theme } from '@/theme/theme';

import { QuoteCard } from './QuoteCard';

export interface JobScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// The Cancel screen is the confirm: what is lost, why, a new time instead
// when the visit can still move.
function openCancel(): void {
  const id = jobStore.job?.id;
  if (id !== undefined) router.push({ pathname: '/cancel/[id]', params: { id } });
}

// Declining a first quote can't be taken back; the provider decides whether to
// send another. A revision's "Keep agreed price" leaves the job as it was, so
// it isn't asked about.
function declineQuote(name: string): void {
  if (jobStore.isRevisedQuote) {
    void jobStore.declineQuote();
    return;
  }
  confirmDestructive({
    title: 'Decline this quote?',
    message: `${name} may send a new price, or you can cancel the request.`,
    confirmLabel: 'Decline quote',
    keepLabel: 'Keep quote',
    onConfirm: () => void jobStore.declineQuote(),
  });
}

// A new time for a pending job is picked on the provider's profile, which
// sends it back to the job.
function pickNewTime(job: { id: string; providerId: string; categoryId: number }): void {
  router.push({
    pathname: '/providers/[id]',
    params: { id: job.providerId, categoryId: String(job.categoryId), retimeJobId: job.id },
  });
}

// The quote the server just took: it restates
// the deal, when and how much, from the job as refetched.
const AcceptedSheet = observer(function AcceptedSheet() {
  const store = jobStore;
  const { accepted, job, nextVisit } = store;
  const name = job?.otherPartyName ?? 'Your provider';
  const price = job?.price ?? null;
  return (
    <Sheet
      visible={accepted !== null}
      onClose={() => store.dismissAccepted()}
      title={accepted === 'newPrice' ? 'New price agreed' : "You're booked"}
      variant="success"
      closeLabel="Done">
      {accepted === 'newPrice' ? (
        <Typography variant="body" color="text.heading" align="center">
          {store.isFreeJob
            ? `${name} will carry on for free.`
            : `${name} will carry on at ${price === null ? 'the new price' : formatPrice(price)}, paid in cash when the job's done.`}
        </Typography>
      ) : (
        <>
          <Typography variant="body" color="text.heading" align="center">
            {nextVisit !== null
              ? `${name} will come on ${formatDayAtTime(nextVisit.scheduledStart)}.`
              : `${name} has your booking.`}
          </Typography>
          {price !== null ? (
            <Typography variant="body" color="textMuted.default" align="center">
              {store.isFreeJob
                ? "Nothing to pay: it's a free return visit."
                : `You'll pay ${formatPrice(price)} in cash when the job's done.`}
            </Typography>
          ) : null}
        </>
      )}
    </Sheet>
  );
});

// "Scheduled appointments with tasker.png", Task Info: who, what, when and
// where, then the visits, the price and the customer's actions; a quote waiting
// on the customer moves up under the status. Fetched again
// on every visit, on pull, and after every action.
export const JobScreen = observer(function JobScreen({ jobId }: JobScreenProps) {
  useFocusEffect(
    useCallback(() => {
      if (jobId !== null) {
        void jobStore.open(jobId);
        void jobPhotosStore.open(jobId);
        void jobTimelineStore.open(jobId);
      }
    }, [jobId]),
  );

  const store = jobStore;
  const job = store.jobFor(jobId);
  const viewState = store.viewState(jobId);

  if (job === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {viewState === DETAIL_STATE.MISSING ? (
          <LoadState>
            <EmptyState message={JOB_NOT_FOUND_MESSAGE} />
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
          <DetailSkeleton accessibilityLabel="Loading the job" lead="summary" />
        )}
      </Screen>
    );
  }

  const status = store.statusView;
  const step = jobStep(job.status);
  const price = store.quotedPrice;
  const { askedFor, returnVisitRow } = store;
  const cancelHint = store.cancelChoice.hint(job.otherPartyName);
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
        paidAt={job.paidAt}
        busy={store.quoteBusy}
        retimeMessage={store.retimeMessage()}
        onAccept={() => store.acceptQuote()}
        onDecline={() => declineQuote(job.otherPartyName)}
        onPickTime={() => pickNewTime(job)}
      />
    ) : null;
  const pendingTimeNotice = store.pendingTimeNotice();
  const headline = store.headline();
  const slip = store.slip();
  // The slot-taken message is in the quote card, next to its way out.
  const actionNotice = store.otherActionError ? <Notice message={store.otherActionError} /> : null;
  const { record } = store;
  const pair = jobPhotosStore.comparePair;
  // Done and paid, the before and after moves up into the record.
  const compare =
    record !== null && pair !== null
      ? {
          before: jobPhotosStore.photoSource(pair.before.url),
          after: jobPhotosStore.photoSource(pair.after.url),
        }
      : null;
  const reviewButton = (
    <Button
      label="Leave a review"
      fullWidth
      onPress={() => router.push({ pathname: '/review/[id]', params: { id: job.id } })}
    />
  );

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background" entering="none">
      {/* Which job this is, still in view once the card scrolls away. */}
      <Stack.Screen options={{ title: job.categoryName }} />
      <Page
        refreshing={store.pull.isPulling}
        onRefresh={() =>
          store.pull.run(() =>
            Promise.all([store.refresh(), jobPhotosStore.load(), jobTimelineStore.load()]),
          )
        }>
        {store.error ? <Notice message={store.error} /> : null}
        {/* The status and what happens next read as one group, as on the provider's. */}
        <View style={styles.top}>
          {status !== null ? (
            <StatusBand label={status.label} color={status.color} background={status.background} />
          ) : null}
          {step !== null ? <StatusSteps steps={JOB_STEPS} current={step} /> : null}
          {store.canDescribeAgain ? (
            <Button label="Describe the problem again to book" fullWidth onPress={openIntake} />
          ) : null}
          {record !== null ? (
            <JobRecordCard record={record} compare={compare}>
              {job.hasReview ? (
                <MetaRow icon="checkmark-circle-outline" text="You reviewed this job" />
              ) : (
                <>
                  <Typography variant="body" color="text.heading">
                    How did {job.otherPartyName} do?
                  </Typography>
                  {reviewButton}
                </>
              )}
            </JobRecordCard>
          ) : headline !== null ? (
            <NextStepCard text={headline} tone={store.nextStepTone}>
              {store.canReview ? reviewButton : null}
            </NextStepCard>
          ) : null}
        </View>
        {pendingTimeNotice !== null ? (
          <>
            <Notice tone="warning" message={pendingTimeNotice} />
            <Link
              label="Pick a new time"
              disabled={store.isBusy}
              onPress={() => pickNewTime(job)}
            />
          </>
        ) : null}
        {quoteFirst ? quote : null}
        {quoteFirst ? actionNotice : null}

        {/* Who, what, when and where, with the call next to the person. */}
        <Card variant="flat">
          <View style={styles.section}>
            <View style={styles.person}>
              <Avatar name={job.otherPartyName} size="sm" />
              <Typography variant="label" color="text.heading">
                {job.otherPartyName}
              </Typography>
            </View>
            <Typography variant="title" color="text.heading">
              {job.categoryName}
            </Typography>
            {askedFor !== null ? (
              <>
                <DetailRow label="Asked for" value={formatDay(askedFor)} />
                <DetailRow label="Time" value={formatTime(askedFor)} />
              </>
            ) : null}
            <CallButton
              name={job.otherPartyName}
              onPress={() => store.call()}
              error={store.callError}
            />
          </View>
        </Card>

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
                router.push({ pathname: '/jobs/[id]', params: { id: returnVisitRow.requestId } })
              }
            />
          </ListGroup>
        ) : null}

        <WhereSection
          address={job.addressText}
          directions={job.addressDetails}
          isUrgent={job.isUrgent}>
          {job.latitude !== null ? (
            <MetaRow icon="location-outline" text="Pinned on the map" />
          ) : null}
        </WhereSection>

        <Section title="Job details" variant="card">
          <Typography variant="body" color="text.heading">
            {job.description}
          </Typography>
          {/* The photos sent while describing the problem; tap one for full screen. */}
          {store.photos.length > 0 ? (
            <PhotoGrid
              photos={store.photos.map((photo) => ({
                key: String(photo.id),
                source: store.photoSource(photo.url),
              }))}
            />
          ) : null}
        </Section>

        {store.diagnosis !== null ? (
          <DiagnosisSection
            diagnosis={store.diagnosis}
            observations={store.observations}
            photoSource={(url) => store.photoSource(url)}
            spotHint="Show where in your photo"
            note={
              store.isLateDiagnosis
                ? 'Arrived after you booked. Your provider confirms on site.'
                : 'What the AI read from your description. Your provider confirms on site.'
            }
          />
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
                onPress={() => router.push({ pathname: '/new-time/[id]', params: { id: job.id } })}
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
          </Section>
        ) : null}

        {/* The provider's before and after photos, once there are any, or why they couldn't load. */}
        {jobPhotosStore.photos.length > 0 ? (
          <Section title="Photos" variant="card">
            <JobPhotoGroups
              photosByKind={jobPhotosStore.photosByKind}
              comparePair={record !== null ? null : jobPhotosStore.comparePair}
              photoSource={(url) => jobPhotosStore.photoSource(url)}
            />
          </Section>
        ) : jobPhotosStore.error !== null ? (
          // A failed load, not an empty one; pulling the job tries again.
          <Section title="Photos" variant="card">
            <Notice message={jobPhotosStore.error} />
          </Section>
        ) : null}

        {quoteFirst ? null : quote}

        {quoteFirst ? null : actionNotice}

        {jobTimelineStore.isEmpty ? null : (
          <Section title="Timeline" variant="card">
            <JobTimeline
              rows={store.timeline}
              isLoading={jobTimelineStore.isLoading}
              error={jobTimelineStore.error}
            />
          </Section>
        )}

        {/* Can't be undone and rarely wanted, so it is quiet; it still asks first. */}
        {store.canCancel ? (
          <View style={styles.cancel}>
            <Link
              label={store.isCancelling ? 'Cancelling…' : 'Cancel this job'}
              variant="destructive"
              disabled={store.isBusy}
              onPress={openCancel}
            />
            {cancelHint !== null ? (
              <Typography variant="bodySmall" color="textMuted.default">
                {cancelHint}
              </Typography>
            ) : null}
          </View>
        ) : null}
      </Page>
      <AcceptedSheet />
    </Screen>
  );
});

const styles = StyleSheet.create({
  top: {
    gap: theme.spacing.md,
  },
  section: {
    gap: theme.spacing.sm,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  cancel: {
    gap: theme.spacing.xs,
  },
});
