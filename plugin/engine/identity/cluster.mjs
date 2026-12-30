// 군집 판정 3단계: ① 하드 규칙 → ② 제네릭 앵커까지 거리 → ③ 색·글꼴·모서리 3축 동시 근접.
// 사용자 정체성은 경고만 하고 막지 않는다. 기본 프리셋은 경고 0 이어야 한다(프리셋 추가 게이트).
import { ANCHORS, GENERIC_FONTS } from "./anchors.mjs";
import { deltaE, hexToOklch } from "./color.mjs";
import { distance, paletteOf, colorDistance } from "./distance.mjs";
import { generate } from "./generate.mjs";
import { TYPE_PAIRS } from "./schema.mjs";

/** 보정 결과(decisions/0003). 바꾸려면 새 결정 기록. total = 색+범주, color = 색만 */
export const THRESHOLD = 3.9;
export const COLOR_THRESHOLD = 2.3;
/** Tailwind indigo·violet·purple 500/600 의 OKLCH 색상각 범위(약 265~305°) */
const VIOLET_BAND = [262, 308];
/** Anthropic frontend-design 스킬이 흔한 AI 기본값으로 지목한 테라코타 */
const TERRACOTTA = "#D97757";

export function clusterCheck(input) {
  const g = generate(input);
  const pal = paletteOf(g);
  const warnings = [];
  const sans = TYPE_PAIRS[g.identity.type.pair].sans;
  const font = GENERIC_FONTS.find((f) => sans.split(",")[0].includes(f));
  if (font) warnings.push({ level: "hard", id: "generic-font", message: `기본값 군집 글꼴 ${font}` });
  const acc = hexToOklch(pal.accent);
  if (acc.C >= 0.08 && acc.h >= VIOLET_BAND[0] && acc.h <= VIOLET_BAND[1]) warnings.push({ level: "hard", id: "violet-accent", message: `강조색 색상각 ${Math.round(acc.h)}° 가 Tailwind 보라 계열 범위` });
  const terra = deltaE(pal.accent, TERRACOTTA);
  if (terra < 6) warnings.push({ level: "hard", id: "terracotta-accent", message: `강조색 ${pal.accent} 가 흔한 AI 기본 테라코타 ${TERRACOTTA} 와 ΔE00 ${terra.toFixed(1)}` });

  const near = Object.entries(ANCHORS.generic).map(([name, a]) => ({ name, ...distance(pal, a), colorOnly: colorDistance(pal, a), a })).sort((x, y) => x.total - y.total)[0];
  if (near.total < THRESHOLD) warnings.push({ level: "near", id: "near-anchor", message: `제네릭 앵커 ${near.name} 까지 거리 ${near.total} < ${THRESHOLD}` });
  const nearColor = Object.entries(ANCHORS.generic).map(([name, a]) => ({ name, d: colorDistance(pal, a) })).sort((x, y) => x.d - y.d)[0];
  if (nearColor.d < COLOR_THRESHOLD) warnings.push({ level: "near", id: "near-anchor-color", message: `색만 보면 ${nearColor.name} 까지 ${nearColor.d.toFixed(2)} < ${COLOR_THRESHOLD}` });
  const sameFont = font !== undefined || near.a.font === pal.font;
  const sameRadius = (near.a.radius === 0) === (pal.radius === 0);
  if (near.colorOnly < COLOR_THRESHOLD * 2 && sameFont && sameRadius) warnings.push({ level: "strong", id: "three-axis", message: `색·글꼴·모서리가 모두 ${near.name} 에 가까움` });
  return { nearest: { name: near.name, total: near.total }, warnings };
}
