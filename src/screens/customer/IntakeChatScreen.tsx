import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { ChatBubble } from '@/components/ui/ChatBubble';
import { ChatComposer } from '@/components/ui/ChatComposer';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { formatTime } from '@/lib/dateTime';
import { MESSAGE_SENDER } from '@/lib/enums';
import { intakeStore } from '@/stores/IntakeStore';
import { theme } from '@/theme/theme';

// The customer describes the problem in text and photos (IntakeStore). The
// first message creates the intake session; the conversation is refetched on
// focus. No design exists for the chat; layout and copy were agreed in C1-5.
export const IntakeChatScreen = observer(function IntakeChatScreen() {
  useFocusEffect(
    useCallback(() => {
      intakeStore.load();
    }, []),
  );

  const store = intakeStore;

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      {store.sessionId === null ? (
        <View style={styles.state}>
          <EmptyState message="Tell us what's wrong. Photos help us understand the problem." />
        </View>
      ) : store.loadError ? (
        <View style={styles.state}>
          <ErrorState
            message={store.loadError}
            onRetry={() => store.load()}
            retrying={store.isLoading}
          />
        </View>
      ) : !store.hasLoaded ? (
        <View style={styles.state}>
          <Spinner accessibilityLabel="Loading your conversation" />
        </View>
      ) : (
        <FlatList
          inverted
          data={store.messagesNewestFirst}
          keyExtractor={(message) => String(message.id)}
          renderItem={({ item }) => (
            <ChatBubble
              side={item.sender === MESSAGE_SENDER.CUSTOMER ? 'end' : 'start'}
              text={item.body}
              photos={item.photos.map((photo) => ({
                key: String(photo.id),
                source: store.photoSource(photo.url),
              }))}
              time={formatTime(item.createdAt)}
            />
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <ChatComposer
        value={store.draftText}
        onChangeText={(text) => store.setDraftText(text)}
        photos={store.draftPhotos}
        onRemovePhoto={(key) => store.removePhoto(key)}
        onPickPhotos={() => store.addFromLibrary()}
        onTakePhoto={() => store.addFromCamera()}
        canAddPhotos={store.canAddPhotos}
        onSend={() => store.send()}
        canSend={store.canSend}
        sending={store.isSending}
        error={store.textError ?? store.sendError ?? undefined}
      />
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  list: {
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
});
