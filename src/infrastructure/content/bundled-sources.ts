import type { BundledSourceContent } from '../../application/ports/content';

/**
 * Two public-domain starter texts so the reading loop works the moment
 * the app is installed, before the user pastes anything of their own.
 */
export const bundledSources: BundledSourceContent[] = [
  {
    key: 'darwin-origin',
    title: 'On the Origin of Species (excerpt)',
    attribution: 'Charles Darwin, On the Origin of Species, 1859. Public domain.',
    sections: [
      {
        title: 'The struggle for existence',
        text: `Nothing is easier than to admit in words the truth of the universal struggle for life, or more difficult than constantly to bear this conclusion in mind. Yet unless it be thoroughly engrained in the mind, the whole economy of nature will be dimly seen or quite misunderstood. We behold the face of nature bright with gladness, we often see superabundance of food. We do not see or we forget that the birds which are idly singing round us mostly live on insects or seeds, and are thus constantly destroying life.`,
      },
      {
        title: 'Natural selection',
        text: `Can it be thought improbable, seeing that variations useful to man have undoubtedly occurred, that other variations useful in some way to each being in the great and complex battle of life, should sometimes occur in the course of thousands of generations? If such do occur, can we doubt that individuals having any advantage, however slight, over others, would have the best chance of surviving and of procreating their kind? On the other hand, we may feel sure that any variation in the least degree injurious would be rigidly destroyed. This preservation of favourable variations and the rejection of injurious variations, I call Natural Selection.`,
      },
    ],
  },
  {
    key: 'seneca-shortness',
    title: 'On the Shortness of Life (excerpt)',
    attribution:
      'Seneca, On the Shortness of Life, c. 49 AD. Translated by John W. Basore, 1932. Public domain.',
    sections: [
      {
        title: 'Life is long if you know how to use it',
        text: `It is not that we have a short space of time, but that we waste much of it. Life is long enough, and it has been given in sufficiently generous measure to allow the accomplishment of the very greatest things if the whole of it is well invested. But when it is squandered in luxury and carelessness, when it is devoted to no good end, forced at last by the ultimate necessity we perceive that it has passed away before we were aware that it was passing. So it is, the life we receive is not short, but we make it so.`,
      },
      {
        title: 'Guarding your time',
        text: `Men do not let anyone seize their estates, and if there is the slightest dispute about their boundaries they rush to stones and arms. But they allow others to encroach upon their life, nay, they themselves even lead in those who will eventually possess it. You will find no one willing to share out his money, but to how many does each of us divide up his life! People are frugal in guarding their personal property, but as soon as it comes to squandering time, they are most wasteful of the one thing in which it is right to be stingy.`,
      },
    ],
  },
];
