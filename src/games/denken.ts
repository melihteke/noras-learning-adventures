import { keys } from '../content/lines.ts';
import { allPairItems, type PairItem } from '../content/pairs.ts';
import { say, sayAll } from '../audio.ts';
import { el, picture, shuffle, pickRandom, praise, wait, flash, heartPop, rainbowBar } from '../ui.ts';
import type { Game, GameContext } from './types.ts';

const pics = () => allPairItems();
const imgUrl = (p: PairItem) => `${import.meta.env.BASE_URL}img/${p.img}`;

/** Shared "pick the right option" round logic. */
function quiz(ctx: GameContext, rounds: number, introKey: string, setup: (round: number) => { view: Node[]; options: { node: Node; right: boolean; onWrong?: string }[]; ask: () => void; onRight?: (b: HTMLElement) => Promise<void> | void }) {
  const { stage, alive, answer, finish } = ctx;
  let round = 0;
  let ask = () => {};
  let locked = false;
  let missed = false;

  function next() {
    if (round >= rounds) return finish();
    const r = setup(round++);
    ask = r.ask;
    locked = false;
    missed = false;
    const opts = r.options.map((o) => {
      const b = el('button', { class: 'card quiz-card' }, o.node);
      b.addEventListener('click', async () => {
        if (locked) return;
        if (o.right) {
          locked = true;
          if (!missed) answer(true);
          b.classList.add('correct');
          heartPop(b);
          await r.onRight?.(b);
          await praise();
          if (alive()) next();
        } else {
          if (!missed) answer(false);
          missed = true;
          flash(b, 'wrong');
          await sayAll(...(o.onWrong ? [o.onWrong] : []), 'p-opnieuw');
          await wait(100);
          if (alive() && !locked) ask();
        }
      });
      return b;
    });
    stage.replaceChildren(rainbowBar(round - 1, rounds), ...r.view, el('div', { class: `cards cards-${Math.min(opts.length, 4)}` }, ...opts));
    ask();
  }

  say(introKey).then(() => alive() && next());
  stage.replaceChildren(el('div', { class: 'big-emoji' }, '🧩'));
  return { replay: () => ask() };
}

/* ---------- Puzzelstukje: which piece completes the picture? ---------- */

export const stukjeLevels = [
  { id: 'vier', n: 2, caption: '4 stukjes', label: 'Missing piece (2 × 2)' },
  { id: 'negen', n: 3, caption: '9 stukjes', label: 'Missing piece (3 × 3)' },
] as const;

function piece(p: PairItem, n: number, idx: number, cls = 'piece'): HTMLElement {
  const s = el('span', { class: cls });
  s.style.backgroundImage = `url("${imgUrl(p)}")`;
  s.style.backgroundSize = `${n * 100}% ${n * 100}%`;
  const x = idx % n;
  const y = Math.floor(idx / n);
  s.style.backgroundPosition = `${n === 1 ? 0 : (x / (n - 1)) * 100}% ${n === 1 ? 0 : (y / (n - 1)) * 100}%`;
  return s;
}

export const stukjeGame: Game = (ctx) => {
  const level = stukjeLevels.find((l) => l.id === ctx.subId)!;
  const n = level.n;
  const order = shuffle(pics());
  return quiz(ctx, 8, 'p-gameStukje', (round) => {
    const p = order[round % order.length];
    // Pick a hole that actually shows part of the picture (centre-ish for 3 × 3).
    const holes = n === 2 ? [0, 1, 2, 3] : [1, 3, 4, 5, 7];
    const hole = pickRandom(holes);
    const board = el('div', { class: 'piece-board' });
    board.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    for (let i = 0; i < n * n; i++) board.append(i === hole ? el('span', { class: 'piece hole' }, '?') : piece(p, n, i));
    const otherIdx = shuffle(Array.from({ length: n * n }, (_, i) => i).filter((i) => i !== hole))[0];
    const other = pickRandom(order.filter((o) => o.id !== p.id));
    const rotated = piece(p, n, hole, 'piece');
    rotated.style.transform = 'rotate(180deg)';
    const options = shuffle([
      { node: piece(p, n, hole), right: true },
      { node: piece(p, n, otherIdx), right: false },
      { node: piece(other, n, hole), right: false },
      ...(n === 3 ? [{ node: rotated, right: false }] : []),
    ]);
    return {
      view: [board],
      options,
      ask: () => say('p-stukjeVraag'),
      onRight: async () => {
        board.children[hole].replaceWith(piece(p, n, hole, 'piece placed'));
        await say(keys.pairItem(p));
      },
    };
  });
};

/* ---------- Wat is weg? ---------- */

export const wegLevels = [
  { id: 'drie', n: 3, caption: '3 plaatjes', label: 'What is gone? (3)' },
  { id: 'vier', n: 4, caption: '4 plaatjes', label: 'What is gone? (4)' },
  { id: 'vijf', n: 5, caption: '5 plaatjes', label: 'What is gone? (5)' },
] as const;

