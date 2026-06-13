/**
 * TopicReportSheet Component
 *
 * Business context:
 * Shows a generated supplemental report for a single syllabus topic. The sheet
 * makes the report's nature unmistakable: a prominent "AI-generated · not a
 * primary source" banner sits at the top, and follow-up readings point back to
 * real sources. It never presents the report as Wikipedia-derived content.
 *
 * Clean Architecture:
 * Presentation Layer. Pure rendering of a TopicReport passed in; no data
 * access, no business logic.
 */

import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { TopicReport } from '../../domain/entities/topic-report';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';
import { SheetModal } from './SheetModal';

interface TopicReportSheetProps {
  visible: boolean;
  onClose: () => void;
  topicTitle: string;
  report: TopicReport | null;
}

export function TopicReportSheet({
  visible,
  onClose,
  topicTitle,
  report,
}: TopicReportSheetProps) {
  const theme = useTheme();

  return (
    <SheetModal visible={visible} onClose={onClose}>
      {report ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Unmistakable provenance banner. */}
          <View
            style={[
              styles.banner,
              { backgroundColor: theme.colors.accent + '20', borderColor: theme.colors.accent },
            ]}
          >
            <AppText role="utility" color="accent" style={styles.bannerText}>
              AI-generated supplemental report · not a primary source
            </AppText>
          </View>

          <AppText role="heading">{topicTitle}</AppText>

          <Section title="Overview">
            <AppText role="body" color="textSecondary" style={styles.body}>
              {report.overview}
            </AppText>
          </Section>

          {report.keyConcepts.length > 0 && (
            <Section title="Key concepts">
              {report.keyConcepts.map((c, i) => (
                <AppText key={i} role="body" color="textSecondary" style={styles.body}>
                  • {c}
                </AppText>
              ))}
            </Section>
          )}

          <Section title="Why this matters for your goal">
            <AppText role="body" color="textSecondary" style={styles.body}>
              {report.practicalRelevance}
            </AppText>
          </Section>

          <Section title="Limitations & uncertainty">
            <AppText role="body" color="textSecondary" style={styles.body}>
              {report.limitations}
            </AppText>
          </Section>

          {report.followUpReadings.length > 0 && (
            <Section title="Suggested follow-up readings">
              {report.followUpReadings.map((r, i) => (
                <AppText key={i} role="body" color="textSecondary" style={styles.body}>
                  • {r}
                </AppText>
              ))}
            </Section>
          )}

          {report.openQuestions.length > 0 && (
            <Section title="Open questions for you">
              {report.openQuestions.map((q, i) => (
                <AppText key={i} role="body" color="textSecondary" style={styles.body}>
                  • {q}
                </AppText>
              ))}
            </Section>
          )}

          <PrimaryButton label="Close" variant="quiet" onPress={onClose} />
        </ScrollView>
      ) : (
        <View style={styles.content}>
          <AppText role="body" color="textSecondary">
            No report yet.
          </AppText>
        </View>
      )}
    </SheetModal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText role="label" color="textSecondary">
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 16,
  },
  banner: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  bannerText: {
    fontSize: 12,
  },
  section: {
    gap: 4,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
});
