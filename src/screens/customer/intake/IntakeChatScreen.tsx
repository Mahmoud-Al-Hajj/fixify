import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback, useRef } from 'react';
import { FlatList, StyleSheet, View, type TextInput } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChatComposer } from '@/components/ui/ChatComposer';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { LoadState } from '@/components/ui/LoadState';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { confirmDestructive } from '@/lib/confirm';
import { MESSAGE_SENDER } from '@/lib/enums';
import { toSessionBookingParams } from '@/lib/sessionBooking';
import { MessageBubble } from '@/screens/shared/jobs/MessageBubble';
import { categoriesStore } from '@/stores/app/CategoriesStore';
import { diagnosisShareStore } from '@/stores/intake/DiagnosisShareStore';
import { intakeStore } from '@/stores/intake/IntakeStore';
import { theme } from '@/theme/theme';

import { AI_AUTHOR, DiagnosisCard } from './DiagnosisCard';
import { IntakeGuide } from './IntakeGuide';
import { PhotoSourceSheet } from './PhotoSourceSheet';
import { ShareDiagnosisSheet } from './ShareDiagnosisSheet';

const SKELETON_BUBBLES = [
  { key: 'first', side: 'end', width: 'long' },
  { key: 'second', side: 'start', width: 'long' },
  { key: 'third', side: 'end', width: 'short' },
  { key: 'fourth', side: 'start', width: 'long' },
] as const;

// The conversation's first load: bubbles on alternating sides, gathered at
// the bottom where the newest messages land.
// One stop for a screen reader.
function ConversationSkeleton() {
  return (
    <View
      style={styles.skeleton}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading your conversation">
      {SKELETON_BUBBLES.map(({ key, side, width }) => (
        <Skeleton key={key} shape="bubble" side={side} width={width} />
      ))}
    </View>
  );
}

// Leaving an unbooked conversation for a new problem loses it, so it asks first.
function confirmStartOver(): void {
  confirmDestructive({
    title: 'Start a new problem?',
    message: "This conversation and its diagnosis won't be kept.",
    confirmLabel: 'Start new',
    keepLabel: 'Keep this one',
    onConfirm: () => intakeStore.startNew(),
  });
}

// At the end of the top app bar, as in M3; shown while there is a
// conversation that isn't booked (a booked one has its own button).
const NewProblemButton = observer(function NewProblemButton() {
  if (!intakeStore.canStartOver) return null;
  return (
    <IconButton
      variant="plain"
      icon="create-outline"
      accessibilityLabel="New problem"
      onPress={confirmStartOver}
    />
  );
});

// Module-level, so the header's options keep one function across renders.
function headerRight() {
  return <NewProblemButton />;
}

