import { say } from '../audio.ts';
import { el, shuffle, heartPop, rainbowBar, wait } from '../ui.ts';
import type { Game } from './types.ts';

export const doolhofLevels = [
  { id: 'klein', size: 4, caption: 'klein', label: 'Maze 4 × 4' },
  { id: 'middel', size: 6, caption: 'middel', label: 'Maze 6 × 6' },
  { id: 'groot', size: 8, caption: 'groot', label: 'Maze 8 × 8' },
] as const;

const MAZES = 3;

/** Walls per cell: [top, right, bottom, left]. Generated with a randomised depth-first search (always solvable). */
function makeMaze(n: number): boolean[][] {
  const walls = Array.from({ length: n * n }, () => [true, true, true, true]);
  const seen = new Set<number>([0]);
  const stack = [0];
  const dirs = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
  while (stack.length) {
    const c = stack[stack.length - 1];
    const x = c % n;
    const y = Math.floor(c / n);
    const options = shuffle(dirs).filter(([dx, dy]) => {
      const nx = x + dx;
      const ny = y + dy;
      return nx >= 0 && ny >= 0 && nx < n && ny < n && !seen.has(ny * n + nx);
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [dx, dy, w, back] = options[0];
    const nc = (y + dy) * n + x + dx;
    walls[c][w] = false;
    walls[nc][back] = false;
    seen.add(nc);
    stack.push(nc);
  }
  return walls;
}

/** Drag (or tap step by step) the unicorn from the top-left to the star in the bottom-right. */
export const doolhofGame: Game = ({ stage, subId, alive, answer, finish }) => {
  const n = doolhofLevels.find((l) => l.id === subId)!.size;
  let done = 0;

  function build() {
    const walls = makeMaze(n);
    let pos = 0;
    let busy = false;
    const goal = n * n - 1;
    const board = el('div', { class: 'maze' });
    board.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    const cells = walls.map((w, i) => {
      const c = el('div', { class: 'maze-cell' });
      c.dataset.i = String(i);
      c.style.borderTopWidth = w[0] ? '' : '0';
      c.style.borderRightWidth = w[1] ? '' : '0';
      c.style.borderBottomWidth = w[2] ? '' : '0';
      c.style.borderLeftWidth = w[3] ? '' : '0';
      if (i === goal) c.append(el('span', { class: 'maze-goal' }, '⭐'));
      board.append(c);
      return c;
    });
    const uni = el('span', { class: 'maze-uni' }, '🦄');
    cells[0].append(uni);
    cells[0].classList.add('trail');

    const canMove = (a: number, b: number) => {
      const ax = a % n, ay = Math.floor(a / n), bx = b % n, by = Math.floor(b / n);
      if (bx === ax && by === ay - 1) return !walls[a][0];
      if (bx === ax + 1 && by === ay) return !walls[a][1];
      if (bx === ax && by === ay + 1) return !walls[a][2];
      if (bx === ax - 1 && by === ay) return !walls[a][3];
      return false;
    };

    async function moveTo(i: number) {
      if (busy || i === pos || !canMove(pos, i)) return;
      pos = i;
      cells[i].append(uni);
      cells[i].classList.add('trail');
      if (pos === goal) {
        busy = true;
        answer(true);
        heartPop(cells[i]);
        done++;
        await say(done >= MAZES ? 'p-klaar' : 'p-goed2');
        await wait(400);
        if (!alive()) return;
        if (done >= MAZES) finish();
        else build();
      }
    }

    const cellAt = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('.maze-cell');
    let dragging = false;
    board.addEventListener('pointerdown', (e) => {
      dragging = true;
      board.setPointerCapture(e.pointerId);
      const c = cellAt(e);
      if (c) void moveTo(Number(c.dataset.i));
    });
    board.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const c = cellAt(e);
      if (c) void moveTo(Number(c.dataset.i));
    });
    board.addEventListener('pointerup', () => (dragging = false));
    board.addEventListener('pointercancel', () => (dragging = false));

    stage.replaceChildren(rainbowBar(done, MAZES), board);
  }

  build();
  say('p-doolhofIntro');
  return { replay: () => say('p-doolhofIntro') };
};
