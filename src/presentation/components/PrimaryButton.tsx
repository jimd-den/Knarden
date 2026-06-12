import { ActivityIndicator, Pressable, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Quiet variant for secondary actions that still need a button shape. */
  variant?: 'primary' | 'quiet';
  style?: ViewStyle;
}

/** The one dominant action on a surface. There should be at most one per screen. */
export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  style,
}: PrimaryButtonProps) {
  const theme = useTheme();
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          backgroundColor: isPrimary ? theme.colors.accent : theme.colors.surface,
          borderWidth: isPrimary ? 0 : 1,
          borderColor: theme.colors.outline,
          borderRadius: theme.radius.lg,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          alignItems: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? theme.colors.onAccent : theme.colors.accent} />
      ) : (
        <AppText
          role="utility"
          color={isPrimary ? 'onAccent' : 'textPrimary'}
          style={{ fontFamily: 'Inter_600SemiBold', fontSize: 16 }}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}
