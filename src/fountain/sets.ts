/**
 * Settings and set changes, from scene headings. A scene's setting is
 * what its heading says beyond which scene it is: "INT. KITCHEN - NIGHT"
 * is the kitchen, and "SCENE TWO - THE GARDEN" the garden. A scene whose
 * heading names no setting is taken to be where the scene before was,
 * since a play often names a setting only when it changes.
 */

/** What the settings report needs of a scene. */
export interface SetScene {
  title: string;
  seconds?: number;
  /** Text before the first heading, which has no heading to name a setting. */
  opening?: boolean;
}

export interface Setting {
  /** As first written. */
  name: string;
  /** Scenes in it, as indexes. */
  scenes: number[];
  /** Runtime in it, when there's a runtime. */
  seconds?: number;
}

/** Scenes in a row in one setting, up to a set change. */
export interface Stretch {
  setting: string;
  scenes: number[];
  seconds?: number;
}

export interface SetsReport {
  settings: Setting[];
  stretches: Stretch[];
  /** Set changes: one fewer than the stretches. */
  changes: number;
  /** Scenes whose heading names no setting, as indexes, before the first one that does. They have no setting to be in. */
  unplaced: number[];
}

const NUMBER_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|first|second|third|fourth|fifth|sixth|last|final";
/** "INT.", "EXT.", "INT./EXT.", "I/E", "EST." at the start of a screenplay heading. */
const LOCATION_RE = /^(?:int\.?\/ext|i\/e|int|ext|est)[.\s]+/i;
/** "ACT ONE", "SCENE 2", "Part III", "PROLOGUE", with what separates it from the rest. */
const NUMBERING_RE = new RegExp(`^(?:(?:act|scene|part)\\s+(?:\\d+[a-z]?|[ivxlc]+|${NUMBER_WORDS})\\b|prologue|epilogue|interlude)[\\s.,:;–—-]*`, "i");
/** A time of day or continuity after the last dash: "- NIGHT", "- LATER", "- CONTINUOUS". */
const TIME_RE =
  /\s+[-–—]\s+(?:day|night|morning|afternoon|evening|dawn|dusk|sunrise|sunset|noon|midnight|later|moments later|continuous|same|same time|the same|next day|the next day|the next morning)\.?$/i;

/** The setting a scene heading names, or undefined if it names none. */
export function settingOf(title: string): string | undefined {
  let text = title.trim();
  if (LOCATION_RE.test(text)) {
    text = text.replace(LOCATION_RE, "");
  } else {
    // "ACT ONE, SCENE TWO - THE GARDEN": take the numbering off, as often as it comes.
    for (let m = NUMBERING_RE.exec(text); m && m[0].length > 0; m = NUMBERING_RE.exec(text)) text = text.slice(m[0].length);
  }
  for (let m = TIME_RE.exec(text); m; m = TIME_RE.exec(text)) text = text.slice(0, m.index);
  text = text.replace(/^[\s.,:;–—-]+|[\s.,:;–—-]+$/g, "");
  return text === "" ? undefined : text;
}

/** One setting written two ways, "The Garden" and "THE GARDEN.", is the same setting. */
function key(setting: string): string {
  return setting.toLowerCase().replace(/\s+/g, " ").replace(/^the /, "");
}

export function buildSets(scenes: SetScene[]): SetsReport {
  const settings: Setting[] = [];
  const stretches: Stretch[] = [];
  const unplaced: number[] = [];
  const timed = scenes.every((s) => s.seconds !== undefined);
  const add = (seconds: number | undefined, extra: number | undefined) => (timed ? (seconds ?? 0) + (extra ?? 0) : undefined);

  let current: Setting | undefined;
  scenes.forEach((scene, i) => {
    const named = scene.opening ? undefined : settingOf(scene.title);
    if (named !== undefined) {
      const k = key(named);
      let setting = settings.find((s) => key(s.name) === k);
      if (!setting) {
        setting = { name: named, scenes: [], seconds: timed ? 0 : undefined };
        settings.push(setting);
      }
      if (setting !== current) stretches.push({ setting: setting.name, scenes: [], seconds: timed ? 0 : undefined });
      current = setting;
    }
    if (!current) {
      unplaced.push(i);
      return;
    }
    current.scenes.push(i);
    current.seconds = add(current.seconds, scene.seconds);
    const stretch = stretches[stretches.length - 1];
    stretch.scenes.push(i);
    stretch.seconds = add(stretch.seconds, scene.seconds);
  });
  return { settings, stretches, changes: Math.max(0, stretches.length - 1), unplaced };
}
