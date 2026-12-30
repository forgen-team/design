#!/usr/bin/env node
// 생성 파일 — 디자인 검사. 설치할 것 없이 돈다: node design/check.mjs [파일…]
// 틀린 것이 있으면 종료 코드 1. 까닭이 있어 남길 때는 그 줄이나 윗줄에 "design-ignore: 까닭"
import { readFileSync, readdirSync, existsSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, relative, extname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CONFIG = /*CONFIG*/{};
const SLOP = [/*SLOP*/];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXTS = [".tsx", ".jsx", ".vue", ".svelte", ".astro", ".html", ".css", ".scss"];
const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "out", "coverage", "design", "public", "vendor"]);
const HUES = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const PROPS = "bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder";

const RULES = [
  { id: "raw-color", level: "error", re: /(?:\[|:\s*|["'`(,\s])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?=["'`\];,)\s]|$)|\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/, not: /href=["']#|url\(#|id=["']/, say: "색을 직접 적었다 → DESIGN.md 의 색 이름을 쓴다" },
  { id: "palette", level: "error", re: new RegExp(`(?<![\\w-])(?:${PROPS})-(?:(?:${HUES})-\\d{2,3}|white|black)(?![\\w-])`), say: "Tailwind 기본 색을 썼다 → bg-primary·text-muted-foreground 처럼 이름으로" },
  { id: "gradient", level: "error", re: /\bbg-(?:gradient-to|linear-|radial|conic)|(?:linear|radial|conic)-gradient\(/, say: "그라데이션 → 한 가지 바탕색" },
  { id: "glass", level: "error", re: /\bbackdrop-blur|backdrop-filter\s*:/, say: "유리 효과 → 바탕색을 채운다" },
  { id: "radius", level: "error", re: /\brounded(?:-[trbl]{1,2})?-\[\s*\d|border-radius\s*:\s*\d*\.?\d+(?:px|rem)/, not: /border-radius\s*:\s*(?:0(?:px)?\b|9999?px)/, say: "모서리를 직접 적었다 → rounded-md·xl 또는 var(--radius-control)" },
  { id: "shadow", level: "error", re: /\bshadow-(?:2xl|\[)/, say: "정하지 않은 그림자 → shadow-sm·lg" },
  { id: "text-size", level: "warn", re: /\btext-\[\d/, say: "글자 크기를 직접 적었다 → text-title·heading·base·sm·xs" },
  { id: "stripe", level: "warn", re: /\bborder-l-(?:[3-9]|\[)|border-left\s*:\s*[3-9]px/, say: "왼쪽 색 띠 → 배지나 글자로 뜻을 적는다" },
  { id: "eyebrow", level: "warn", re: /\buppercase\b[^"'`]*\btracking-wid|\btracking-wid[^"'`]*\buppercase\b/, say: "제목 위 대문자 표시 → 지운다" },
];

/** 걸린 자리를 낱말째 보여 준다(text-[7 이 아니라 text-[72px]) */
function whole(line, m) {
  const end = m.index + m[0].length;
  return (/[\w-]*$/.exec(line.slice(0, m.index))[0] + m[0] + /^[\w%.\])/-]*/.exec(line.slice(end))[0]);
}

export function checkText(text, file, { stock = false } = {}) {
  const out = [];
  const lines = text.split("\n");
  const css = /\.s?css$/.test(file);
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*|<!--)/.test(line)) return;
    if (/design-ignore:\s*\S/.test(line) || /design-ignore:\s*\S/.test(lines[i - 1] ?? "")) return;
    const add = (r, hit) => out.push({ file, line: i + 1, rule: r.id, level: r.level, hit: hit.trim().slice(0, 60), say: r.say });
    // CSS 에서 `--이름: 색` 은 색에 이름을 붙이는 자리라 넘긴다
    if (!stock && !(css && /^\s*--[\w-]+\s*:/.test(line))) for (const r of RULES) { const m = r.re.exec(line); if (m && !(r.not && r.not.test(line))) add(r, whole(line, m)); }
    if (css) return;
    const copies = [...line.matchAll(/>([^<>{}]*[\p{L}\p{Extended_Pictographic}][^<>{}]*)</gu)].map((m) => m[1]);
    if (/^[^<>{}=;()]*[가-힣][^<>{}=;]*$/.test(line)) copies.push(line);
    for (const m of line.matchAll(/\b(?:title|label|placeholder|description|alt|aria-label)=["']([^"']+)["']/g)) copies.push(m[1]);
    const buttons = new Set([...line.matchAll(/>([^<>{}]+)<\/button>/gi)].map((m) => m[1]));
    for (const c of copies) for (const s of SLOP) if ((!s.buttonOnly || buttons.has(c)) && s.re.test(c.trim())) add({ id: `copy-${s.id}`, level: s.level, say: `${s.why} → ${s.instead}` }, c);
  });
  return out;
}

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return SKIP.has(e.name) || e.name.startsWith(".") ? [] : files(join(dir, e.name));
    return EXTS.includes(extname(e.name)) ? [join(dir, e.name)] : [];
  });
}

export function check(paths = []) {
  const out = [];
  const list = paths.length ? paths.map((p) => resolve(p)).filter((p) => existsSync(p) && EXTS.includes(extname(p)) && !relative(ROOT, p).startsWith("design")) : files(ROOT);
  for (const f of list) {
    const rel = relative(ROOT, f);
    if (rel.split("/").some((d) => SKIP.has(d))) continue;
    // shadcn 이 준 부품은 모양 규칙을 보지 않는다(테마가 입혀진다)
    out.push(...checkText(readFileSync(f, "utf8"), rel, { stock: Boolean(CONFIG.stockDir) && rel.startsWith(CONFIG.stockDir + "/") }));
  }
  const theme = join(ROOT, "design/theme.css");
  if (!existsSync(theme)) out.push({ file: "design/theme.css", line: 1, rule: "theme", level: "error", hit: "없음", say: "디자인을 다시 적용한다" });
  else if (createHash("sha256").update(readFileSync(theme)).digest("hex") !== CONFIG.themeHash) out.push({ file: "design/theme.css", line: 1, rule: "theme", level: "error", hit: "직접 고침", say: "생성 파일이다. 시안에서 고치고 다시 적용한다" });
  if (CONFIG.css && !(existsSync(join(ROOT, CONFIG.css)) && readFileSync(join(ROOT, CONFIG.css), "utf8").includes("design/theme.css"))) out.push({ file: CONFIG.css, line: 1, rule: "theme", level: "error", hit: "불러오지 않음", say: "design/theme.css 를 @import 한다" });
  if (CONFIG.preset) {
    const cfg = ["js", "cjs", "mjs", "ts"].map((e) => join(ROOT, `tailwind.config.${e}`)).find(existsSync);
    if (!cfg || !readFileSync(cfg, "utf8").includes("tailwind-preset")) out.push({ file: "tailwind.config", line: 1, rule: "theme", level: "error", hit: "연결 안 됨", say: "presets 에 ./design/tailwind-preset.cjs 를 넣는다" });
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const found = check(process.argv.slice(2));
  for (const p of found) console.log(`${p.level === "error" ? "틀림" : "살필 것"}  ${p.file}:${p.line}  [${p.rule}] ${p.hit}\n        ${p.say}`);
  const errors = found.filter((p) => p.level === "error").length;
  console.log(found.length ? `\n틀림 ${errors} · 살필 것 ${found.length - errors}` : "어긋난 것이 없다");
  process.exit(errors ? 1 : 0);
}
