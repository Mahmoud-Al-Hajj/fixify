import type { IntakeDiagnosis } from '@/api/intake';
import { Notice } from '@/components/ui/Notice';
import { Section } from '@/components/ui/Section';
import { Typography } from '@/components/ui/Typography';
import { confidenceLabel } from '@/lib/confidence';
import { formatDuration } from '@/lib/dateTime';
import { DetailRow } from '@/screens/shared/DetailRow';

export interface DiagnosisSectionProps {
  diagnosis: IntakeDiagnosis;
  // Above the title: that it is the AI's read, worded for the side looking.
  note: string;
}

// The AI's diagnosis on a job, on both job screens: labelled a suggestion,
// with its confidence, the trade it suggests, the time on site, why, and any
// safety note.
export function DiagnosisSection({ diagnosis, note }: DiagnosisSectionProps) {
  return (
    <Section title="AI diagnosis" variant="card">
      <Typography variant="labelSmall" color="secondary.ink">
        {note}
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
  );
}
