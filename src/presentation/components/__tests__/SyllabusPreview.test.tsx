/**
 * Component Tests for the SyllabusPreview Component
 *
 * Business context:
 * After the Wikipedia syllabus pipeline finishes execution, the user needs to
 * preview the structured syllabus (grouped by Foundations, Core Concepts, etc.)
 * before approving and saving it.
 *
 * We use TDD (test-first) and write component validation tests to verify:
 * - Proper rendering of the sections and topics.
 * - Button callback interaction (onApprove and onCancel).
 * - Correct visual structure and labels.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { SyllabusPreview } from '../SyllabusPreview';
import type { Syllabus } from '../../../domain/entities/syllabus';

// Mock theme hook
jest.mock('../../theme/ThemeProvider', () => ({
  useTheme: jest.fn(() => ({
    spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
    radius: { sm: 4, md: 8, lg: 12, full: 9999 },
    colors: {
      accent: 'blue',
      outline: 'gray',
      surface: 'white',
      bg: '#f5f5f5',
      textPrimary: 'black',
      textSecondary: 'gray',
      success: 'green',
      warning: 'orange',
    },
  })),
}));

const mockSyllabus: Syllabus = {
  prompt: 'machine learning',
  targetDomain: 'Machine learning',
  sections: [
    {
      title: 'Foundations',
      pages: [
        {
          title: 'Linear regression',
          whyBelongs: 'Introductory concept',
          role: 'prerequisite',
          difficulty: 'beginner',
          suggestedOrder: 1,
          prerequisites: [],
        },
      ],
    },
    {
      title: 'Core Concepts',
      pages: [
        {
          title: 'Supervised learning',
          whyBelongs: 'Core algorithm paradigm',
          role: 'core',
          difficulty: 'beginner',
          suggestedOrder: 2,
          prerequisites: [],
        },
      ],
    },
  ],
};

describe('SyllabusPreview Component', () => {
  it('renders the syllabus details, sections, and pages correctly', () => {
    const onApprove = jest.fn();
    const onCancel = jest.fn();

    let component: any;
    act(() => {
      component = renderer.create(
        <SyllabusPreview
          syllabus={mockSyllabus}
          onApprove={onApprove}
          onCancel={onCancel}
        />
      );
    });

    const instance = component.root;

    // Verify prompt is rendered somewhere
    const texts = instance.findAllByType('Text');
    const textContents = texts.map((t: { props: { children: unknown } }) => t.props.children).join(' ');
    
    expect(textContents).toContain('machine learning');
    expect(textContents).toContain('Linear regression');
    expect(textContents).toContain('Supervised learning');
    expect(textContents).toContain('Foundations');
    expect(textContents).toContain('Core Concepts');
  });

  it('triggers onApprove and onCancel when buttons are pressed', () => {
    const onApprove = jest.fn();
    const onCancel = jest.fn();

    let component: any;
    act(() => {
      component = renderer.create(
        <SyllabusPreview
          syllabus={mockSyllabus}
          onApprove={onApprove}
          onCancel={onCancel}
        />
      );
    });

    const instance = component.root;

    // Find save/cancel buttons
    const buttons = instance.findAllByProps({ accessibilityRole: 'button' });
    expect(buttons.length).toBeGreaterThanOrEqual(2);

    // Let's press Approve and Cancel
    const approveBtn = buttons.find((b: { findByType: (t: string) => { props: { children: unknown } } }) => {
      const text = b.findByType('Text');
      return text.props.children?.toString().toLowerCase().includes('approve') ||
             text.props.children?.toString().toLowerCase().includes('save');
    });

    const cancelBtn = buttons.find((b: { findByType: (t: string) => { props: { children: unknown } } }) => {
      const text = b.findByType('Text');
      return text.props.children?.toString().toLowerCase().includes('cancel') ||
             text.props.children?.toString().toLowerCase().includes('close');
    });

    expect(approveBtn).toBeDefined();
    expect(cancelBtn).toBeDefined();

    act(() => {
      approveBtn!.props.onPress();
      cancelBtn!.props.onPress();
    });

    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
