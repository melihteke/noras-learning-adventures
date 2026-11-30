import { say, sayAll } from '../audio.ts';
import { el, shuffle, pickRandom, praise, wait, flash, heartPop, rainbowBar } from '../ui.ts';
import { poolFor, pTile, type PItem } from './patroon.ts';
import type { Game } from './types.ts';

const ROUNDS = 6;

export const zoekLevels = [
  { id: 'klein', options: 4, length: 3, cols: 2, caption: '2 × 2', label: 'Find the same pattern (4)' },
  { id: 'middel', options: 6, length: 4, cols: 2, caption: '3 × 2', label: 'Find the same pattern (6)' },
  { id: 'groot', options: 9, length: 4, cols: 3, caption: '3 × 3', label: 'Find the same pattern (9)' },
  { id: 'reus', options: 12, length: 5, cols: 3, caption: '4 × 3', label: 'Find the same pattern (12)' },
] as const;

const same = (a: PItem[], b: PItem[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id);

/** Near-miss variants of a pattern: swap two neighbours, replace one item, reverse, rotate. */
function variant(target: PItem[], pool: PItem[]): PItem[] {
  const v = [...target];
  const kind = Math.floor(Math.random() * 4);
  if (kind === 0) {
    const i = Math.floor(Math.random() * (v.length - 1));
    [v[i], v[i + 1]] = [v[i + 1], v[i]];
  } else if (kind === 1) {
    v[Math.floor(Math.random() * v.length)] = pickRandom(pool);
  } else if (kind === 2) {
    v.reverse();
  } else {
    v.push(v.shift()!);
  }
  return v;
}

/** A target row at the top; find the identical row in a big grid of look-alikes. */
export const zoekPatroonGame: Game = ({ stage, subId, alive, answer, finish }) => {
  const level = zoekLevels.find((l) => l.id === subId)!;
  let round = 0;
  let locked = false;
  let missed = false;
  const ask = () => say('p-zoekPatroon');

  function next() {
    if (round >= ROUNDS) return finish();
    round++;
    locked = false;
    missed = false;
    const pool = shuffle(poolFor(pickRandom(['colour', 'shape', 'mixed', 'picture'] as const))).slice(0, 4);
    const target = Array.from({ length: level.length }, () => pickRandom(pool));
    if (new Set(target.map((t) => t.id)).size === 1) target[0] = pool.find((p) => p.id !== target[1].id)!;

    const rows: PItem[][] = [target];
    let guard = 0;
    while (rows.length < level.options && guard++ < 500) {
      const v = variant(target, pool);
      if (!rows.some((r) => same(r, v))) rows.push(v);
    }
    const grid = el('div', { class: 'zoek-grid' });
    grid.style.gridTemplateColumns = `repeat(${level.cols}, minmax(0, 1fr))`;
    for (const r of shuffle(rows)) grid.append(rowButton(r, same(r, target)));

    stage.replaceChildren(
      rainbowBar(round - 1, ROUNDS),
      el('div', { class: 'zoek-target' }, el('span', { class: 'zoek-eye' }, '🔍'), el('div', { class: 'zoek-row' }, ...target.map((t) => pTile(t)))),
      grid,
    );
    ask();
  }

  function rowButton(r: PItem[], right: boolean) {
    const b = el('button', { class: 'zoek-option' }, el('div', { class: 'zoek-row' }, ...r.map((t) => pTile(t))));
    b.addEventListener('click', async () => {
      if (locked) return;
      if (right) {
        locked = true;
        if (!missed) answer(true);
        b.classList.add('correct');
        heartPop(b);
        await praise();
        if (alive()) next();
      } else {
        if (!missed) answer(false);
        missed = true;
        flash(b, 'wrong');
        await sayAll('p-opnieuw');
        await wait(100);
      }
    });
    return b;
  }

  say('p-gameZoekPatroon').then(() => alive() && next());
  stage.replaceChildren(el('div', { class: 'big-emoji' }, '🔍'));
  return { replay: ask };
};
