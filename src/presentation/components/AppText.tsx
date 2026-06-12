import { Text, type TextProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import type { ColorTokens } from '../theme/tokens';
import { typeStyles, type TypeRole } from '../theme/typography';

interface AppTextProps extends Omit<TextProps, 'role'> {
  role?: TypeRole;
  color?: keyof ColorTokens;
}

export function AppText({ role = 'body', color = 'textPrimary', style, ...rest }: AppTextProps) {
  const theme = useTheme();
  return <Text {...rest} style={[typeStyles[role], { color: theme.colors[color] }, style]} />;
}
