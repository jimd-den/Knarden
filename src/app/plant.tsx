import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { useServices } from '@/composition/ServicesProvider';
import { AppText } from '@/presentation/components/AppText';
import { AppTextInput } from '@/presentation/components/AppTextInput';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { useTheme } from '@/presentation/theme/ThemeProvider';

interface MiniGoalDraft {
  title: string;
  successCriterion: string;
}

type Phase = 'ask' | 'review';

export default function PlantScreen() {
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();

  const [phase, setPhase] = useState<Phase>('ask');
  const [busy, setBusy] = useState(false);
  const [rawGoal, setRawGoal] = useState('');
  const [outcome, setOutcome] = useState('');
  const [miniGoals, setMiniGoals] = useState<MiniGoalDraft[]>([]);

  const propose = async () => {
    if (!rawGoal.trim()) return;
    setBusy(true);
    try {
      const plan = await services.proposeMiniGoals(rawGoal);
      setOutcome(plan.outcomeStatement);
      setMiniGoals(plan.miniGoals);
      setPhase('review');
    } catch (e) {
      Alert.alert('The planner is unavailable', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const plant = async () => {
    const kept = miniGoals.filter((m) => m.title.trim());
    if (!outcome.trim() || kept.length === 0) return;
    setBusy(true);
    try {
      const goal = await services.plantGoal({
        title: rawGoal,
        outcomeStatement: outcome,
        miniGoals: kept,
      });
      router.dismiss();
      router.push(`/plot/${goal.id}`);
    } catch (e) {
      Alert.alert('Could not plant the goal', e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const updateMiniGoal = (index: number, patch: Partial<MiniGoalDraft>) => {
    setMiniGoals((mgs) => mgs.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  };

  if (phase === 'ask') {
    return (
      <Screen>
        <ScreenHeader backLabel="Close" showStudio={false} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.lg }}
        >
          <AppText role="label" color="textSecondary">
            Plant a goal
          </AppText>
          <AppText role="heading">What do you want to grow?</AppText>
          <AppTextInput
            prominent
            placeholder="e.g. understand how memory works"
            value={rawGoal}
            onChangeText={setRawGoal}
            multiline
            autoFocus
            onSubmitEditing={propose}
          />
          <PrimaryButton
            label="Grow a plan"
            onPress={propose}
            disabled={!rawGoal.trim()}
            loading={busy}
          />
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader backLabel="Start over" onBack={() => setPhase('ask')} showStudio={false} />
      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.lg }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <AppText role="label" color="textSecondary">
          Your plan — edit anything
        </AppText>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="utility" color="textSecondary">
            Outcome
          </AppText>
          <AppTextInput value={outcome} onChangeText={setOutcome} multiline />
        </View>

        <View style={{ gap: theme.spacing.md }}>
          <AppText role="utility" color="textSecondary">
            Mini-goals
          </AppText>
          {miniGoals.map((mg, i) => (
            <View
              key={i}
              style={{
                gap: theme.spacing.sm,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.md,
                borderWidth: 1,
                borderColor: theme.colors.outline,
                padding: theme.spacing.md,
              }}
            >
              <AppTextInput
                value={mg.title}
                onChangeText={(title) => updateMiniGoal(i, { title })}
                placeholder="Mini-goal"
              />
              <AppTextInput
                value={mg.successCriterion}
                onChangeText={(successCriterion) => updateMiniGoal(i, { successCriterion })}
                placeholder="How you'll know you're there"
                multiline
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => setMiniGoals((mgs) => mgs.filter((_, j) => j !== i))}
                hitSlop={8}
              >
                <AppText role="utility" color="warning">
                  Remove
                </AppText>
              </Pressable>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => setMiniGoals((mgs) => [...mgs, { title: '', successCriterion: '' }])}
          >
            <AppText role="utility" color="accent">
              Add a mini-goal
            </AppText>
          </Pressable>
        </View>

        <PrimaryButton
          label="Plant it"
          onPress={plant}
          loading={busy}
          disabled={!outcome.trim() || miniGoals.every((m) => !m.title.trim())}
        />
      </ScrollView>
    </Screen>
  );
}
