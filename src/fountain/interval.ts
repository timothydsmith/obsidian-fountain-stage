/**
 * The interval finder: the scene break nearest halfway through the play by
 * runtime, with the two halves it makes compared. In a play with acts, the
 * act break nearest halfway too, since that's where an interval usually goes.
 */

/** What the interval finder needs of a scene. */
export interface IntervalScene {
  act?: string;
  seconds?: number;
  words: number;
  /** Characters in it. */
  characters: string[];
}

export interface Half {
  seconds: number;
  /** How many scenes. */
  scenes: number;
  words: number;
  /** Characters in it, in the order given. */
  characters: string[];
}

export interface IntervalBreak {
  /** The scene the break comes after, as an index into the scenes. */
  after: number;
  first: Half;
  second: Half;
  /** Characters in only the first half, or only the second. */
  onlyFirst: string[];
  onlySecond: string[];
}

export interface IntervalReport {
  /** The scene break nearest halfway. */
  nearest: IntervalBreak;
  /** The act break nearest halfway, if the play has acts and it isn't the nearest break. */
  act?: IntervalBreak;
}

function half(scenes: IntervalScene[], order: string[]): Half {
  const present = new Set(scenes.flatMap((s) => s.characters));
  return {
    seconds: scenes.reduce((n, s) => n + (s.seconds ?? 0), 0),
    scenes: scenes.length,
    words: scenes.reduce((n, s) => n + s.words, 0),
    characters: order.filter((name) => present.has(name)),
  };
}

function breakAfter(scenes: IntervalScene[], after: number, order: string[]): IntervalBreak {
  const first = half(scenes.slice(0, after + 1), order);
  const second = half(scenes.slice(after + 1), order);
  return {
    after,
    first,
    second,
    onlyFirst: first.characters.filter((name) => !second.characters.includes(name)),
    onlySecond: second.characters.filter((name) => !first.characters.includes(name)),
  };
}

/**
 * Where an interval would split the play most evenly by runtime. `order`
 * is the order to list characters in, such as most words first. Undefined
 * without a runtime, or with fewer than two scenes.
 */
export function findInterval(scenes: IntervalScene[], order: string[]): IntervalReport | undefined {
  if (scenes.length < 2 || scenes.some((s) => s.seconds === undefined)) return undefined;
  const total = scenes.reduce((n, s) => n + (s.seconds ?? 0), 0);
  if (total <= 0) return undefined;

  // How far from halfway each break is: the break after scene i.
  const distance: number[] = [];
  let elapsed = 0;
  for (let i = 0; i < scenes.length - 1; i++) {
    elapsed += scenes[i].seconds ?? 0;
    distance.push(Math.abs(elapsed - total / 2));
  }
  const nearestOf = (breaks: number[]) => breaks.reduce((best, i) => (distance[i] < distance[best] ? i : best));

  const nearest = nearestOf(distance.map((_, i) => i));
  const actBreaks = distance.map((_, i) => i).filter((i) => scenes[i].act !== undefined && scenes[i + 1].act !== undefined && scenes[i].act !== scenes[i + 1].act);
  const act = actBreaks.length > 0 ? nearestOf(actBreaks) : undefined;
  return {
    nearest: breakAfter(scenes, nearest, order),
    act: act !== undefined && act !== nearest ? breakAfter(scenes, act, order) : undefined,
  };
}
