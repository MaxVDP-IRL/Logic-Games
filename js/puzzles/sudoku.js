import { makeRng, mixSeed } from "../rng.js";
import { basePuzzle, same } from "./util.js";

export const meta = {
  id: "sudoku",
  tier: 2,
  name: { et: "Sudoku", en: "Sudoku" },
  blurb: { et: "Numbrid 1–4 igas reas, veerus ja ruudus.", en: "Numbers 1–4 in every row, column and box." },
};

const DIGITS = [1, 2, 3, 4];
const RULE = {
  et: "Igas reas, veerus ja ruudus on numbrid 1, 2, 3 ja 4 üks kord.",
  en: "Every row, column and box has 1, 2, 3 and 4 once.",
};

const PLANS = {
  1: { min: 10, max: 11, level1: true },
  2: { min: 8, max: 9 },
  3: { min: 7, max: 7 },
  4: { min: 6, max: 6 },
  5: { min: 5, max: 6 },
};

function clone(grid) {
  return grid.map((row) => row.slice());
}

function coords() {
  const cells = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) cells.push([r, c]);
  return cells;
}

export function givenCount(grid) {
  return grid.flat().filter((value) => value != null).length;
}

function boxOrigin(r, c) {
  return [r - (r % 2), c - (c % 2)];
}

export function candidates(grid, r, c) {
  const used = new Set();
  for (let i = 0; i < 4; i++) {
    if (grid[r][i] != null) used.add(grid[r][i]);
    if (grid[i][c] != null) used.add(grid[i][c]);
  }
  const [br, bc] = boxOrigin(r, c);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const value = grid[br + i][bc + j];
      if (value != null) used.add(value);
    }
  }
  return DIGITS.filter((value) => !used.has(value));
}

function canPlace(grid, r, c, value) {
  return candidates(grid, r, c).includes(value);
}

export function isFullSudoku(grid) {
  if (!Array.isArray(grid) || grid.length !== 4) return false;
  const complete = (values) => {
    const set = new Set(values);
    return values.length === 4 && set.size === 4 && DIGITS.every((digit) => set.has(digit));
  };
  for (let i = 0; i < 4; i++) {
    if (!complete(grid[i])) return false;
    if (!complete(grid.map((row) => row[i]))) return false;
  }
  for (let br = 0; br < 4; br += 2) {
    for (let bc = 0; bc < 4; bc += 2) {
      const values = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) values.push(grid[br + i][bc + j]);
      if (!complete(values)) return false;
    }
  }
  return true;
}

function search(grid, limit, collect) {
  const g = clone(grid);
  let found = 0;
  let sample = null;
  function walk() {
    if (found >= limit) return;
    let best = null;
    let bestCand = null;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (g[r][c] != null) continue;
        const cand = candidates(g, r, c);
        if (best == null || cand.length < bestCand.length) {
          best = [r, c];
          bestCand = cand;
        }
      }
    }
    if (!best) {
      found += 1;
      if (!sample) sample = clone(g);
      return;
    }
    if (bestCand.length === 0) return;
    const [r, c] = best;
    for (const value of bestCand) {
      g[r][c] = value;
      walk();
      g[r][c] = null;
      if (found >= limit) return;
    }
  }
  walk();
  return collect ? { found, sample } : found;
}

/** Count solutions, stopping once `limit` are found. */
export function countSolutions(grid, limit = 2) {
  return search(grid, limit, false);
}

export function solve(grid) {
  return search(grid, 1, true).sample;
}

function joinList(nums, lang) {
  const words = nums.map(String);
  if (words.length <= 1) return words[0] || "";
  const and = lang === "en" ? "and" : "ja";
  if (words.length === 2) return `${words[0]} ${and} ${words[1]}`;
  return `${words.slice(0, -1).join(", ")} ${and} ${words[words.length - 1]}`;
}

