// 정체성 → 역할 토큰(라이트·다크) + 정적 토큰. 파생 규칙은 RULES 한 곳에 있다(decisions/0002).
// 역할 토큰 이름은 v1 과 같다(정체성이 바뀌어도 화면 코드는 그대로).
import { oklchToHex, hexToOklch, contrast } from "./color.mjs";
import { normalize, TYPE_PAIRS } from "./schema.mjs";
import { categoryColors } from "./categories.mjs";

const SANS_TAIL = '-apple-system, BlinkMacSystemFont, system-ui, "Apple SD Gothic Neo", "Noto Sans KR", "Segoe UI", sans-serif';
const MONO_TAIL = '"Liberation Mono", monospace';

export const RULES = {
  /** 강조색 채도 단계(OKLCH C). sRGB 밖이면 명도·색상각을 두고 채도만 줄인다 */
  chroma: { muted: 0.1, balanced: 0.15, vivid: 0.2 },
  /** 강조 면(선택 막대·켜짐·포커스) 명도 시작값. 배경 대비 3:1(비글자 UI) 을 넘을 때까지 배경 반대쪽으로 민다 */
  accentSolidL: { light: 0.64, dark: 0.72 },
  /** 탁해지는 색상각(어두운 황록, Material DislikeAnalyzer 와 같은 취지): 채도를 줄인다 */
  hueCorrection: { from: 90, to: 115, chromaFactor: 0.7 },
  neutralChroma: { none: 0, faint: 0.005, tinted: 0.01, paper: 0.014 },
  /** 색 종이 바탕(neutral.tint = paper): 바탕이 흰색이 아니고, 떠 있는 면(카드·메뉴)이 바탕보다 밝다 */
  paper: { bg: 0.968, elevated: 0.992 },
  /** 역할 쌍 목표 대비(WCAG 2). [soft, standard, high]. 글자 역할은 가장 어두운(라이트)/밝은(다크) 표면 위에서 맞춘다 */
  targets: {
    text: { light: [13, 16, 18.5], dark: [12, 14.5, 17] },
    "text-secondary": [6.5, 7.5, 10],
    "text-muted": [4.6, 5, 7],
    "text-disabled": [1.7, 1.9, 2.3],
    "accent-text": [4.6, 5, 7],
    status: [4.6, 5, 7],
    "border-strong": [3, 3.4, 4.5],
    border: { line: [1.2, 1.25, 1.6], mixed: [1.18, 1.22, 1.5], fill: [1.12, 1.15, 1.4], rule: [1.2, 1.25, 1.6] },
    accentSolid: 3,
    onColor: 4.5,
  },
  /** 표면 계층 간격(OKLCH ΔL, 배경에서 멀어지는 쪽) */
  surfaces: {
    light: { bg: 1, subtle: { line: 0.018, mixed: 0.022, fill: 0.03, rule: 0.018 }, hover: 0.035, active: 0.065 },
    dark: { bg: 0.19, subtle: -0.025, elevated: 0.025, hover: 0.045, active: 0.07 },
  },
  status: { success: { h: 150, C: 0.13 }, warning: { h: 70, C: 0.13 }, danger: { h: 27, C: 0.17 } },
  /** radius 3분할 [컨트롤, 컨테이너, 오버레이] px */
  radius: { square: [0, 0, 0], subtle: [2, 2, 4], rounded: [6, 10, 14], soft: [10, 16, 20], pill: [22, 20, 24] },
  /** 밀도: 컨트롤 높이 sm/md/lg, 행 높이, 셀 좌우 여백 px. 단계당 4px */
  density: { compact: [28, 32, 36, 32, 8], default: [32, 36, 40, 40, 12], comfortable: [36, 40, 44, 48, 16] },
  motion: { minimal: [80, 120, 160, 200], standard: [100, 150, 200, 250] },
  typeSize: {
    weight: { lg: ["1.25rem", "1.75rem"], xl: ["1.5rem", "2rem"] },
    size: { lg: ["1.375rem", "1.875rem"], xl: ["1.75rem", "2.25rem"] },
    /** 페이지 제목만 지면 제목처럼 크게(text-xl 은 페이지 제목에만 쓴다). 업무 도구라 2.25rem 에서 멈춘다 */
    display: { lg: ["1.25rem", "1.75rem"], xl: ["2.25rem", "2.625rem"] },
    /** 첫 화면이 곧 인상인 가게·소개 화면용 */
    statement: { lg: ["1.5rem", "1.9375rem"], xl: ["2.75rem", "3rem"] },
  },
};

