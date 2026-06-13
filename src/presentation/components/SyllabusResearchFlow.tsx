/**
 * SyllabusResearchFlow Component
 *
 * Business context:
 * The interactive front of the course generator — a living status report of
 * the AI's research. As the AI deliberates with the source material (propose
 * searches → observe what Wikipedia returned → keep or re-search), every step
 * streams into a visible log. The AI's assumptions are shown as plain
 * sentences; the learner steers with guidance text ("focus on X, skip Y") and
 * can exclude any chosen page before building. Building runs the crawl/score/
 * assemble pipeline over the vetted seeds, then hands off to SyllabusPreview
 * for final approval and saving.
 *
 * Clean Architecture:
 * Presentation Layer. All effects arrive as injected async callbacks
 * (runResearch / buildSyllabus / saveSyllabus) so this component stays free
 * of application and infrastructure imports — screens do the wiring.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';

import type { Syllabus } from '../../domain/entities/syllabus';
import type {
  ResearchEvent,
  ResearchSeed,
  ResearchSession,
} from '../../application/services/syllabus-research';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { AppTextInput } from './AppTextInput';
import { PrimaryButton } from './PrimaryButton';
import { SyllabusPreview } from './SyllabusPreview';

export interface SyllabusResearchFlowProps {
  visible: boolean;
  /** Heading shown above the report, e.g. the goal or mini-goal title. */
  title: string;
  onClose: () => void;
  /** Called after a successful save so the host screen can reload. */
  onSaved: () => void;
  runResearch: (
    guidance: string | undefined,
    onEvent: (event: ResearchEvent) => void,
  ) => Promise<ResearchSession>;
  buildSyllabus: (seeds: ResearchSeed[]) => Promise<Syllabus>;
  saveSyllabus: (syllabus: Syllabus) => Promise<void>;
}

