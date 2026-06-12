export type ReframeMode = 'simplify' | 'analogize' | 'unpackJargon' | 'connectToGoal';

export const reframeModes: ReframeMode[] = ['simplify', 'analogize', 'unpackJargon', 'connectToGoal'];

export const reframeModeLabels: Record<ReframeMode, string> = {
  simplify: 'Simplify',
  analogize: 'Give me an analogy',
  unpackJargon: 'Unpack the jargon',
  connectToGoal: 'Connect to my goal',
};