export const wegGame: Game = (ctx) => {
  const level = wegLevels.find((l) => l.id === ctx.subId)!;
  const { stage, alive, answer, finish } = ctx;
  const ROUNDS = 6;
  let round = 0;
  let gone: PairItem;
  let shown: PairItem[] = [];
  let phase: 'look' | 'ask' = 'look';
  let locked = false;
  let missed = false;

  async function next() {
    if (round >= ROUNDS) return finish();
    round++;
    locked = false;
    missed = false;
    phase = 'look';
    shown = shuffle(pics()).slice(0, level.n);
    gone = pickRandom(shown);
    const row = el('div', { class: 'weg-row' }, ...shown.map((p) => el('span', { class: 'card weg-card' }, picture(p, p.nl))));
    stage.replaceChildren(rainbowBar(round - 1, ROUNDS), row);
    await say('p-kijkGoed');
    for (const p of shown) {
      if (!alive()) return;
      await say(keys.pairItem(p));
      await wait(250);
    }
    await wait(800);
    if (!alive()) return;
    row.classList.add('curtain');
    await say('p-ogenDicht');
    await wait(900);
    if (!alive()) return;
    const remaining = shown.filter((p) => p !== gone);
    row.replaceChildren(...remaining.map((p) => el('span', { class: 'card weg-card' }, picture(p, p.nl))));
    row.classList.remove('curtain');
    phase = 'ask';
    const options = shuffle([gone, ...shuffle(pics().filter((p) => !shown.includes(p))).slice(0, 2)]);
    stage.append(el('div', { class: 'weg-q' }, '❓'), el('div', { class: 'cards cards-3' }, ...options.map((p) => option(p))));
    await say('p-watIsWeg');
  }

  function option(p: PairItem) {
    const b = el('button', { class: 'card', 'aria-label': p.nl }, picture(p, p.nl));
    b.addEventListener('click', async () => {
      if (locked || phase !== 'ask') return;
      if (p === gone) {
        locked = true;
        if (!missed) answer(true);
        b.classList.add('correct');
        heartPop(b);
        await say(keys.pairItem(p));
        await praise();
        if (alive()) next();
      } else {
        if (!missed) answer(false);
        missed = true;
        flash(b, 'wrong');
        await sayAll(keys.pairItem(p), 'p-opnieuw');
      }
    });
    return b;
  }

  say('p-gameWeg').then(() => {
    if (alive()) void next();
  });
  stage.replaceChildren(el('div', { class: 'big-emoji' }, '🙈'));
  return { replay: () => (phase === 'ask' ? say('p-watIsWeg') : say('p-kijkGoed')) };
};

/* ---------- Welke schaduw? ---------- */

export const schaduwGame: Game = (ctx) => {
  const order = shuffle(pics());
  return quiz(ctx, 8, 'p-gameSchaduw', (round) => {
    const p = order[round % order.length];
    const others = shuffle(order.filter((o) => o.id !== p.id)).slice(0, 2);
    const shadow = (x: PairItem) => {
      const s = picture(x, 'schaduw');
      s.classList.add('shadow');
      return s;
    };
    // Sometimes reversed: show the shadow, pick the picture.
    const reverse = round % 2 === 1;
    const main = el('button', { class: 'card big-card', onclick: () => say(keys.pairItem(p)) }, reverse ? shadow(p) : picture(p, p.nl));
    return {
      view: [main],
      options: shuffle([p, ...others]).map((x) => ({ node: reverse ? picture(x, x.nl) : shadow(x), right: x === p, onWrong: reverse ? keys.pairItem(x) : undefined })),
      ask: () => say('p-schaduwVraag'),
      onRight: async () => {
        main.replaceChildren(picture(p, p.nl));
        await say(keys.pairItem(p));
      },
    };
  });
};

/* ---------- Draaien: what does it look like when rotated? ---------- */

export const draaiLevels = [
  { id: 'kop', turn: 180, caption: 'op zijn kop', label: 'Rotate: half turn' },
  { id: 'kwart', turn: 90, caption: 'kwartslag', label: 'Rotate: quarter turn' },
] as const;

/** Pictures that look clearly different when turned or mirrored. */
const asymmetric = ['hond', 'vogel', 'eekhoorn', 'sleutel', 'vlieger', 'politieauto', 'trekker', 'schoen', 'egel', 'stoomboot', 'paard', 'koe', 'vis', 'muis', 'kip', 'paraplu', 'pinguin', 'slee'];

export const draaiGame: Game = (ctx) => {
  const level = draaiLevels.find((l) => l.id === ctx.subId)!;
  const order = shuffle(pics().filter((p) => asymmetric.includes(p.img!.replace(/^pics\/|\.webp$/g, ''))));
  const turned = (p: PairItem, deg: number, mirror = false) => {
    const s = picture(p, p.nl);
    s.style.transform = `${mirror ? 'scaleX(-1) ' : ''}rotate(${deg}deg)`;
    return s;
  };
  return quiz(ctx, 8, 'p-gameDraaien', (round) => {
    const p = order[round % order.length];
    const turn = level.turn;
    const main = el('div', { class: 'card big-card turn-src' }, turned(p, 0), el('span', { class: 'turn-arrow' }, turn === 180 ? '🔄' : '↻'));
    const wrong = turn === 180 ? [{ deg: 0, mirror: true }, { deg: 90, mirror: false }] : [{ deg: -90, mirror: false }, { deg: 180, mirror: false }, { deg: 90, mirror: true }];
    return {
      view: [main],
      options: shuffle([{ node: turned(p, turn), right: true }, ...wrong.map((w) => ({ node: turned(p, w.deg, w.mirror), right: false }))]),
      ask: () => say(turn === 180 ? 'p-draaiHalf' : 'p-draaiKwart'),
      onRight: async () => {
        const img = main.querySelector('.pic') as HTMLElement;
        img.style.transition = 'transform 1s';
        img.style.transform = `rotate(${turn}deg)`;
        await wait(1000);
      },
    };
  });
};