const LEVEL = { soft: 0, standard: 1, high: 2 };
const pick = (arr, level) => arr[LEVEL[level]];
const lch = (L, C, h) => { if (![L, C, h].every(Number.isFinite)) throw new Error(`lch NaN ${L} ${C} ${h}`); return oklchToHex({ L, C, h }); };

/**
 * 배경 bg 위에서 대비 target 을 넘는, 배경에 가장 가까운 명도의 색(색상각 h, 채도 C).
 * toward = -1 이면 어둡게(라이트 테마), +1 이면 밝게(다크 테마)
 */
export function solveL(bg, target, { h, C, toward }) {
  const L0 = hexToOklch(bg).L;
  const end = toward < 0 ? 0 : 1;
  if (contrast(lch(end, C, h), bg) < target) return lch(end, C, h);
  let near = L0;
  let far = end;
  for (let i = 0; i < 30; i++) {
    const mid = (near + far) / 2;
    if (contrast(lch(mid, C, h), bg) >= target) far = mid;
    else near = mid;
  }
  return lch(far, C, h);
}

/** 고정한 브랜드 색(accent.pin)의 이 테마 값. 없으면 null */
function pinOf(id, mode) {
  const hex = id.accent.pin?.[mode];
  return hex ? { hex, ...hexToOklch(hex) } : null;
}

function accentChroma(id, mode) {
  const pin = mode && pinOf(id, mode);
  if (pin) return pin.C;
  const base = RULES.chroma[id.accent.chroma];
  const { from, to, chromaFactor } = RULES.hueCorrection;
  return id.accent.hue >= from && id.accent.hue <= to ? base * chromaFactor : base;
}

function bestOn(fill, candidates) {
  return candidates.map((c) => ({ c, r: contrast(c, fill) })).sort((a, b) => b.r - a.r)[0];
}

/** 강조 면: 시작 명도에서 배경 대비 3:1 을 넘기고, 그 위 글자(흰색 또는 거의 검정)가 4.5:1 을 넘을 때까지 민다 */
function accentSolid(mode, id, bg, inks) {
  const pin = pinOf(id, mode);
  const h = pin ? pin.h : id.accent.hue;
  const C = accentChroma(id, mode);
  const toward = mode === "light" ? -1 : 1;
  if (pin) {
    const on = bestOn(pin.hex, inks);
    if (contrast(pin.hex, bg) >= RULES.targets.accentSolid && on.r >= RULES.targets.onColor) return { fill: pin.hex, on: on.c, L: pin.L, h, C };
  }
  let L = pin ? pin.L : RULES.accentSolidL[mode];
  for (let i = 0; i < 60; i++) {
    const fill = lch(L, C, h);
    const on = bestOn(fill, inks);
    if (contrast(fill, bg) >= RULES.targets.accentSolid && on.r >= RULES.targets.onColor) return { fill, on: on.c, L, h, C };
    L += toward * 0.01;
  }
  const fill = lch(L, C, h);
  return { fill, on: bestOn(fill, inks).c, L, h, C };
}

/** 강조 글자: 고정 색이 대비를 넘으면 그대로, 아니면 같은 색상각·채도로 명도를 푼다 */
function accentText(mode, id, worst, target, lchOpts) {
  const pin = pinOf(id, mode);
  if (pin && contrast(pin.hex, worst) >= target) return pin.hex;
  return solveL(worst, target, lchOpts);
}

function neutralOf(id) {
  return { h: id.neutral.hue === "accent" ? id.accent.hue : id.neutral.hue, C: RULES.neutralChroma[id.neutral.tint] };
}

/** 고정한 바탕 색(neutral.pin)의 이 테마 값. 없으면 null */
function neutralPinOf(id, mode) {
  return id.neutral.pin?.[mode] ?? null;
}

/** 고정 바탕의 색상각·채도 — 선처럼 바탕에 붙는 무채색은 바탕 쪽 색을 잇는다 */
function surfaceHue(pin) {
  const { C, h } = hexToOklch(pin.bg);
  return { C, h };
}

