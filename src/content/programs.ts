/** "Volg de pijlen": arrow programs that lead an animal over a square board to a treat in the bottom row. */
export type Dir = 'up' | 'down' | 'left' | 'right';
/** [row, column], both from 0. */
export type Cell = [number, number];

export const dirs: Record<Dir, { nl: string; move: Cell; turn: number; colour: string }> = {
  up: { nl: 'omhoog', move: [-1, 0], turn: 0, colour: '#9775fa' },
  right: { nl: 'naar rechts', move: [0, 1], turn: 90, colour: '#3d9bf0' },
  down: { nl: 'omlaag', move: [1, 0], turn: 180, colour: '#37b24d' },
  left: { nl: 'naar links', move: [0, -1], turn: 270, colour: '#ff922b' },
};

export interface ProgramLevel {
  id: string;
  /** Board is n × n. */
  n: number;
  min: number;
  max: number;
  /** Harder levels also use the up arrow (at least once). */
  up: boolean;
  animal: { id: string; nl: string; img: string };
  /** Two board colours (checkerboard). */
  ground: [string, string];
  caption: string;
  label: string;
}

const level = (n: number, min: number, max: number, up: boolean, animal: ProgramLevel['animal'], ground: [string, string]): ProgramLevel => ({
  id: `${n}x${n}`, n, min, max, up, animal, ground, caption: `${n} × ${n}`, label: `${n} × ${n}, ${min}–${max} arrows`,
});

export const programLevels: ProgramLevel[] = [
  level(3, 3, 4, false, { id: 'rups', nl: 'de rups', img: 'seq/vlinder-1.webp' }, ['#d8f5a2', '#c0eb75']),
  level(4, 5, 6, false, { id: 'muis', nl: 'de muis', img: 'pics/muis.webp' }, ['#fff3bf', '#ffe58f']),
  level(5, 6, 8, false, { id: 'eekhoorn', nl: 'de eekhoorn', img: 'pics/eekhoorn.webp' }, ['#ffe8cc', '#ffd8a8']),
  level(6, 9, 11, true, { id: 'egel', nl: 'de egel', img: 'pics/egel.webp' }, ['#c3fae8', '#96f2d7']),
  level(7, 12, 15, true, { id: 'bij', nl: 'de bij', img: 'pics/bij.webp' }, ['#d0ebff', '#b5dcff']),
];

export interface Program {
  steps: Dir[];
  /** Visited cells: the start, then one per step. */
  path: Cell[];
}

const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/**
 * Random walk from the top row that never visits a cell twice and only enters the bottom row (the treats) with its last step.
 * Dead ends and walks that don't fit are thrown away and retried.
 */
export function makeProgram({ n, min, max, up }: ProgramLevel): Program {
  const length = randInt(min, max);
  for (;;) {
    const path: Cell[] = [[0, randInt(0, n - 1)]];
    const steps: Dir[] = [];
    while (steps.length < length - 1) {
      const [r, c] = path[path.length - 1];
      const options = (Object.keys(dirs) as Dir[]).filter((d) => {
        const [y, x] = [r + dirs[d].move[0], c + dirs[d].move[1]];
        return (up || d !== 'up') && y >= 0 && y < n - 1 && x >= 0 && x < n && !path.some(([pr, pc]) => pr === y && pc === x);
      });
      if (!options.length) break;
      const d = options[randInt(0, options.length - 1)];
      steps.push(d);
      path.push([r + dirs[d].move[0], c + dirs[d].move[1]]);
    }
    const [r, c] = path[path.length - 1];
    if (steps.length !== length - 1 || r !== n - 2 || (up && !steps.includes('up'))) continue;
    return { steps: [...steps, 'down'], path: [...path, [n - 1, c]] };
  }
}
