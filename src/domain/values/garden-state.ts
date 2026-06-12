export type GardenState = 'planted' | 'growing' | 'reviewing' | 'stalled' | 'readyToHarvest';

/** Plain, non-punitive words for each state (design doc: tone rules). */
export const gardenStateLabels: Record<GardenState, string> = {
  planted: 'Planted',
  growing: 'Growing',
  reviewing: 'Ready for water',
  stalled: 'Waiting for you',
  readyToHarvest: 'Ready to harvest',
};
