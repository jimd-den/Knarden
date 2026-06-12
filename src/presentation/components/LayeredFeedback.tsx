import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { RecallFeedback } from '@/domain/values/recall-feedback';
import type { ReviewGrade } from '@/domain/values/review-grade';
import { useTheme } from '../theme/ThemeProvider';
import type { ColorTokens } from '../theme/tokens';
import { useMotion } from '../theme/useMotion';
import { AppText } from './AppText';

const gradeHeadline: Record<ReviewGrade, string> = {
  easy: 'You remembered the whole idea.',
  good: 'You remembered the main idea.',
  partial: 'Part of it came back — the rest will.',
  forgot: 'Not yet — that is what review is for.',
};

interface LayeredFeedbackProps {
  feedback: RecallFeedback;
  grade: ReviewGrade;
}

function Layer({
  title,
  items,
  color,
  delay,
  duration,
}: {
  title: string;
  items: string[];
  color: keyof ColorTokens;
  delay: number;
  duration: number;
}) {
  const theme = useTheme();
  if (items.length === 0) return null;
  return (
    <Animated.View
      entering={FadeInDown.duration(duration).delay(delay)}
      style={{ gap: theme.spacing.xs }}
    >
      <AppText role="label" color={color}>
        {title}
      </AppText>
      {items.map((item, i) => (
        <AppText key={i} role="body">
          {item}
        </AppText>
      ))}
    </Animated.View>
  );
}

/**
 * Feedback arrives in layers — what was right, what was missing, what
 * to revisit — so the first thing a learner sees is what they got.
 */
export function LayeredFeedback({ feedback, grade }: LayeredFeedbackProps) {
  const theme = useTheme();
  const { spec } = useMotion();
  const stagger = spec.feedbackStagger;
  const duration = spec.settle;

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <Animated.View entering={FadeInDown.duration(duration)}>
        <AppText role="title">{gradeHeadline[grade]}</AppText>
      </Animated.View>
      <Layer
        title="What you got"
        items={feedback.right}
        color="success"
        delay={stagger}
        duration={duration}
      />
      <Layer
        title="What was missing"
        items={feedback.missing}
        color="warning"
        delay={stagger * 2}
        duration={duration}
      />
      <Layer
        title="Worth revisiting"
        items={feedback.revisit}
        color="reviewState"
        delay={stagger * 3}
        duration={duration}
      />
    </View>
  );
}
