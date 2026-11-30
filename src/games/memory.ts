import { keys } from '../content/lines.ts';
import { themes, type Theme, type Word } from '../content/themes.ts';
import { say } from '../audio.ts';
import { el, picture, shuffle, praise, wait, heartPop } from '../ui.ts';
import type { Game } from './types.ts';

/** Grid sizes (rows × columns). Stored per device. */
export const memorySizes = [
  { rows: 2, cols: 4 },
  { rows: 3, cols: 4 },
  { rows: 4, cols: 4 },
  { rows: 3, cols: 8 },
  { rows: 4, cols: 8 },
];
const SIZE_KEY = 'nora.memorySize';

interface Card {
  theme: Theme;
  w: Word;
}
const picKey = (w: Word) => w.img ?? w.emoji ?? w.id;

/** The theme's words first; bigger grids are topped up with pictures from the other themes. */
function deckWords(theme: Theme, pairs: number): Card[] {
  const seen = new Set<string>();
  const take = (t: Theme) =>
    shuffle(t.words)
      .filter((w) => !seen.has(picKey(w)) && seen.add(picKey(w)))
      .map((w) => ({ theme: t, w }));
  const own = take(theme);
  const rest = shuffle(themes.filter((t) => t !== theme)).flatMap(take);
  return shuffle(own).concat(rest).slice(0, pairs);
}

export const memoryGame: Game = ({ stage, subId, alive, answer, finish }) => {
  const theme = themes.find((t) => t.id === subId)!;
  let sizeIdx = Math.min(Number(localStorage.getItem(SIZE_KEY) ?? 0), memorySizes.length - 1);
  let run = 0;

  function build() {
    const mine = ++run;
    const { rows, cols } = memorySizes[sizeIdx];
    const pairs = (rows * cols) / 2;
    const words = deckWords(theme, pairs);
    const deck = shuffle([...words, ...words]);
    let open: { btn: HTMLButtonElement; c: Card }[] = [];
    let found = 0;
    let busy = false;

    const sizeBar = el(
      'div',
      { class: 'opt-bar', 'aria-label': 'Grootte' },
      ...memorySizes.map((s, i) => {
        const b = el('button', { class: `opt${i === sizeIdx ? ' on' : ''}` }, `${s.rows}×${s.cols}`);
        b.addEventListener('click', () => {
          sizeIdx = i;
          localStorage.setItem(SIZE_KEY, String(i));
          build();
        });
        return b;
      }),
    );

    const grid = el('div', { class: `memory cols-${cols}` });
    grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    grid.style.setProperty('--rows', String(rows));
    for (const c of deck) {
      const btn = el(
        'button',
        { class: 'mcard', 'aria-label': 'kaart' },
        el('span', { class: 'back' }, '🦄'),
        el('span', { class: 'front' }, picture(c.w, c.w.nl)),
      );
      btn.addEventListener('click', async () => {
        if (busy || btn.classList.contains('flipped')) return;
        btn.classList.add('flipped');
        open.push({ btn, c });
        say(keys.word(c.theme, c.w));
        if (open.length < 2) return;

        busy = true;
        const [a, b] = open;
        open = [];
        await wait(900);
        if (!alive() || run !== mine) return;
        if (picKey(a.c.w) === picKey(b.c.w)) {
          a.btn.classList.add('matched');
          b.btn.classList.add('matched');
          heartPop(b.btn);
          answer(true);
          found++;
          await praise();
          if (found === pairs && alive() && run === mine) finish();
        } else {
          await wait(400);
          a.btn.classList.remove('flipped');
          b.btn.classList.remove('flipped');
        }
        busy = false;
      });
      grid.append(btn);
    }
    stage.replaceChildren(sizeBar, grid);
  }

  build();
  say('p-memoryIntro');
  return { replay: () => say('p-memoryIntro') };
};