// The customer describes the problem in text and photos (IntakeStore), then
// asks for a diagnosis, shown under the conversation. The first message
// creates the intake session; the session is refetched on focus, and polled
// only while focused and an analysis runs. No design exists for the chat.
export const IntakeChatScreen = observer(function IntakeChatScreen() {
  useFocusEffect(
    useCallback(() => {
      void intakeStore.focus();
      return () => intakeStore.blur();
    }, []),
  );

  const store = intakeStore;
  const { diagnosedTrade } = store;
  // An opening line or "Add more detail" puts the cursor in the composer.
  const composerRef = useRef<TextInput>(null);
  const focusComposer = () => composerRef.current?.focus();

  // The provider list for this trade, carrying the session to the booking.
  const findProviders = (categoryId: number) => {
    const booking = store.bookingFor(categoryId);
    if (booking === null) return;
    router.push({
      pathname: '/providers',
      params: { categoryId: String(categoryId), ...toSessionBookingParams(booking) },
    });
  };

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <Stack.Screen options={{ headerRight }} />
      {store.sessionId === null ? (
        <LoadState>
          <IntakeGuide
            showsStarters={store.showsStarters}
            onPickStarter={(line) => {
              store.setDraftText(line);
              focusComposer();
            }}
          />
        </LoadState>
      ) : store.loadError ? (
        <LoadState>
          <ErrorState
            message={store.loadError}
            onRetry={() => store.load()}
            retrying={store.isLoading}
          />
        </LoadState>
      ) : !store.hasLoaded ? (
        <ConversationSkeleton />
      ) : (
        <FlatList
          inverted
          data={store.messagesNewestFirst}
          keyExtractor={(message) => String(message.id)}
          renderItem={({ item }) => (
            <MessageBubble
              message={item}
              side={item.sender === MESSAGE_SENDER.CUSTOMER ? 'end' : 'start'}
              author={item.sender === MESSAGE_SENDER.AI ? AI_AUTHOR : undefined}
              photoSource={(url) => store.photoSource(url)}
              voiceNoteFor={(message) => store.voiceNoteFor(message)}
            />
          )}
          // Inverted, so the header sits under the newest message.
          ListHeaderComponent={
            store.isBooked ? null : (
              <DiagnosisCard
                view={store.analysisView}
                diagnosis={store.diagnosis}
                observations={store.observations}
                photoSource={(url) => store.photoSource(url)}
                guidance={store.diagnosisGuidance}
                ask={store.diagnosisAsk}
                showsAskReplies={store.showsAskReplies}
                readingLine={store.analysisReadingLine}
                isSlow={store.analysisIsSlow}
                reveal={store.justDiagnosed}
                onAddCloseUp={() => store.addFromCamera()}
                onAddDetail={focusComposer}
                canAddPhotos={store.canAddPhotos}
                canStartAnalysis={store.canStartAnalysis}
                isStarting={store.isStarting}
                canRetry={!store.capReached}
                error={store.analysisError}
                hint={store.analysisHint}
                onStartAnalysis={() => store.startAnalysis()}
                aiUnavailable={store.aiUnavailable}
                onChooseTrade={
                  store.canChooseTrade
                    ? () => {
                        if (!categoriesStore.hasLoaded) void categoriesStore.load();
                        store.openTradePicker();
                      }
                    : undefined
                }
                onFindProviders={
                  store.canChooseTrade && diagnosedTrade !== null
                    ? () => findProviders(diagnosedTrade)
                    : undefined
                }
                onShare={
                  diagnosisShareStore.canShare ? () => diagnosisShareStore.open() : undefined
                }
                isChoosingTrade={store.isChoosingTrade}
                trades={categoriesStore.categories}
                tradesError={categoriesStore.error}
                onPickTrade={findProviders}
                onCloseTrade={() => store.closeTradePicker()}
              />
            )
          }
          contentContainerStyle={styles.list}
        />
      )}

      {store.isBooked ? (
        <View style={styles.booked}>
          <Typography variant="body" color="textMuted.default" align="center">
            This problem has been booked.
          </Typography>
          <Button label="Describe a new problem" fullWidth onPress={() => store.startNew()} />
        </View>
      ) : (
        <ChatComposer
          value={store.draftText}
          onChangeText={(text) => store.setDraftText(text)}
          photos={store.draftPhotos}
          onRemovePhoto={(key) => store.removePhoto(key)}
          onAddPhotos={() => store.openPhotoChooser()}
          canAddPhotos={store.canAddPhotos}
          inputRef={composerRef}
          photoHint={store.photoHint ?? undefined}
          onStartRecording={() => store.startRecording()}
          canRecord={store.canRecord}
          voiceHint={store.voiceHint ?? undefined}
          recording={store.recordingView}
          onStopRecording={() => store.stopRecording()}
          onCancelRecording={() => store.cancelRecording()}
          draftVoiceNote={store.draftVoiceNote}
          onRemoveVoiceNote={() => store.removeVoiceNote()}
          onSend={() => store.send()}
          canSend={store.canSend}
          sending={store.isSending}
          error={store.textError ?? store.sendError ?? undefined}
          onOpenSettings={store.canOpenMicSettings ? () => store.openMicSettings() : undefined}
        />
      )}
      <PhotoSourceSheet />
      <ShareDiagnosisSheet />
    </Screen>
  );
});

const styles = StyleSheet.create({
  list: {
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  // The list's padding and gap, from the bottom as the inverted list fills.
  skeleton: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  booked: {
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
});
