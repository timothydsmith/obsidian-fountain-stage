/**
 * Relationships: for each pair of characters, the scenes they share and how
 * often each speaks straight after the other. A reply is the next speech in
 * the same scene, by someone else.
 */

export interface Pairing {
  /** The pair, in the report's character order. */
  a: string;
  b: string;
  /** The scenes both are in, as indexes into the report's scenes. */
  scenes: number[];
  /** How often `b` speaks straight after `a`. */
  aThenB: number;
  /** How often `a` speaks straight after `b`. */
  bThenA: number;
}

export interface Relationships {
  /** Every character in a scene, in the report's order. */
  names: string[];
  /** Every pair who share a scene, those sharing the most first. */
  pairs: Pairing[];
}

/** Counts replies: who speaks straight after whom. */
export class ReplyCounter {
  private readonly counts = new Map<string, number>();
  private last: { name: string; scene: number } | undefined;

  /** A speech by `name` in scene `scene`. */
  speech(name: string, scene: number): void {
    const last = this.last;
    if (last && last.scene === scene && last.name !== name) {
      const key = `${last.name}\n${name}`;
      this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    }
    this.last = { name, scene };
  }

  /** How often `second` speaks straight after `first`. */
  after(first: string, second: string): number {
    return this.counts.get(`${first}\n${second}`) ?? 0;
  }
}

/** The pairs among characters given in order, each with the scenes they're in. */
export function buildRelationships(characters: { name: string; scenes: number[] }[], replies: ReplyCounter): Relationships | undefined {
  const present = characters.filter((c) => c.scenes.length > 0);
  if (present.length < 2) return undefined;
  const pairs: Pairing[] = [];
  present.forEach((a, i) => {
    for (const b of present.slice(i + 1)) {
      const scenes = a.scenes.filter((s) => b.scenes.includes(s));
      if (scenes.length === 0) continue;
      pairs.push({ a: a.name, b: b.name, scenes, aThenB: replies.after(a.name, b.name), bThenA: replies.after(b.name, a.name) });
    }
  });
  const order = new Map(present.map((c, i) => [c.name, i]));
  const rank = (p: Pairing) => (order.get(p.a) ?? 0) * present.length + (order.get(p.b) ?? 0);
  pairs.sort((x, y) => y.scenes.length - x.scenes.length || y.aThenB + y.bThenA - (x.aThenB + x.bThenA) || rank(x) - rank(y));
  return { names: present.map((c) => c.name), pairs };
}

/** The pair's record, whichever way round they're asked for. */
export function pairing(relationships: Relationships, first: string, second: string): Pairing | undefined {
  return relationships.pairs.find((p) => (p.a === first && p.b === second) || (p.a === second && p.b === first));
}

/** "once", "twice", "5 times". */
export function times(n: number): string {
  return n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
}

/** What a pair's cell says: "ALEX and MINA: 8 scenes together. MINA speaks straight after ALEX 34 times, and ALEX after MINA 31." */
export function pairingText(p: Pairing): string {
  const together = `${p.a} and ${p.b}: ${p.scenes.length === 1 ? "1 scene" : `${p.scenes.length} scenes`} together.`;
  if (p.aThenB === 0 && p.bThenA === 0) return `${together} Neither speaks straight after the other.`;
  if (p.bThenA === 0) return `${together} ${p.b} speaks straight after ${p.a} ${times(p.aThenB)}, never the other way.`;
  if (p.aThenB === 0) return `${together} ${p.a} speaks straight after ${p.b} ${times(p.bThenA)}, never the other way.`;
  return `${together} ${p.b} speaks straight after ${p.a} ${times(p.aThenB)}, and ${p.a} after ${p.b} ${times(p.bThenA)}.`;
}
