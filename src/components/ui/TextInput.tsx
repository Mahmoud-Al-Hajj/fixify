import { useState } from 'react';
import {
  StyleSheet,
  TextInput as RNTextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps as RNTextInputProps,
  type TextStyle,
} from 'react-native';

import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';

export interface TextInputProps {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: RNTextInputProps['autoCapitalize'];
  autoComplete?: RNTextInputProps['autoComplete'];
  editable?: boolean;
}

export function TextInput({
  value,
  onChangeText,
  label,
  placeholder,
  error,
  helperText,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize,
  autoComplete,
  editable = true,
}: TextInputProps) {
  const [isFocused, setIsFocused] = useState(false);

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
        <Typography variant="captionL" color="text.primary">
          {label}
        </Typography>
      ) : null}

      <RNTextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={resolveColor('textMuted.subtle')}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        editable={editable}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        accessibilityLabel={label ?? placeholder}
        accessibilityState={{ disabled: !editable }}
        style={[styles.input, { borderColor }, !editable && styles.disabled]}
      />

      {error ? (
        <Typography variant="captionS" color="status.error">
          {error}
        </Typography>
      ) : helperText ? (
        <Typography variant="captionS" color="textMuted.subtle">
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
  input: {
    minHeight: 44, // iOS/Android minimum touch target — a platform constant, not a design token
    borderWidth: 1,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.fontSizes.bodyM,
    lineHeight: theme.lineHeights.bodyM,
    fontWeight: `${theme.fontWeights.bodyM}` as TextStyle['fontWeight'],
    color: theme.colors.text.primary,
  },
  disabled: {
    opacity: 0.5,
  },
});
