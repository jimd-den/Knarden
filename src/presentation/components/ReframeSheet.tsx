import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { reframeModeLabels, reframeModes, type ReframeMode } from '@/domain/values/reframe-mode';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';
import { SheetModal } from './SheetModal';

interface ReframeSheetProps {
  visible: boolean;
  sentence: string;
  onClose: () => void;
  onReframe: (mode: ReframeMode) => Promise<string>;
  onSaveNote: (mode: ReframeMode, body: string) => Promise<void>;
}

/**
 * Reframe without losing your place: pick a lens, read the result,
 * optionally keep it as a note attached to this sentence.
 */
export function ReframeSheet({ visible, sentence, onClose, onReframe, onSaveNote }: ReframeSheetProps) {
  const theme = useTheme();
  const [mode, setMode] = useState<ReframeMode | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setMode(null);
    setResult(null);
    setBusy(false);
    setSaved(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const run = async (m: ReframeMode) => {
    setMode(m);
    setBusy(true);
    setResult(null);
    setSaved(false);
    try {
      setResult(await onReframe(m));
    } catch (e) {
      setResult(e instanceof Error ? e.message : 'The tutor is unavailable right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SheetModal visible={visible} onClose={close}>
      <AppText role="label" color="textSecondary">
        Reframe this sentence
      </AppText>
      <AppText role="utility" color="textSecondary" numberOfLines={2}>
        {sentence}
      </AppText>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {reframeModes.map((m) => {
          const active = m === mode;
          return (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => run(m)}
              style={{
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.full,
                borderWidth: 1,
                borderColor: active ? theme.colors.accent : theme.colors.outline,
                backgroundColor: active ? theme.colors.accent : 'transparent',
              }}
            >
              <AppText role="utility" color={active ? 'onAccent' : 'textPrimary'}>
                {reframeModeLabels[m]}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {busy ? <ActivityIndicator color={theme.colors.accent} /> : null}

      {result !== null && !busy ? (
        <ScrollView style={{ maxHeight: 260 }}>
          <AppText role="body" style={{ paddingVertical: theme.spacing.sm }}>
            {result}
          </AppText>
        </ScrollView>
      ) : null}

      {result !== null && mode !== null && !busy ? (
        <PrimaryButton
          label={saved ? 'Kept with this sentence' : 'Keep as a note'}
          variant={saved ? 'quiet' : 'primary'}
          disabled={saved}
          onPress={async () => {
            await onSaveNote(mode, result);
            setSaved(true);
          }}
        />
      ) : null}
    </SheetModal>
  );
}
