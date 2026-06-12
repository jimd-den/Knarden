import type { TextStyle } from 'react-native';

/**
 * Typography roles from the design doc. The role indirection is the
 * Studio seam: a future font picker swaps families here and every
 * screen follows.
 */
export type TypeRole =
  | 'passage' // the sentence itself — the core material of the product
  | 'heading' // section titles, plot labels
  | 'title' // card titles, sheet headers
  | 'body' // ordinary prose outside the reader
  | 'utility' // controls, metadata
  | 'label'; // small uppercase wayfinding labels

export const fontFamilies = {
  passage: 'Literata_400Regular',
  passageMedium: 'Literata_500Medium',
  passageItalic: 'Literata_400Regular_Italic',
  heading: 'Fraunces_600SemiBold',
  headingMedium: 'Fraunces_500Medium',
  utility: 'Inter_400Regular',
  utilityMedium: 'Inter_500Medium',
  utilitySemiBold: 'Inter_600SemiBold',
} as const;

export const typeStyles: Record<TypeRole, TextStyle> = {
  passage: {
    fontFamily: fontFamilies.passage,
    fontSize: 22,
    lineHeight: 36,
    letterSpacing: 0.1,
  },
  heading: {
    fontFamily: fontFamilies.heading,
    fontSize: 26,
    lineHeight: 34,
  },
  title: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 19,
    lineHeight: 26,
  },
  body: {
    fontFamily: fontFamilies.utility,
    fontSize: 16,
    lineHeight: 24,
  },
  utility: {
    fontFamily: fontFamilies.utility,
    fontSize: 14,
    lineHeight: 20,
  },
  label: {
    fontFamily: fontFamilies.utilityMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
};

/** Comfortable measure for passage text (~34ch of Literata at 22pt). */
export const passageMaxWidth = 560;