export function SyllabusResearchFlow({
  visible,
  title,
  onClose,
  onSaved,
  runResearch,
  buildSyllabus,
  saveSyllabus,
}: SyllabusResearchFlowProps) {
  const theme = useTheme();

  const [researching, setResearching] = useState(false);
  const [statusLog, setStatusLog] = useState<string[]>([]);
  const [topicClusters, setTopicClusters] = useState<string[]>([]);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [reasoning, setReasoning] = useState('');
  const [seeds, setSeeds] = useState<ResearchSeed[]>([]);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [uncoveredTopics, setUncoveredTopics] = useState<string[]>([]);
  const [guidance, setGuidance] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [building, setBuilding] = useState(false);
  const [preview, setPreview] = useState<Syllabus | null>(null);
  const [saving, setSaving] = useState(false);

  const startedRef = useRef(false);
  const logScrollRef = useRef<ScrollView | null>(null);

  const appendLog = useCallback((line: string) => {
    setStatusLog((prev) => [...prev, line]);
  }, []);

  const handleEvent = useCallback(
    (event: ResearchEvent) => {
      switch (event.kind) {
        case 'deliberating':
          appendLog(`Round ${event.round}: thinking through the goal…`);
          break;
        case 'searching':
          appendLog(`Searching Wikipedia for “${event.query}”…`);
          break;
        case 'observed':
          appendLog(
            event.observation.topMatch
              ? `→ found “${event.observation.topMatch}”`
              : `→ nothing useful for “${event.observation.query}”`,
          );
          break;
        case 'round-complete':
          if (event.round.topicClusters.length > 0) setTopicClusters(event.round.topicClusters);
          setAssumptions(event.round.assumptions);
          setReasoning(event.round.reasoning);
          setSeeds(event.round.acceptedSeeds);
          appendLog(`Round ${event.round.round} settled: ${event.round.reasoning}`);
          break;
      }
    },
    [appendLog],
  );

  const startResearch = useCallback(
    async (steeringText?: string) => {
      setResearching(true);
      setError(null);
      setStatusLog(steeringText ? [`Refining with your guidance: “${steeringText}”`] : []);
      try {
        const session = await runResearch(steeringText, handleEvent);
        setSeeds(session.seeds);
        setUncoveredTopics(session.uncoveredTopics);
        appendLog(
          session.seeds.length > 0
            ? `Research settled on ${session.seeds.length} pages. Adjust below, then build.`
            : 'No suitable pages found. Try adding guidance below.',
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setResearching(false);
      }
    },
    [runResearch, handleEvent, appendLog],
  );

  const resetState = useCallback(() => {
    setStatusLog([]);
    setTopicClusters([]);
    setAssumptions([]);
    setReasoning('');
    setSeeds([]);
    setExcluded(new Set());
    setUncoveredTopics([]);
    setGuidance('');
    setPreview(null);
    setError(null);
  }, []);

  const handleClose = useCallback(() => {
    startedRef.current = false;
    resetState();
    onClose();
  }, [resetState, onClose]);

  // Auto-start the first research pass when the flow opens. Deferred a tick
  // so the modal renders before state starts streaming in.
  useEffect(() => {
    if (!visible) {
      startedRef.current = false;
      return;
    }
    if (startedRef.current) return;
    startedRef.current = true;
    const timer = setTimeout(() => {
      resetState();
      void startResearch();
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, resetState, startResearch]);

  const toggleSeed = (seedTitle: string) => {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(seedTitle)) next.delete(seedTitle);
      else next.add(seedTitle);
      return next;
    });
  };

  const includedSeeds = seeds.filter((s) => !excluded.has(s.title));

  const handleBuild = async () => {
    setBuilding(true);
    setError(null);
    try {
      const syllabus = await buildSyllabus(includedSeeds);
      setPreview(syllabus);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBuilding(false);
    }
  };

  const handleApprove = async () => {
    if (!preview) return;
    setSaving(true);
    setError(null);
    try {
      await saveSyllabus(preview);
      onSaved();
      handleClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      {preview ? (
        <SyllabusPreview
          syllabus={preview}
          onApprove={handleApprove}
          onCancel={() => setPreview(null)}
          saving={saving}
        />
      ) : (
        <View style={{ flex: 1, backgroundColor: theme.colors.bg, padding: theme.spacing.md }}>
          <View style={{ gap: 2, paddingBottom: theme.spacing.sm }}>
            <AppText role="heading">Course research</AppText>
            <AppText role="utility" color="textSecondary">
              {title}
            </AppText>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: theme.spacing.md, paddingBottom: theme.spacing.lg }}
            showsVerticalScrollIndicator={false}
          >
            {/* Living status report */}
            <View
              style={{
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.md,
                borderWidth: 1,
                borderColor: theme.colors.outline,
                padding: theme.spacing.md,
                gap: 4,
                maxHeight: 220,
              }}
            >
              <AppText role="label" color="textSecondary">
                Status
              </AppText>
              <ScrollView
                ref={logScrollRef}
                onContentSizeChange={() => logScrollRef.current?.scrollToEnd({ animated: true })}
                style={{ maxHeight: 170 }}
              >
                {statusLog.map((line, i) => (
                  <AppText key={i} role="utility" color="textSecondary" style={{ fontSize: 12, lineHeight: 18 }}>
                    {line}
                  </AppText>
                ))}
                {researching && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 }}>
                    <ActivityIndicator size="small" color={theme.colors.accent} />
                    <AppText role="utility" color="textSecondary" style={{ fontSize: 12 }}>
                      working…
                    </AppText>
                  </View>
                )}
              </ScrollView>
            </View>

            {/* Topic clusters — high-level subject areas from web grounding */}
            {topicClusters.length > 0 && (
              <View style={{ gap: theme.spacing.sm }}>
                <AppText role="label" color="textSecondary">
                  Course areas
                </AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {topicClusters.map((cluster) => (
                    <View
                      key={cluster}
                      style={{
                        paddingVertical: 4,
                        paddingHorizontal: 10,
                        borderRadius: theme.radius.md,
                        borderWidth: 1,
                        borderColor: theme.colors.outline,
                        backgroundColor: theme.colors.surface,
                      }}
                    >
                      <AppText role="utility" color="textPrimary" style={{ fontSize: 12 }}>
                        {cluster}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* The AI's visible assumptions — what the learner can correct */}
            {assumptions.length > 0 && (
              <View style={{ gap: theme.spacing.sm }}>
                <AppText role="label" color="textSecondary">
                  What the AI is assuming
                </AppText>
                {assumptions.map((a, i) => (
                  <AppText key={i} role="body" color="textSecondary" style={{ fontSize: 13, lineHeight: 18 }}>
                    • {a}
                  </AppText>
                ))}
                {reasoning ? (
                  <AppText role="body" color="textSecondary" style={{ fontSize: 13, lineHeight: 18, fontStyle: 'italic' }}>
                    {reasoning}
                  </AppText>
                ) : null}
              </View>
            )}

            {/* Chosen pages — tap to exclude */}
            {seeds.length > 0 && (
              <View style={{ gap: theme.spacing.sm }}>
                <AppText role="label" color="textSecondary">
                  Chosen pages (tap to exclude)
                </AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {seeds.map((seed) => {
                    const isExcluded = excluded.has(seed.title);
                    return (
                      <Pressable
                        key={seed.title}
                        accessibilityRole="button"
                        onPress={() => toggleSeed(seed.title)}
                        style={{
                          paddingVertical: 4,
                          paddingHorizontal: 10,
                          borderRadius: theme.radius.md,
                          borderWidth: 1,
                          borderColor: isExcluded ? theme.colors.outline : theme.colors.accent,
                          backgroundColor: theme.colors.surface,
                          opacity: isExcluded ? 0.45 : 1,
                        }}
                      >
                        <AppText
                          role="utility"
                          color={isExcluded ? 'textSecondary' : 'accent'}
                          style={{ fontSize: 12, textDecorationLine: isExcluded ? 'line-through' : 'none' }}
                        >
                          {seed.title}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Topics without Wikipedia coverage — placeholder for future AI generation */}
            {uncoveredTopics.length > 0 && (
              <View style={{ gap: theme.spacing.sm }}>
                <AppText role="label" color="textSecondary">
                  Topics not on Wikipedia
                </AppText>
                <AppText role="utility" color="textSecondary" style={{ fontSize: 12 }}>
                  The AI flagged these as important but couldn't find good Wikipedia coverage. AI-generated sections for these will be available in a future update.
                </AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {uncoveredTopics.map((topic) => (
                    <View
                      key={topic}
                      style={{
                        paddingVertical: 4,
                        paddingHorizontal: 10,
                        borderRadius: theme.radius.md,
                        borderWidth: 1,
                        borderColor: theme.colors.outline,
                        borderStyle: 'dashed',
                        backgroundColor: theme.colors.surface,
                        opacity: 0.7,
                      }}
                    >
                      <AppText role="utility" color="textSecondary" style={{ fontSize: 12 }}>
                        {topic}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Steering */}
            <View style={{ gap: theme.spacing.sm }}>
              <AppText role="label" color="textSecondary">
                Steer the research
              </AppText>
              <AppTextInput
                placeholder="e.g. focus on practical applications, skip the history"
                value={guidance}
                onChangeText={setGuidance}
                multiline
                style={{ minHeight: 60 }}
              />
              <PrimaryButton
                label="Refine with guidance"
                onPress={() => void startResearch(guidance.trim() || undefined)}
                disabled={researching || building}
                loading={researching}
              />
            </View>

            {error && (
              <AppText role="utility" style={{ color: '#c0392b' }}>
                {error}
              </AppText>
            )}
          </ScrollView>

          <View style={{ gap: theme.spacing.sm, paddingVertical: theme.spacing.sm }}>
            <PrimaryButton
              label={`Build course from ${includedSeeds.length} pages`}
              onPress={handleBuild}
              disabled={researching || building || includedSeeds.length === 0}
              loading={building}
            />
            <Pressable accessibilityRole="button" onPress={handleClose} style={{ alignItems: 'center', paddingVertical: theme.spacing.sm }}>
              <AppText role="utility" color="textSecondary">
                Cancel
              </AppText>
            </Pressable>
          </View>
        </View>
      )}
    </Modal>
  );
}
