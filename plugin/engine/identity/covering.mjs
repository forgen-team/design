// 조합 검증 샘플: 범주형 손잡이 전체 2-way 커버링 배열. 결정적 탐욕 알고리즘(AETG 류 단순판).
// accent.hue 는 연속값이라 대표 색상각 6개로 나눠 범주로 다룬다.
import { ENUMS, TYPE_PAIRS } from "./schema.mjs";

export const FACTORS = {
  hue: [25, 41, 100, 160, 230, 300],
  chroma: ENUMS["accent.chroma"],
  contrast: ENUMS.contrast,
  density: ENUMS.density,
  pair: Object.keys(TYPE_PAIRS),
  hierarchy: ENUMS["type.hierarchy"],
  shape: ENUMS.shape,
  surface: ENUMS.surface,
  depth: ENUMS.depth,
  scope: ENUMS["accent.scope"],
  tint: ENUMS["neutral.tint"],
};

const names = Object.keys(FACTORS);

function uncoveredPairs() {
  const set = new Set();
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++)
      for (const a of FACTORS[names[i]]) for (const b of FACTORS[names[j]]) set.add(`${i}=${a}|${j}=${b}`);
  return set;
}

function pairsOf(row) {
  const out = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) out.push(`${i}=${row[i]}|${j}=${row[j]}`);
  return out;
}

/** 각 행을 인자 순서대로 채우며, 아직 덮지 못한 쌍을 가장 많이 덮는 값을 고른다(동률이면 앞의 값) */
function bestRow(left, fixed = {}) {
  const row = [];
  for (let i = 0; i < names.length; i++) {
    if (i in fixed) { row.push(fixed[i]); continue; }
    let best = FACTORS[names[i]][0];
    let bestScore = -1;
    for (const v of FACTORS[names[i]]) {
      let score = 0;
      for (let j = 0; j < i; j++) if (left.has(`${j}=${row[j]}|${i}=${v}`)) score++;
      if (i === 0) score = [...left].filter((p) => p.startsWith(`0=${v}|`)).length;
      if (score > bestScore) { best = v; bestScore = score; }
    }
    row.push(best);
  }
  return row;
}

export function coveringArray() {
  const left = uncoveredPairs();
  const rows = [];
  while (left.size) {
    let row = bestRow(left);
    let covered = pairsOf(row).filter((p) => left.has(p));
    if (!covered.length) {
      // 탐욕 선택이 뒤쪽 인자끼리의 쌍을 못 덮으면, 남은 쌍 하나를 고정하고 나머지를 채운다
      const [a, b] = [...left][0].split("|").map((x) => x.split("="));
      const value = ([i, v]) => FACTORS[names[i]].find((x) => String(x) === v);
      row = bestRow(left, { [a[0]]: value(a), [b[0]]: value(b) });
      covered = pairsOf(row).filter((p) => left.has(p));
    }
    if (!covered.length) throw new Error("커버링 배열 생성이 진행하지 못함");
    covered.forEach((p) => left.delete(p));
    rows.push(row);
  }
  return rows.map((r) => Object.fromEntries(names.map((n, i) => [n, r[i]])));
}

export function toIdentity(row, i) {
  return {
    label: `cover-${String(i + 1).padStart(2, "0")}`,
    accent: { hue: row.hue, chroma: row.chroma, scope: row.scope },
    contrast: row.contrast, density: row.density,
    type: { pair: row.pair, hierarchy: row.hierarchy },
    shape: row.shape, surface: row.surface, depth: row.depth,
    neutral: { tint: row.tint },
  };
}

/** 모든 2-way 쌍이 덮였는지 검사 */
export function verifyCoverage(rows) {
  const left = uncoveredPairs();
  for (const r of rows) pairsOf(names.map((n) => r[n])).forEach((p) => left.delete(p));
  return left.size;
}
