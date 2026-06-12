import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { ReviewQueue } from '@/application/usecases/get-review-queue';
import { useServices } from '@/composition/ServicesProvider';
import { AppText } from '@/presentation/components/AppText';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { useRecallSession } from '@/presentation/state/recall-session.store';
import { useTheme } from '@/presentation/theme/ThemeProvider';

/** Zero configuration: see what's due, begin. The queue opens straight into recall. */
export default function ReviewScreen() {
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();
  const beginRecall = useRecallSession((s) => s.beginSession);
  const [queue, setQueue] = useState<ReviewQueue | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      services.getReviewQueue().then((q) => {
        if (active) setQueue(q);
      });
      return () => {
        active = false;
      };
    }, [services]),
  );

  if (!queue) return <Screen>{null}</Screen>;

  const begin = () => {
    const questions = queue.groups.flatMap((g) => g.questions);
    const queueId = `review-${Date.now()}`;
    beginRecall(queueId, questions, '/');
    router.push(`/recall/${queueId}`);
  };

  return (
    <Screen>
      <ScreenHeader backLabel="Garden" />

      {queue.totalDue === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.md }}>
          <AppText role="heading">Nothing is due.</AppText>
          <AppText role="body" color="textSecondary">
            The garden is resting. Keep reading, and ideas will come up for water at the right
            time.
          </AppText>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={{ gap: theme.spacing.md, paddingBottom: theme.spacing.xl }}
            showsVerticalScrollIndicator={false}
          >
            <AppText role="heading">Ready for water</AppText>
            {queue.groups.map((group) => (
              <View
                key={group.goalId}
                style={{
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.md,
                  borderWidth: 1,
                  borderColor: theme.colors.outline,
                  padding: theme.spacing.md,
                  gap: 2,
                }}
              >
                <AppText role="title">{group.goalTitle}</AppText>
                <AppText role="utility" color="reviewState">
                  {group.questions.length === 1
                    ? '1 idea to strengthen'
                    : `${group.questions.length} ideas to strengthen`}
                </AppText>
              </View>
            ))}
          </ScrollView>
          <View style={{ paddingVertical: theme.spacing.md }}>
            <PrimaryButton label="Begin review" onPress={begin} />
          </View>
        </>
      )}
    </Screen>
  );
}
