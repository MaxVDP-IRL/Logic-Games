import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generate,
  grade,
  invariants,
  countSolutions,
  solve,
  isFullSudoku,
  findHint,
  givenCount,
  candidates,
} from "../js/puzzles/sudoku.js";

const RULE_ET = "Igas reas, veerus ja ruudus on numbrid 1, 2, 3 ja 4 üks kord.";
const RULE_EN = "Every row, column and box has 1, 2, 3 and 4 once.";
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

function boxHas(grid, r, c, digit) {
  const br = r - (r % 2);
  const bc = c - (c % 2);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) if (grid[br + i][bc + j] === digit) return true;
  }
  return false;
}

test("classic 4x4 sudoku stays valid and unique across seeds", () => {
  for (let level = 1; level <= 5; level++) {
    const seen = new Set();
    for (const seed of SEEDS) {
      const puzzle = generate(level, seed * 17 + level);
      const again = generate(level, seed * 17 + level);
      assert.deepEqual(again.clues, puzzle.clues, `stable L${level} seed ${seed}`);
      assert.deepEqual(again.solution, puzzle.solution);
      assert.equal(puzzle.size, 4);
      assert.equal(puzzle.view, "sudoku");
      assert.equal(puzzle.prompt.et, RULE_ET);
      assert.equal(puzzle.prompt.en, RULE_EN);
      assert.equal(isFullSudoku(puzzle.solution), true);
      assert.equal(countSolutions(puzzle.clues, 2), 1, `unique L${level} seed ${seed}`);
      assert.equal(grade(puzzle, puzzle.solution), true);
      assert.equal(grade(puzzle, puzzle.alt), false);
      assert.equal(grade(puzzle, puzzle.clues), false);
      const givens = givenCount(puzzle.clues);
      if (level === 1) assert.ok(givens === 10 || givens === 11, `L1 givens ${givens}`);
      if (level === 2) assert.ok(givens === 8 || givens === 9, `L2 givens ${givens}`);
      if (level === 3) assert.equal(givens, 7);
      if (level === 4) assert.equal(givens, 6);
      if (level === 5) assert.ok(givens === 5 || givens === 6, `L5 givens ${givens}`);
      if (level === 1) {
        for (const row of puzzle.clues) {
          const blanks = row.filter((value) => value == null).length;
          assert.ok(blanks >= 1 && blanks <= 2);
        }
      }
      const hint = findHint(puzzle.clues);
      assert.ok(hint, `hint L${level}`);
      assert.equal(puzzle.clues[hint.r][hint.c], null);
      assert.equal(hint.n, puzzle.solution[hint.r][hint.c]);
      assert.match(hint.et, /reas|veerus|ruudus/i);
      assert.match(hint.en, /row|column|box/i);
      if (hint.kind === "naked") {
        assert.deepEqual(candidates(puzzle.clues, hint.r, hint.c), [hint.n]);
        for (const digit of hint.why.row) assert.equal(puzzle.clues[hint.r].includes(digit), true);
        for (const digit of hint.why.col) assert.equal(puzzle.clues.some((row) => row[hint.c] === digit), true);
        for (const digit of hint.why.box) assert.equal(boxHas(puzzle.clues, hint.r, hint.c, digit), true);
      }
      if (level === 1) assert.match(hint.et, /Reas on juba/);
      assert.deepEqual(invariants(puzzle), [], `L${level} seed ${seed}: ${invariants(puzzle).join("; ")}`);
      seen.add(JSON.stringify(puzzle.clues));
    }
    assert.ok(seen.size >= 8, `L${level} only ${seen.size} distinct puzzles`);
  }
});

test("a printed 4x4 sheet has one solution", () => {
  const clues = [
    [null, 2, null, 4],
    [3, null, 2, null],
    [4, null, 1, null],
    [null, 1, null, 3],
  ];
  assert.equal(givenCount(clues), 8);
  assert.equal(countSolutions(clues, 2), 1);
  const solved = solve(clues);
  assert.equal(isFullSudoku(solved), true);
  assert.equal(solved[0][1], 2);
  assert.equal(solved[1][0], 3);
  assert.equal(solved[3][3], 3);
  const hint = findHint(clues);
  assert.equal(hint.kind, "naked");
  assert.equal(hint.n, solved[hint.r][hint.c]);
  assert.match(hint.et, new RegExp(`Siia sobib ainult ${hint.n}`));
  assert.match(hint.en, new RegExp(`Only ${hint.n} fits here`));
});
