/**
 * ChapterSheet — bottom sheet for chapter-level learner tools.
 *
 * Three affordances in one place:
 *  1. Notes — a persistent free-text area for the learner's thoughts on the whole chapter.
 *  2. Rewrite — ask the AI to rewrite the chapter with a custom prompt.
 *  3. Extend — ask the AI to add new content to the chapter.
 *
 * Architecture: Presentation layer. All effects are injected callbacks so
 * this component has no application or infrastructure imports.
 */

import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { AppTextInput } from './AppTextInput';
import { PrimaryButton } from './PrimaryButton';
import { SheetModal } from './SheetModal';

type Tab = 'notes' | 'rewrite' | 'extend';

export interface ChapterSheetProps {
  visible: boolean;
  chapterTitle: string;
  /** Current saved notes — may be null on first open. */
  savedNotes: string | null;
  onClose: () => void;
  onSaveNotes: (notes: string) => Promise<void>;
  onRewrite: (customPrompt: string) => Promise<void>;
  onExtend: (extensionRequest: string) => Promise<void>;
}

function TabButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      onTouchEnd={onPress}
      accessibilityRole="button"
      style={{
        flex: 1,
        paddingVertical: theme.spacing.sm,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: active ? theme.colors.accent : 'transparent',
      }}
    >
      <AppText role="utility" color={active ? 'accent' : 'textSecondary'}>
        {label}
      </AppText>
    </View>
  );
}

export function ChapterSheet({
  visible,
  chapterTitle,
  savedNotes,
  onClose,
  onSaveNotes,
  onRewrite,
  onExtend,
}: ChapterSheetProps) {
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('notes');

  const [notes, setNotes] = useState(savedNotes ?? '');
  const [notesDirty, setNotesDirty] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  const [rewritePrompt, setRewritePrompt] = useState('');
  const [rewriting, setRewriting] = useState(false);

  const [extendRequest, setExtendRequest] = useState('');
  const [extending, setExtending] = useState(false);

  const close = () => {
    setTab('notes');
    onClose();
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await onSaveNotes(notes);
      setNotesDirty(false);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleRewrite = async () => {
    if (!rewritePrompt.trim()) return;
    setRewriting(true);
    try {
      await onRewrite(rewritePrompt.trim());
      setRewritePrompt('');
      Alert.alert('Done', 'A rewritten version has been appended at the end of the chapter.');
      close();
    } catch (e) {
      Alert.alert('Rewrite failed', e instanceof Error ? e.message : String(e));
    } finally {
      setRewriting(false);
    }
  };

  const handleExtend = async () => {
    if (!extendRequest.trim()) return;
    setExtending(true);
    try {
      await onExtend(extendRequest.trim());
      setExtendRequest('');
      Alert.alert('Done', 'An extension has been appended at the end of the chapter.');
      close();
    } catch (e) {
      Alert.alert('Extension failed', e instanceof Error ? e.message : String(e));
    } finally {
      setExtending(false);
    }
  };

  return (
    <SheetModal visible={visible} onClose={close}>
      <AppText role="label" color="textSecondary" numberOfLines={1}>
        {chapterTitle}
      </AppText>

      {/* Tabs */}
      <View
        style={{
          flexDirection: 'row',
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.outline,
          marginBottom: theme.spacing.sm,
        }}
      >
        <TabButton label="Notes" active={tab === 'notes'} onPress={() => setTab('notes')} />
        <TabButton label="Rewrite" active={tab === 'rewrite'} onPress={() => setTab('rewrite')} />
        <TabButton label="Extend" active={tab === 'extend'} onPress={() => setTab('extend')} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 340 }}>
        {tab === 'notes' && (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="utility" color="textSecondary">
              Your notes on this chapter — saved locally.
            </AppText>
            <AppTextInput
              placeholder="What matters to you about this chapter? Key ideas, questions, connections…"
              value={notes}
              onChangeText={(v) => {
                setNotes(v);
                setNotesDirty(true);
              }}
              multiline
              style={{ minHeight: 120 }}
            />
            <PrimaryButton
              label={savingNotes ? 'Saving…' : 'Save notes'}
              disabled={!notesDirty || savingNotes}
              loading={savingNotes}
              onPress={handleSaveNotes}
            />
          </View>
        )}

        {tab === 'rewrite' && (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="utility" color="textSecondary">
              Ask the AI to rewrite this chapter to fit your goal. The rewrite is appended at the end — the original stays intact.
            </AppText>
            <AppTextInput
              placeholder='e.g. "explain from a software engineering perspective" or "use simpler analogies"'
              value={rewritePrompt}
              onChangeText={setRewritePrompt}
              multiline
              style={{ minHeight: 80 }}
              autoFocus={tab === 'rewrite'}
            />
            <PrimaryButton
              label={rewriting ? 'Rewriting…' : 'Rewrite chapter'}
              disabled={!rewritePrompt.trim() || rewriting}
              loading={rewriting}
              onPress={handleRewrite}
            />
          </View>
        )}

        {tab === 'extend' && (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="utility" color="textSecondary">
              Ask the AI to add more content to this chapter. The extension is appended at the end.
            </AppText>
            <AppTextInput
              placeholder='e.g. "add worked examples" or "explain the mathematical derivation" or "cover real-world applications"'
              value={extendRequest}
              onChangeText={setExtendRequest}
              multiline
              style={{ minHeight: 80 }}
              autoFocus={tab === 'extend'}
            />
            <PrimaryButton
              label={extending ? 'Writing…' : 'Generate extension'}
              disabled={!extendRequest.trim() || extending}
              loading={extending}
              onPress={handleExtend}
            />
          </View>
        )}
      </ScrollView>
    </SheetModal>
  );
}