function nakedHint(grid, r, c) {
  const cand = candidates(grid, r, c);
  if (cand.length !== 1) return null;
  const n = cand[0];
  const why = { row: [], col: [], box: [] };
  const [br, bc] = boxOrigin(r, c);
  const inBox = (digit) => {
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) if (grid[br + i][bc + j] === digit) return true;
    }
    return false;
  };
  for (const digit of DIGITS) {
    if (digit === n) continue;
    if (grid[r].includes(digit)) why.row.push(digit);
    else if (grid.some((row) => row[c] === digit)) why.col.push(digit);
    else if (inBox(digit)) why.box.push(digit);
  }
  const et = [`Siia sobib ainult ${n}.`];
  const en = [`Only ${n} fits here.`];
  if (why.row.length) {
    et.push(`Reas on juba ${joinList(why.row, "et")}.`);
    en.push(`The row already has ${joinList(why.row, "en")}.`);
  }
  if (why.col.length) {
    et.push(`Veerus on juba ${joinList(why.col, "et")}.`);
    en.push(`The column already has ${joinList(why.col, "en")}.`);
  }
  if (why.box.length) {
    et.push(`Ruudus on juba ${joinList(why.box, "et")}.`);
    en.push(`The box already has ${joinList(why.box, "en")}.`);
  }
  const units = (why.row.length > 0 ? 1 : 0) + (why.col.length > 0 ? 1 : 0) + (why.box.length > 0 ? 1 : 0);
  const rowOnly = why.row.length > 0 && why.col.length === 0 && why.box.length === 0;
  return {
    r,
    c,
    n,
    kind: "naked",
    why,
    rank: (rowOnly ? 0 : 10) + units,
    et: et.join(" "),
    en: en.join(" "),
  };
}

function hiddenHint(grid) {
  const units = [];
  for (let i = 0; i < 4; i++) {
    units.push({ kind: "row", cells: [0, 1, 2, 3].map((c) => [i, c]) });
    units.push({ kind: "col", cells: [0, 1, 2, 3].map((r) => [r, i]) });
  }
  for (let br = 0; br < 4; br += 2) {
    for (let bc = 0; bc < 4; bc += 2) {
      const cells = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) cells.push([br + i, bc + j]);
      units.push({ kind: "box", cells });
    }
  }
  for (const unit of units) {
    for (const digit of DIGITS) {
      if (unit.cells.some(([r, c]) => grid[r][c] === digit)) continue;
      const places = unit.cells.filter(([r, c]) => grid[r][c] == null && candidates(grid, r, c).includes(digit));
      if (places.length !== 1) continue;
      const [r, c] = places[0];
      const copy = {
        row: {
          et: `Selles reas saab ${digit} olla ainult siin.`,
          en: `In this row, ${digit} can only go here.`,
        },
        col: {
          et: `Selles veerus saab ${digit} olla ainult siin.`,
          en: `In this column, ${digit} can only go here.`,
        },
        box: {
          et: `Selles ruudus saab ${digit} olla ainult siin.`,
          en: `In this box, ${digit} can only go here.`,
        },
      }[unit.kind];
      return { r, c, n: digit, kind: "hidden", why: null, unit: unit.kind, et: copy.et, en: copy.en };
    }
  }
  return null;
}

/** A cell with only one possible digit, or a digit with only one home in a row, column or box. */
export function findHint(grid) {
  const naked = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] != null) continue;
      const hint = nakedHint(grid, r, c);
      if (hint) naked.push(hint);
    }
  }
  naked.sort((a, b) => a.rank - b.rank || b.why.row.length - a.why.row.length || a.r - b.r || a.c - b.c);
  return naked[0] || hiddenHint(grid);
}

function fillSolution(rng) {
  const grid = [null, null, null, null].map(() => [null, null, null, null]);
  function walk(pos) {
    if (pos === 16) return true;
    const r = Math.floor(pos / 4);
    const c = pos % 4;
    for (const value of rng.shuffle(DIGITS)) {
      if (!canPlace(grid, r, c, value)) continue;
      grid[r][c] = value;
      if (walk(pos + 1)) return true;
      grid[r][c] = null;
    }
    return false;
  }
  if (!walk(0)) throw new Error("4x4 fill failed");
  return grid;
}

function level1Mask(rng) {
  const total = rng.int(5, 6);
  const counts = [1, 1, 1, 1];
  const heavy = rng.shuffle([0, 1, 2, 3]);
  counts[heavy[0]] = 2;
  if (total === 6) counts[heavy[1]] = 2;
  for (let attempt = 0; attempt < 24; attempt++) {
    const used = [0, 0, 0, 0];
    const mask = [0, 1, 2, 3].map(() => [false, false, false, false]);
    let ok = true;
    for (let r = 0; r < 4; r++) {
      const open = rng.shuffle([0, 1, 2, 3]).filter((c) => used[c] < 2);
      if (open.length < counts[r]) {
        ok = false;
        break;
      }
      for (let k = 0; k < counts[r]; k++) {
        mask[r][open[k]] = true;
        used[open[k]] += 1;
      }
    }
    if (ok && counts.every((count, r) => mask[r].filter(Boolean).length === count)) return mask;
  }
  return null;
}

function applyMask(solution, mask) {
  return solution.map((row, r) => row.map((value, c) => (mask[r][c] ? null : value)));
}

