import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import type { ReasonForm } from '@/helpers/ReasonForm';
import { theme } from '@/theme/theme';

export interface ReasonOption {
  value: string;
  label: string;
}

export interface ReasonPageProps {
  title: string;
  // What is lost, under the title.
  message: string;
  question: string;
  // The form's own reasons, worded for this side.
  options: readonly ReasonOption[];
  form: ReasonForm<string>;
  // The other party's name: they see the note.
  otherPartyName: string;
  // The server's refusal, above the button.
  error: string | null;
  submitLabel: string;
  submitting: boolean;
  onSubmit: () => void;
  // Below the button, such as a way out other than this action.
  children?: ReactNode;
}

// A job action that needs a reason the other party sees: cancelling, or
// declining a return visit. This page is the confirm: what is lost, why
// (single choice, with a note: helpers/ReasonForm), and one red button. No
// design exists; it borrows the quote form's layout.
export const ReasonPage = observer(function ReasonPage({
  title,
  message,
  question,
  options,
  form,
  otherPartyName,
  error,
  submitLabel,
  submitting,
  onSubmit,
  children,
}: ReasonPageProps) {
  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView align="top">
        <View style={styles.section}>
          <Typography variant="title" color="text.heading">
            {title}
          </Typography>
          <Typography variant="body" color="textMuted.default">
            {message}
          </Typography>
        </View>

        <Section title={question} variant="card">
          <ChipRow accessibilityLabel={question} selection="single">
            {options.map(({ value, label }) => (
              <Chip
                key={value}
                label={label}
                selected={form.reason === value}
                selection="single"
                disabled={submitting}
                onPress={() => form.select(value)}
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
          helperText={`${otherPartyName} will see this.`}
          editable={!submitting}
          multiline
        />

        {error ? <Notice message={error} /> : null}
        <Button
          label={submitLabel}
          variant="destructive"
          fullWidth
          loading={submitting}
          onPress={onSubmit}
        />
        {children}
      </FormScrollView>
    </Screen>
  );
});

export interface ReasonPageUnavailableProps {
  message: string;
}

// The job moved on (or isn't loaded): nothing to send, back to the job.
export function ReasonPageUnavailable({ message }: ReasonPageUnavailableProps) {
  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <LoadState>
        <EmptyState
          message={message}
          icon="close-circle-outline"
          action={{ label: 'Back to the job', onPress: () => router.back() }}
        />
      </LoadState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.sm,
  },
});
