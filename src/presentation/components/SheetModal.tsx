import type { ReactNode } from 'react';
import { Modal, Pressable } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

interface SheetModalProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Bottom sheet: tap the dimmed backdrop to dismiss, content stays put. */
export function SheetModal({ visible, onClose, children }: SheetModalProps) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
      >
        <Pressable
          // swallow taps so touching the sheet body doesn't dismiss
          onPress={() => {}}
          style={{
            backgroundColor: theme.colors.surfaceElevated,
            borderTopLeftRadius: theme.radius.lg,
            borderTopRightRadius: theme.radius.lg,
            padding: theme.spacing.lg,
            paddingBottom: theme.spacing.xl,
            gap: theme.spacing.md,
            maxHeight: '80%',
          }}
        >
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
