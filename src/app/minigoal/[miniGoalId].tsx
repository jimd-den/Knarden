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
import type { TopicReport } from '@/domain/entities/topic-report';
import type { GoalId, MiniGoalId } from '@/domain/values/ids';
import { coverageNeedsReport } from '@/domain/values/coverage-status';
import { AppText } from '@/presentation/components/AppText';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { SyllabusResearchFlow } from '@/presentation/components/SyllabusResearchFlow';
import { TopicReportSheet } from '@/presentation/components/TopicReportSheet';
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

  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState<TopicReport | null>(null);
  const [reportTopicTitle, setReportTopicTitle] = useState('');
  const [reportBusyTopicId, setReportBusyTopicId] = useState<string | null>(null);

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
      // Generated-only chapters read from their AI report; generate on first open.
      let t = topic;
      if (t.wikipediaTitle.trim() === '' && !t.reportId) {
        const generated = await services.generateTopicReport({ topic: t });
        t = { ...t, reportId: generated.id };
      }
      const source = await services.openSyllabusTopic({ topic: t });
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert('Could not open this topic', e instanceof Error ? e.message : String(e));
    } finally {
      setOpeningTopicId(null);
    }
  };

  const generateReport = async (topic: SyllabusTopic) => {
    if (reportBusyTopicId) return;
    setReportBusyTopicId(topic.id);
    try {
      const generated = await services.generateTopicReport({ topic });
      setReport(generated);
      setReportTopicTitle(topic.title);
      setReportOpen(true);
      await load();
    } catch (e) {
      Alert.alert('Could not generate report', e instanceof Error ? e.message : String(e));
    } finally {
      setReportBusyTopicId(null);
    }
  };

  const viewReport = async (topic: SyllabusTopic) => {
    if (!topic.reportId) return;
    try {
      const existing = await services.repos.topicReportRepo.getById(topic.reportId);
      setReport(existing);
      setReportTopicTitle(topic.title);
      setReportOpen(true);
    } catch (e) {
      Alert.alert('Could not open report', e instanceof Error ? e.message : String(e));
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
                const isGenerated = topic.wikipediaTitle.trim() === '';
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
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 2 }}>
                        {isGenerated ? (
                          <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4, backgroundColor: theme.colors.accent + '20' }}>
                            <AppText role="utility" color="accent" style={{ fontSize: 10 }}>
                              {topic.reportId || topic.sourceId ? 'AI chapter' : 'AI chapter · tap to generate'}
                            </AppText>
                          </View>
                        ) : (
                          <>
                            {topic.reportId && (
                              <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4, backgroundColor: theme.colors.accent + '20' }}>
                                <AppText role="utility" color="accent" style={{ fontSize: 10 }}>
                                  AI-supplemented
                                </AppText>
                              </View>
                            )}
                            {topic.coverageStatus !== 'sufficient' && (
                              <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4, backgroundColor: theme.colors.bg }}>
                                <AppText role="utility" color="textSecondary" style={{ fontSize: 10 }}>
                                  {topic.coverageStatus} coverage
                                </AppText>
                              </View>
                            )}
                          </>
                        )}
                      </View>
                      <AppText role="body" color="textSecondary" style={{ fontSize: 13, lineHeight: 18 }}>
                        {topic.whyHelpful || topic.description}
                      </AppText>
                      {topic.relevantSections.length > 0 && (
                        <AppText role="utility" color="textSecondary" style={{ fontSize: 11, lineHeight: 15 }}>
                          Sections: {topic.relevantSections.join(', ')}
                        </AppText>
                      )}
                      {!isGenerated && (
                        <View style={{ flexDirection: 'row', gap: theme.spacing.md, marginTop: 4 }}>
                          {topic.reportId ? (
                            <Pressable accessibilityRole="button" onPress={() => viewReport(topic)}>
                              <AppText role="utility" color="accent" style={{ fontSize: 12 }}>
                                View report
                              </AppText>
                            </Pressable>
                          ) : coverageNeedsReport(topic.coverageStatus) ? (
                            <Pressable
                              accessibilityRole="button"
                              disabled={reportBusyTopicId !== null}
                              onPress={() => generateReport(topic)}
                            >
                              <AppText role="utility" color="accent" style={{ fontSize: 12 }}>
                                {reportBusyTopicId === topic.id ? 'Generating…' : 'Generate report'}
                              </AppText>
                            </Pressable>
                          ) : null}
                        </View>
                      )}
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
            // Scoped course: every seed serves this mini-goal.
            seeds: seeds.map((s) => ({ title: s.title, miniGoalId: miniGoal.id })),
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

      <TopicReportSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        topicTitle={reportTopicTitle}
        report={report}
      />
    </Screen>
  );
}
