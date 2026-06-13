/**
 * Mini-Goal Screen
 *
 * Business context: A mini-goal is a step toward the goal, and it deserves
 * its own focused course. This screen shows the mini-goal, the syllabus
 * topics already linked to it, and lets the learner research and build a
 * syllabus scoped to just this mini-goal — the AI researches with the
 * mini-goal as the subject (and the parent goal as context), the learner
 * steers, and the saved topics replace only this mini-goal's topics.
 *
 * Architecture: Presentation layer only; all work is delegated to the
 * services container (research service, pipeline, saveSyllabus with the
 * miniGoalId scope, openSyllabusTopic for reading).
 */

import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';

import { useServices } from '@/composition/ServicesProvider';
import type { Goal } from '@/domain/entities/goal';
import type { MiniGoal } from '@/domain/entities/mini-goal';
import type { SyllabusTopic } from '@/domain/entities/syllabus-topic';
import type { GoalId, MiniGoalId } from '@/domain/values/ids';
import { AppText } from '@/presentation/components/AppText';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { SyllabusResearchFlow } from '@/presentation/components/SyllabusResearchFlow';
import { useTheme } from '@/presentation/theme/ThemeProvider';

export default function MiniGoalScreen() {
  const { miniGoalId, goalId } = useLocalSearchParams<{ miniGoalId: string; goalId: string }>();
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();

  const [goal, setGoal] = useState<Goal | null>(null);
  const [miniGoal, setMiniGoal] = useState<MiniGoal | null>(null);
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [researchOpen, setResearchOpen] = useState(false);
  const [openingTopicId, setOpeningTopicId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const gId = goalId as GoalId;
    const [g, miniGoals, allTopics] = await Promise.all([
      services.repos.goalRepo.getById(gId),
      services.repos.miniGoalRepo.listByGoal(gId),
      services.repos.syllabusTopicRepo.listByGoal(gId),
    ]);
    setGoal(g);
    setMiniGoal(miniGoals.find((mg) => mg.id === miniGoalId) ?? null);
    setTopics(allTopics.filter((t) => t.miniGoalId === miniGoalId));
  }, [services, goalId, miniGoalId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!goal || !miniGoal) return <Screen>{null}</Screen>;

  const openTopic = async (topic: SyllabusTopic) => {
    if (openingTopicId) return;
    setOpeningTopicId(topic.id);
    try {
      const source = await services.openSyllabusTopic({ topic });
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert('Could not open this topic', e instanceof Error ? e.message : String(e));
    } finally {
      setOpeningTopicId(null);
    }
  };

  return (
    <Screen>
      <ScreenHeader backLabel={goal.title} />

      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="heading">{miniGoal.title}</AppText>
          <AppText role="body" color="textSecondary">
            {miniGoal.successCriterion}
          </AppText>
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="label" color="textSecondary">
            Syllabus for this mini-goal
          </AppText>
          {topics.length === 0 ? (
            <View
              style={{
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.md,
                borderWidth: 1,
                borderColor: theme.colors.outline,
                padding: theme.spacing.md,
                gap: theme.spacing.sm,
              }}
            >
              <AppText role="body" color="textSecondary">
                Research a focused reading path for just this step.
              </AppText>
              <PrimaryButton label="Research a syllabus" onPress={() => setResearchOpen(true)} />
            </View>
          ) : (
            <View style={{ gap: theme.spacing.sm }}>
              {topics.map((topic) => {
                const isOpening = openingTopicId === topic.id;
                return (
                  <Pressable
                    key={topic.id}
                    accessibilityRole="button"
                    disabled={openingTopicId !== null}
                    onPress={() => openTopic(topic)}
                    style={({ pressed }) => ({
                      backgroundColor: theme.colors.surface,
                      borderRadius: theme.radius.md,
                      borderWidth: 1,
                      borderColor: theme.colors.outline,
                      padding: theme.spacing.md,
                      flexDirection: 'row',
                      gap: theme.spacing.sm,
                      alignItems: 'flex-start',
                      opacity: pressed || (openingTopicId !== null && !isOpening) ? 0.6 : 1,
                    })}
                  >
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: theme.colors.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppText role="utility" style={{ fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
                        {topic.order}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText role="title" style={{ fontSize: 16 }}>{topic.title}</AppText>
                      <AppText role="body" color="textSecondary" style={{ fontSize: 13, lineHeight: 18 }}>
                        {topic.description}
                      </AppText>
                    </View>
                    {isOpening && <ActivityIndicator size="small" color={theme.colors.accent} />}
                  </Pressable>
                );
              })}
              <Pressable
                accessibilityRole="button"
                onPress={() => setResearchOpen(true)}
                style={{ paddingVertical: theme.spacing.sm }}
              >
                <AppText role="utility" color="accent">
                  Regenerate this syllabus
                </AppText>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      <SyllabusResearchFlow
        visible={researchOpen}
        title={`${miniGoal.title} — part of “${goal.title}”`}
        onClose={() => setResearchOpen(false)}
        onSaved={() => void load()}
        runResearch={(guidance, onEvent) =>
          services.syllabusResearch.research({
            goal: {
              prompt: miniGoal.title,
              outcomeStatement: `${miniGoal.successCriterion} (part of the broader goal: ${goal.title})`,
            },
            userGuidance: guidance,
            onEvent,
          })
        }
        buildSyllabus={(seeds) =>
          services.generateSyllabusPipeline({
            prompt: miniGoal.title,
            outcomeStatement: miniGoal.successCriterion,
            // Scoped course: every seed serves this mini-goal; carry rationale through.
            seeds: seeds.map((s) => ({
              title: s.title,
              miniGoalId: miniGoal.id,
              whyRead: s.whyRead,
              articleCritique: s.articleCritique,
            })),
          })
        }
        saveSyllabus={(syllabus) =>
          services.saveSyllabus({
            goalId: goal.id,
            syllabus,
            miniGoalId: miniGoal.id as MiniGoalId,
          })
        }
      />
    </Screen>
  );
}
