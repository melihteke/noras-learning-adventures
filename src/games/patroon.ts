import { keys } from '../content/lines.ts';
import { colours, shapes, shapeSvg } from '../content/shapes.ts';
import { allPairItems } from '../content/pairs.ts';
import { say, sayAll } from '../audio.ts';
import { el, shuffle, pickRandom, praise, wait, flash, heartPop, rainbowBar } from '../ui.ts';
import type { Game } from './types.ts';

const ROUNDS = 8;

type Mode = 'colour' | 'shape' | 'mixed' | 'picture';
export const patternLevels: { id: string; units: string[]; mode: Mode; gap?: boolean; caption: string; label: string }[] = [
  { id: 'kleur', units: ['AB'], mode: 'colour', caption: 'Kleuren', label: 'Colours AB' },
  { id: 'vorm', units: ['AB'], mode: 'shape', caption: 'Vormen', label: 'Shapes AB' },
  { id: 'aab', units: ['AAB', 'ABB'], mode: 'mixed', caption: 'A A B', label: 'Patterns AAB / ABB' },
  { id: 'aabb', units: ['AABB', 'ABBA'], mode: 'mixed', caption: 'A A B B', label: 'Patterns AABB / ABBA' },
  { id: 'abc', units: ['ABC', 'ABCC'], mode: 'mixed', caption: 'A B C', label: 'Patterns ABC' },
  { id: 'plaatjes', units: ['AB', 'AAB', 'ABC'], mode: 'picture', caption: 'Plaatjes', label: 'Picture patterns' },
  { id: 'gat', units: ['AB', 'AAB', 'ABC', 'AABB'], mode: 'mixed', gap: true, caption: 'Wat mist er?', label: 'Fill the gap' },
];

export interface PItem {
  id: string;
  svg?: string;
  img?: string;
  audio: string;
}

export const colourItems = (): PItem[] => colours.map((c) => ({ id: c.id, svg: shapeSvg('cirkel', c.hex), audio: keys.colour(c.id) }));
export const shapeItems = (): PItem[] => shapes.map((s) => ({ id: s.id, svg: shapeSvg(s.id, s.colour), audio: keys.shape(s.id) }));
/** Coloured shapes ("rode ster"): bigger pool for the harder levels. */
export const mixedItems = (): PItem[] =>
  shapes.flatMap((s) => colours.slice(0, 4).map((c) => ({ id: `${s.id}-${c.id}`, svg: shapeSvg(s.id, c.hex), audio: keys.shape(s.id) })));
export const pictureItems = (): PItem[] => allPairItems().map((i) => ({ id: i.id, img: i.img, audio: keys.pairItem(i) }));

export function poolFor(mode: Mode): PItem[] {
  if (mode === 'colour') return colourItems();
  if (mode === 'shape') return shapeItems();
  if (mode === 'picture') return pictureItems();
  return pickRandom([colourItems(), shapeItems(), mixedItems()]);
}

export const pTile = (it: PItem, cls = 'p-item') => {
  const t = el('span', { class: cls });
  if (it.img) t.append(el('img', { src: `${import.meta.env.BASE_URL}img/${it.img}`, alt: '', draggable: 'false' }));
  else t.innerHTML = it.svg!;
  return t;
};

/** Mini pattern used as the level tile. */
export function patternTile(id: string): HTMLElement {
  const c = colours;
  const seqs: Record<string, [string, string][]> = {
    kleur: [['cirkel', c[0].hex], ['cirkel', c[1].hex], ['cirkel', c[0].hex], ['cirkel', c[1].hex]],
    vorm: [['ster', '#ffcf33'], ['hart', '#f783ac'], ['ster', '#ffcf33'], ['hart', '#f783ac']],
    aab: [['cirkel', c[3].hex], ['cirkel', c[3].hex], ['vierkant', c[1].hex], ['cirkel', c[3].hex]],
    aabb: [['hart', c[6].hex], ['hart', c[6].hex], ['driehoek', c[3].hex], ['driehoek', c[3].hex]],
    abc: [['cirkel', c[0].hex], ['vierkant', c[1].hex], ['driehoek', c[3].hex], ['cirkel', c[0].hex]],
    gat: [['ster', '#ffcf33'], ['cirkel', c[1].hex], ['vierkant', '#ffffff'], ['cirkel', c[1].hex]],
  };
  const row = el('span', { class: 'p-mini' });
  if (id === 'plaatjes') {
    for (const p of ['kip', 'ei', 'kip', 'ei']) row.append(el('img', { src: `${import.meta.env.BASE_URL}img/pics/${p}.webp`, alt: '' }));
    return row;
  }
  row.innerHTML = seqs[id].map(([s, f]) => shapeSvg(s, f)).join('');
  return row;
}

/** "Wat komt er hierna?" Continue a pattern, or fill a gap in the middle. */
export const patroonGame: Game = ({ stage, subId, alive, answer, finish }) => {
  const level = patternLevels.find((l) => l.id === subId)!;
  let round = 0;
  let target: PItem;
  let locked = false;
  let missed = false;

  const ask = () => say(level.gap ? 'p-patroonGat' : 'p-patroonVraag');

  function next() {
    if (round >= ROUNDS) return finish();
    round++;
    const unit = pickRandom(level.units);
    const letters = [...new Set(unit)];
    const chosen = shuffle(poolFor(level.mode)).slice(0, letters.length + 1);
    const map = new Map(letters.map((l, i) => [l, chosen[i]]));
    const extra = chosen[letters.length];

    const length = unit.length * 2 + Math.floor(Math.random() * unit.length) + 1;
    const seq = Array.from({ length }, (_, i) => map.get(unit[i % unit.length])!);
    // Missing position: last item, or (gap level) any position after the first full unit.
    const hole = level.gap ? unit.length + Math.floor(Math.random() * (length - unit.length)) : length - 1;
    target = seq[hole];
    locked = false;
    missed = false;

    const missing = el('span', { class: 'p-item missing' }, '?');
    const row = seq.map((it, i) => (i === hole ? missing : pTile(it)));
    const options = shuffle([...map.values(), extra]);
    stage.replaceChildren(
      rainbowBar(round - 1, ROUNDS),
      el('div', { class: 'pattern' }, ...row),
      el('div', { class: 'p-options' }, ...options.map((it) => option(it, missing))),
    );
    ask();
  }

  function option(it: PItem, missing: HTMLElement) {
    const b = el('button', { class: 'card p-option', 'aria-label': it.id }, pTile(it, 'p-big'));
    b.addEventListener('click', async () => {
      if (locked) return;
      if (it.id === target.id) {
        locked = true;
        if (!missed) answer(true);
        b.classList.add('correct');
        missing.replaceWith(Object.assign(pTile(it), { className: 'p-item solved' }));
        heartPop(b);
        await say(it.audio);
        await praise();
        if (alive()) next();
      } else {
        if (!missed) answer(false);
        missed = true;
        flash(b, 'wrong');
        await sayAll(it.audio, 'p-opnieuw');
        await wait(100);
      }
    });
    return b;
  }

  say('p-patroonIntro').then(() => alive() && next());
  stage.replaceChildren(el('div', { class: 'big-emoji' }, '🔴🔵'));
  return { replay: ask };
};
