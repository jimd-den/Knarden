import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import type { ReadingSession } from '@/application/usecases/get-reading-session';
import { useServices } from '@/composition/ServicesProvider';
import type { Goal } from '@/domain/entities/goal';
import type { SourceId } from '@/domain/values/ids';
import type { ReframeMode } from '@/domain/values/reframe-mode';
import { ActionTray } from '@/presentation/components/ActionTray';
import { AppText } from '@/presentation/components/AppText';
import { ChapterSheet } from '@/presentation/components/ChapterSheet';
import { NoteSheet } from '@/presentation/components/NoteSheet';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { ReframeSheet } from '@/presentation/components/ReframeSheet';
import { Screen } from '@/presentation/components/Screen';
import { ScreenHeader } from '@/presentation/components/ScreenHeader';
import { SentenceStage } from '@/presentation/components/SentenceStage';
import { useRecallSession } from '@/presentation/state/recall-session.store';
import { useTheme } from '@/presentation/theme/ThemeProvider';

const TEST_AFTER_SENTENCES = 5;

export default function PassageScreen() {
  const { sourceId } = useLocalSearchParams<{ sourceId: string }>();
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();
  const beginRecall = useRecallSession((s) => s.beginSession);

  const [session, setSession] = useState<ReadingSession | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [reframeOpen, setReframeOpen] = useState(false);
  const [chapterOpen, setChapterOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  /** Index where the current "run" started — questions come from this run. */
  const [runStart, setRunStart] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const s = await services.getReadingSession(sourceId as SourceId);
      const g = await services.repos.goalRepo.getById(s.source.goalId);
      if (!active) return;
      setSession(s);
      setGoal(g);
      setIndex(s.currentIndex);
      setRunStart(s.currentIndex);
    })();
    return () => {
      active = false;
    };
  }, [services, sourceId, sessionKey]);

  const persistCursor = useCallback(
    (i: number) => {
      if (!session) return;
      const passage = session.passages[i];
      if (!passage) return;
      void services.advanceSentence({
        sourceId: session.source.id,
        goalId: session.source.goalId,
        passageId: passage.id,
      });
    },
    [services, session],
  );

  if (!session || !goal) return <Screen>{null}</Screen>;

  const passages = session.passages;
  const current = passages[Math.min(index, passages.length - 1)]!;
  const previous = index > 0 ? (passages[index - 1] ?? null) : null;
  const readThisRun = index - runStart + 1;

  const advance = () => {
    if (index + 1 < passages.length) {
      const next = index + 1;
      setIndex(next);
      persistCursor(next);
    } else {
      setFinished(true);
    }
  };

  const retreat = () => {
    if (index > 0) {
      const prev = index - 1;
      setIndex(prev);
      persistCursor(prev);
      if (prev < runStart) setRunStart(prev);
    }
  };

  const testMe = async () => {
    setTesting(true);
    try {
      const run = passages.slice(runStart, index + 1);
      const questions = await services.generateQuestions({
        goalId: session.source.goalId,
        goalTitle: goal.title,
        passages: run,
      });
      if (questions.length === 0) {
        Alert.alert('Nothing to test yet', 'Read a little further and try again.');
        return;
      }
      setRunStart(index + 1);
      const queueId = `fresh-${Date.now()}`;
      beginRecall(queueId, questions, `/plot/${session.source.goalId}`);
      router.push(`/recall/${queueId}`);
    } finally {
      setTesting(false);
    }
  };

  if (finished) {
    return (
      <Screen>
        <ScreenHeader backLabel="Plot" />
        <View style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.lg }}>
          <AppText role="label" color="textSecondary">
            {session.source.title}
          </AppText>
          <AppText role="heading">You reached the end.</AppText>
          <AppText role="body" color="textSecondary">
            The strongest next step is to test what you just read — recall it before you see it
            again.
          </AppText>
          <PrimaryButton label="Test what you read" onPress={testMe} loading={testing} />
          <Pressable
            accessibilityRole="button"
            onPress={() => setFinished(false)}
            style={{ alignItems: 'center', paddingVertical: theme.spacing.sm }}
          >
            <AppText role="utility" color="textSecondary">
              Keep reading
            </AppText>
          </Pressable>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader backLabel="Plot" title={session.source.title} />

      <SentenceStage
        current={current}
        previous={previous}
        onAdvance={advance}
        onRetreat={retreat}
      />

      <ActionTray
        onNote={() => setNoteOpen(true)}
        onReframe={() => setReframeOpen(true)}
        onChapter={() => setChapterOpen(true)}
        onTest={readThisRun >= TEST_AFTER_SENTENCES ? testMe : null}
        progressLabel={`${index + 1} of ${passages.length}`}
      />

      <NoteSheet
        visible={noteOpen}
        sentence={current.text}
        onClose={() => setNoteOpen(false)}
        onSave={async (body) => {
          await services.captureNote({ passageId: current.id, kind: 'note', body });
        }}
      />

      <ReframeSheet
        visible={reframeOpen}
        sentence={current.text}
        onClose={() => setReframeOpen(false)}
        onReframe={(mode: ReframeMode) =>
          services.reframeSentence({
            sentence: current.text,
            mode,
            goalTitle: goal.title,
            ...(previous ? { contextBefore: previous.text } : {}),
          })
        }
        onSaveNote={async (mode, body) => {
          await services.captureNote({ passageId: current.id, kind: 'reframe', body, reframeMode: mode });
        }}
      />

      <ChapterSheet
        visible={chapterOpen}
        chapterTitle={session.source.title}
        savedNotes={session.source.userNotes}
        onClose={() => setChapterOpen(false)}
        onSaveNotes={async (notes) => {
          await services.updateSourceNotes(session.source.id, notes || null);
          setSession((prev) => prev ? { ...prev, source: { ...prev.source, userNotes: notes || null } } : prev);
        }}
        onRewrite={async (customPrompt) => {
          await services.rewriteChapter({
            sourceId: session.source.id,
            goalId: session.source.goalId,
            goalTitle: goal.title,
            customPrompt,
          });
          setSessionKey((k) => k + 1);
        }}
        onExtend={async (extensionRequest) => {
          await services.extendChapter({
            sourceId: session.source.id,
            goalId: session.source.goalId,
            goalTitle: goal.title,
            extensionRequest,
          });
          setSessionKey((k) => k + 1);
        }}
      />
    </Screen>
  );
}
