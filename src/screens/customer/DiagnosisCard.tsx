import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Notice } from '@/components/ui/Notice';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import type { IntakeDiagnosis } from '@/api/intake';
import { confidenceLabel, confidenceTone } from '@/lib/confidence';
import { formatDuration } from '@/lib/dateTime';
import { CONFIDENCE } from '@/lib/enums';
import { DetailRow } from '@/screens/shared/DetailRow';
import type { AnalysisView } from '@/stores/IntakeStore';
import { theme } from '@/theme/theme';

export interface DiagnosisCardProps {
  view: AnalysisView;
  diagnosis: IntakeDiagnosis | null;
  canStartAnalysis: boolean;
  isStarting: boolean;
  // False once the server said the session reached its attempt cap.
  canRetry: boolean;
  error: string | null;
  onStartAnalysis: () => void;
  // The server has no AI: before any result, the customer picks the trade.
  aiUnavailable: boolean;
  // The trade picker and the provider list; a button shows only when given.
  onChooseTrade?: () => void;
  onFindProviders?: () => void;
  // Once Choose the trade is pressed, the trades replace the button. Empty
  // while the trades load; tradesError when they couldn't.
  isChoosingTrade: boolean;
  trades: { id: number; name: string }[];
  tradesError: string | null;
  onPickTrade: (categoryId: number) => void;
}

// The AI's read of the problem under the conversation: asking for it, waiting
// for it, the result, or why there is none. It proposes; the customer decides.
export function DiagnosisCard({
  view,
  diagnosis,
  canStartAnalysis,
  isStarting,
  canRetry,
  error,
  onStartAnalysis,
  aiUnavailable,
  onChooseTrade,
  onFindProviders,
  isChoosingTrade,
  trades,
  tradesError,
  onPickTrade,
}: DiagnosisCardProps) {
  const errorText = error ? (
    <Typography variant="captionS" color="status.error">
      {error}
    </Typography>
  ) : null;
  const tradeList = tradesError ? (
    <Typography variant="captionS" color="status.error">
      {tradesError}
    </Typography>
  ) : trades.length === 0 ? (
    <Spinner accessibilityLabel="Loading trades" />
  ) : (
    <View style={styles.trades}>
      {trades.map((trade) => (
        <Chip
          key={trade.id}
          label={trade.name}
          selected={false}
          selection="single"
          onPress={() => onPickTrade(trade.id)}
        />
      ))}
    </View>
  );
  const chooseTrade = (label: string) =>
    !onChooseTrade ? null : isChoosingTrade ? (
      tradeList
    ) : (
      <Button label={label} variant="outlinePrimary" fullWidth onPress={onChooseTrade} />
    );
  const diagnoseAgain = (label: string) => (
    <Button
      label={label}
      variant="outlinePrimary"
      fullWidth
      disabled={!canStartAnalysis}
      loading={isStarting}
      onPress={onStartAnalysis}
    />
  );

  if (view === 'none') {
    return (
      <View style={styles.section}>
        <Button
          label="Get diagnosis"
          fullWidth
          disabled={!canStartAnalysis}
          loading={isStarting}
          onPress={onStartAnalysis}
        />
        {errorText}
        {aiUnavailable ? chooseTrade('Choose the trade') : null}
      </View>
    );
  }

  if (view === 'pending') {
    return (
      <Card key="pending">
        <View style={styles.section}>
          <Typography variant="heading7Bold" color="text.heading">
            Looking at your problem…
          </Typography>
          <Typography variant="bodyM" color="textMuted.default">
            This usually takes 10–20 seconds.
          </Typography>
          <Spinner accessibilityLabel="Diagnosing" />
          {chooseTrade('Choose the trade myself')}
        </View>
      </Card>
    );
  }

  if (view === 'done' && diagnosis !== null) {
    return (
      <Card key="done">
        <View style={styles.section}>
          {/* Read out when it arrives. A suggestion, never a settled fact
              (CLAUDE.md "AI intake in the UI"). */}
          <View accessibilityLiveRegion="polite" style={styles.facts}>
            <Typography variant="captionM" color="secondary.ink">
              AI suggestion, the provider confirms on site
            </Typography>
            <Typography variant="heading6" color="text.heading">
              {diagnosis.title}
            </Typography>
          </View>
          <StatusBand
            label={`Confidence: ${confidenceLabel(diagnosis.confidence)}`}
            {...confidenceTone(diagnosis.confidence)}
          />
          <View style={styles.facts}>
            <Typography variant="bodyM" color="text.secondary">
              Trade: {diagnosis.category}
            </Typography>
            <Typography variant="bodyM" color="text.secondary">
              About {formatDuration(diagnosis.durationMinutes)}
            </Typography>
            {diagnosis.isUrgent ? (
              <Typography variant="bodyM" color="status.error">
                Urgent: book the earliest time you can
              </Typography>
            ) : null}
          </View>
          <Typography variant="bodyM" color="text.primary">
            {diagnosis.explanation}
          </Typography>
          {diagnosis.safetyNote !== null ? <Notice message={diagnosis.safetyNote} /> : null}
          {diagnosis.suggestedParts.length > 0 ? (
            <View style={styles.facts}>
              <Typography variant="captionM" color="textMuted.default">
                Parts it may need
              </Typography>
              {diagnosis.suggestedParts.map(({ name, quantity, unit }, index) => (
                <DetailRow
                  key={`${name}-${index}`}
                  label={name}
                  value={unit !== null ? `${quantity} ${unit}` : String(quantity)}
                />
              ))}
            </View>
          ) : null}
          {diagnosis.confidence === CONFIDENCE.LOW ? (
            <Typography variant="caption" color="textMuted.default">
              Not sure? Add a photo or more detail, then diagnose again.
            </Typography>
          ) : null}
          {onFindProviders ? (
            <Button label="Find providers" fullWidth onPress={onFindProviders} />
          ) : null}
          {chooseTrade('Change trade')}
          {canRetry ? diagnoseAgain('Diagnose again') : null}
          {errorText}
        </View>
      </Card>
    );
  }

  if (view === 'noTrade' && diagnosis !== null) {
    return (
      <Card key="noTrade">
        <View style={styles.section}>
          <Typography variant="heading7Bold" color="text.heading">
            This doesn&apos;t match a trade we cover.
          </Typography>
          <Typography variant="bodyM" color="text.primary">
            {diagnosis.explanation}
          </Typography>
          {chooseTrade('Choose the trade')}
          {canRetry ? diagnoseAgain('Diagnose again') : null}
          {errorText}
        </View>
      </Card>
    );
  }

  return (
    <Card key="failed">
      <View style={styles.section}>
        <Typography variant="heading7Bold" color="text.heading">
          We couldn&apos;t diagnose this.
        </Typography>
        {chooseTrade('Choose the trade')}
        {canRetry ? diagnoseAgain('Try again') : null}
        {errorText}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.md,
  },
  facts: {
    gap: theme.spacing.xs,
  },
  trades: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
