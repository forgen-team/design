// 디자인 하나(정체성 + 세부 조정) → 화면에서 쓰는 변수. 이름은 shadcn 관례를 따라 어느 스택에서나 같다.
import { generate, normalize, toStored, mergeAccent, color } from "../engine/identity/index.mjs";
import { PAIR_INFO } from "./fonts.mjs";
import { nameOf, valueOf, colorName } from "./words.mjs";

/** 밀도별 글자 크기 [작은 글, 부품 글, 본문] rem 과 부품 기본 높이 px */
export const SCALE = {
  compact: { xs: 0.75, sm: 0.8125, base: 0.875, control: 32, gap: 12, pad: 12, section: 24 },
  default: { xs: 0.75, sm: 0.875, base: 1, control: 36, gap: 16, pad: 16, section: 32 },
  comfortable: { xs: 0.8125, sm: 0.9375, base: 1.0625, control: 40, gap: 20, pad: 20, section: 44 },
};

/** 눌림 색: 글자 대비가 모자라거나 칠한 색과 같으면 글자에서 멀어지는 쪽으로 움직인다 */
function pressed(fill, on, wanted) {
  if (wanted !== fill && color.contrast(on, wanted) >= 4.5) return wanted;
  const { L, C, h } = color.hexToOklch(fill);
  const away = color.hexToOklch(on).L > 0.5 ? -1 : 1;
  return color.oklchToHex({ L: Math.min(1, Math.max(0, L + away * 0.06)), C, h });
}

/** 그림자 목록 안에 none 이 섞이면 목록 전체가 무효가 되어 초점 고리까지 사라진다 */
const shadow = (v) => (!v || v === "none" ? "0 0 #0000" : v);

function colorVars(t, id) {
  const boxed = id.surface === "fill" || id.surface === "mixed";
  const accentFirst = id.accent.scope === "standard";
  const v = {
    background: t["color-bg"], foreground: t["color-text"], "foreground-soft": t["color-text-secondary"],
    card: boxed ? t["color-bg-subtle"] : t["color-bg-elevated"], "card-foreground": t["color-text"],
    popover: t["color-bg-elevated"], "popover-foreground": t["color-text"],
    primary: accentFirst ? t["color-accent"] : t["color-inverse-bg"], "primary-foreground": accentFirst ? t["color-on-accent"] : t["color-inverse-text"],
    "primary-pressed": accentFirst ? pressed(t["color-accent"], t["color-on-accent"], t["color-accent-pressed"]) : pressed(t["color-inverse-bg"], t["color-inverse-text"], t["color-inverse-bg-pressed"]),
    secondary: t["color-surface-hover"], "secondary-foreground": t["color-text"],
    muted: t["color-bg-subtle"], "muted-foreground": t["color-text-muted"],
    accent: t["color-surface-hover"], "accent-foreground": t["color-text"],
    brand: t["color-accent"], "brand-foreground": t["color-on-accent"], "brand-text": t["color-accent-text"], "brand-subtle": t["color-accent-subtle"],
    destructive: t["color-danger"], "destructive-foreground": t["color-on-danger"], "destructive-subtle": t["color-danger-subtle"],
    success: t["color-success"], "success-foreground": t["color-on-success"], "success-subtle": t["color-success-subtle"],
    warning: t["color-warning"], "warning-foreground": t["color-on-warning"], "warning-subtle": t["color-warning-subtle"],
    border: t["color-border"], input: t["color-border-strong"], ring: t["color-focus-ring"], overlay: t["color-overlay"],
    "chart-1": t["color-accent"], "chart-2": t["color-cat-2"], "chart-3": t["color-cat-4"], "chart-4": t["color-cat-6"], "chart-5": t["color-cat-8"],
  };
  return {
    ...v,
    sidebar: t["color-bg-subtle"], "sidebar-foreground": v.foreground, "sidebar-primary": v.primary, "sidebar-primary-foreground": v["primary-foreground"],
    "sidebar-accent": t["color-surface-hover"], "sidebar-accent-foreground": v.foreground, "sidebar-border": v.border, "sidebar-ring": v.ring,
    "elevation-1": shadow(t["shadow-xs"]), "elevation-2": shadow(t["shadow-sm"]), "elevation-overlay": shadow(t["shadow-overlay"]),
  };
}

