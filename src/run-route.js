// One route. Towns can share paving and sky presets without sharing the
// same lighting, landmarks or position in the run.
export const route = [
  { name: 'Schwarzwald', at: 'im', terrain: 0, sky: 0 },
  { name: 'Stuttgart', at: 'in', terrain: 1, sky: 1, via: 'tunnel' },
  { name: 'Heidelberg', at: 'in', terrain: 3, sky: 0, via: 'bridge' },
  { name: 'Karlsruhe', at: 'in', terrain: 2, sky: 2, via: 'gate' },
  { name: 'Ulm', at: 'in', terrain: 2, sky: 2, via: 'bridge' },
  { name: 'Bodensee', at: 'am', terrain: 3, sky: 3, via: 'gate' },
]
export const PER_STOP = 3
export const RUN = route.length * PER_STOP
export const FINISH_XP = 3
export const RUN_XP = RUN + FINISH_XP
