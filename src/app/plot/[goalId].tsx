import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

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

export default function PlotScreen() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();

  const [goal, setGoal] = useState<Goal | null>(null);
  const [miniGoals, setMiniGoals] = useState<MiniGoal[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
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
      setAddOpen(false);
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
      setAddOpen(false);
      setPasteTitle('');
      setPasteText('');
      router.push(`/passage/${source.id}`);
    } catch (e) {
      Alert.alert('Could not add this text', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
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
            onPress={() => setAddOpen(true)}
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

      <SheetModal visible={addOpen} onClose={() => setAddOpen(false)}>
        <AppText role="label" color="textSecondary">
          Add something to read
        </AppText>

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
