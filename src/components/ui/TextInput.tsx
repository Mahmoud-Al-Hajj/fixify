import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput as RNTextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps as RNTextInputProps,
} from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';

export interface TextInputProps {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  secureTextEntry?: boolean;
  // With secureTextEntry: a Show/Hide button at the end of the field (D).
  revealable?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: RNTextInputProps['autoCapitalize'];
  autoComplete?: RNTextInputProps['autoComplete'];
  editable?: boolean;
  // A box for a few lines of free text, which grows as it fills.
  multiline?: boolean;
  // Typing stops here; the form's own check stays the backstop.
  maxLength?: number;
}

// Visible lines of an empty multiline box.
const MULTILINE_ROWS = 4;

export function TextInput({
  value,
  onChangeText,
  label,
  placeholder,
  error,
  helperText,
  secureTextEntry = false,
  revealable = false,
  keyboardType = 'default',
  autoCapitalize,
  autoComplete,
  editable = true,
  multiline = false,
  maxLength,
}: TextInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const hasToggle = secureTextEntry && revealable;
  // The error is part of the label, so TalkBack reads it when the field is
  // focused ("Email, Enter your email.").
  const name = label ?? placeholder;
  const spokenLabel = error && name ? `${name}, ${error}` : name;

  // Border color depends on error/focus/state — can't live in a static
  // StyleSheet, so it's patched in as the one dynamic value.
  const borderColor = error
    ? theme.colors.status.error
    : isFocused
      ? theme.colors.primary.default
      : theme.colors.border.default;

  return (
    <View style={styles.container}>
      {label ? (
        <Typography variant="labelSmall" color="text.primary">
          {label}
        </Typography>
      ) : null}

      <View style={[styles.field, { borderColor }, !editable && styles.disabled]}>
        <RNTextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={resolveColor('textMuted.subtle')}
          secureTextEntry={secureTextEntry && !isRevealed}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          editable={editable}
          multiline={multiline}
          maxLength={maxLength}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          accessibilityLabel={spokenLabel}
          accessibilityState={{ disabled: !editable }}
          style={[styles.input, multiline && styles.multiline]}
        />
        {hasToggle ? (
          <Pressable
            onPress={() => setIsRevealed((shown) => !shown)}
            disabled={!editable}
            // The field's border takes from the button's height; this gives it back.
            hitSlop={{ top: theme.borderWidth, bottom: theme.borderWidth }}
            accessibilityRole="button"
            accessibilityLabel={isRevealed ? 'Hide password' : 'Show password'}
            accessibilityState={{ disabled: !editable }}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
            <Icon name={isRevealed ? 'eye-off-outline' : 'eye-outline'} color="textMuted.default" />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Typography variant="bodySmall" color="status.error">
          {error}
        </Typography>
      ) : helperText ? (
        <Typography variant="bodySmall" color="textMuted.default">
          {helperText}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.xs,
  },
  // The bordered box; the input and any toggle sit inside it, so the input's
  // heights leave out the border to keep the box at its size.
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: theme.borderWidth,
    borderRadius: theme.radii.sm,
  },
  input: {
    flex: 1,
    minHeight: theme.touchTarget - 2 * theme.borderWidth,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    fontFamily: resolveFontFamily('body'),
    fontSize: theme.fontSizes.body,
    lineHeight: theme.lineHeights.body,
    color: theme.colors.text.primary,
  },
  // A height, not numberOfLines: Android lays the box out at one line and
  // ignores numberOfLines for its height.
  multiline: {
    minHeight:
      MULTILINE_ROWS * theme.lineHeights.body + 2 * theme.spacing.sm - 2 * theme.borderWidth,
    textAlignVertical: 'top',
  },
  toggle: {
    width: theme.touchTarget,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  disabled: {
    opacity: theme.opacity.disabled,
  },
});
