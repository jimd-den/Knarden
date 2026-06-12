import { useState } from 'react';

import { AppText } from './AppText';
import { AppTextInput } from './AppTextInput';
import { PrimaryButton } from './PrimaryButton';
import { SheetModal } from './SheetModal';

interface NoteSheetProps {
  visible: boolean;
  sentence: string;
  onClose: () => void;
  onSave: (body: string) => Promise<void>;
}

export function NoteSheet({ visible, sentence, onClose, onSave }: NoteSheetProps) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => {
    setBody('');
    setBusy(false);
    onClose();
  };

  return (
    <SheetModal visible={visible} onClose={close}>
      <AppText role="label" color="textSecondary">
        Note on this sentence
      </AppText>
      <AppText role="utility" color="textSecondary" numberOfLines={2}>
        {sentence}
      </AppText>
      <AppTextInput
        placeholder="What do you want to remember about this?"
        value={body}
        onChangeText={setBody}
        multiline
        autoFocus
        style={{ minHeight: 100 }}
      />
      <PrimaryButton
        label="Keep note"
        disabled={!body.trim()}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await onSave(body);
          close();
        }}
      />
    </SheetModal>
  );
}
