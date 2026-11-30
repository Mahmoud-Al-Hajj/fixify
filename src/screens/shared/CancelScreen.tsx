import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Link } from '@/components/ui/Link';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { cancelReasonLabel } from '@/lib/cancelWindow';
import { REQUEST_ACTOR_ROLE, type RequestActorRole } from '@/lib/enums';
import { jobStore } from '@/stores/JobStore';
import { providerJobStore } from '@/stores/ProviderJobStore';
import { theme } from '@/theme/theme';

export interface CancelScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
  role: RequestActorRole;
}

const REASON_QUESTION = 'Why are you cancelling?';
const BACK_TO_JOB = { label: 'Back to the job', onPress: () => router.back() };

// Cancelling a job, on either side: what is lost (the confirm's words,
// lib/cancelText), why, and one red button; this screen is the confirm. No
// design exists; it borrows the quote form's layout. Inside the cancel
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
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>
          <EmptyState
            message="This job can't be cancelled now."
            icon="close-circle-outline"
            action={BACK_TO_JOB}
          />
        </LoadState>
      </Screen>
    );
  }

  const { form } = choice;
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
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView align="top">
        <View style={styles.section}>
          <Typography variant="title" color="text.heading">
            {prompt.title}
          </Typography>
          <Typography variant="body" color="textMuted.default">
            {prompt.message}
          </Typography>
        </View>

        <Section title={REASON_QUESTION} variant="card">
          <ChipRow accessibilityLabel={REASON_QUESTION} selection="single">
            {choice.reasons().map((reason) => (
              <Chip
                key={reason}
                label={cancelReasonLabel(reason, name)}
                selected={form.reason === reason}
                selection="single"
                disabled={submitting}
                onPress={() => form.select(reason)}
              />
            ))}
          </ChipRow>
          {form.reasonError ? (
            <Typography variant="bodySmall" color="status.error">
              {form.reasonError}
            </Typography>
          ) : null}
        </Section>

        <TextInput
          label={form.noteRequired ? 'Say why' : 'Anything to add (optional)'}
          value={form.note}
          onChangeText={(text) => form.setNote(text)}
          error={form.noteError}
          helperText={`${name} will see this.`}
          editable={!submitting}
          multiline
        />

        {jobs.cancelError ? <Notice message={jobs.cancelError} /> : null}
        <Button
          label="Cancel job"
          variant="destructive"
          fullWidth
          loading={submitting}
          onPress={() => void send()}
        />
        {prompt.offersNewTime ? (
          <Link label="Propose a new time instead" disabled={submitting} onPress={proposeInstead} />
        ) : null}
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.sm,
  },
});
