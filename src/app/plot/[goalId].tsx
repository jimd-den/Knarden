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
import type { GoalId } from '@/domain/values/ids';
import { AppText } from '@/presentation/components/AppText';
import { AppTextInput } from '@/presentation/components/AppTextInput';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { SheetModal } from '@/presentation/components/SheetModal';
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
  const [addOpen, setAddOpen] = useState(false);

  // Pasted-text mode state
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');

  // Wikipedia discovery mode state
  const [wikiQuery, setWikiQuery] = useState('');
  const [wikiCandidates, setWikiCandidates] = useState<WikiCandidate[]>([]);
  const [wikiSearching, setWikiSearching] = useState(false);
  const [wikiAdding, setWikiAdding] = useState<string | null>(null); // title being ingested

  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const id = goalId as GoalId;
    const [g, mgs, srcs] = await Promise.all([
      services.repos.goalRepo.getById(id),
      services.repos.miniGoalRepo.listByGoal(id),
      services.repos.sourceRepo.listByGoal(id),
    ]);
    setGoal(g);
    setMiniGoals(mgs);
    setSources(srcs);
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
            <View
              key={mg.id}
              style={{
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.md,
                borderWidth: 1,
                borderColor: theme.colors.outline,
                padding: theme.spacing.md,
                gap: 2,
              }}
            >
              <AppText role="title">{mg.title}</AppText>
              <AppText role="utility" color="textSecondary">
                {mg.successCriterion}
              </AppText>
            </View>
          ))}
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
    </Screen>
  );
}
