import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { GardenOverview, ResumeAction } from '@/application/usecases/get-garden-overview';
import { useServices } from '@/composition/ServicesProvider';
import { AppText } from '@/presentation/components/AppText';
import { EmptyGarden } from '@/presentation/components/EmptyGarden';
import { GoalPlotCard } from '@/presentation/components/GoalPlotCard';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { useTheme } from '@/presentation/theme/ThemeProvider';

function resumeLabel(resume: ResumeAction, dueCount: number): string {
  switch (resume.kind) {
    case 'review':
      return dueCount === 1 ? 'Water your memory · 1 due' : `Water your memory · ${dueCount} due`;
    case 'read':
      return 'Continue reading';
    case 'addSource':
      return 'Add something to read';
  }
}

export default function GardenScreen() {
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();
  const [overview, setOverview] = useState<GardenOverview | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      services.getGardenOverview().then((o) => {
        if (active) setOverview(o);
      });
      return () => {
        active = false;
      };
    }, [services]),
  );

  const followResume = (resume: ResumeAction) => {
    switch (resume.kind) {
      case 'review':
        router.push('/review');
        break;
      case 'read':
        router.push(`/passage/${resume.sourceId}`);
        break;
      case 'addSource':
        router.push(`/plot/${resume.goalId}`);
        break;
    }
  };

  if (!overview) return <Screen>{null}</Screen>;

  if (overview.plots.length === 0) {
    return (
      <Screen>
        <ScreenHeader backLabel={null} />
        <EmptyGarden onPlant={() => router.push('/plant')} />
      </Screen>
    );
  }

  const totalDue = overview.plots.reduce((n, p) => n + p.dueCount, 0);

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: theme.spacing.md,
        }}
      >
        <AppText role="heading">Garden</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} hitSlop={12}>
          <AppText role="utility" color="textSecondary">
            Studio
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.md, paddingBottom: theme.spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        {overview.plots.map((plot) => (
          <GoalPlotCard
            key={plot.goal.id}
            plot={plot}
            onPress={() => router.push(`/plot/${plot.goal.id}`)}
          />
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/plant')}
          style={{ paddingVertical: theme.spacing.sm, alignItems: 'center' }}
        >
          <AppText role="utility" color="accent">
            Plant another goal
          </AppText>
        </Pressable>
      </ScrollView>

      {overview.resume ? (
        <View style={{ paddingVertical: theme.spacing.md }}>
          <PrimaryButton
            label={resumeLabel(overview.resume, totalDue)}
            onPress={() => followResume(overview.resume!)}
          />
        </View>
      ) : null}
    </Screen>
  );
}
