import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/ui/Footer';
import { Notice } from '@/components/ui/Notice';
import { confirmAction } from '@/lib/confirm';
import { formatDay, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { providerJobStore } from '@/stores/provider-jobs/ProviderJobStore';

// Completing can't be undone, and it opens the job to the customer's review.
function confirmComplete(): void {
  confirmAction({
    title: 'Mark this job complete?',
    message: 'The customer can then review it.',
    confirmLabel: 'Mark complete',
    keepLabel: 'Not yet',
    onConfirm: () => void providerJobStore.complete(),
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
    onConfirm: () => void providerJobStore.start(),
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
    onConfirm: () => void store.markPaid(),
  });
}

export interface JobFooterActionProps {
  jobId: string;
}

// The one next step for the provider, fixed below the scroll in thumb reach
// like the profile's Book bar: quote a pending job, start a booked one,
// complete one under way, then record the cash. Nothing once it's all done.
// An action's error shows here, next to the button that failed and in view
// whatever the scroll; decline and cancel end the scroll just above it.
export const JobFooterAction = observer(function JobFooterAction({ jobId }: JobFooterActionProps) {
  // A refused answer to a new time shows with the proposal instead.
  const error = providerJobStore.otherActionError;
  if (!providerJobStore.hasFooterAction()) return null;
  return (
    <Footer>
      {error !== null ? <Notice message={error} /> : null}
      {nextStepButton(jobId)}
    </Footer>
  );
});

function nextStepButton(jobId: string): ReactNode {
  const store = providerJobStore;
  const busy = store.isBusy;
  if (store.canQuote()) {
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
        // A missed visit's question asks above; this is its yes.
        label={store.isMissed() ? 'Yes, start it now' : store.startLabel}
        fullWidth
        disabled={busy}
        loading={store.isStarting}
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
        loading={store.isCompleting}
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
        loading={store.isMarkingPaid}
        onPress={confirmMarkPaid}
      />
    );
  }
  return null;
}
