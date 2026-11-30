// Rubik's Cube solver for make.fun's rubiks-cube-solver-01.
// Own implementation of Kociemba's two-phase algorithm (see solver.mjs),
// run on three whole-cube orientations (see rotate.mjs) with a fixed node
// budget per orientation. The search is budgeted by node count only, never
// by the clock, so two executions write byte-identical outputs.
// Reads /input/<id>/cube.txt, writes /output/<id>/solution.txt.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solveCube } from './solver.mjs';
import { rotateFacelets, mapMovesBack } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// Node budget per orientation per cube (9M x 3 axes = 27M nodes a cube).
const PER_AXIS = 9000000;

initTables();
for (const id of readdirSync(I).sort()) {
  const s = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(s);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  for (let a = 0; a < 3; a++) {
    const rotated = Cube.fromFacelets(rotateFacelets(s, a));
    const { moves } = solveCube(rotated, PER_AXIS, 'A');
    if (!moves) continue;
    const back = mapMovesBack(moves, a);
    if (!best || back.length < best.length) best = back;
  }
  if (!best) throw new Error(`no solution found for ${id}`);
  // Safety net: never leave a cube unanswered; a verified solution is
  // expected, and this only triggers if something went wrong above.
  const check = Cube.fromFacelets(s);
  for (const m of best) check.turn(m);
  if (!check.isSolved()) {
    const { moves } = solveCube(cube, 50000000, 'A');
    if (moves) best = moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
