import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import { REJECT_REASON } from '@/lib/enums';
import {
  ReasonPage,
  ReasonPageUnavailable,
  type ReasonOption,
} from '@/screens/shared/cancel/ReasonPage';
import { providerJobStore } from '@/stores/provider-jobs/ProviderJobStore';

export interface DeclineReturnScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// In the server's order (fixify-server src/constants/reject-reason.ts).
const REASONS: readonly ReasonOption[] = [
  { value: REJECT_REASON.NOT_RELATED_TO_MY_WORK, label: "It isn't about my earlier work" },
  { value: REJECT_REASON.CANNOT_COME, label: "I can't come" },
  { value: REJECT_REASON.OTHER, label: 'Other' },
];

// Declining a return visit: the server needs a reason, which the customer
// sees. A normal request is declined from a dialog instead. Back to the job
// once the server took it; the job refetches on focus.
export const DeclineReturnScreen = observer(function DeclineReturnScreen({
  jobId,
}: DeclineReturnScreenProps) {
  const store = providerJobStore;

  useFocusEffect(
    useCallback(() => {
      providerJobStore.openDecline();
    }, []),
  );

  const job = store.jobFor(jobId);
  const submitting = store.declineSubmit.isSubmitting;
  // A decline the server took keeps the form until the screen has gone.
  if (job === null || !store.isReturnVisit || (!store.canReject && !submitting)) {
    return <ReasonPageUnavailable message="This request can't be declined now." />;
  }

  const name = job.otherPartyName;
  const send = async () => {
    if (await store.reject()) router.back();
  };

  return (
    <ReasonPage
      title="Decline this return visit?"
      message={`${name} asked you to come back about your earlier job. They'll see your reason.`}
      question="Why are you declining?"
      options={REASONS}
      form={store.declineForm}
      otherPartyName={name}
      error={store.declineError}
      submitLabel="Decline"
      submitting={submitting}
      onSubmit={() => void send()}
    />
  );
});
