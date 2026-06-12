import { TextInput, type TextInputProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { typeStyles } from '../theme/typography';

/**
 * Generous answer space: recall deserves room to think. Styled like
 * the passage type so writing feels like part of the reading.
 */
export function AnswerBox(props: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      multiline
      autoFocus
      placeholder="Write what you remember…"
      placeholderTextColor={theme.colors.textSecondary}
      selectionColor={theme.colors.recallState}
      textAlignVertical="top"
      {...props}
      style={[
        typeStyles.body,
        {
          fontSize: 18,
          lineHeight: 28,
          color: theme.colors.textPrimary,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.outline,
          borderRadius: theme.radius.md,
          padding: theme.spacing.md,
          minHeight: 160,
          flexGrow: 1,
        },
        props.style,
      ]}
    />
  );
}
