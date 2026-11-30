import { keys, numberWord } from '../content/lines.ts';
import { say, sayAll } from '../audio.ts';
import { el, shuffle, praise, wait, flash, heartPop, rainbowBar } from '../ui.ts';
import type { Game } from './types.ts';

const ROUNDS = 8;

export const getalLevels = [
  { id: 'tien', min: 11, max: 19, tile: '11 … 19', caption: '…tien', label: 'Numbers 11–19 (elf, twaalf, …tien = 1)' },
  { id: 'twintig', min: 21, max: 29, tile: '21 … 29', caption: '…twintig', label: 'Numbers 21–29 (…twintig = 2)' },
  { id: 'tot100', min: 21, max: 99, tile: '21 … 99', caption: 'tot 100', label: 'Numbers 21–99' },
] as const;

/** "zeven-tien": units are spoken first, but the tens digit is written first. */
function splitWord(n: number): [string, string, string] {
  const t = Math.floor(n / 10);
  const word = numberWord(n);
  // elf and twaalf don't follow the rule: show them whole.
  if (n < 13) return [word, '', ''];
  const ending = t === 1 ? 'tien' : numberWord(t * 10);
  const head = word.slice(0, word.length - ending.length);
  if (t === 1) return [head, '', ending];
  const joiner = head.endsWith('ën') ? 'ën' : 'en';
  return [head.slice(0, -joiner.length), joiner, ending];
}

/** Hear a number between 11 and 99 and pick it; the explanation links "…tien / …twintig" to the first digit. */
export const getalGame: Game = ({ stage, subId, alive, answer, finish }) => {
  const level = getalLevels.find((l) => l.id === subId)!;
  const pool = shuffle(Array.from({ length: level.max - level.min + 1 }, (_, i) => level.min + i).filter((n) => n % 10 !== 0));
  let round = 0;
  let n = 0;
  let locked = false;
  let missed = false;

  const ask = () => sayAll('p-welkGetal', keys.number(n));

  function next() {
    if (round >= ROUNDS) return finish();
    n = pool[round++ % pool.length];
    locked = false;
    missed = false;
    const t = Math.floor(n / 10);
    const u = n % 10;
    const swapped = u * 10 + t;
    const near = [n + 1, n - 1, n + 10, n - 10].filter((x) => x >= 11 && x <= 99 && x % 10 !== 0 && x !== n && x !== swapped);
    // 11 has no distinct swapped number; use two near numbers instead.
    const options = shuffle(swapped === n ? [n, ...shuffle(near).slice(0, 2)] : [n, swapped, shuffle(near)[0]]);

    const [first, joiner, last] = splitWord(n);
    const word = el(
      'button',
      { class: 'num-word', 'aria-label': 'Nog een keer', onclick: () => say(keys.number(n)) },
      el('span', { class: 'part-unit' }, first),
      ...(joiner ? [el('span', { class: 'part-join' }, joiner)] : []),
      ...(last ? [el('span', { class: 'part-ten' }, last)] : []),
    );
    const digits = el('div', { class: 'num-digits' }, el('span', { class: 'digit ten' }, '?'), el('span', { class: 'digit unit' }, '?'));

    stage.replaceChildren(
      rainbowBar(round - 1, ROUNDS),
      el('div', { class: 'num-build' }, el('span', { class: 'ear' }, '👂'), word, el('span', { class: 'op' }, '→'), digits),
      el('div', { class: 'numbers' }, ...options.map((x) => button(x, digits))),
    );
    ask();
  }

  function button(x: number, digits: HTMLElement) {
    const b = el('button', { class: 'num wide', 'aria-label': String(x) }, String(x));
    b.addEventListener('click', async () => {
      if (locked) return;
      if (x === n) {
        locked = true;
        if (!missed) answer(true);
        b.classList.add('correct');
        const [ten, unit] = digits.children;
        ten.textContent = String(Math.floor(n / 10));
        unit.textContent = String(n % 10);
        digits.classList.add('solved');
        heartPop(b);
        await say(keys.numEx(n));
        await praise();
        if (alive()) next();
      } else {
        if (!missed) answer(false);
        missed = true;
        flash(b, 'wrong');
        await sayAll(keys.number(x), 'p-opnieuw');
        await wait(100);
        if (alive() && !locked) ask();
      }
    });
    return b;
  }

  say('p-gameGetal').then(() => alive() && next());
  stage.replaceChildren(el('div', { class: 'big-emoji' }, '🔢'));
  return { replay: () => n && ask() };
};