/** 고정 바탕에서 표면 계층을 푼다. 바탕의 색상각·채도를 그대로 이어 hover·active 를 만든다 */
function surfacesPinned(mode, pin) {
  const b = hexToOklch(pin.bg);
  const s = RULES.surfaces[mode];
  const dir = mode === "light" ? -1 : 1;
  return {
    bg: pin.bg,
    subtle: pin.subtle ?? lch(b.L + dir * (mode === "light" ? 0.03 : 0.035), b.C, b.h),
    hover: lch(b.L + dir * s.hover, b.C, b.h),
    active: lch(b.L + dir * s.active, b.C, b.h),
    elevated: mode === "light" ? "#FFFFFF" : lch(b.L + s.elevated, b.C, b.h),
  };
}

function surfacesLight(id, n) {
  const s = RULES.surfaces.light;
  if (id.neutral.tint === "paper") {
    const { bg, elevated } = RULES.paper;
    return {
      bg: lch(bg, n.C, n.h), subtle: lch(bg - s.subtle[id.surface], n.C, n.h), hover: lch(bg - s.hover, n.C, n.h),
      active: lch(bg - s.active, n.C, n.h), elevated: lch(elevated, n.C * 0.3, n.h),
    };
  }
  const bgL = id.contrast === "soft" ? 0.99 : s.bg;
  const subtle = s.subtle[id.surface];
  return {
    bg: lch(bgL, n.C * 0.4, n.h),
    subtle: lch(bgL - subtle, n.C, n.h),
    hover: lch(bgL - s.hover, n.C, n.h),
    active: lch(bgL - s.active, n.C, n.h),
    elevated: lch(bgL, n.C * 0.4, n.h),
  };
}

function surfacesDark(n) {
  const s = RULES.surfaces.dark;
  return {
    bg: lch(s.bg, n.C, n.h),
    subtle: lch(s.bg + s.subtle, n.C, n.h),
    hover: lch(s.bg + s.hover, n.C, n.h),
    active: lch(s.bg + s.active, n.C, n.h),
    elevated: lch(s.bg + s.elevated, n.C, n.h),
  };
}

function statusColors(mode, level, worst, inks) {
  const toward = mode === "light" ? -1 : 1;
  const out = {};
  for (const [name, { h, C }] of Object.entries(RULES.status)) {
    const solid = solveL(worst, pick(RULES.targets.status, level), { h, C, toward });
    const solidL = hexToOklch(solid).L;
    out[`color-${name}`] = solid;
    out[`color-${name}-subtle`] = lch(mode === "light" ? 0.97 : 0.25, mode === "light" ? 0.03 : 0.04, h);
    out[`color-on-${name}`] = bestOn(solid, inks).c;
    if (name === "danger") out["color-danger-pressed"] = lch(solidL + toward * 0.06, C, h);
  }
  return out;
}

