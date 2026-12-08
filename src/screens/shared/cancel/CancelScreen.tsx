import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import { Link } from '@/components/ui/Link';
import { cancelReasonLabel } from '@/lib/cancelWindow';
import { REQUEST_ACTOR_ROLE, type RequestActorRole } from '@/lib/enums';
import { ReasonPage, ReasonPageUnavailable } from '@/screens/shared/cancel/ReasonPage';
import { jobStore } from '@/stores/jobs/JobStore';
import { providerJobStore } from '@/stores/provider-jobs/ProviderJobStore';

export interface CancelScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
  role: RequestActorRole;
}

// Cancelling a job, on either side: what is lost (the confirm's words,
// lib/cancelText), why, and one red button (ReasonPage). Inside the cancel
// window only Other is offered, with a note. Back to the job once the server
// took it; the job refetches on focus and shows Cancelled.
export const CancelScreen = observer(function CancelScreen({ jobId, role }: CancelScreenProps) {
  // The job screen underneath holds this job while the form is open.
  const jobs = role === REQUEST_ACTOR_ROLE.CUSTOMER ? jobStore : providerJobStore;
  const choice = jobs.cancelChoice;

  useFocusEffect(
    useCallback(() => {
      choice.open();
    }, [choice]),
  );

  const job = jobs.jobFor(jobId);
  const prompt = jobs.cancelPrompt();
  const submitting = choice.submit.isSubmitting;
  // A cancel the server took keeps the form until the screen has gone.
  if (job === null || prompt === null || (!jobs.canCancel && !submitting)) {
    return <ReasonPageUnavailable message="This job can't be cancelled now." />;
  }

  const name = job.otherPartyName;
  const id = job.id;
  const send = async () => {
    if (await jobs.cancel()) router.back();
  };
  const proposeInstead = () =>
    router.replace({
      pathname: role === REQUEST_ACTOR_ROLE.CUSTOMER ? '/new-time/[id]' : '/move-visit/[id]',
      params: { id },
    });

  return (
    <ReasonPage
      title={prompt.title}
      message={prompt.message}
      question="Why are you cancelling?"
      options={choice.reasons().map((reason) => ({
        value: reason,
        label: cancelReasonLabel(reason, name),
      }))}
      form={choice.form}
      otherPartyName={name}
      error={jobs.cancelError}
      submitLabel="Cancel job"
      submitting={submitting}
      onSubmit={() => void send()}>
      {prompt.offersNewTime ? (
        <Link label="Propose a new time instead" disabled={submitting} onPress={proposeInstead} />
      ) : null}
    </ReasonPage>
  );
});
