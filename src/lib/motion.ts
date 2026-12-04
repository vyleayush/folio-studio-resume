import type { Transition } from 'motion/react';

export const EASINGS = {
  outExpo: [0.23, 1, 0.32, 1] as const,
  inOutStrong: [0.77, 0, 0.175, 1] as const,
  drawer: [0.32, 0.72, 0, 1] as const,
};

export const DURATIONS = {
  press: 0.1,
  icon: 0.15,
  hover: 0.18,
  glass: 0.25,
  menu: 0.24,
  sheet: 0.34,
  shared: 0.42,
} as const;

export const SPRINGS = {
  snappy: { type: 'spring', duration: 0.28, bounce: 0.04 } satisfies Transition,
  navIndicator: { type: 'spring', duration: 0.34, bounce: 0.12 } satisfies Transition,
  sheet: { type: 'spring', duration: 0.36, bounce: 0.06 } satisfies Transition,
  island: { type: 'spring', duration: 0.38, bounce: 0.16 } satisfies Transition,
} as const;