function staticVars(s, id) {
  const sc = SCALE[id.density];
  const f = PAIR_INFO[id.type.pair];
  const box = {
    line: { "box-bg": "var(--card)", "box-border": "1px solid var(--border)", "box-top": "1px solid var(--border)", "box-pad": `${sc.pad}px` },
    fill: { "box-bg": "var(--card)", "box-border": "1px solid transparent", "box-top": "1px solid transparent", "box-pad": `${sc.pad}px` },
    mixed: { "box-bg": "var(--card)", "box-border": "1px solid var(--border)", "box-top": "1px solid var(--border)", "box-pad": `${sc.pad}px` },
    rule: { "box-bg": "transparent", "box-border": "0 solid transparent", "box-top": "1px solid var(--foreground)", "box-pad": `${Math.round(sc.pad * 0.75)}px 0 0` },
  }[id.surface];
  return {
    "font-body": s["font-sans"], "font-title": s["font-heading"], "font-code": s["font-mono"], "font-reading": s["font-reading"],
    "title-weight": String(f.weight), "title-tracking": f.tracking,
    "size-xs": `${sc.xs}rem`, "size-sm": `${sc.sm}rem`, "size-base": `${sc.base}rem`,
    "size-heading": s["text-lg"], "leading-heading": s["leading-lg"], "size-title": s["text-xl"], "leading-title": s["leading-xl"],
    "radius-control": s["radius-control"], "radius-container": s["radius-container"], "radius-overlay": s["radius-overlay"],
    "control-sm": s["control-h-sm"], "control-md": s["control-h-md"], "control-lg": s["control-h-lg"], "row-h": s["row-h"],
    "gap": `${sc.gap}px`, "section-gap": `${sc.section}px`, ...box,
    "motion-fast": s["duration-fast"], "motion-base": s["duration-base"], "motion-slow": s["duration-slow"],
    "ease-out": "cubic-bezier(0.2, 0, 0, 1)", "ease-in": "cubic-bezier(0.4, 0, 1, 1)",
  };
}

/** [글자, 바탕들, 최소 대비] — 화면에서 실제로 겹치는 쌍 */
const PAIRS = [
  ["foreground", ["background", "card", "popover", "muted", "secondary", "accent", "sidebar"], 4.5],
  ["foreground-soft", ["background", "card", "popover", "muted"], 4.5],
  ["muted-foreground", ["background", "card", "popover", "muted", "accent"], 4.5],
  ["primary-foreground", ["primary", "primary-pressed"], 4.5],
  ["brand-foreground", ["brand"], 4.5],
  ["brand-text", ["background", "card", "brand-subtle"], 4.5],
  ...["destructive", "success", "warning"].flatMap((k) => [[`${k}-foreground`, [k], 4.5], [k, ["background", "card", `${k}-subtle`], 4.5]]),
  ["primary", ["background", "card"], 3],
  ["input", ["background", "card"], 3],
  ["ring", ["background", "card"], 3],
];

