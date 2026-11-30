/** Learning progress, stored locally on the device. */
export interface Stat {
  plays: number;
  done: number;
  /** Finished without any wrong answer (earned a star). Missing in data from before v0.7: equals `done`. */
  perfect?: number;
  correct: number;
  wrong: number;
  last: number;
}

/** Stars earned in this game/level (perfect runs). */
export const starsOf = (s?: Stat) => (s ? (s.perfect ?? s.done) : 0);
export interface LetterStat {
  seen: number;
  correct: number;
  wrong: number;
}
interface Progress {
  v: 1;
  stars: number;
  hearts: number;
  last?: { game: string; sub: string };
  stats: Record<string, Stat>;
  letters: Record<string, LetterStat>;
}

const KEY = 'nora.progress.v1';
let data: Progress = load();

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Corrupt data: start fresh.
  }
  return { v: 1, stars: Number(localStorage.getItem('nora.stars') ?? 0), hearts: 0, stats: {}, letters: {} };
}
const save = () => localStorage.setItem(KEY, JSON.stringify(data));

const statKey = (game: string, sub: string) => `${game}:${sub}`;
function stat(game: string, sub: string): Stat {
  return (data.stats[statKey(game, sub)] ??= { plays: 0, done: 0, correct: 0, wrong: 0, last: 0 });
}
function letter(x: string): LetterStat {
  return (data.letters[x] ??= { seen: 0, correct: 0, wrong: 0 });
}

export const progress = {
  get stars() {
    return data.stars;
  },
  get hearts() {
    return data.hearts;
  },
  get last() {
    return data.last;
  },
  stat: (game: string, sub: string): Stat | undefined => data.stats[statKey(game, sub)],
  letter: (x: string): LetterStat | undefined => data.letters[x],

  start(game: string, sub: string) {
    const s = stat(game, sub);
    s.plays++;
    s.last = Date.now();
    data.last = { game, sub };
    save();
  },
  answer(game: string, sub: string, ok: boolean, letterX?: string) {
    const s = stat(game, sub);
    if (ok) {
      s.correct++;
      data.hearts++;
    } else s.wrong++;
    if (letterX) {
      const l = letter(letterX);
      if (ok) l.correct++;
      else l.wrong++;
    }
    save();
  },
  /** Returns the sticker unlocked by this star, if any. */
  /** A star (and maybe a sticker) only when the whole set had no wrong answer. */
  finish(game: string, sub: string, perfect: boolean): { star: boolean; sticker?: Sticker } {
    const s = stat(game, sub);
    s.perfect = starsOf(s);
    s.done++;
    if (!perfect) {
      save();
      return { star: false };
    }
    s.perfect++;
    data.stars++;
    save();
    return { star: true, sticker: stickers.find((st) => st.stars === data.stars) };
  },
  seeLetter(x: string) {
    letter(x).seen++;
    save();
  },
  reset() {
    data = { v: 1, stars: 0, hearts: 0, stats: {}, letters: {} };
    save();
  },
};

/** 0 = not started, 1 = explored, 2 = practising, 3 = learned. */
export function letterLevel(x: string): 0 | 1 | 2 | 3 {
  const l = data.letters[x];
  if (!l) return 0;
  const total = l.correct + l.wrong;
  if (l.correct >= 5 && l.correct / total >= 0.8) return 3;
  if (total > 0) return 2;
  return l.seen > 0 ? 1 : 0;
}

export interface Sticker {
  stars: number;
  img: string;
}
/** 32 original stickers (public/img/stickers/s01–s32). One per star for the first 10, then one every 2 stars. */
export const stickers: Sticker[] = Array.from({ length: 32 }, (_, i) => ({
  stars: i < 10 ? i + 1 : 10 + (i - 9) * 2,
  img: `stickers/s${String(i + 1).padStart(2, '0')}.webp`,
}));