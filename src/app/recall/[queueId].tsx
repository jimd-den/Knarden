import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import type { SubmitAnswerResult } from '@/application/usecases/submit-answer';
import { useServices } from '@/composition/ServicesProvider';
import { AnswerBox } from '@/presentation/components/AnswerBox';
import { AppText } from '@/presentation/components/AppText';
import { LayeredFeedback } from '@/presentation/components/LayeredFeedback';
import { PrimaryButton } from '@/presentation/components/PrimaryButton';
import { Screen } from '@/presentation/components/Screen';
import { useRecallSession } from '@/presentation/state/recall-session.store';
import { useTheme } from '@/presentation/theme/ThemeProvider';

/**
 * One question at a time, source hidden, recall strictly before reveal.
 * The primary action is writing the answer; everything else stays quiet.
 */
export default function RecallScreen() {
  const { queueId } = useLocalSearchParams<{ queueId: string }>();
  const theme = useTheme();
  const router = useRouter();
  const services = useServices();
  const session = useRecallSession();

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<SubmitAnswerResult | null>(null);
  const [busy, setBusy] = useState(false);

  const validSession = session.queueId === queueId && session.questions.length > 0;
  const question = validSession ? session.questions[index] : undefined;

  const leaveSession = () => {
    const returnTo = session.returnTo;
    session.clear();
    router.dismissTo(returnTo as never);
  };

  if (!validSession || !question) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.md }}>
          <AppText role="heading">This recall session has ended.</AppText>
          <PrimaryButton label="Back to the garden" onPress={() => router.dismissTo('/')} />
        </View>
      </Screen>
    );
  }

  const isLast = index === session.questions.length - 1;

  const check = async () => {
    setBusy(true);
    try {
      setResult(
        await services.submitAnswer({ questionId: question.id, responseText: answer }),
      );
    } catch (e) {
      Alert.alert('Could not check the answer', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (isLast) {
      const returnTo = session.returnTo;
      session.clear();
      router.dismissTo(returnTo as never);
    } else {
      setIndex(index + 1);
      setAnswer('');
      setResult(null);
    }
  };

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: theme.spacing.md,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave recall session"
          onPress={leaveSession}
          hitSlop={12}
        >
          <AppText role="utility" color="textSecondary">
            ‹ Leave
          </AppText>
        </Pressable>
        <AppText role="label" color="recallState">
          Recall
        </AppText>
        <AppText role="utility" color="textSecondary">
          {index + 1} of {session.questions.length}
        </AppText>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <AppText role="title" style={{ fontSize: 21, lineHeight: 30 }}>
            {question.prompt}
          </AppText>

          {result === null ? (
            <>
              <AnswerBox value={answer} onChangeText={setAnswer} />
              <PrimaryButton
                label="Check my memory"
                onPress={check}
                loading={busy}
                disabled={answer.trim().length === 0}
              />
              <Pressable
                accessibilityRole="button"
                onPress={check}
                disabled={busy}
                style={{ alignItems: 'center' }}
              >
                <AppText role="utility" color="textSecondary">
                  I can&apos;t recall this one
                </AppText>
              </Pressable>
            </>
          ) : (
            <>
              {answer.trim() ? (
                <View
                  style={{
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.md,
                    borderWidth: 1,
                    borderColor: theme.colors.outline,
                    padding: theme.spacing.md,
                  }}
                >
                  <AppText role="utility" color="textSecondary">
                    You wrote
                  </AppText>
                  <AppText role="body">{result.attempt.responseText}</AppText>
                </View>
              ) : null}
              <LayeredFeedback feedback={result.attempt.feedback} grade={result.attempt.grade} />
              <PrimaryButton
                label={isLast ? 'Back to the garden' : 'Next question'}
                onPress={next}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