export function contrastFails(built) {
  const out = [];
  for (const mode of ["light", "dark"]) for (const [fg, bgs, min] of PAIRS) for (const bg of bgs) {
    const a = built[mode][fg];
    const b = built[mode][bg];
    if (!/^#/.test(a) || !/^#/.test(b)) continue;
    const ratio = Math.round(color.contrast(a, b) * 100) / 100;
    if (ratio < min) out.push({ mode, fg, bg, ratio, min });
  }
  return out;
}

/** 세부 조정(tweaks)은 만들어진 변수 이름에만 붙일 수 있다 */
export function build(design) {
  const g = generate(design.identity ?? {});
  const out = { identity: g.identity, notices: [...g.notices], light: colorVars(g.light, g.identity), dark: colorVars(g.dark, g.identity), static: staticVars(g.static, g.identity) };
  for (const [part, map] of Object.entries(design.tweaks ?? {})) {
    const was = { ...out[part] };
    if (!["light", "dark", "static"].includes(part)) throw new Error(`tweaks: 모르는 묶음 "${part}"(light·dark·static 만)`);
    for (const [k, v] of Object.entries(map)) {
      if (!(k in out[part])) throw new Error(`tweaks.${part}: 모르는 이름 "${k}". 쓸 수 있는 이름: ${Object.keys(out[part]).join(", ")}`);
      if (typeof v !== "string" || /[;{}<>]/.test(v)) throw new Error(`tweaks.${part}.${k}: 값이 올바르지 않음`);
      if (part !== "static" && /^#/.test(out[part][k]) && !/^#[0-9a-fA-F]{6}$/.test(v)) throw new Error(`tweaks.${part}.${k}: 색은 #RRGGBB 로`);
      out[part][k] = v;
    }
    if (part !== "static") follow(out[part], map, was);
  }
  const [xs, sm, base] = ["xs", "sm", "base"].map((k) => parseFloat(out.static[`size-${k}`]));
  if (xs >= sm || sm > base) out.notices.push(`글자 크기 단계가 겹친다: 보조 ${out.static["size-xs"]}, 부품 ${out.static["size-sm"]}, 본문 ${out.static["size-base"]}`);
  return out;
}

/** 바탕들 위에서 대비가 나올 때까지 바탕에서 먼 쪽으로 명도만 옮긴다 */
function legible(hex, bgs, min) {
  const step = color.hexToOklch(bgs[0]).L > 0.5 ? -0.02 : 0.02;
  let { L, C, h } = color.hexToOklch(hex);
  while (bgs.some((b) => color.contrast(hex, b) < min) && L > 0 && L < 1) hex = color.oklchToHex({ L: (L += step), C, h });
  return hex;
}

/** 칠하는 색만 바꿨으면 그 색을 같이 쓰던 자리(초점 고리·차트 등), 그 위 글자색, 눌림 색도 맞춘다. 사용자가 직접 정한 것은 건드리지 않는다 */
function follow(vars, map, was) {
  const moved = new Set(Object.keys(map));
  for (const k of ["primary", "brand"]) if (k in map) for (const other of Object.keys(vars)) {
    if (moved.has(other) || other === "primary" || was[other] !== was[k]) continue;
    vars[other] = vars[k];
    moved.add(other);
  }
  // 브랜드 색의 옅은 바탕은 색상만 따라가고, 함께 옮긴 글자색·고리는 바탕 위에서 보이는 만큼만 진해진다
  if (moved.has("brand") && !("brand-subtle" in map)) {
    const { L, C } = color.hexToOklch(vars["brand-subtle"]);
    vars["brand-subtle"] = color.oklchToHex({ L, C, h: color.hexToOklch(vars.brand).h });
  }
  for (const [fg, bgs, min] of PAIRS) if (["brand-text", "ring"].includes(fg) && !(fg in map) && (moved.has(fg) || (fg === "brand-text" && moved.has("brand")))) vars[fg] = legible(vars[fg], bgs.map((b) => vars[b]), min);
  for (const k of ["primary", "brand", "destructive", "success", "warning"]) {
    if (!moved.has(k)) continue;
    const on = `${k}-foreground`;
    if (!(on in map) && color.contrast(vars[on], vars[k]) < 4.5) vars[on] = ["#FFFFFF", vars.foreground, vars.background].sort((a, b) => color.contrast(b, vars[k]) - color.contrast(a, vars[k]))[0];
    if (k === "primary" && !("primary-pressed" in map)) vars["primary-pressed"] = pressed(vars.primary, vars[on], vars.primary);
  }
}

const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
/** 정체성 부분 변경. 색상각·hex 를 새로 고르면 예전 고정 색은 버린다 */
export function patchIdentity(base, over = {}) {
  const merged = { ...base };
  for (const [k, v] of Object.entries(over)) merged[k] = k === "accent" ? mergeAccent(base.accent, v) : isObj(v) && isObj(base[k]) ? { ...base[k], ...v } : v;
  const { identity, notices } = normalize(merged);
  const { $schema, generatorVersion, ...stored } = toStored(identity);
  return { identity: stored, notices };
}

export function patchTweaks(base = {}, over = {}) {
  const out = {};
  for (const part of ["light", "dark", "static"]) {
    const m = { ...base[part], ...over[part] };
    for (const [k, v] of Object.entries(m)) if (v === null) delete m[k];
    if (Object.keys(m).length) out[part] = m;
  }
  return out;
}

const flat = (o, p = "") => Object.entries(o ?? {}).flatMap(([k, v]) => (isObj(v) ? flat(v, `${p}${k}.`) : [[p + k, v]]));
/** 따로 정하지 않은 세부 값은 만들어진 값으로 적는다 */
const made = (b, part, k) => { const [group, name] = [k.slice(0, k.indexOf(".")), k.slice(k.indexOf(".") + 1)]; return part === "tweaks" ? b[group]?.[name] : undefined; };
/** 두 디자인에서 달라진 것. 강조색은 설정 숫자가 아니라 실제로 보이는 색으로 적는다 */
export function diff(a, b) {
  const out = [];
  const [p, q] = [build(a), build(b)];
  const seen = new Set(["accent.hue"]);
  for (const mode of ["light", "dark"]) for (const k of ["primary", "brand"]) {
    seen.add(`${mode}.${k}`);
    if (p[mode][k] === q[mode][k] || (k === "brand" && q[mode].brand === q[mode].primary)) continue;
    out.push({ what: colorName(mode, k), from: p[mode][k], to: q[mode][k] });
  }
  for (const part of ["identity", "tweaks"]) {
    const x = new Map(flat(a[part]));
    const y = new Map(flat(b[part]));
    for (const k of new Set([...x.keys(), ...y.keys()])) if (!seen.has(k) && x.get(k) !== y.get(k)) out.push({ what: nameOf(k, part), from: valueOf(k, x.get(k) ?? made(p, part, k)), to: valueOf(k, y.get(k) ?? made(q, part, k)) });
  }
  return out;
}

export const varsCss = (map, indent = "  ") => Object.entries(map).map(([k, v]) => `${indent}--${k}: ${v};`).join("\n");
