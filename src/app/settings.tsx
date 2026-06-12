import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { AdapterMode } from '@/application/ports/system';
import { resolveAiPorts } from '@/composition/container';
import { useServices, useSetAiPorts } from '@/composition/ServicesProvider';
import { AppText } from '@/presentation/components/AppText';
import { AppTextInput } from '@/presentation/components/AppTextInput';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { usePreferences } from '@/presentation/state/preferences.store';
import { useTheme } from '@/presentation/theme/ThemeProvider';
import type { MotionLevel } from '@/presentation/theme/motion';
import type { MoodSetting } from '@/presentation/theme/tokens';

const moods: { value: MoodSetting; label: string }[] = [
  { value: 'system', label: 'Match system' },
  { value: 'parchment', label: 'Parchment' },
  { value: 'light', label: 'Light' },
  { value: 'midnight', label: 'Midnight' },
  { value: 'dark', label: 'Dark' },
];

const motions: { value: MotionLevel; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'soft', label: 'Soft' },
];

function Choice<T extends string>({
  options,
  selected,
  onSelect,
}: {
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.choices}>
      {options.map((option) => {
        const active = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.value)}
            style={{
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.full,
              borderWidth: 1,
              borderColor: active ? theme.colors.accent : theme.colors.outline,
              backgroundColor: active ? theme.colors.accent : theme.colors.surface,
            }}
          >
            <AppText role="utility" color={active ? 'onAccent' : 'textPrimary'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function TutorSettings() {
  const theme = useTheme();
  const services = useServices();
  const setAiPorts = useSetAiPorts();

  const [mode, setMode] = useState<AdapterMode>('mock');
  const [hasKey, setHasKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void (async () => {
      setMode(await services.settings.getAdapterMode());
      setHasKey((await services.settings.getOpenRouterKey()) !== null);
    })();
  }, [services]);

  const applyMode = async (next: AdapterMode) => {
    await services.settings.setAdapterMode(next);
    setMode(next);
    setAiPorts(await resolveAiPorts(services.settings));
  };

  const saveKey = async () => {
    const trimmed = keyDraft.trim();
    await services.settings.setOpenRouterKey(trimmed || null);
    setHasKey(trimmed.length > 0);
    setKeyDraft('');
    setSaved(true);
    if (trimmed) await applyMode('openrouter');
    else await applyMode('mock');
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText role="label" color="textSecondary">
        Tutor
      </AppText>
      <Choice
        options={[
          { value: 'mock' as AdapterMode, label: 'Practice (offline)' },
          { value: 'openrouter' as AdapterMode, label: 'OpenRouter' },
        ]}
        selected={mode}
        onSelect={(next) => {
          if (next === 'openrouter' && !hasKey) return;
          void applyMode(next);
        }}
      />
      <AppText role="utility" color="textSecondary">
        {mode === 'mock'
          ? 'The practice tutor works offline, with no account. Add an OpenRouter key for a real model.'
          : 'Reframes, questions, and answer feedback come from a live model via OpenRouter.'}
      </AppText>
      <AppTextInput
        placeholder={hasKey ? 'Key saved — paste a new one to replace it' : 'OpenRouter API key'}
        value={keyDraft}
        onChangeText={(v) => {
          setKeyDraft(v);
          setSaved(false);
        }}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Pressable
        accessibilityRole="button"
        onPress={saveKey}
        disabled={!keyDraft.trim() && !hasKey}
        style={{ paddingVertical: theme.spacing.xs }}
      >
        <AppText role="utility" color="accent">
          {saved ? 'Saved' : keyDraft.trim() ? 'Save key' : hasKey ? 'Remove key' : 'Save key'}
        </AppText>
      </Pressable>
    </View>
  );
}

function DevTimeTravel() {
  const theme = useTheme();
  const services = useServices();
  const [offset, setOffset] = useState(services.devClock.getOffsetDays());

  const shift = (days: number) => {
    const next = days === 0 ? 0 : offset + days;
    services.devClock.setOffsetDays(next);
    setOffset(next);
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText role="label" color="warning">
        Dev · time travel
      </AppText>
      <AppText role="utility" color="textSecondary">
        Clock offset: {offset} {offset === 1 ? 'day' : 'days'} ahead
      </AppText>
      <View style={styles.choices}>
        {[
          { label: '+1 day', days: 1 },
          { label: '+7 days', days: 7 },
          { label: '+21 days', days: 21 },
          { label: 'Reset', days: 0 },
        ].map((o) => (
          <Pressable
            key={o.label}
            accessibilityRole="button"
            onPress={() => shift(o.days)}
            style={{
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.full,
              borderWidth: 1,
              borderColor: theme.colors.outline,
              backgroundColor: theme.colors.surface,
            }}
          >
            <AppText role="utility">{o.label}</AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const { mood, motion, setMood, setMotion } = usePreferences();

  return (
    <Screen>
      <ScreenHeader showStudio={false} />
      <ScrollView contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        <AppText role="heading">Studio</AppText>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="label" color="textSecondary">
            Mood
          </AppText>
          <Choice options={moods} selected={mood} onSelect={setMood} />
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText role="label" color="textSecondary">
            Motion
          </AppText>
          <Choice options={motions} selected={motion} onSelect={setMotion} />
          <AppText role="utility" color="textSecondary">
            If your device asks for reduced motion, Garden always honors it.
          </AppText>
        </View>

        <TutorSettings />

        {__DEV__ ? <DevTimeTravel /> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
