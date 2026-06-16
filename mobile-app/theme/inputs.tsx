import React from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  StyleProp,
  TextStyle,
} from 'react-native';
import { colors, typography, spacing, radii, fontFamily } from './designSystem';

/** Reference swap/input fields — subtle grey border on white */
export const inputBorderAuth = {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: radii.md,
  backgroundColor: colors.white,
} as const;

/** Bento fields elsewhere — thin black border */
export const inputBorder = {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: radii.md,
  backgroundColor: colors.white,
} as const;

export const noFocusOutline = Platform.select({
  web: {
    outlineStyle: 'none',
    outlineWidth: 0,
    outlineColor: 'transparent',
    boxShadow: 'none',
  } as any,
  default: {},
});

export const inputStyles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: spacing[4],
    minHeight: 56,
    ...inputBorder,
  },
  boxAuth: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    minHeight: 56,
    ...inputBorderAuth,
  },
  boxMultiline: {
    alignItems: 'flex-start',
    minHeight: 96,
    paddingVertical: spacing[3],
  },
  field: {
    flex: 1,
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.medium,
    color: colors.textPrimary,
    paddingVertical: Platform.OS === 'web' ? 0 : spacing[3],
    backgroundColor: colors.white,
    borderWidth: 0,
    textAlignVertical: 'center',
    minWidth: 0, // Prevents flex input overflow on web
    ...noFocusOutline,
  },
  fieldMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
    paddingTop: spacing[2],
  },
  icon: {
    marginRight: spacing[3],
    alignSelf: 'center',
  },
  admin: {
    ...inputBorder,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 48,
    fontFamily,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
    textAlignVertical: 'center',
    ...noFocusOutline,
  },
  standalone: {
    ...inputBorder,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 48,
    fontFamily,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    textAlignVertical: 'center',
    ...noFocusOutline,
  },
  standaloneAuth: {
    ...inputBorderAuth,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 48,
    fontFamily,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    textAlignVertical: 'center',
    ...noFocusOutline,
  },
});

type InputBoxProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  multiline?: boolean;
  auth?: boolean;
};

export function InputBox({ children, style, multiline, auth }: InputBoxProps) {
  return (
    <View style={[auth ? inputStyles.boxAuth : inputStyles.box, multiline && inputStyles.boxMultiline, style]}>
      {children}
    </View>
  );
}

type AppTextInputProps = TextInputProps & {
  variant?: 'default' | 'multiline' | 'admin' | 'flat' | 'standalone' | 'standaloneAuth';
};

export function AppTextInput({ style, variant = 'default', ...props }: AppTextInputProps) {
  const base =
    variant === 'admin'
      ? inputStyles.admin
      : variant === 'standaloneAuth'
        ? inputStyles.standaloneAuth
        : variant === 'standalone'
          ? inputStyles.standalone
          : variant === 'multiline'
            ? [inputStyles.field, inputStyles.fieldMultiline]
            : inputStyles.field;

  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      underlineColorAndroid="transparent"
      {...props}
      style={[base, style, noFocusOutline]}
    />
  );
}
