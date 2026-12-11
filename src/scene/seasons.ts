export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface SeasonWeights {
  spring: number;
  summer: number;
  autumn: number;
  winter: number;
}

export function createSeasonWeights(initial: Season = 'summer'): SeasonWeights {
  return {
    spring: initial === 'spring' ? 1 : 0,
    summer: initial === 'summer' ? 1 : 0,
    autumn: initial === 'autumn' ? 1 : 0,
    winter: initial === 'winter' ? 1 : 0,
  };
}

/**
 * Smoothly blends season weights toward the active season and returns true if still transitioning.
 */
export function stepSeasonWeights(
  weights: SeasonWeights,
  target: Season,
  delta: number,
  speed = 3.6
): boolean {
  const ease = 1 - Math.exp(-delta * speed);
  let changing = false;
  const keys: Season[] = ['spring', 'summer', 'autumn', 'winter'];
  for (const key of keys) {
    const goal = key === target ? 1 : 0;
    const diff = goal - weights[key];
    if (Math.abs(diff) > 0.0015) {
      weights[key] += diff * ease;
      changing = true;
    } else {
      weights[key] = goal;
    }
  }
  return changing;
}
