// 제품마다 다른 출발점. AI 에게 맡기면 어느 제품이든 비슷한 모양(각진 모서리 + 줄 + 큰 간판 글씨)으로 쏠려서,
// 제품 이름으로 섞은 모양·바탕·글꼴을 안마다 나눠 준다. 색은 주지 않는다. 색은 제품의 세계에서 가져온다
import { createHash } from "node:crypto";
import { PAIR_INFO } from "./fonts.mjs";
import { patchIdentity } from "./system.mjs";
import { houseLook } from "./look.mjs";

const KIND = {
  tool: { hierarchy: ["weight", "size"], density: ["compact", "default"], skip: ["jua", "do-hyeon"] },
  app: { hierarchy: ["size", "weight", "display"], density: ["default", "comfortable"], skip: [] },
  site: { hierarchy: ["display", "statement", "size"], density: ["comfortable", "default"], skip: [] },
};
const COUNT = 4;

/** 글자열로 정해지는 섞기: 같은 제품이면 언제나 같은 차례 */
function shuffle(list, seed) {
  const rank = (x) => createHash("sha256").update(`${seed}|${x}`).digest("hex");
  return [...list].sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
}

export function starts(name, { kind = "app", ko = true } = {}) {
  if (!name?.trim()) throw new Error("제품 이름을 적어 주세요");
  const k = KIND[kind];
  if (!k) throw new Error("kind 는 tool·app·site 중 하나");
  for (let round = 0; ; round++) {
    const deal = (axis, list) => { const s = shuffle(list, `${name}|${kind}|${round}|${axis}`); return (i) => s[i % s.length]; };
    const shape = deal("shape", ["square", "subtle", "rounded", "soft"]);
    const surface = deal("surface", ["line", "mixed", "fill", "rule"]);
    const tint = deal("tint", ["none", "faint", "tinted", "paper"]);
    const depth = deal("depth", ["flat", "subtle", "raised"]);
    const hierarchy = deal("hierarchy", k.hierarchy);
    const density = deal("density", k.density);
    const fonts = shuffle(Object.keys(PAIR_INFO).filter((p) => (!ko || PAIR_INFO[p].ko) && !k.skip.includes(p)), `${name}|${round}|font`);
    const per = Math.floor(fonts.length / COUNT);
    const out = Array.from({ length: COUNT }, (_, i) => {
      const pairs = fonts.slice(i * per, (i + 1) * per);
      const { identity: d } = patchIdentity({}, { shape: shape(i), surface: surface(i), depth: depth(i), density: density(i), neutral: { tint: tint(i) }, type: { pair: pairs[0], hierarchy: hierarchy(i) }, accent: { hue: 200, chroma: "balanced", scope: "standard" } });
      return { d, pairs };
    });
    if (round < 20 && out.some(({ d }) => houseLook(d))) continue;
    return out.map(({ d, pairs }) => ({ identity: { shape: d.shape, surface: d.surface, depth: d.depth, density: d.density, neutral: { tint: d.neutral.tint }, type: { pair: pairs[0], hierarchy: d.type.hierarchy } }, fonts: Object.fromEntries(pairs.map((p) => [p, PAIR_INFO[p].mood])) }));
  }
}
