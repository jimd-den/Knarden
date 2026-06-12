import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

import type { Passage } from '@/domain/entities/passage';
import { useTheme } from '../theme/ThemeProvider';
import { useMotion } from '../theme/useMotion';
import { passageMaxWidth, typeStyles } from '../theme/typography';
import { AppText } from './AppText';

interface SentenceStageProps {
  current: Passage;
  previous: Passage | null;
  onAdvance: () => void;
  onRetreat: () => void;
}

/**
 * The sentence owns the center of the screen. Tapping the stage
 * advances; tapping the dimmed previous sentence steps back. Fast
 * readers are never made to wait — animations never block input.
 */
export function SentenceStage({ current, previous, onAdvance, onRetreat }: SentenceStageProps) {
  const theme = useTheme();
  const { spec } = useMotion();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Next sentence"
      onPress={onAdvance}
      style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.lg }}
    >
      <View style={{ minHeight: 64, justifyContent: 'flex-end' }}>
        {previous ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous sentence"
            onPress={onRetreat}
            hitSlop={8}
          >
            <AppText
              role="passage"
              color="textSecondary"
              style={{ opacity: 0.45, fontSize: 17, lineHeight: 26 }}
              numberOfLines={3}
            >
              {previous.text}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <Animated.View
        key={current.id}
        entering={FadeInDown.duration(spec.sentenceEnter).withInitialValues({
          transform: [{ translateY: spec.enterDrift }],
        })}
        exiting={FadeOutUp.duration(spec.sentenceExit)}
        style={{ maxWidth: passageMaxWidth, alignSelf: 'center' }}
      >
        <AppText role="passage" style={typeStyles.passage}>
          {current.text}
        </AppText>
      </Animated.View>

      <View style={{ minHeight: 64 }} />
    </Pressable>
  );
}
