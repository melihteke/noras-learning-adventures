import { themes, phrases, type Theme, type Word, type PhraseId } from './themes.ts';
import { alphabet, type AbcWord } from './alphabet.ts';
import { pairSets, allPairItems, type Pair, type PairItem } from './pairs.ts';
import { colours, shapes } from './shapes.ts';
import { days, seasons, months, sequences } from './time.ts';
import { dirs, programLevels, type Dir } from './programs.ts';

/**
 * Every spoken line maps to a stable key; audio lives at public/audio/<key>.mp3.
 * `{x}` in a line marks a letter that must be spoken as a letter name (SSML say-as).
 */
export const keys = {
  word: (t: Theme, w: Word) => `w-${t.id}-${w.id}`,
  where: (t: Theme, w: Word) => `q-${t.id}-${w.id}`,
  howMany: (t: Theme, w: Word) => `c-${t.id}-${w.id}`,
  number: (n: number) => `n-${n}`,
  phrase: (id: PhraseId) => `p-${id}`,
  theme: (t: Theme) => `t-${t.id}`,
  letter: (x: string) => `al-${x}`,
  letterWord: (w: AbcWord) => `alw-${w.id}`,
  abcWord: (w: AbcWord) => `aw-${w.id}`,
  beginsWith: (x: string) => `alq-${x}`,
  findLetter: (x: string) => `alf-${x}`,
  plusQ: (a: number, b: number) => `mp-${a}-${b}`,
  plusA: (a: number, b: number) => `mpa-${a}-${b}`,
  minQ: (a: number, b: number) => `mm-${a}-${b}`,
  minA: (a: number, b: number) => `mma-${a}-${b}`,
  pairQ: (p: Pair) => `hq-${p.id}`,
  pairA: (p: Pair) => `ha-${p.id}`,
  pairItem: (i: PairItem) => `hw-${i.id}`,
  colour: (id: string) => `kl-${id}`,
  shape: (id: string) => `vm-${id}`,
  day: (id: string) => `d-${id}`,
  dayInfo: (id: string) => `di-${id}`,
  dayNextQ: (id: string) => `dq-${id}`,
  dayNextA: (id: string) => `da-${id}`,
  season: (id: string) => `s-${id}`,
  seasonItem: (id: string) => `si-${id}`,
  seasonQ: (id: string) => `sq-${id}`,
  seasonA: (id: string) => `sa-${id}`,
  month: (id: string) => `mo-${id}`,
  seqStory: (id: string) => `rs-${id}`,
  seqStep: (id: string, i: number) => `ri-${id}-${i}`,
  numEx: (n: number) => `nx-${n}`,
  direction: (d: Dir) => `pr-${d}`,
  programQ: (animal: string) => `pq-${animal}`,
};

export const MATH_MAX = 20;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const units = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien',
  'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const tens = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];

/** Dutch number word, 0–100: 21 = "eenentwintig", 22 = "tweeëntwintig". */
export function numberWord(n: number): string {
  if (n < 20) return units[n];
  if (n === 100) return 'honderd';
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (!u) return tens[t];
  const unit = u === 1 ? 'een' : units[u];
  return `${unit}${unit.endsWith('e') ? 'ën' : 'en'}${tens[t]}`;
}
const num = numberWord;

