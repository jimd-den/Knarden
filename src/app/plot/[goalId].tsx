/**
 * Plot Screen
 *
 * Business context: The Plot screen is the learner's home for a single goal.
 * It shows the mini-goal structure, all reading sources, and the primary
 * call-to-action to continue reading or add new material.
 *
 * "Add something to read" sheet now has three modes:
 *   1. Bundled classics — curated texts for immediate use.
 *   2. Paste your own text — freeform ingestion.
 *   3. Find related Wikipedia pages — discovery flow: the user types a topic,
 *      sees Wikipedia search results, and taps one to ingest and read it.
 *
 * Architecture: Presentation layer only. All Wikipedia fetching and source
 * ingestion is delegated to services.addWikipediaSource (Application layer).
 * This screen never imports infrastructure adapters directly.
 */

import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, View, ActivityIndicator } from 'react-native';

import { useServices } from '@/composition/ServicesProvider';
import type { Goal } from '@/domain/entities/goal';
import type { MiniGoal } from '@/domain/entities/mini-goal';
import type { Source } from '@/domain/entities/source';
import type { SyllabusTopic } from '@/domain/entities/syllabus-topic';
import type { TopicReport } from '@/domain/entities/topic-report';
import type { GoalId } from '@/domain/values/ids';
import { coverageNeedsReport } from '@/domain/values/coverage-status';
import { AppText } from '@/presentation/components/AppText';
import { AppTextInput } from '@/presentation/components/AppTextInput';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { SheetModal } from '@/presentation/components/SheetModal';
import { SyllabusResearchFlow } from '@/presentation/components/SyllabusResearchFlow';
import { TopicReportSheet } from '@/presentation/components/TopicReportSheet';
import { useTheme } from '@/presentation/theme/ThemeProvider';

/** Shape of a single Wikipedia search result candidate. */
interface WikiCandidate {
  title: string;
  pageid: number;
}

