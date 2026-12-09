import { StyleSheet, View } from 'react-native';

import { Button, type ButtonVariant } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChatBubble, type ChatBubbleAuthor } from '@/components/ui/ChatBubble';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { Link } from '@/components/ui/Link';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import type { PhotoSource } from '@/components/ui/PhotoViewer';
import { Typography } from '@/components/ui/Typography';
import type { IntakeDiagnosis } from '@/api/intake';
import type { ObservationView } from '@/lib/diagnosis';
import { partLine } from '@/lib/diagnosisText';
import { CONFIDENCE } from '@/lib/enums';
import { ChipsSkeleton } from '@/screens/shared/pieces/ChipsSkeleton';
import { DiagnosisSection } from '@/screens/shared/diagnosis/DiagnosisSection';
import type { AnalysisView } from '@/stores/intake/IntakeStore';
import { theme } from '@/theme/theme';

// The AI's messages are named, so its reply reads as its own voice.
export const AI_AUTHOR: ChatBubbleAuthor = { name: 'Fixify AI', icon: 'sparkles' };

export interface DiagnosisCardProps {
  view: AnalysisView;
  diagnosis: IntakeDiagnosis | null;
  // What it noticed, with where in the photos, and those photos' sources.
  observations: readonly ObservationView[];
  photoSource: (url: string) => PhotoSource;
  // How sure the result is, in words, under its title.
  guidance: string | null;
  // The ask for a close-up or more detail as its own bubble, under the card;
  // null when the AI's message already asks, is sure, or can't diagnose again.
  ask: string | null;
  // The close-up and more-detail quick replies under the card.
  showsAskReplies: boolean;
  // While it runs: what the AI is reading, and whether it's past the usual wait.
  readingLine: string;
  isSlow: boolean;
  // The result just arrived while the screen waited: it is revealed.
  reveal: boolean;
  // After a result, the moves that can sharpen it: the camera, the composer.
  onAddCloseUp: () => void;
  onAddDetail: () => void;
  canAddPhotos: boolean;
  canStartAnalysis: boolean;
  isStarting: boolean;
  // False once the server said the session reached its attempt cap.
  canRetry: boolean;
  error: string | null;
  // Why Get diagnosis or Diagnose again is off, shown under it.
  hint: string | null;
  onStartAnalysis: () => void;
  // The server has no AI: before any result, the customer picks the trade.
  aiUnavailable: boolean;
  // The trade picker and the provider list; a button shows only when given.
  onChooseTrade?: () => void;
  onFindProviders?: () => void;
  // The share sheet, as a link under a result; shown only when given.
  onShare?: () => void;
  // Once Choose the trade is pressed, the trades replace the button. Empty
  // while the trades load; tradesError when they couldn't.
  isChoosingTrade: boolean;
  trades: { id: number; name: string }[];
  tradesError: string | null;
  onPickTrade: (categoryId: number) => void;
  // Puts the button or link back in place of the trades.
  onCloseTrade: () => void;
}

