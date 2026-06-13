import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { ModelInfo } from '@/application/ports/ai';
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

  const [selectedModel, setSelectedModel] = useState<string>('default');
  const [selectedResearchModel, setSelectedResearchModel] = useState<string>('');
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [researchSearchQuery, setResearchSearchQuery] = useState('');
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetchTrigger, setFetchTrigger] = useState(0);

  useEffect(() => {
    void (async () => {
      setMode(await services.settings.getAdapterMode());
      const keySaved = (await services.settings.getOpenRouterKey()) !== null;
      setHasKey(keySaved);

      const model = await services.settings.getModel();
      setSelectedModel(model);

      const researchModel = await services.settings.getResearchModel();
      setSelectedResearchModel(researchModel);
    })();
  }, [services]);

  useEffect(() => {
    if (mode !== 'openrouter') return;

    let active = true;
    void (async () => {
      setLoadingModels(true);
      setFetchError(null);
      try {
        const apiKey = await services.settings.getOpenRouterKey();
        const list = await services.fetchModels(apiKey);
        if (active) {
          setModels(list);
        }
      } catch (err) {
        if (active) {
          setFetchError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (active) {
          setLoadingModels(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [mode, hasKey, fetchTrigger, services]);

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

  const applyModel = async (modelId: string) => {
    await services.settings.setModel(modelId);
    setAiPorts(await resolveAiPorts(services.settings));
  };

  const handleSelectModel = (modelId: string) => {
    setSelectedModel(modelId);
    void applyModel(modelId);
  };

  const applyResearchModel = async (modelId: string | null) => {
    await services.settings.setResearchModel(modelId);
    setAiPorts(await resolveAiPorts(services.settings));
  };

  const handleSelectResearchModel = (modelId: string) => {
    setSelectedResearchModel(modelId);
    void applyResearchModel(modelId || null);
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

      {mode === 'openrouter' && (
        <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
          <AppText role="label" color="textSecondary">
            Model Selection
          </AppText>

          <AppTextInput
            placeholder="Search models..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {loadingModels && (
            <AppText role="utility" color="textSecondary" style={{ marginTop: theme.spacing.xs }}>
              Loading models...
            </AppText>
          )}

          {fetchError && (
            <View style={{ gap: theme.spacing.xs, marginTop: theme.spacing.xs }}>
              <AppText role="utility" color="warning">
                Could not fetch latest models: {fetchError}
              </AppText>
              <Pressable onPress={() => setFetchTrigger((t) => t + 1)} style={{ paddingVertical: theme.spacing.xs }}>
                <AppText role="utility" color="accent" style={{ fontWeight: 'bold' }}>
                  Tap to retry
                </AppText>
              </Pressable>
            </View>
          )}

          {!loadingModels && !fetchError && (
            <View style={{ gap: theme.spacing.xs, marginTop: theme.spacing.xs }}>
              {(() => {
                const query = searchQuery.trim().toLowerCase();

                // Build option for Claude optimized default
                const defaultOption = {
                  id: 'default',
                  name: 'Claude (optimized defaults)',
                  isFree: false,
                };

                // Filter models based on query (fuzzy find match on name or id)
                const filtered = models.filter(
                  (m) =>
                    m.name.toLowerCase().includes(query) ||
                    m.id.toLowerCase().includes(query)
                );

                // Prepend default option if it matches query
                const matchesDefault =
                  defaultOption.name.toLowerCase().includes(query) ||
                  defaultOption.id.toLowerCase().includes(query);

                const listWithDefault = matchesDefault ? [defaultOption, ...filtered] : filtered;

                // Ensure the selected custom model is visible in the list if it's not in the filtered list
                if (
                  selectedModel &&
                  selectedModel !== 'default' &&
                  !listWithDefault.some((m) => m.id === selectedModel)
                ) {
                  const selectedName = selectedModel.split('/').pop() || selectedModel;
                  if (
                    !query ||
                    selectedModel.toLowerCase().includes(query) ||
                    selectedName.toLowerCase().includes(query)
                  ) {
                    listWithDefault.push({
                      id: selectedModel,
                      name: `Custom Model (${selectedModel})`,
                      isFree: false,
                    });
                  }
                }

                // If query is not empty and doesn't exactly match any model ID,
                // offer a "Use custom model ID" option
                const exactMatch = listWithDefault.some(
                  (m) => m.id.toLowerCase() === query
                );
                if (query.length > 0 && !exactMatch) {
                  listWithDefault.push({
                    id: searchQuery.trim(),
                    name: `Use custom model ID: ${searchQuery.trim()}`,
                    isFree: false,
                  });
                }

                const displayed = listWithDefault.slice(0, 15);

                if (displayed.length === 0) {
                  return (
                    <AppText role="utility" color="textSecondary" style={{ textAlign: 'center', padding: theme.spacing.sm }}>
                      {"No models found matching \"" + searchQuery + "\""}
                    </AppText>
                  );
                }

                return (
                  <View style={{ gap: theme.spacing.xs }}>
                    {displayed.map((m) => {
                      const active = selectedModel === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => handleSelectModel(m.id)}
                          style={{
                            padding: theme.spacing.sm,
                            borderRadius: theme.radius.md,
                            borderWidth: 1,
                            borderColor: active ? theme.colors.accent : theme.colors.outline,
                            backgroundColor: active ? theme.colors.accent + '12' : theme.colors.surface,
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <View style={{ flex: 1, marginRight: theme.spacing.sm }}>
                            <AppText role="body" color="textPrimary" style={{ fontWeight: active ? 'bold' : 'normal' }}>
                              {m.name}
                            </AppText>
                            {m.id !== 'default' && (
                              <AppText role="utility" color="textSecondary">
                                {m.id}
                              </AppText>
                            )}
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
                            {m.isFree && (
                              <View
                                style={{
                                  backgroundColor: theme.colors.success + '1A',
                                  borderColor: theme.colors.success,
                                  borderWidth: 1,
                                  borderRadius: theme.radius.sm,
                                  paddingHorizontal: theme.spacing.xs,
                                  paddingVertical: 2,
                                }}
                              >
                                <AppText role="utility" color="success" style={{ fontSize: 10, fontWeight: 'bold' }}>
                                  FREE
                                </AppText>
                              </View>
                            )}
                            {active && (
                              <AppText role="utility" color="accent" style={{ fontWeight: 'bold' }}>
                                ✓
                              </AppText>
                            )}
                          </View>
                        </Pressable>
                      );
                    })}
                    {listWithDefault.length > 15 && (
                      <AppText role="utility" color="textSecondary" style={{ textAlign: 'center', marginTop: theme.spacing.xs }}>
                        Showing top 15 matches. Keep typing to refine...
                      </AppText>
                    )}
                  </View>
                );
              })()}
            </View>
          )}

          {/* Research model — used for web-grounded syllabus planning */}
          <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.lg }}>
            <AppText role="label" color="textSecondary">
              Web Research Model
            </AppText>
            <AppText role="utility" color="textSecondary">
              Used on the first round of syllabus research to ground topic clusters in live web knowledge. Requires a web-search-capable model (e.g. openai/gpt-4o-search-preview, perplexity/sonar-pro, or any model with an :online suffix). Leave blank to skip web grounding.
            </AppText>

            <AppTextInput
              placeholder="Search web search models..."
              value={researchSearchQuery}
              onChangeText={setResearchSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />

            {!loadingModels && !fetchError && (
              <View style={{ gap: theme.spacing.xs }}>
                {(() => {
                  const rq = researchSearchQuery.trim().toLowerCase();

                  // Known web-search-capable models shown first
                  const webSearchModels = models.filter(
                    (m) =>
                      m.id.includes('search') ||
                      m.id.startsWith('perplexity/') ||
                      m.id.endsWith(':online'),
                  );
                  const otherModels = models.filter((m) => !webSearchModels.includes(m));
                  const orderedModels = [...webSearchModels, ...otherModels];

                  const noneOption = { id: '', name: 'None (skip web search)', isFree: true };
                  const filtered = orderedModels.filter(
                    (m) =>
                      !rq ||
                      m.name.toLowerCase().includes(rq) ||
                      m.id.toLowerCase().includes(rq),
                  );

                  const matchesNone =
                    !rq ||
                    noneOption.name.toLowerCase().includes(rq) ||
                    noneOption.id.includes(rq);

                  const list = matchesNone ? [noneOption, ...filtered] : filtered;

                  // Ensure selected research model appears in list
                  if (
                    selectedResearchModel &&
                    !list.some((m) => m.id === selectedResearchModel)
                  ) {
                    list.push({
                      id: selectedResearchModel,
                      name: `Custom: ${selectedResearchModel}`,
                      isFree: false,
                    });
                  }

                  // "Use this ID" option for typed queries
                  const exactMatch = list.some((m) => m.id.toLowerCase() === rq);
                  if (rq.length > 0 && !exactMatch) {
                    list.push({
                      id: researchSearchQuery.trim(),
                      name: `Use model ID: ${researchSearchQuery.trim()}`,
                      isFree: false,
                    });
                  }

                  const displayed = list.slice(0, 15);

                  return (
                    <View style={{ gap: theme.spacing.xs }}>
                      {displayed.map((m) => {
                        const active = selectedResearchModel === m.id;
                        const isWebSearch =
                          m.id.includes('search') ||
                          m.id.startsWith('perplexity/') ||
                          m.id.endsWith(':online');
                        return (
                          <Pressable
                            key={m.id || 'none'}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            onPress={() => handleSelectResearchModel(m.id)}
                            style={{
                              padding: theme.spacing.sm,
                              borderRadius: theme.radius.md,
                              borderWidth: 1,
                              borderColor: active ? theme.colors.accent : theme.colors.outline,
                              backgroundColor: active ? theme.colors.accent + '12' : theme.colors.surface,
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <View style={{ flex: 1, marginRight: theme.spacing.sm }}>
                              <AppText role="body" color="textPrimary" style={{ fontWeight: active ? 'bold' : 'normal' }}>
                                {m.name}
                              </AppText>
                              {m.id && (
                                <AppText role="utility" color="textSecondary">
                                  {m.id}
                                </AppText>
                              )}
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
                              {isWebSearch && (
                                <View
                                  style={{
                                    backgroundColor: theme.colors.accent + '1A',
                                    borderColor: theme.colors.accent,
                                    borderWidth: 1,
                                    borderRadius: theme.radius.sm,
                                    paddingHorizontal: theme.spacing.xs,
                                    paddingVertical: 2,
                                  }}
                                >
                                  <AppText role="utility" color="accent" style={{ fontSize: 10, fontWeight: 'bold' }}>
                                    WEB
                                  </AppText>
                                </View>
                              )}
                              {active && (
                                <AppText role="utility" color="accent" style={{ fontWeight: 'bold' }}>
                                  ✓
                                </AppText>
                              )}
                            </View>
                          </Pressable>
                        );
                      })}
                      {list.length > 15 && (
                        <AppText role="utility" color="textSecondary" style={{ textAlign: 'center', marginTop: theme.spacing.xs }}>
                          Keep typing to refine...
                        </AppText>
                      )}
                    </View>
                  );
                })()}
              </View>
            )}
          </View>
        </View>
      )}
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

const promptConfigs = [
  {
    key: 'goalPlanner',
    label: 'Goal Planner System Prompt',
    description: 'Generates the outcome statement and mini-goals from a user goal.',
  },
  {
    key: 'reframe_simplify',
    label: 'Reframe: Simplify System Prompt',
    description: 'Rewrites text in plain, friendly language for a 12-year-old.',
  },
  {
    key: 'reframe_analogize',
    label: 'Reframe: Analogize System Prompt',
    description: 'Generates an everyday analogy to explain a complex concept.',
  },
  {
    key: 'reframe_unpackJargon',
    label: 'Reframe: Unpack Jargon System Prompt',
    description: 'Identifies and explains technical terms in plain language.',
  },
  {
    key: 'reframe_connectToGoal',
    label: 'Reframe: Connect to Goal System Prompt',
    description: "Explains how the current text matters for the learner's goal.",
  },
  {
    key: 'questionEngine',
    label: 'Question Engine System Prompt',
    description: 'Generates recall questions from the passages read.',
  },
  {
    key: 'recallEvaluator',
    label: 'Recall Evaluator System Prompt',
    description: "Evaluates the user's recall answer against target points.",
  },
  {
    key: 'promptUnderstanding',
    label: 'Prompt Understanding System Prompt',
    description: 'Breaks down a goal into core search queries for Wikipedia.',
  },
];

function CustomPromptsSettings() {
  const theme = useTheme();
  const services = useServices();

  const [expanded, setExpanded] = useState(false);
  const [prompts, setPrompts] = useState<Record<string, string>>({});
  const [initialPrompts, setInitialPrompts] = useState<Record<string, string>>({});
  const [saveStatus, setSaveStatus] = useState<Record<string, 'clean' | 'dirty' | 'saved'>>({});

  useEffect(() => {
    let active = true;
    void (async () => {
      const loadedPrompts: Record<string, string> = {};
      const status: Record<string, 'clean'> = {};
      for (const config of promptConfigs) {
        const defaultValue = services.settings.getDefaultPrompt(config.key);
        const value = await services.settings.getCustomPrompt(config.key, defaultValue);
        loadedPrompts[config.key] = value;
        status[config.key] = 'clean';
      }
      if (active) {
        setPrompts(loadedPrompts);
        setInitialPrompts(loadedPrompts);
        setSaveStatus(status);
      }
    })();
    return () => {
      active = false;
    };
  }, [services]);

  const handleChange = (key: string, text: string) => {
    setPrompts((prev) => ({ ...prev, [key]: text }));
    setSaveStatus((prev) => ({
      ...prev,
      [key]: text === initialPrompts[key] ? 'clean' : 'dirty',
    }));
  };

  const handleSave = async (key: string) => {
    const val = prompts[key] ?? '';
    await services.settings.setCustomPrompt(key, val);
    setInitialPrompts((prev) => ({ ...prev, [key]: val }));
    setSaveStatus((prev) => ({ ...prev, [key]: 'saved' }));

    setTimeout(() => {
      setSaveStatus((prev) => (prev[key] === 'saved' ? { ...prev, [key]: 'clean' } : prev));
    }, 2000);
  };

  const handleReset = async (key: string) => {
    await services.settings.setCustomPrompt(key, null);
    const defaultValue = services.settings.getDefaultPrompt(key);
    setPrompts((prev) => ({ ...prev, [key]: defaultValue }));
    setInitialPrompts((prev) => ({ ...prev, [key]: defaultValue }));
    setSaveStatus((prev) => ({ ...prev, [key]: 'saved' }));

    setTimeout(() => {
      setSaveStatus((prev) => (prev[key] === 'saved' ? { ...prev, [key]: 'clean' } : prev));
    }, 2000);
  };

  return (
    <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => setExpanded(!expanded)}
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: theme.spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.outline,
        }}
      >
        <AppText role="label" color="textSecondary" style={{ fontWeight: 'bold' }}>
          Custom AI Prompts
        </AppText>
        <AppText role="utility" color="accent" style={{ fontSize: 18 }}>
          {expanded ? '▲' : '▼'}
        </AppText>
      </Pressable>

      {expanded && (
        <View style={{ gap: theme.spacing.md, marginTop: theme.spacing.xs }}>
          <AppText role="utility" color="textSecondary">
            Customize the system instructions used by each AI model. Prompts are persisted locally.
          </AppText>

          {promptConfigs.map((config) => {
            const currentVal = prompts[config.key] ?? '';
            const status = saveStatus[config.key] ?? 'clean';
            const isDirty = status === 'dirty';
            const isSaved = status === 'saved';

            return (
              <View
                key={config.key}
                style={{
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.md,
                  borderWidth: 1,
                  borderColor: isDirty ? theme.colors.accent : theme.colors.outline,
                  backgroundColor: theme.colors.surface,
                  gap: theme.spacing.xs,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText role="body" color="textPrimary" style={{ fontWeight: 'bold' }}>
                    {config.label}
                  </AppText>

                  {isDirty && (
                    <AppText role="utility" color="warning" style={{ fontWeight: 'bold', fontSize: 11 }}>
                      ● Unsaved changes
                    </AppText>
                  )}
                  {isSaved && (
                    <AppText role="utility" color="success" style={{ fontWeight: 'bold', fontSize: 11 }}>
                      ✓ Saved
                    </AppText>
                  )}
                </View>

                <AppText role="utility" color="textSecondary" style={{ marginBottom: theme.spacing.xs }}>
                  {config.description}
                </AppText>

                <AppTextInput
                  value={currentVal}
                  onChangeText={(txt) => handleChange(config.key, txt)}
                  multiline
                  numberOfLines={4}
                  style={{
                    minHeight: 100,
                    textAlignVertical: 'top',
                    padding: theme.spacing.sm,
                    fontSize: 13,
                  }}
                />

                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: theme.spacing.sm, marginTop: theme.spacing.xs }}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleReset(config.key)}
                    style={{
                      paddingVertical: theme.spacing.xs,
                      paddingHorizontal: theme.spacing.sm,
                      borderRadius: theme.radius.sm,
                    }}
                  >
                    <AppText role="utility" color="textSecondary">
                      Reset
                    </AppText>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleSave(config.key)}
                    disabled={!isDirty}
                    style={{
                      paddingVertical: theme.spacing.xs,
                      paddingHorizontal: theme.spacing.md,
                      borderRadius: theme.radius.sm,
                      backgroundColor: isDirty ? theme.colors.accent : theme.colors.outline + '40',
                    }}
                  >
                    <AppText role="utility" color={isDirty ? 'onAccent' : 'textSecondary'}>
                      Save
                    </AppText>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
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

        <CustomPromptsSettings />

        {__DEV__ ? <DevTimeTravel /> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
