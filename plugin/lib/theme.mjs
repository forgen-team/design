// 변수 → 파일. 어느 스택이든 변수 이름은 같고, 붙이는 방법만 다르다.
import { varsCss } from "./system.mjs";
import { fontLoad } from "./fonts.mjs";

const isColor = (k, v) => /^(#|rgba?\()/.test(v) && !k.startsWith("elevation");
/** 옛 shadcn(Tailwind 3)은 hsl() 안에 넣을 "H S% L%" 만 받는다 */
function triplet(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((x) => x / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${(h * 60).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

export function darkBlock(selector, body, scheme = "color-scheme: dark;") {
  if (selector !== "media") return `${selector} {\n  ${scheme}\n${body}\n}`;
  const inner = `  :root:not([data-theme="light"]) {\n    ${scheme}\n${body.replace(/^/gm, "  ")}\n  }`;
  return `@media (prefers-color-scheme: dark) {\n${inner}\n}\n\n[data-theme="dark"] {\n  ${scheme}\n${body}\n}`;
}

/** Tailwind 의 간격 1단위. 부품 버튼 높이(h-8·h-9)가 정한 높이가 되게 맞춘다 */
export function spacingUnit(built, project) {
  const step = project?.button?.step ?? 9;
  return Math.min(0.3125, Math.max(0.22, Math.round((parseInt(built.static["control-md"], 10) / step / 16) * 10000) / 10000));
}

/** shadcn 의 rounded-* 단계 → 세 모서리. 버튼이 쓰는 단계까지가 조작 요소다 */
function radii(built, project) {
  const c = "radius-control", b = "radius-container", o = "radius-overlay";
  const lg = project?.button?.radius === "lg" ? c : b;
  const map = { xs: c, sm: c, md: c, lg, xl: b, "2xl": o, "3xl": o, "4xl": o };
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [`radius-${k}`, built.static[v]]));
}

const colorNames = (built) => Object.entries(built.light).filter(([k, v]) => isColor(k, v)).map(([k]) => k);

function base(headingScope = "h1, h2, h3") {
  return `  ${headingScope} {
    font-family: var(--font-title);
    font-weight: var(--title-weight);
    letter-spacing: var(--title-tracking);
    text-wrap: balance;
  }
  ${headingScope}, .font-heading {
    font-synthesis-weight: none;
  }
  :focus-visible {
    outline-color: var(--ring);
  }`;
}

/** shadcn 부품에 박혀 있어 변수만으로는 못 고치는 것 */
const STOCK = `[data-slot$="-overlay"], [data-slot$="-backdrop"] {
  background: var(--overlay);
  backdrop-filter: none;
}
/* 틀이 고정 px 라 간격 단위를 따라 커지면 손잡이가 넘친다 */
[data-slot="switch"] {
  --spacing: 0.25rem;
}`;

/** shadcn 카드는 늘 테두리 상자다. 상자를 안 쓰기로 했거나 바탕색으로 나누기로 했으면 그 모양으로 바꾼다 */
const CARD = {
  fill: `[data-slot="card"] {
  box-shadow: none;
}`,
  rule: `[data-slot="card"] {
  overflow: visible;
  border-top: var(--box-top);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
:is([data-slot="card-header"], [data-slot="card-content"], [data-slot="card-footer"]) {
  padding-inline: 0;
}
[data-slot="card-footer"] {
  border-top: 0;
  background: transparent;
  padding-block: 0;
}`,
};
const MOTION = `@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}`;
const HEAD = "/* 생성 파일 — 직접 고치지 않는다. 바꾸려면 디자인 다듬기(시안)에서 고치고 다시 적용한다 */";

export function rootCss(built, project) {
  const fmt = (map) => (project?.hslTriplets ? Object.fromEntries(Object.entries(map).map(([k, v]) => [k, /^#/.test(v) ? triplet(v) : v])) : map);
  return `:root {
  color-scheme: light;
${varsCss(fmt(built.light))}
${varsCss(built.static)}
  --radius: ${built.static["radius-control"]};
}

${darkBlock(project?.dark ?? "media", varsCss(fmt(built.dark)))}`;
}

export function themeCss(built, project) {
  const parts = [HEAD, rootCss(built, project)];
  if (project?.tailwind >= 4) {
    parts.push(`@theme inline {
${colorNames(built).map((k) => `  --color-${k}: var(--${k});`).join("\n")}
  --font-sans: var(--font-body);
  --font-heading: var(--font-title);
  --font-mono: var(--font-code);
  --shadow: var(--elevation-1);
  --shadow-xs: var(--elevation-1);
  --shadow-sm: var(--elevation-1);
  --shadow-md: var(--elevation-2);
  --shadow-lg: var(--elevation-overlay);
  --shadow-xl: var(--elevation-overlay);
}

@theme {
  --spacing: ${spacingUnit(built, project)}rem;
  --radius: ${built.static["radius-control"]};
${varsCss(radii(built, project))}
  --text-xs: ${built.static["size-xs"]};
  --text-sm: ${built.static["size-sm"]};
  --text-base: ${built.static["size-base"]};
  --text-heading: ${built.static["size-heading"]};
  --text-heading--line-height: ${built.static["leading-heading"]};
  --text-title: ${built.static["size-title"]};
  --text-title--line-height: ${built.static["leading-title"]};
  --default-transition-duration: ${built.static["motion-base"]};
}`, `@layer base {
  body {
    background-color: var(--background);
    color: var(--foreground);
    font-family: var(--font-body);
    word-break: keep-all;
    overflow-wrap: break-word;
  }
${base()}
}`);
    if (project.shadcn) parts.push(...[STOCK, CARD[built.identity.surface]].filter(Boolean));
    // 터치 기기에서 16px 보다 작은 입력 글자는 화면이 저절로 확대된다
    if (parseFloat(built.static["size-base"]) < 1) parts.push("@media (pointer: coarse) {\n  :root {\n    --text-base: 1rem;\n  }\n}");
  } else if (project?.tailwind === 3) {
    const bg = project.hslTriplets ? "hsl(var(--background))" : "var(--background)";
    const fg = project.hslTriplets ? "hsl(var(--foreground))" : "var(--foreground)";
    parts.push(`body {\n  background-color: ${bg};\n  color: ${fg};\n  font-family: var(--font-body);\n  word-break: keep-all;\n  overflow-wrap: break-word;\n}\n\n${base().replace(/^ {2}/gm, "").replace("var(--ring)", project.hslTriplets ? "hsl(var(--ring))" : "var(--ring)")}`);
  } else {
    parts.push(`body {\n  background-color: var(--background);\n  color: var(--foreground);\n  font: 400 var(--size-base) / 1.6 var(--font-body);\n  word-break: keep-all;\n  overflow-wrap: break-word;\n}\n\n${base().replace(/^ {2}/gm, "")}`);
  }
  parts.push(MOTION);
  return parts.join("\n\n") + "\n";
}

export function fontsCss(built, project) {
  const f = fontLoad(built.identity.type.pair);
  const list = project?.bundler ? f.css : f.web;
  return `${HEAD}\n${list.map((u) => (project?.bundler ? `@import "${u}";` : `@import url("${u}");`)).join("\n")}\n`;
}

export function tailwindPreset(built, project) {
  const wrap = (k) => (project?.hslTriplets ? `hsl(var(--${k}) / <alpha-value>)` : `var(--${k})`);
  const colors = Object.fromEntries(colorNames(built).filter((k) => k !== "overlay").map((k) => [k, wrap(k)]));
  return `// 생성 파일 — tailwind.config 의 presets 에 넣는다
module.exports = ${JSON.stringify({
    theme: { extend: {
      colors, fontFamily: { sans: "var(--font-body)", heading: "var(--font-title)", mono: "var(--font-code)" },
      borderRadius: { DEFAULT: built.static["radius-control"], ...Object.fromEntries(Object.entries(radii(built, project)).map(([k, v]) => [k.replace("radius-", ""), v])) },
      boxShadow: { DEFAULT: "var(--elevation-1)", xs: "var(--elevation-1)", sm: "var(--elevation-1)", md: "var(--elevation-2)", lg: "var(--elevation-overlay)", xl: "var(--elevation-overlay)" },
      fontSize: { xs: built.static["size-xs"], sm: built.static["size-sm"], base: built.static["size-base"], heading: [built.static["size-heading"], built.static["leading-heading"]], title: [built.static["size-title"], built.static["leading-title"]] },
    } },
  }, null, 2)};\n`;
}

