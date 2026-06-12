import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface ScreenHeaderProps {
  /** Label for the back affordance, e.g. "Garden". Hidden when null. */
  backLabel?: string | null;
  /** Custom back behavior; defaults to router.back(). */
  onBack?: () => void;
  /** Centered, quiet title. */
  title?: string;
  /** Show the Studio (settings) shortcut on the right. */
  showStudio?: boolean;
}

/**
 * One consistent way in and out of every surface: back on the left,
 * quiet title in the middle, Studio always within reach on the right.
 */
export function ScreenHeader({
  backLabel = 'Back',
  onBack,
  title,
  showStudio = true,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const router = useRouter();

  const goBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: theme.spacing.md,
        gap: theme.spacing.md,
      }}
    >
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        {backLabel !== null ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} hitSlop={12}>
            <AppText role="utility" color="textSecondary">
              ‹ {backLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {title ? (
        <AppText
          role="utility"
          color="textSecondary"
          numberOfLines={1}
          style={{ flex: 2, textAlign: 'center' }}
        >
          {title}
        </AppText>
      ) : null}
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        {showStudio ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Studio settings"
            onPress={() => router.push('/settings')}
            hitSlop={12}
          >
            <AppText role="utility" color="textSecondary">
              Studio
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