function carveLevel1(solution, rng) {
  for (let i = 0; i < 40; i++) {
    const mask = level1Mask(rng);
    if (!mask) continue;
    const clues = applyMask(solution, mask);
    if (countSolutions(clues, 2) !== 1) continue;
    if (!findHint(clues)) continue;
    return clues;
  }
  return null;
}

function carve(solution, rng, plan) {
  let best = null;
  const rounds = plan.min <= 6 ? 8 : 3;
  for (let round = 0; round < rounds; round++) {
    const clues = clone(solution);
    for (const [r, c] of rng.shuffle(coords())) {
      if (givenCount(clues) <= plan.min) break;
      const keep = clues[r][c];
      clues[r][c] = null;
      if (countSolutions(clues, 2) !== 1) clues[r][c] = keep;
    }
    const n = givenCount(clues);
    if (n < plan.min || n > plan.max) continue;
    if (!findHint(clues)) continue;
    if (!best || n < givenCount(best)) best = clues;
    if (n === plan.min) break;
  }
  return best;
}

function makeAlt(solution, clues) {
  const alt = clone(solution);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (clues[r][c] == null) {
        alt[r][c] = alt[r][c] === 4 ? 1 : alt[r][c] + 1;
        return alt;
      }
    }
  }
  alt[0][0] = alt[0][0] === 4 ? 1 : alt[0][0] + 1;
  return alt;
}

export function generate(level, seed) {
  const plan = PLANS[level] || PLANS[1];
  const rng = makeRng(mixSeed(seed, `sudoku-${level}`));
  for (let attempt = 0; attempt < 60; attempt++) {
    const solution = fillSolution(rng);
    const clues = plan.level1 ? carveLevel1(solution, rng) : carve(solution, rng, plan);
    if (!clues) continue;
    return finish(level, seed, clues, solution);
  }
  throw new Error(`sudoku generation failed ${seed}`);
}

function finish(level, seed, clues, solution) {
  return basePuzzle(meta, level, seed, {
    view: "sudoku",
    prompt: RULE,
    hint: {
      et: "Otsi lahter, kuhu sobib ainult üks number.",
      en: "Find a cell where only one number fits.",
    },
    nudge: {
      et: "Vaata, mis arv reas, veerus või ruudus puudu on.",
      en: "See which number is missing from the row, the column or the box.",
    },
    praise: { et: "Iga number on omal kohal.", en: "Every number is in its place." },
    explain: {
      et: "Kui reas, veerus või ruudus on kolm arvu juba ees, jääb järele ainult üks.",
      en: "When a row, column or box already shows three numbers, only one is left.",
    },
    size: 4,
    regions: true,
    symbols: DIGITS.map((n) => ({ id: n, text: String(n) })),
    clues,
    solution,
    alt: makeAlt(solution, clues),
  });
}

export function grade(puzzle, answer) {
  return Array.isArray(answer) && answer.length === 4 && same(answer, puzzle.solution);
}

function cluesAgree(puzzle) {
  for (let r = 0; r < 4; r++) {
    if (puzzle.clues[r].length !== 4) return false;
    for (let c = 0; c < 4; c++) {
      const value = puzzle.clues[r][c];
      if (value == null) continue;
      if (value !== puzzle.solution[r][c]) return false;
    }
  }
  return true;
}

export function invariants(puzzle) {
  const errs = [];
  const plan = PLANS[puzzle.level];
  if (puzzle.size !== 4 || !plan) errs.push("size");
  if (!grade(puzzle, puzzle.solution) || grade(puzzle, puzzle.alt)) errs.push("grade");
  if (!isFullSudoku(puzzle.solution)) errs.push("solution");
  if (!cluesAgree(puzzle)) errs.push("clues");
  if (countSolutions(puzzle.clues, 2) !== 1) errs.push("unique");
  const givens = givenCount(puzzle.clues);
  if (!plan || givens < plan.min || givens > plan.max) errs.push(`givens ${givens}`);
  if (puzzle.level === 1) {
    for (const row of puzzle.clues) {
      const blanks = row.filter((value) => value == null).length;
      if (blanks < 1 || blanks > 2) errs.push("l1 row");
    }
  }
  const hint = findHint(puzzle.clues);
  if (!hint || !hint.et || !hint.en) errs.push("hint");
  else if (hint.kind === "naked") {
    const covered = [...hint.why.row, ...hint.why.col, ...hint.why.box];
    if (covered.length !== 3 || new Set(covered).size !== 3) errs.push("hint why");
  }
  if (puzzle.level === 1 && hint && !hint.et.includes("Reas on juba")) errs.push("l1 hint");
  if (puzzle.prompt.et !== RULE.et || puzzle.prompt.en !== RULE.en) errs.push("copy");
  return errs;
}
