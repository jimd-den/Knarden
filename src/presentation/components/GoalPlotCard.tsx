import { Pressable, View } from 'react-native';

import type { GardenPlot } from '@/application/usecases/get-garden-overview';
import { gardenStateLabels } from '@/domain/values/garden-state';
import { useTheme } from '../theme/ThemeProvider';
import type { ColorTokens } from '../theme/tokens';
import { AppText } from './AppText';

const stateColor: Record<GardenPlot['state'], keyof ColorTokens> = {
  planted: 'textSecondary',
  growing: 'accent',
  reviewing: 'reviewState',
  stalled: 'warning',
  readyToHarvest: 'success',
};

export function GoalPlotCard({ plot, onPress }: { plot: GardenPlot; onPress: () => void }) {
  const theme = useTheme();
  const color = theme.colors[stateColor[plot.state]];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        padding: theme.spacing.md,
        gap: theme.spacing.xs,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: color,
          }}
        />
        <AppText role="label" style={{ color }}>
          {gardenStateLabels[plot.state]}
        </AppText>
      </View>
      <AppText role="title">{plot.goal.title}</AppText>
      {plot.dueCount > 0 ? (
        <AppText role="utility" color="textSecondary">
          {plot.dueCount === 1 ? '1 idea is due for water' : `${plot.dueCount} ideas are due for water`}
        </AppText>
      ) : null}
    </Pressable>
  );
}
