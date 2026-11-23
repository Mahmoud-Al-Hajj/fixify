import { useState } from 'react';
import { Pressable, StyleSheet, TextInput as RNTextInput, View } from 'react-native';

import { Icon } from './Icon';
import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  onClear: () => void;
}

// The field at the top of a search screen, the hero field's pill (node
// 32:5579) taking text: a search glyph, the input, focused on open, and a
// clear button once there is text. Its edge turns brand blue while focused, as
// TextInput's.
export function SearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  onClear,
}: SearchFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.field, isFocused && styles.focused]}>
      <Icon name="search-outline" size="lg" color="textMuted.default" />
      <RNTextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={resolveColor('textMuted.subtle')}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        accessibilityLabel={accessibilityLabel}
        style={styles.input}
      />
      {value !== '' ? (
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={({ pressed }) => [styles.clear, pressed && styles.pressed]}>
          <Icon name="close-circle-outline" size="lg" color="textMuted.default" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // The clear button sits flush with the end, so only the start is padded.
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.fieldHeight,
    paddingLeft: theme.spacing.md,
    borderRadius: theme.radii.full,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
  },
  focused: {
    borderColor: theme.colors.primary.default,
  },
  input: {
    flex: 1,
    minHeight: theme.touchTarget,
    paddingVertical: theme.spacing.sm,
    fontFamily: resolveFontFamily('body'),
    fontSize: theme.fontSizes.body,
    color: theme.colors.text.primary,
  },
  clear: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
});
