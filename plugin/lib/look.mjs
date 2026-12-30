// AI 가 만든 티 거르기와, 안끼리 정말 다른지 재기
import { clusterCheck, colorDistance, paletteOf, generate, ANCHORS, COLOR_THRESHOLD, color } from "../engine/identity/index.mjs";
import { build } from "./system.mjs";

const SERIF = new Set(["gowun-batang", "hahmlet", "source-serif-hanken"]);
const lch = (hex) => color.hexToOklch(hex);

/** AI 가 개성을 내려 할 때 어느 제품에서나 쏠리는 모양 */
export const houseLook = (id) => id.shape === "square" && id.surface === "rule" && id.neutral.tint === "none" && ["display", "statement"].includes(id.type.hierarchy);

/** 흔한 AI 룩 경고. hard 는 시안으로 내보이지 않는다(사용자가 브랜드 색으로 정한 것이면 예외) */
export function aiLook(design) {
  const b = build(design);
  const id = b.identity;
  const own = Boolean(design.brand);
  const warnings = clusterCheck(design.identity).warnings.map((w) => ({ level: w.level === "hard" ? "hard" : "warn", id: w.id, message: w.message }));
  const bg = lch(b.light.background);
  const brand = lch(b.light.brand);
  const cream = bg.L > 0.93 && bg.C > 0.008 && bg.h > 50 && bg.h < 110;
  if (cream && SERIF.has(id.type.pair) && brand.C > 0.06 && brand.h > 15 && brand.h < 75) warnings.push({ level: "hard", id: "cream-serif", message: "크림색 바탕 + 명조 제목 + 주황·벽돌색 강조는 지금 가장 흔한 AI 룩" });
  if (id.accent.scope === "minimal" && !SERIF.has(id.type.pair)) {
    const pal = { ...paletteOf(generate(design.identity)), accent: b.light.primary };
    const d = colorDistance(pal, ANCHORS.generic["shadcn-neutral"]);
    if (d < COLOR_THRESHOLD && id.shape !== "square") warnings.push({ level: "hard", id: "shadcn-default", message: `흰 바탕·검은 버튼·둥근 모서리가 shadcn 기본 화면과 같음(색 거리 ${d.toFixed(1)})` });
  }
  if (houseLook(id)) warnings.push({ level: "hard", id: "house-look", message: "흰 바탕 + 각진 모서리 + 줄로만 나눔 + 큰 제목은 AI 가 '개성 있게' 하려 할 때 쏠리는 모양. 바탕·모서리·구분 방식을 이 제품에서 다시 고르기" });
  const dark = lch(b.dark.background);
  const db = lch(b.dark.brand);
  if (id.accent.chroma === "vivid" && dark.L < 0.2 && db.h > 105 && db.h < 150) warnings.push({ level: "warn", id: "acid-on-black", message: "검은 바탕 + 형광 연두는 개발 도구에서 흔한 AI 룩" });
  return warnings.map((w) => (own && w.level === "hard" && /accent/.test(w.id) ? { ...w, level: "warn", message: `${w.message}(브랜드 색으로 정해져 있어 그대로 둠)` } : w));
}

const radiusClass = (px) => { const r = parseInt(px, 10); return r === 0 ? 0 : r <= 4 ? 1 : r <= 12 ? 2 : 3; };
/** 두 안에서 눈에 띄게 다른 축들 */
export function differences(a, b) {
  const x = build(a);
  const y = build(b);
  const out = [];
  const dE = (k) => color.deltaE(x.light[k], y.light[k]);
  if (dE("primary") >= 15 || dE("brand") >= 20) out.push("색");
  if (dE("background") >= 1.5) out.push("바탕");
  if (x.static["font-title"] !== y.static["font-title"]) out.push("제목 글꼴");
  if (radiusClass(x.static["radius-container"]) !== radiusClass(y.static["radius-container"])) out.push("모서리");
  if (x.identity.surface !== y.identity.surface) out.push("구분 방식");
  if (x.identity.density !== y.identity.density) out.push("촘촘함");
  if (x.identity.type.hierarchy !== y.identity.type.hierarchy) out.push("제목 크기");
  return out;
}
export const MIN_AXES = 3;
