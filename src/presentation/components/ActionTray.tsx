import { Pressable, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface ActionTrayProps {
  onNote: () => void;
  onReframe: () => void;
  onChapter: () => void;
  onTest: (() => void) | null;
  progressLabel: string;
}

function Action({
  label,
  onPress,
  tone = 'textSecondary',
}: {
  label: string;
  onPress: () => void;
  tone?: 'textSecondary' | 'recallState';
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10}>
      <AppText role="utility" color={tone}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Quiet secondary actions under the sentence: note · reframe · chapter · test. */
export function ActionTray({ onNote, onReframe, onChapter, onTest, progressLabel }: ActionTrayProps) {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: theme.spacing.md,
      }}
    >
      <View style={{ flexDirection: 'row', gap: theme.spacing.lg }}>
        <Action label="Note" onPress={onNote} />
        <Action label="Reframe" onPress={onReframe} />
        <Action label="Chapter" onPress={onChapter} />
        {onTest ? <Action label="Test me" onPress={onTest} tone="recallState" /> : null}
      </View>
      <AppText role="utility" color="textSecondary">
        {progressLabel}
      </AppText>
    </View>
  );
}
