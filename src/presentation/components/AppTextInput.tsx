import { TextInput, type TextInputProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { typeStyles } from '../theme/typography';

interface AppTextInputProps extends TextInputProps {
  /** Visually larger for primary inputs (e.g. the goal field). */
  prominent?: boolean;
}

export function AppTextInput({ prominent = false, style, ...rest }: AppTextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.colors.textSecondary}
      selectionColor={theme.colors.accent}
      {...rest}
      style={[
        prominent ? typeStyles.title : typeStyles.body,
        {
          color: theme.colors.textPrimary,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.outline,
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm + 2,
        },
        style,
      ]}
    />
  );
}