export default function PlotScreen() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();

  const [goal, setGoal] = useState<Goal | null>(null);
  const [miniGoals, setMiniGoals] = useState<MiniGoal[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [syllabusTopics, setSyllabusTopics] = useState<SyllabusTopic[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  // Pasted-text mode state
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');

  // Wikipedia discovery mode state
  const [wikiQuery, setWikiQuery] = useState('');
  const [wikiCandidates, setWikiCandidates] = useState<WikiCandidate[]>([]);
  const [wikiSearching, setWikiSearching] = useState(false);
  const [wikiAdding, setWikiAdding] = useState<string | null>(null); // title being ingested

  // Syllabus generator mode state
  const [researchOpen, setResearchOpen] = useState(false);
  const [openingTopicId, setOpeningTopicId] = useState<string | null>(null);

  // Supplemental report state
  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState<TopicReport | null>(null);
  const [reportTopicTitle, setReportTopicTitle] = useState('');
  const [reportBusyTopicId, setReportBusyTopicId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const id = goalId as GoalId;
    const [g, mgs, srcs, topics] = await Promise.all([
      services.repos.goalRepo.getById(id),
      services.repos.miniGoalRepo.listByGoal(id),
      services.repos.sourceRepo.listByGoal(id),
      services.repos.syllabusTopicRepo.listByGoal(id),
    ]);
    setGoal(g);
    setMiniGoals(mgs);
    setSources(srcs);
    setSyllabusTopics(topics);
  }, [services, goalId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!goal) return <Screen>{null}</Screen>;

  /** Pre-fill the Wikipedia search box with the goal title when opening. */
  const openAddSheet = () => {
    setWikiQuery(goal.title);
    setWikiCandidates([]);
    setAddOpen(true);
  };

  const closeAddSheet = () => {
    setAddOpen(false);
    setPasteTitle('');
    setPasteText('');
    setWikiQuery('');
    setWikiCandidates([]);
    setWikiSearching(false);
    setWikiAdding(null);
  };

  const addBundled = async (key: string) => {
    const bundled = services.bundledSources.find((b) => b.key === key);
    if (!bundled) return;
    setBusy(true);
    try {
      const source = await services.addSource({
        goalId: goal.id,
        title: bundled.title,
        kind: 'bundled',
        attribution: bundled.attribution,
        sections: bundled.sections,
      });
      closeAddSheet();
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert('Could not add this text', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const addPasted = async () => {
    if (!pasteText.trim()) return;
    setBusy(true);
    try {
      const source = await services.addSource({
        goalId: goal.id,
        title: pasteTitle.trim() || 'Pasted reading',
        kind: 'pasted',
        attribution: 'Added by you',
        sections: [{ title: '', text: pasteText }],
      });
      closeAddSheet();
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert('Could not add this text', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Calls the Wikipedia search API via the already-wired services object.
   * The resolution service returns MediaWikiPage[] (title + pageid pairs).
   */
  const searchWikipedia = async () => {
    const query = wikiQuery.trim();
    if (!query) return;
    setWikiSearching(true);
    setWikiCandidates([]);
    try {
      const pages = await services.wikipediaResolution.searchPages(query);
      setWikiCandidates(pages.slice(0, 12)); // cap display at 12 candidates
    } catch (e) {
      Alert.alert('Wikipedia search failed', e instanceof Error ? e.message : String(e));
    } finally {
      setWikiSearching(false);
    }
  };

  /**
   * Fetches the chosen Wikipedia article as clean plain text and ingests it
   * as a readable source. Navigates directly to the passage reader on success.
   */
  const addWikipediaArticle = async (title: string) => {
    setWikiAdding(title);
    try {
      const source = await services.addWikipediaSource({
        goalId: goal.id,
        title,
      });
      closeAddSheet();
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert(
        'Could not add Wikipedia article',
        e instanceof Error ? e.message : String(e),
      );
      setWikiAdding(null);
    }
  };

  /**
   * Opens a syllabus topic for reading. First tap ingests the Wikipedia
   * article and stores the sourceId on the topic; later taps go straight to
   * the existing source.
   */
  const openTopic = async (topic: SyllabusTopic) => {
    if (openingTopicId) return;
    setOpeningTopicId(topic.id);
    try {
      // A generated-only chapter (no Wikipedia anchor) is read from its AI
      // report. Generate it on first open, then read it inline like any other
      // chapter of the textbook.
      let t = topic;
      if (t.wikipediaTitle.trim() === '' && !t.reportId) {
        const generated = await services.generateTopicReport({ topic: t });
        t = { ...t, reportId: generated.id };
      }
      const source = await services.openSyllabusTopic({ topic: t });
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert(
        'Could not open this topic',
        e instanceof Error ? e.message : String(e),
      );
    } finally {
      setOpeningTopicId(null);
    }
  };

  /**
   * Generates a supplemental report for a thin/missing topic, then opens it.
   * The report is a separate AI-generated artifact — it never replaces the
   * topic's Wikipedia source.
   */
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

  /** Opens the existing report for a topic that already has one. */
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
      <ScreenHeader backLabel="Garden" />

      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="heading">{goal.title}</AppText>
          <AppText role="body" color="textSecondary">
            {goal.outcomeStatement}
          </AppText>
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="label" color="textSecondary">
            Mini-goals
          </AppText>
          {miniGoals.map((mg) => (
            <Pressable
              key={mg.id}
              accessibilityRole="button"
              onPress={() => router.push(`/minigoal/${mg.id}?goalId=${goal.id}`)}
              style={({ pressed }) => ({
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.md,
                borderWidth: 1,
                borderColor: theme.colors.outline,
                padding: theme.spacing.md,
                gap: 2,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <AppText role="title">{mg.title}</AppText>
              <AppText role="utility" color="textSecondary">
                {mg.successCriterion}
              </AppText>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="label" color="textSecondary">
            Syllabus Roadmap
          </AppText>
          {syllabusTopics.length === 0 ? (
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
                Research Wikipedia with the AI, steer its focus, and build a structured reading path.
              </AppText>
              <PrimaryButton
                label="Research a syllabus"
                onPress={() => setResearchOpen(true)}
              />
            </View>
          ) : (
            <View style={{ gap: theme.spacing.sm }}>
              {syllabusTopics.map((topic) => {
                const linkedMiniGoal = topic.miniGoalId
                  ? miniGoals.find((mg) => mg.id === topic.miniGoalId)
                  : undefined;
                const isOpening = openingTopicId === topic.id;
                // A generated-only chapter has no Wikipedia anchor; it is read
                // from its AI report, generated on first open.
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
                        <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4, backgroundColor: theme.colors.bg }}>
                          <AppText role="utility" color="textSecondary" style={{ fontSize: 10, textTransform: 'capitalize' }}>
                            {topic.role}
                          </AppText>
                        </View>
                        {linkedMiniGoal && (
                          <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4, backgroundColor: theme.colors.bg }}>
                            <AppText role="utility" color="accent" style={{ fontSize: 10 }}>
                              ↳ {linkedMiniGoal.title}
                            </AppText>
                          </View>
                        )}
                        {topic.sourceId && (
                          <View style={{ paddingVertical: 1, paddingHorizontal: 6, borderRadius: 4, backgroundColor: theme.colors.bg }}>
                            <AppText role="utility" color="textSecondary" style={{ fontSize: 10 }}>
                              In library
                            </AppText>
                          </View>
                        )}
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
                      {topic.recommendedNextTitles.length > 0 && (
                        <AppText role="utility" color="textSecondary" style={{ fontSize: 11, lineHeight: 15 }}>
                          Read next: {topic.recommendedNextTitles.join(', ')}
                        </AppText>
                      )}
                      {/* Source-backed chapters can be complemented with a
                          supplemental report. Generated-only chapters are read
                          directly (tap), so they need no separate action. */}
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
                    {isOpening && (
                      <ActivityIndicator size="small" color={theme.colors.accent} />
                    )}
                  </Pressable>
                );
              })}
              <Pressable
                accessibilityRole="button"
                onPress={() => setResearchOpen(true)}
                style={{ paddingVertical: theme.spacing.sm }}
              >
                <AppText role="utility" color="accent">
                  Regenerate syllabus
                </AppText>
              </Pressable>
            </View>
          )}
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="label" color="textSecondary">
            Reading
          </AppText>
          {sources.length === 0 ? (
            <AppText role="body" color="textSecondary">
              Nothing here yet — add something to read and the garden starts growing.
            </AppText>
          ) : (
            sources.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                onPress={() => router.push(`/passage/${s.id}`)}
                style={({ pressed }) => ({
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.md,
                  borderWidth: 1,
                  borderColor: theme.colors.outline,
                  padding: theme.spacing.md,
                  gap: 2,
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <AppText role="title">{s.title}</AppText>
                <AppText role="utility" color="textSecondary">
                  {s.attribution}
                </AppText>
              </Pressable>
            ))
          )}
          <Pressable
            accessibilityRole="button"
            onPress={openAddSheet}
            style={{ paddingVertical: theme.spacing.sm }}
          >
            <AppText role="utility" color="accent">
              Add something to read
            </AppText>
          </Pressable>
        </View>
      </ScrollView>

      {sources.length > 0 ? (
        <View style={{ paddingVertical: theme.spacing.md }}>
          <PrimaryButton
            label="Continue reading"
            onPress={() => router.push(`/passage/${sources[0]!.id}`)}
          />
        </View>
      ) : null}

      <SheetModal visible={addOpen} onClose={closeAddSheet}>
        <AppText role="label" color="textSecondary">
          Add something to read
        </AppText>

        {/* ── Section 1: Bundled classics ─────────────────────────────── */}
        <AppText role="utility" color="textSecondary">
          Start with a bundled classic:
        </AppText>
        {services.bundledSources.map((b) => (
          <Pressable
            key={b.key}
            accessibilityRole="button"
            disabled={busy}
            onPress={() => addBundled(b.key)}
            style={{
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.md,
              borderWidth: 1,
              borderColor: theme.colors.outline,
              padding: theme.spacing.md,
            }}
          >
            <AppText role="title">{b.title}</AppText>
            <AppText role="utility" color="textSecondary">
              {b.attribution}
            </AppText>
          </Pressable>
        ))}

        {/* ── Section 2: Find related Wikipedia pages ─────────────────── */}
        <AppText role="utility" color="textSecondary">
          Or discover related Wikipedia pages:
        </AppText>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <AppTextInput
            placeholder="Topic to search…"
            value={wikiQuery}
            onChangeText={setWikiQuery}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label="Search"
            onPress={searchWikipedia}
            disabled={!wikiQuery.trim() || wikiSearching}
            loading={wikiSearching}
          />
        </View>

        {wikiSearching && (
          <View style={{ alignItems: 'center', paddingVertical: theme.spacing.sm }}>
            <ActivityIndicator color={theme.colors.accent} />
            <AppText role="utility" color="textSecondary">
              Searching Wikipedia…
            </AppText>
          </View>
        )}

        {wikiCandidates.length > 0 && (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="utility" color="textSecondary">
              Select an article to add:
            </AppText>
            {wikiCandidates.map((candidate) => {
              const isAdding = wikiAdding === candidate.title;
              return (
                <Pressable
                  key={candidate.pageid}
                  accessibilityRole="button"
                  disabled={wikiAdding !== null}
                  onPress={() => addWikipediaArticle(candidate.title)}
                  style={({ pressed }) => ({
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.md,
                    borderWidth: 1,
                    borderColor: theme.colors.outline,
                    padding: theme.spacing.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: pressed || (wikiAdding !== null && !isAdding) ? 0.5 : 1,
                  })}
                >
                  <View style={{ flex: 1 }}>
                    <AppText role="title">{candidate.title}</AppText>
                    <AppText role="utility" color="textSecondary">
                      Wikipedia · CC BY-SA 4.0
                    </AppText>
                  </View>
                  {isAdding && (
                    <ActivityIndicator
                      size="small"
                      color={theme.colors.accent}
                      style={{ marginLeft: theme.spacing.sm }}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* ── Section 3: Paste your own text ──────────────────────────── */}
        <AppText role="utility" color="textSecondary">
          Or paste your own text:
        </AppText>
        <AppTextInput placeholder="Title" value={pasteTitle} onChangeText={setPasteTitle} />
        <AppTextInput
          placeholder="Paste the text you want to read deeply"
          value={pasteText}
          onChangeText={setPasteText}
          multiline
          style={{ minHeight: 120 }}
        />
        <PrimaryButton
          label="Add and start reading"
          onPress={addPasted}
          disabled={!pasteText.trim()}
          loading={busy}
        />
      </SheetModal>

      <SyllabusResearchFlow
        visible={researchOpen}
        title={goal.title}
        onClose={() => setResearchOpen(false)}
        onSaved={() => void load()}
        runResearch={(guidance, onEvent) =>
          services.syllabusResearch.research({
            goal: {
              prompt: goal.title,
              outcomeStatement: goal.outcomeStatement,
              miniGoals: miniGoals.map((mg) => ({ id: mg.id, title: mg.title })),
            },
            userGuidance: guidance,
            onEvent,
          })
        }
        buildSyllabus={(seeds) =>
          services.generateSyllabusPipeline({
            prompt: goal.title,
            outcomeStatement: goal.outcomeStatement,
            miniGoals: miniGoals.map((mg) => ({ id: mg.id, title: mg.title })),
            seeds,
          })
        }
        saveSyllabus={(syllabus) => services.saveSyllabus({ goalId: goal.id, syllabus })}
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
