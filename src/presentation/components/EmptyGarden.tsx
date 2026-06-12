import { View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';

/** The first thing a new user sees: an invitation, not a dashboard. */
export function EmptyGarden({ onPlant }: { onPlant: () => void }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.lg }}>
      <AppText role="heading">Your garden is quiet ground.</AppText>
      <AppText role="body" color="textSecondary">
        Plant a goal — anything you want to truly understand — and Garden will help you grow it,
        one sentence at a time.
      </AppText>
      <PrimaryButton label="Plant a goal" onPress={onPlant} />
    </View>
  );
}
