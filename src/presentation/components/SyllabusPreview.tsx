/**
 * SyllabusPreview Component
 *
 * Business context:
 * This component provides a beautiful, readable, and structured preview of
 * the generated syllabus DAG. Topics are grouped into their respective phases:
 * "Foundations", "Core Concepts", "Applications", and "Advanced Topics".
 * The user can view the logical study order, topic descriptions, and metadata
 * (role and difficulty) before approving and saving the syllabus to their garden.
 *
 * Clean Architecture:
 * Presentation Layer. Decoupled from application state and business logic —
 * it purely renders the data passed to it and calls action callbacks.
 *
 * Design:
 * Adapts beautifully to dark, light, parchment, or midnight themes using design tokens.
 * Layout structures are clean, readable, and clear to minimize user friction.
 */

import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';
import type { Syllabus } from '../../domain/entities/syllabus';

interface SyllabusPreviewProps {
  syllabus: Syllabus;
  onApprove: () => void;
  onCancel: () => void;
  saving?: boolean;
}

export function SyllabusPreview({
  syllabus,
  onApprove,
  onCancel,
  saving = false,
}: SyllabusPreviewProps) {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <AppText role="heading" style={styles.headerTitle}>
          Syllabus Preview
        </AppText>
        <AppText role="utility" color="textSecondary" style={styles.promptLabel}>
          Prompt: &quot;{syllabus.prompt}&quot;
        </AppText>
      </View>

      {/* Section List */}
      <ScrollView contentContainerStyle={styles.scrollContent} style={styles.scrollView}>
        {syllabus.sections.map((section) => {
          if (section.pages.length === 0) return null;

          return (
            <View key={section.title} style={styles.sectionContainer}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionBadge, { backgroundColor: theme.colors.accent + '20' }]}>
                  <AppText role="label" color="accent">
                    {section.title}
                  </AppText>
                </View>
                <AppText role="utility" color="textSecondary" style={styles.sectionPageCount}>
                  {section.pages.length} {section.pages.length === 1 ? 'topic' : 'topics'}
                </AppText>
              </View>

              <View style={styles.pagesList}>
                {section.pages.map((page) => (
                  <View
                    key={page.title}
                    style={[
                      styles.pageCard,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.outline,
                      },
                    ]}
                  >
                    {/* Circle badge for order */}
                    <View style={[styles.orderCircle, { backgroundColor: theme.colors.bg }]}>
                      <AppText role="utility" style={{ fontFamily: 'Inter_600SemiBold' }}>
                        {page.suggestedOrder}
                      </AppText>
                    </View>

                    {/* Content */}
                    <View style={styles.pageContent}>
                      <View style={styles.pageTitleRow}>
                        <AppText role="title" style={styles.pageTitle}>
                          {page.title}
                        </AppText>
                      </View>

                      {/* Role & Difficulty Tags */}
                      <View style={styles.tagsRow}>
                        <View style={[styles.tag, { backgroundColor: theme.colors.bg }]}>
                          <AppText role="utility" color="textSecondary" style={styles.tagText}>
                            {page.role}
                          </AppText>
                        </View>
                        <View style={[styles.tag, { backgroundColor: theme.colors.bg }]}>
                          <AppText role="utility" color="textSecondary" style={styles.tagText}>
                            {page.difficulty}
                          </AppText>
                        </View>
                      </View>

                      <AppText role="body" color="textSecondary" style={styles.pageDescription}>
                        {page.whyRead ?? page.whyBelongs}
                      </AppText>

                      {page.articleCritique ? (
                        <AppText role="body" color="textSecondary" style={styles.critique}>
                          ⚠ {page.articleCritique}
                        </AppText>
                      ) : null}

                      {page.keySublinks && page.keySublinks.length > 0 ? (
                        <View style={styles.sublinksContainer}>
                          <AppText role="label" color="textSecondary" style={styles.sublinksLabel}>
                            Read next:
                          </AppText>
                          {page.keySublinks.map((link) => (
                            <AppText
                              key={link}
                              role="utility"
                              color="accent"
                              style={styles.sublinkItem}
                            >
                              → {link}
                            </AppText>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Footer Actions */}
      <View style={[styles.footer, { borderTopColor: theme.colors.outline, backgroundColor: theme.colors.surface }]}>
        <PrimaryButton
          label="Approve & Save Syllabus"
          onPress={onApprove}
          loading={saving}
          disabled={saving}
          style={styles.footerButton}
        />
        <PrimaryButton
          label="Cancel"
          onPress={onCancel}
          variant="quiet"
          disabled={saving}
          style={styles.footerButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    marginBottom: 4,
  },
  promptLabel: {
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 24,
  },
  sectionContainer: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  sectionPageCount: {
    fontSize: 12,
  },
  pagesList: {
    gap: 12,
  },
  pageCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  orderCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageContent: {
    flex: 1,
    gap: 6,
  },
  pageTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 17,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tag: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 11,
    textTransform: 'capitalize',
  },
  pageDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  critique: {
    fontSize: 12,
    lineHeight: 17,
    fontStyle: 'italic',
    opacity: 0.75,
  },
  sublinksContainer: {
    gap: 2,
    paddingTop: 4,
  },
  sublinksLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  sublinkItem: {
    fontSize: 12,
    lineHeight: 17,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  footerButton: {
    width: '100%',
  },
});
