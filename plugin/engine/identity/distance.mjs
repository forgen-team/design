// 구별성 거리: 5역할 팔레트의 CIEDE2000(kL=2) 헝가리안 최소 매칭 평균 + 범주형 가중 거리.
// 화면 거리(DreamSim)는 모델이 필요해 아직 없다 — v2-log P2 "확인 못 한 것".
import { deltaE } from "./color.mjs";
import { generate } from "./generate.mjs";
import { TYPE_PAIRS } from "./schema.mjs";

export const ROLES = ["bg", "text", "muted", "border", "accent"];
export const WEIGHTS = { font: 4, radius: 4, surface: 3 };

/** 생성 결과 → 비교용 팔레트(라이트) */
export function paletteOf(generated) {
  const l = generated.light;
  const id = generated.identity;
  const radius = parseInt(generated.static["radius-lg"], 10);
  return {
    bg: l["color-bg"], text: l["color-text"], muted: l["color-text-muted"], border: l["color-border"],
    accent: l["color-accent"],
    font: TYPE_PAIRS[id.type.pair].face ?? "own", radius, surface: id.surface === "fill" ? "fill" : "line",
  };
}

function permutations(n) {
  if (n === 1) return [[0]];
  return permutations(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]));
}
const PERMS = permutations(ROLES.length);

/** 색 거리: 역할 이름을 무시한 최소 매칭(팔레트가 같은 색을 다른 역할에 써도 같다고 본다) */
export function colorDistance(a, b) {
  const ca = ROLES.map((r) => a[r]);
  const cb = ROLES.map((r) => b[r]);
  const m = ca.map((x) => cb.map((y) => deltaE(x, y, { kL: 2 })));
  let best = Infinity;
  for (const p of PERMS) {
    let s = 0;
    for (let i = 0; i < p.length; i++) s += m[i][p[i]];
    if (s < best) best = s;
  }
  return best / ROLES.length;
}

/** 범주 거리: 글꼴 군·모서리 등급·면 구분이 다르면 가중치만큼 */
export function categoricalDistance(a, b) {
  const radiusClass = (r) => (r === 0 ? 0 : r <= 4 ? 1 : r <= 12 ? 2 : 3);
  return (a.font !== b.font ? WEIGHTS.font : 0) + (radiusClass(a.radius) !== radiusClass(b.radius) ? WEIGHTS.radius : 0) + (a.surface !== b.surface ? WEIGHTS.surface : 0);
}

export function distance(a, b) {
  const color = colorDistance(a, b);
  const cat = categoricalDistance(a, b);
  return { color: Math.round(color * 100) / 100, categorical: cat, total: Math.round((color + cat) * 100) / 100 };
}

export const distanceOf = (inputA, inputB) => distance(paletteOf(generate(inputA)), paletteOf(generate(inputB)));
