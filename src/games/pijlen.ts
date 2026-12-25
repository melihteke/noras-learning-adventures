import { keys } from '../content/lines.ts';
import { allPairItems } from '../content/pairs.ts';
import { dirs, makeProgram, programLevels, type Dir, type Program, type ProgramLevel } from '../content/programs.ts';
import { seqImg } from '../content/time.ts';
import { say, sayAll } from '../audio.ts';
import { el, picture, shuffle, praise, wait, flash, heartPop, rainbowBar } from '../ui.ts';
import type { Game } from './types.ts';

const ROUNDS = 6;
/** Longer programs run without speaking every arrow, otherwise the walk takes too long. */
const MAX_SPOKEN = 8;

interface Treat {
  nl: string;
  img: string;
  audio: string;
}
const TREAT_IDS = ['kaas', 'wortel', 'cadeau', 'eikel', 'ei', 'melk', 'vis', 'bot', 'zonnebloem', 'chocoladeletter'];
const treats: Treat[] = [
  { nl: 'de appel', img: seqImg('appel', 0), audio: keys.seqStep('appel', 0) },
  { nl: 'de taart', img: seqImg('taart', 2), audio: keys.seqStep('taart', 2) },
  ...allPairItems()
    .filter((i) => TREAT_IDS.includes(i.id))
    .map((i) => ({ nl: i.nl, img: i.img!, audio: keys.pairItem(i) })),
];

const arrowSvg = (d: Dir) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true"><path transform="rotate(${dirs[d].turn} 20 20)" d="M20 33V9M9 19 20 8l11 11" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Level tile: a mini board with the animal of that level on it. */
export function programTile(l: ProgramLevel): HTMLElement {
  const board = el('span', { class: 'prog-mini', style: `--n:${l.n}` });
  for (let i = 0; i < l.n * l.n; i++) board.append(el('i', { style: `background:${l.ground[(Math.floor(i / l.n) + i % l.n) % 2]}` }));
  board.append(picture(l.animal, l.animal.nl));
  return board;
}

/** "Volg de pijlen": read the arrow program and work out which treat the animal reaches. */
export const pijlenGame: Game = ({ stage, subId, alive, answer, finish }) => {
  const level = programLevels.find((l) => l.id === subId)!;
  const { n, animal, ground } = level;
  let round = 0;
  let program: Program;
  let at = 0;
  let locked = false;
  let missed = false;
  let chips: HTMLElement[] = [];
  let cells: HTMLElement[][] = [];
  let pawn: HTMLElement;

  const ask = () => say(keys.programQ(animal.id));

  function next() {
    if (round >= ROUNDS) return finish();
    round++;
    program = makeProgram(level);
    at = 0;
    locked = false;
    missed = false;

    chips = program.steps.map((d, i) => {
      const chip = el('button', { class: 'prog-step', style: `background:${dirs[d].colour}`, 'aria-label': `${i + 1}: ${dirs[d].nl}` });
      chip.innerHTML = `${arrowSvg(d)}<small>${i + 1}</small>`;
      chip.addEventListener('click', () => {
        if (locked) return;
        chip.classList.toggle('done');
        void say(keys.direction(d));
      });
      return chip;
    });

    const row = shuffle(treats).slice(0, n);
    cells = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => {
        if (r === n - 1) return treatButton(row[c], c);
        const cell = el('span', { class: 'prog-cell', style: `background:${ground[(r + c) % 2]}` });
        // Tapping a square leaves a mark, so she can keep her place in a long program.
        cell.addEventListener('click', () => !locked && cell.classList.toggle('mark'));
        return cell;
      }),
    );
    pawn = el('span', { class: 'prog-pawn' }, picture(animal, animal.nl));
    place();

    stage.replaceChildren(
      rainbowBar(round - 1, ROUNDS),
      el(
        'div',
        { class: 'prog', style: `--n:${n}` },
        el('div', { class: 'prog-steps' }, ...chips),
        el('div', { class: 'prog-board' }, ...cells.flat(), pawn),
      ),
    );
    ask();
  }

  function place() {
    const [r, c] = program.path[at];
    pawn.style.left = `${(c / n) * 100}%`;
    pawn.style.top = `${(r / n) * 100}%`;
    cells[r][c].classList.add('trail');
  }

  /** Run the program from the current square until `end` steps are done. */
  async function walk(end: number) {
    const spoken = program.steps.length <= MAX_SPOKEN;
    while (at < end && alive()) {
      const d = program.steps[at];
      const chip = chips[at];
      chip.classList.add('active');
      if (d === 'left' || d === 'right') pawn.classList.toggle('flip', d === 'left');
      at++;
      place();
      await Promise.all([wait(480), ...(spoken ? [say(keys.direction(d))] : [])]);
      chip.classList.remove('active');
      chip.classList.add('done');
    }
  }

  function treatButton(treat: Treat, col: number) {
    const b = el('button', { class: 'prog-cell prog-treat', 'aria-label': treat.nl }, picture(treat, treat.nl));
    b.addEventListener('click', async () => {
      if (locked) return;
      locked = true;
      const steps = program.steps.length;
      if (col === program.path[steps][1]) {
        if (!missed) answer(true);
        b.classList.add('chosen');
        await walk(steps);
        if (!alive()) return;
        b.classList.add('correct');
        heartPop(b);
        await say(treat.audio);
        await praise();
        if (alive()) next();
      } else {
        if (!missed) answer(false);
        missed = true;
        flash(b, 'wrong');
        await sayAll(treat.audio, 'p-pijlHulp');
        // Hint: walk half of what is left, but never the last step.
        await walk(Math.min(steps - 1, at + Math.ceil((steps - at) / 2)));
        if (!alive()) return;
        locked = false;
        ask();
      }
    });
    return b;
  }

  say('p-pijlIntro').then(() => alive() && next());
  stage.replaceChildren(el('div', { class: 'prog-intro' }, picture(animal, animal.nl)));
  return { replay: () => program && !locked && ask() };
};