export function allLines(): { key: string; text: string }[] {
  const lines: { key: string; text: string }[] = [];
  const add = (key: string, text: string) => lines.push({ key, text });
  for (const t of themes) {
    add(keys.theme(t), t.name);
    for (const w of t.words) {
      add(keys.word(t, w), w.nl);
      add(keys.where(t, w), w.ask ?? `Waar is ${w.nl}?`);
      if (w.plural) add(keys.howMany(t, w), `Hoeveel ${w.plural} zie je?`);
    }
  }
  for (let n = 0; n <= 100; n++) add(keys.number(n), numberWord(n));
  for (const [id, text] of Object.entries(phrases)) add(keys.phrase(id as PhraseId), text);

  for (const l of alphabet) {
    const x = `{${l.letter}}`;
    add(keys.letter(l.letter), x);
    add(keys.beginsWith(l.letter), `Welk plaatje begint met de ${x}?`);
    add(keys.findLetter(l.letter), `Waar is de letter ${x}?`);
    for (const w of l.words) {
      add(keys.abcWord(w), w.word);
      add(keys.letterWord(w), `${x} van ${w.word}`);
    }
  }

  for (let a = 1; a < MATH_MAX; a++) {
    for (let b = 1; a + b <= MATH_MAX; b++) {
      add(keys.plusQ(a, b), `Hoeveel is ${num(a)} plus ${num(b)}?`);
      add(keys.plusA(a, b), `${cap(num(a))} plus ${num(b)} is ${num(a + b)}!`);
    }
  }
  for (let a = 2; a <= MATH_MAX; a++) {
    for (let b = 1; b < a; b++) {
      add(keys.minQ(a, b), `Hoeveel is ${num(a)} min ${num(b)}?`);
      add(keys.minA(a, b), `${cap(num(a))} min ${num(b)} is ${num(a - b)}!`);
    }
  }

  for (const s of pairSets) {
    add(`ps-${s.id}`, s.name);
    for (const p of s.pairs) {
      add(keys.pairQ(p), `Wat hoort bij ${p.a.nl}?`);
      add(keys.pairA(p), `${cap(p.a.nl)} hoort bij ${p.b.nl}.`);
    }
  }
  for (const i of allPairItems()) add(keys.pairItem(i), i.nl);
  for (const c of colours) add(keys.colour(c.id), c.nl);
  for (const s of shapes) add(keys.shape(s.id), s.nl);

  for (const [i, d] of days.entries()) {
    const next = days[(i + 1) % days.length];
    add(keys.day(d.id), d.id);
    add(keys.dayInfo(d.id), d.school ? `Op ${d.id} ga je naar school!` : `Op ${d.id} ben je thuis. Het is weekend!`);
    add(keys.dayNextQ(d.id), `Welke dag komt na ${d.id}?`);
    add(keys.dayNextA(d.id), `Na ${d.id} komt ${next.id}!`);
  }
  for (const s of seasons) {
    add(keys.season(s.id), s.nl);
    for (const it of s.items) {
      add(keys.seasonItem(it.id), it.nl);
      add(keys.seasonQ(it.id), `Bij welk seizoen hoort ${it.nl}?`);
      add(keys.seasonA(it.id), `${cap(it.nl)} hoort bij ${s.nl}!`);
    }
  }
  for (const m of months) add(keys.month(m.id), m.info);
  for (const q of sequences) {
    add(keys.seqStory(q.id), q.story);
    q.steps.forEach((st, i) => add(keys.seqStep(q.id, i), st.nl));
  }
  for (const [d, { nl }] of Object.entries(dirs)) add(keys.direction(d as Dir), nl);
  for (const { animal } of programLevels) add(keys.programQ(animal.id), `Waar gaat ${animal.nl} naartoe?`);
  add(keys.numEx(11), 'Elf is een bijzonder getal. Je schrijft een één, en nog een één.');
  add(keys.numEx(12), 'Twaalf is een bijzonder getal. Je schrijft eerst een één, en dan een twee.');
  for (let n = 13; n <= 99; n++) {
    if (n % 10 === 0) continue;
    const t = Math.floor(n / 10);
    const u = n % 10;
    const ending = t === 1 ? 'tien' : tens[t];
    add(keys.numEx(n), `${cap(numberWord(n))} eindigt op ${ending}. Dus schrijf je eerst een ${numberWord(t)}, en dan een ${numberWord(u)}.`);
  }
  return lines;
}

/** Plain text for the browser-voice fallback. */
export const plainText = (text: string) => text.replace(/\{(\w+)\}/g, '$1');

let lineMap: Map<string, string> | undefined;
export function textFor(key: string): string | undefined {
  lineMap ??= new Map(allLines().map((l) => [l.key, plainText(l.text)]));
  return lineMap.get(key);
}