function shadows(mode, depth) {
  const overlay = mode === "light"
    ? "0 0 0 1px rgba(9, 9, 11, 0.06), 0 12px 32px rgba(9, 9, 11, 0.12), 0 2px 6px rgba(9, 9, 11, 0.06)"
    : "0 0 0 1px rgba(255, 255, 255, 0.08), 0 12px 32px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.4)";
  if (depth === "flat") return { "shadow-xs": "none", "shadow-sm": "none", "shadow-overlay": overlay };
  if (depth === "raised") return mode === "light"
    ? { "shadow-xs": "0 1px 2px rgba(9, 9, 11, 0.06)", "shadow-sm": "0 1px 2px rgba(9, 9, 11, 0.05), 0 6px 16px rgba(9, 9, 11, 0.07)", "shadow-overlay": overlay }
    : { "shadow-xs": "0 1px 2px rgba(0, 0, 0, 0.4)", "shadow-sm": "0 0 0 1px rgba(255, 255, 255, 0.05), 0 6px 16px rgba(0, 0, 0, 0.45)", "shadow-overlay": overlay };
  return mode === "light"
    ? { "shadow-xs": "0 1px 2px rgba(9, 9, 11, 0.04)", "shadow-sm": "0 1px 2px rgba(9, 9, 11, 0.05), 0 1px 3px rgba(9, 9, 11, 0.04)", "shadow-overlay": overlay }
    : { "shadow-xs": "0 1px 0 rgba(255, 255, 255, 0.03) inset", "shadow-sm": "0 1px 0 rgba(255, 255, 255, 0.04) inset, 0 1px 2px rgba(0, 0, 0, 0.5)", "shadow-overlay": overlay };
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** 한 테마의 역할 토큰 */
export function themeTokens(mode, id) {
  const pin = neutralPinOf(id, mode);
  // 고정 바탕이면 글자 쪽 무채색(muted·disabled·강한 선)은 고정 글자색의 색상각·채도를 잇는다
  const n = pin ? (({ C, h }) => ({ C, h }))(hexToOklch(pin.text)) : neutralOf(id);
  const level = id.contrast;
  const t = RULES.targets;
  const sf = pin ? surfacesPinned(mode, pin) : mode === "light" ? surfacesLight(id, n) : surfacesDark(n);
  const toward = mode === "light" ? -1 : 1;
  const worst = mode === "light" ? sf.hover : sf.active; // 글자가 놓일 수 있는 가장 불리한 표면
  const worstFill = mode === "light" ? sf.subtle : sf.elevated; // 강조 면·강한 선이 놓일 수 있는 가장 불리한 표면
  const textTarget = mode === "light" ? pick(t.text.light, level) : pick(t.text.dark, level);
  const text = pin ? pin.text : solveL(sf.bg, textTarget, { ...n, toward });
  const inks = [text, mode === "light" ? "#FFFFFF" : sf.bg, mode === "light" ? text : "#FFFFFF"];
  const accent = accentSolid(mode, id, worstFill, ["#FFFFFF", mode === "light" ? text : sf.bg]);
  const C = accent.C;
  const borderTarget = pick(t.border[id.surface], level);
  const accentSubtle = lch(mode === "light" ? 0.965 : 0.26, Math.min(0.035, C * 0.25) + (mode === "dark" ? 0.01 : 0), id.accent.hue);
  const standardScope = id.accent.scope === "standard";

  return {
    "color-bg": sf.bg,
    "color-bg-subtle": sf.subtle,
    "color-bg-elevated": sf.elevated,
    "color-bg-translucent": rgba(sf.bg, 0.8),
    "color-surface-hover": sf.hover,
    "color-surface-active": sf.active,
    "color-bg-selected": standardScope ? accentSubtle : mode === "light" ? sf.bg : sf.active,
    "color-bg-muted": mode === "light" ? sf.subtle : sf.hover,
    "color-border": pin?.border ?? solveL(sf.bg, borderTarget, { ...n, toward }),
    "color-border-subtle": solveL(sf.bg, 1 + (borderTarget - 1) * 0.6, { ...(pin ? surfaceHue(pin) : n), toward }),
    "color-border-strong": solveL(worstFill, pick(t["border-strong"], level), { ...n, toward }),
    "color-text": text,
    "color-text-secondary": pin?.textSecondary ?? solveL(worst, pick(t["text-secondary"], level), { ...n, toward }),
    "color-text-muted": solveL(worst, pick(t["text-muted"], level), { ...n, toward }),
    "color-text-disabled": solveL(sf.bg, pick(t["text-disabled"], level), { ...n, toward }),
    "color-bg-disabled": mode === "light" ? sf.hover : sf.active,
    "color-inverse-bg": text,
    "color-inverse-bg-pressed": lch(hexToOklch(text).L - toward * 0.12, n.C, n.h),
    "color-inverse-text": sf.bg,
    "color-accent": accent.fill,
    "color-accent-pressed": lch(accent.L + toward * 0.06, C, accent.h),
    "color-accent-subtle": accentSubtle,
    "color-accent-text": accentText(mode, id, worst, pick(t["accent-text"], level), { h: accent.h, C, toward }),
    "color-on-accent": accent.on,
    ...statusColors(mode, level, worst, inks),
    ...categoryColors(mode, worst, solveL),
    "color-focus-ring": accent.fill,
    "color-overlay": mode === "light" ? "rgba(9, 9, 11, 0.35)" : "rgba(0, 0, 0, 0.6)",
    ...shadows(mode, id.depth),
  };
}

export function staticTokens(id) {
  const pair = TYPE_PAIRS[id.type.pair];
  const [ctrl, cont, ovl] = RULES.radius[id.shape];
  const [hSm, hMd, hLg, row, cell] = RULES.density[id.density];
  const [fast, base, overlay, slow] = RULES.motion[id.motion];
  const size = RULES.typeSize[id.type.hierarchy];
  return {
    "font-sans": `${pair.sans}, ${SANS_TAIL}`,
    "font-heading": `${pair.heading ? `${pair.heading}, ` : ""}${pair.sans}, ${SANS_TAIL}`,
    "font-mono": `${pair.mono}, ${MONO_TAIL}`,
    "font-reading": pair.reading ? `${pair.reading}, ${pair.sans}, ${SANS_TAIL}` : `${pair.sans}, ${SANS_TAIL}`,
    "text-lg": size.lg[0], "leading-lg": size.lg[1], "text-xl": size.xl[0], "leading-xl": size.xl[1],
    "radius-sm": `${ctrl}px`, "radius-md": `${ctrl}px`, "radius-lg": `${cont}px`, "radius-xl": `${ovl}px`,
    "radius-control": `${ctrl}px`, "radius-container": `${cont}px`, "radius-overlay": `${ovl}px`,
    "control-h-sm": `${hSm}px`, "control-h-md": `${hMd}px`, "control-h-lg": `${hLg}px`, "input-h": `${hLg}px`, "row-h": `${row}px`, "cell-px": `${cell}px`,
    "duration-fast": `${fast}ms`, "duration-base": `${base}ms`, "duration-overlay": `${overlay}ms`, "duration-slow": `${slow}ms`,
    // 구분 방식(surface): 상자를 선으로(line), 채움으로(fill), 둘 다(mixed), 굵은 윗괘선만(rule). 부품은 이 세 변수만 읽는다
    ...SURFACE_BOX[id.surface],
  };
}

const QUIET = { "page-rule": "2px solid var(--color-border)", "section-rule": "1px solid var(--color-border)", "button-secondary-bg": "var(--color-bg-subtle)", "button-secondary-border": "1px solid transparent", "nav-current-mark": "inset 3px 0 var(--color-accent)", "container-inset": "16px", "bundle-head-bg": "var(--color-bg-subtle)", "layers-heat": "var(--color-text-muted)", "first-container-rule": "var(--container-rule)", "layers-heat-base": "var(--color-text-muted)", "evidence-bg": "transparent", "evidence-quote-rule": "2px solid var(--color-border-strong)", "aside-rule": "0 none", "aside-pad": "0px" };
const SURFACE_BOX = {
  line: { "container-border-color": "var(--color-border)", "container-bg": "var(--color-bg)", "container-rule": "1px solid var(--color-border)", ...QUIET },
  fill: { "container-border-color": "transparent", "container-bg": "var(--color-bg-subtle)", "container-rule": "1px solid transparent", ...QUIET },
  mixed: { "container-border-color": "var(--color-border)", "container-bg": "var(--color-bg-subtle)", "container-rule": "1px solid var(--color-border)", ...QUIET },
  /** 지면형: 상자 없이 구역 머리에 먹색 괘선(페이지 4px · 구역 1px), 안 여백 0, 보조 버튼은 먹색 테두리만, 층 기록은 강조색 열기 */
  rule: {
    "container-border-color": "transparent", "container-bg": "var(--color-bg)", "container-rule": "1px solid var(--color-text)",
    "container-inset": "0px", "bundle-head-bg": "transparent", "layers-heat": "var(--color-accent)", "layers-heat-base": "var(--color-bg)", "first-container-rule": "none", "evidence-bg": "var(--color-bg-subtle)", "evidence-quote-rule": "0 none", "aside-rule": "1px solid var(--color-border)", "aside-pad": "var(--space-6)",
    "page-rule": "4px solid var(--color-text)", "section-rule": "1px solid var(--color-text)",
    "button-secondary-bg": "transparent", "button-secondary-border": "1.5px solid var(--color-text)",
    "nav-current-mark": "inset 3px 0 var(--color-accent)",
  },
};

export function seedTokens(id) {
  const [ctrl, cont, ovl] = RULES.radius[id.shape];
  return {
    "seed-radius-r1": `${ctrl}px`, "seed-radius-r2": `${ctrl}px`, "seed-radius-r3": `${cont}px`,
    "seed-radius-r4": `${cont}px`, "seed-radius-r5": `${ovl}px`, "seed-radius-r6": `${ovl}px`,
  };
}

/** identity.json(입력) → 생성 결과. 같은 입력이면 같은 결과(재현성) */
export function generate(input) {
  const { identity, notices } = normalize(input);
  return {
    identity,
    notices,
    light: themeTokens("light", identity),
    dark: themeTokens("dark", identity),
    static: staticTokens(identity),
    seed: seedTokens(identity),
    attrs: { "data-density": identity.density, "data-surface": identity.surface, "data-shape": identity.shape, "data-voice": identity.voice },
  };
}