// The AI's read of the problem under the conversation: asking for it, waiting
// for it, the result, or why there is none. It proposes; the customer decides.
export function DiagnosisCard({
  view,
  diagnosis,
  observations,
  photoSource,
  guidance,
  ask,
  showsAskReplies,
  readingLine,
  isSlow,
  reveal,
  onAddCloseUp,
  onAddDetail,
  canAddPhotos,
  canStartAnalysis,
  isStarting,
  canRetry,
  error,
  hint,
  onStartAnalysis,
  aiUnavailable,
  onChooseTrade,
  onFindProviders,
  onShare,
  isChoosingTrade,
  trades,
  tradesError,
  onPickTrade,
  onCloseTrade,
}: DiagnosisCardProps) {
  const errorText = error ? <Notice message={error} /> : null;
  const hintText = hint ? (
    <Typography variant="body" color="textMuted.default" align="center">
      {hint}
    </Typography>
  ) : null;
  const tradeList = (
    <View style={styles.section}>
      {tradesError ? (
        <Notice message={tradesError} />
      ) : trades.length === 0 ? (
        <ChipsSkeleton accessibilityLabel="Loading trades" />
      ) : (
        <ChipRow accessibilityLabel="Choose a trade" selection="single">
          {trades.map((trade) => (
            <Chip
              key={trade.id}
              label={trade.name}
              selected={false}
              selection="single"
              onPress={() => onPickTrade(trade.id)}
            />
          ))}
        </ChipRow>
      )}
      <View style={styles.links}>
        <Link label="Cancel" onPress={onCloseTrade} />
      </View>
    </View>
  );
  // On a medium or low read, the moves that can sharpen it, as quick replies
  // above the composer; the AI's ask is in its message, or in a bubble here.
  const askReplies = showsAskReplies ? (
    <View style={styles.ask}>
      {ask !== null ? <ChatBubble side="start" author={AI_AUTHOR} text={ask} photos={[]} /> : null}
      <ChipRow accessibilityLabel="Improve the diagnosis">
        <Chip
          label="Add a close-up"
          selected={false}
          selection="action"
          disabled={!canAddPhotos}
          onPress={onAddCloseUp}
        />
        <Chip label="Add more detail" selected={false} selection="action" onPress={onAddDetail} />
      </ChipRow>
    </View>
  ) : null;
  const chooseTrade = (label: string, variant: ButtonVariant = 'outlinePrimary') =>
    !onChooseTrade ? null : isChoosingTrade ? (
      tradeList
    ) : (
      <Button label={label} variant={variant} fullWidth onPress={onChooseTrade} />
    );
  // The lesser actions as links under the one primary button: Change trade
  // (until the trades replace it), Diagnose again or Try again, and Share
  // diagnosis under a result.
  const links = (retryLabel: string, withChangeTrade: boolean, share?: () => void) => {
    const changeTrade = withChangeTrade && !isChoosingTrade ? onChooseTrade : undefined;
    if (!changeTrade && !canRetry && !share) return null;
    return (
      <>
        <View style={styles.links}>
          {changeTrade ? <Link label="Change trade" onPress={changeTrade} /> : null}
          {canRetry ? (
            <Link label={retryLabel} disabled={!canStartAnalysis} onPress={onStartAnalysis} />
          ) : null}
          {share ? <Link label="Share diagnosis" onPress={share} /> : null}
        </View>
        {canRetry ? hintText : null}
      </>
    );
  };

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
        {hintText}
        {errorText}
        {aiUnavailable ? chooseTrade('Choose the trade') : null}
      </View>
    );
  }

  if (view === 'pending') {
    // In the conversation, as the AI's reply on its way: what it is reading
    // (real counts, no invented stages), and a new line once it runs long.
    const wait = isSlow
      ? 'Taking a little longer than usual.'
      : 'This usually takes 10–20 seconds.';
    return (
      <View key="pending" style={styles.section}>
        <View accessibilityLiveRegion="polite">
          <ChatBubble
            side="start"
            author={AI_AUTHOR}
            pending
            text={`${readingLine}. ${wait}`}
            photos={[]}
          />
        </View>
        {chooseTrade('Choose the trade myself')}
      </View>
    );
  }

  if (view === 'done' && diagnosis !== null) {
    const isLow = diagnosis.confidence === CONFIDENCE.LOW;
    // A suggestion, never a settled fact (CLAUDE.md "AI intake in the UI").
    // The AI's message above says why, so the card holds the facts.
    return (
      <View key="done" style={styles.section}>
        <DiagnosisSection
          diagnosis={diagnosis}
          observations={observations}
          photoSource={photoSource}
          spotHint="Show where in your photo"
          note="AI suggestion · confirmed on site"
          guidance={guidance ?? undefined}
          showsExplanation={false}
          reveal={reveal}>
          {/* None on a low read: parts for a problem it can't see would mislead. */}
          {!isLow && diagnosis.suggestedParts.length > 0 ? (
            <View style={styles.parts}>
              <Typography variant="labelSmall" color="textMuted.default">
                Parts it may need
              </Typography>
              {diagnosis.suggestedParts.map((part, index) => (
                <MetaRow key={`${part.name}-${index}`} icon="cube-outline" text={partLine(part)} />
              ))}
            </View>
          ) : null}
          <View style={styles.section}>
            {onFindProviders ? (
              <Button label="Find providers" fullWidth onPress={onFindProviders} />
            ) : null}
            {isChoosingTrade && onChooseTrade ? tradeList : null}
            {links('Diagnose again', true, onShare)}
            {errorText}
          </View>
        </DiagnosisSection>
        {askReplies}
      </View>
    );
  }

  if (view === 'noTrade' && diagnosis !== null) {
    return (
      <View key="noTrade" style={styles.section}>
        <Card>
          <View style={styles.section}>
            <Typography variant="label" color="text.heading">
              No trade suggested yet.
            </Typography>
            {chooseTrade('Choose the trade', 'primary')}
            {links('Diagnose again', false)}
            {errorText}
          </View>
        </Card>
        {askReplies}
      </View>
    );
  }

  return (
    <Card key="failed">
      <View style={styles.section}>
        <Typography variant="label" color="text.heading">
          We couldn&apos;t diagnose this.
        </Typography>
        {chooseTrade('Choose the trade', 'primary')}
        {links('Try again', false)}
        {errorText}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.md,
  },
  parts: {
    gap: theme.spacing.sm,
  },
  ask: {
    gap: theme.spacing.sm,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.lg,
  },
});
