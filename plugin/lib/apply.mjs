// 정한 디자인을 프로젝트에 넣는다. 처음 넣기 전 CSS 를 남겨 두고, unapply 로 되돌린다
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join, dirname, relative, extname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build, contrastFails } from "./system.mjs";
import { themeCss, fontsCss, tailwindPreset } from "./theme.mjs";
import { fontLoad } from "./fonts.mjs";
import { designMd, componentsMd, decisionsMd, skillMd, agentNote, missingParts } from "./docs.mjs";
import { load, current } from "./session.mjs";
import { SLOP } from "../engine/content/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hash = (s) => createHash("sha256").update(s).digest("hex");
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null);
const put = (p, s) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };
const configOf = (root, name) => ["ts", "mts", "js", "mjs", "cjs"].map((e) => read(join(root, `${name}.${e}`))).find(Boolean) ?? "";
const START = "<!-- design:시작 -->";
const END = "<!-- design:끝 -->";
const SCRIPT = "node design/check.mjs";

/** 우리가 정하는 변수를 원래 CSS 에서 걷어 내고 theme.css 를 불러오게 한다 */
export function patchCss(css, { owned, imports, dropFonts }) {
  const removed = [];
  const strip = (body, mine) => body.replace(/^[ \t]*--([\w-]+)\s*:[^;]*;[ \t]*(?:\/\*.*?\*\/)?[ \t]*\n?/gm, (line, name) => (mine(name) ? (removed.push(name), "") : line));
  let out = css.replace(/([ \t]*)(:root|\.dark|\[data-theme=["']?dark["']?\])\s*\{([^{}]*)\}\n?/g, (all, ind, sel, body) => {
    const next = strip(body, (n) => owned.has(n) || n === "radius");
    if (next === body) return all;
    return next.trim() ? `${ind}${sel} {${next.startsWith("\n") ? "" : "\n"}${next}}\n` : "";
  });
  out = out.replace(/@theme(\s+inline)?\s*\{([^{}]*)\}\n?/g, (all, inline, body) => {
    const next = strip(body, (n) => (n.startsWith("color-") && owned.has(n.slice(6))) || /^(font-(sans|heading|mono)|radius-|shadow-(xs|sm|md|lg|xl)$|spacing$)/.test(n));
    if (next === body) return all;
    return next.trim() ? `@theme${inline ?? ""} {${next.startsWith("\n") ? "" : "\n"}${next}}\n` : "";
  });
  const fonts = [];
  if (dropFonts) out = out.replace(/^@import\s+["'](@fontsource[^"']+)["'];[ \t]*\n/gm, (l, p) => (fonts.push(p), ""));
  // "design/x.css" 와 "./design/x.css" 는 같은 파일
  const lines = imports.filter((i) => !new RegExp(`@import\\s+(?:url\\()?["']?(?:\\./)?${i.replace(/^\.\//, "").replaceAll(".", "\\.")}["']`).test(out)).map((i) => `@import "${i}";`).join("\n");
  if (lines) {
    const all = [...out.matchAll(/^@import\s[^;]+;[ \t]*$/gm)];
    const at = all.length ? all.at(-1).index + all.at(-1)[0].length : (/^@charset[^;]+;/.exec(out)?.[0].length ?? 0);
    out = `${out.slice(0, at)}${at ? "\n" : ""}${lines}${at ? "" : "\n\n"}${out.slice(at)}`;
  }
  if (removed.length) out = out.replace(/^@layer base\s*\{\s*\}\n?/gm, "");
  return { css: out.replace(/\n{3,}/g, "\n\n"), removed: [...new Set(removed)], fonts };
}

function section(text, body) {
  const block = `${START}\n${body}\n${END}`;
  if (text === null) return `${block}\n`;
  const i = text.indexOf(START);
  const j = text.indexOf(END);
  if (i >= 0 && j > i) return text.slice(0, i) + block + text.slice(j + END.length);
  return `${text.trimEnd()}\n\n${block}\n`;
}

function checker(project, theme) {
  const config = { css: project.css, stockDir: project.shadcn ? project.componentsDir : null, preset: project.tailwind === 3, themeHash: hash(theme) };
  const hard = new Set(["hype", "empty-promise", "something-wrong", "oops", "click-here", "emoji"]);
  const slop = SLOP.map((s) => `\n  { id: ${JSON.stringify(s.id)}, level: "${hard.has(s.id) ? "error" : "warn"}", ${s.buttonOnly ? "buttonOnly: true, " : ""}re: ${s.re}, why: ${JSON.stringify(s.why)}, instead: ${JSON.stringify(s.instead)} },`).join("");
  // 바꿔 넣을 글에 $ 가 있어도 그대로 들어가게 함수로 넣는다
  return readFileSync(join(here, "../assets/check.template.mjs"), "utf8").replace("/*CONFIG*/{}", () => JSON.stringify(config)).replace("/*SLOP*/", () => slop + "\n");
}

export function apply(root, project, { design: given } = {}) {
  const session = load(root);
  const design = given ?? (session?.versions.length ? current(session).design : JSON.parse(read(join(root, "design/design.json")) ?? "null"));
  if (!design) throw new Error("적용할 디자인이 없어요. 시안에서 안을 먼저 고르세요");
  const built = build(design);
  const fails = contrastFails(built);
  if (fails.length) throw new Error(`글자가 안 읽히는 곳이 있어 멈췄어요: ${fails.map((f) => `${f.mode} ${f.fg}/${f.bg} ${f.ratio}`).join(", ")}`);
  const theme = themeCss(built, project);
  const load_ = fontLoad(built.identity.type.pair);
  const files = {
    "design/design.json": JSON.stringify(design, null, 2) + "\n",
    "design/theme.css": theme,
    "design/fonts.css": fontsCss(built, project),
    "design/DESIGN.md": designMd(design, built, project),
    "design/components.md": componentsMd(design, project),
    "design/decisions.md": decisionsMd(session, design),
    "design/check.mjs": checker(project, theme),
    ".claude/skills/design-system/SKILL.md": skillMd(design, project),
  };
  if (project.tailwind === 3) files["design/tailwind-preset.cjs"] = tailwindPreset(built, project);
  if (!project.tailwind) files["design/components.css"] = readFileSync(join(here, "../assets/components.css"), "utf8");

  const todo = [];
  const manifestPath = join(root, "design/studio/applied.json");
  const manifest = JSON.parse(read(manifestPath) ?? "null") ?? { css: null, files: {} };
  let cssReport = null;
  if (project.css) {
    const path = join(root, project.css);
    const before = read(path);
    const rel = (f) => { const r = relative(dirname(path), join(root, f)); return r.startsWith(".") ? r : `./${r}`; };
    const imports = ["design/fonts.css", "design/theme.css", ...(project.tailwind ? [] : ["design/components.css"])].map(rel);
    const r = patchCss(before, { owned: new Set([...Object.keys(built.light), ...Object.keys(built.static)]), imports, dropFonts: project.bundler });
    if (!manifest.css || manifest.css.path !== project.css) manifest.css = { path: project.css, original: before };
    if (r.css !== before) put(path, r.css);
    manifest.css.hash = hash(r.css);
    cssReport = { path: project.css, moved: r.removed.length, fonts: r.fonts };
    const drop = r.fonts.map((f) => f.split("/").slice(0, 2).join("/")).filter((f) => !load_.packages.includes(f));
    if (drop.length) todo.push(`안 쓰게 된 글꼴 패키지: ${[...new Set(drop)].join(", ")}`);
  } else todo.push("불러올 CSS 파일을 찾지 못했어요. 첫 화면에서 design/fonts.css·design/theme.css 를 불러오세요");
  if (project.tailwind === 3) {
    const config = configOf(root, "tailwind.config");
    const esm = /^export default/m.test(config);
    if (!config.includes("tailwind-preset")) todo.push(`tailwind.config 의 presets 에 ${esm ? 'design/tailwind-preset.cjs 를 import 해서(import design from "./design/tailwind-preset.cjs")' : 'require("./design/tailwind-preset.cjs") 를'} 넣고, theme.extend 에 있던 같은 이름의 색·모서리·글꼴은 지운다`);
    // Tailwind 4 는 간격 단위를 바꿔 높이를 맞추지만, 3 은 간격이 화면 배치에도 쓰여 부품에서 맞춘다
    const h = (k) => { const px = parseInt(built.static[`control-${k}`], 10); return `h-${px / 4}(${px}px)`; };
    if (project.button?.step && project.button.step * 4 !== parseInt(built.static["control-md"], 10)) todo.push(`부품 높이를 정한 값으로 맞춘다: 버튼 기본 ${h("md")}·작게 ${h("sm")}·크게 ${h("lg")}, 입력 칸과 고르기 ${h("lg")}. 지금 버튼 기본은 h-${project.button.step}(${project.button.step * 4}px)`);
  }
  if (project.tailwind && project.merge && !project.merge.ready) {
    const { tool, path, direct } = project.merge;
    const sizes = '({ extend: { classGroups: { "font-size": [{ text: ["heading", "title"] }] } } })';
    todo.push(`${path} 의 ${tool === "cn" ? `cn 을 createCn${sizes} 로 만든 것으로 바꾼다(import { createCn } from "cn/config")` : `twMerge 를 extendTailwindMerge${sizes} 로 만든 것으로 바꾼다`}. 그대로 두면 text-heading·text-title 이 글자색과 함께 쓰일 때 지워진다${direct ? `. "${tool}" 을 바로 부르는 다른 파일 ${direct}개도 이 파일의 것을 쓰게 한다` : ""}`);
  }
  if (project.framework === "next") todo.push("app/layout 의 next/font 글꼴은 이제 쓰지 않는다. 지운다");

  // 한글 웹폰트는 작은 조각 수십 개라, 그대로 두면 빌드가 조각을 CSS 안에 박아 첫 화면이 늦어진다
  if (project.vite && load_.packages.some((p) => p.startsWith("@fontsource/")) && !/assetsInlineLimit/.test(configOf(root, "vite.config") + configOf(root, "astro.config"))) todo.push("Vite 설정의 build 에 assetsInlineLimit: (file) => (/\\.woff2?$/.test(file) ? false : undefined) 를 넣는다(글꼴 조각이 CSS 에 박히지 않게)");

  for (const [f, body] of Object.entries(files)) { put(join(root, f), body); manifest.files[f] = hash(body); }
  const agents = ["CLAUDE.md", ...(existsSync(join(root, "AGENTS.md")) ? ["AGENTS.md"] : [])];
  const touched = [...agents];
  for (const f of agents) put(join(root, f), section(read(join(root, f)), agentNote()));
  const pkgText = read(join(root, "package.json"));
  if (pkgText) {
    const pkg = JSON.parse(pkgText);
    if (!pkg.scripts?.["design:check"]) {
      pkg.scripts = { ...pkg.scripts, "design:check": SCRIPT };
      put(join(root, "package.json"), JSON.stringify(pkg, null, /^(\s+)"/m.exec(pkgText)?.[1] ?? 2) + "\n");
      touched.push("package.json");
    }
  }
  // 원래 있던 글꼴 패키지는 빼고 적어 둔다(되돌릴 때 알려 주려고)
  const had = JSON.parse(pkgText ?? "{}");
  manifest.packages ??= project.bundler ? load_.packages.filter((n) => !had.dependencies?.[n] && !had.devDependencies?.[n]) : [];
  put(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  const install = project.bundler ? { npm: ["npm", "install"], pnpm: ["pnpm", "add"], yarn: ["yarn", "add"], bun: ["bun", "add"] }[project.packageManager].concat(load_.packages) : null;
  return { files: [...Object.keys(files), ...touched], css: cssReport, install, ...(install ? {} : { fonts: "글꼴은 design/fonts.css 가 웹 주소에서 불러온다" }), missing: project.shadcn ? missingParts(design, project) : [], todo };
}

/** 적용한 뒤 CSS 를 고쳤으면 아무것도 건드리지 않고 알린다. force 면 고친 CSS 를 따로 남기고 되돌린다 */
export function unapply(root, { force = false } = {}) {
  const path = join(root, "design/studio/applied.json");
  const manifest = JSON.parse(read(path) ?? "null");
  if (!manifest) throw new Error("적용한 기록이 없어요");
  const restored = [];
  const kept = [];
  let saved = null;
  if (manifest.css) {
    const p = join(root, manifest.css.path);
    const now = read(p) ?? "";
    if (hash(now) !== manifest.css.hash) {
      if (!force) return { ok: false, restored, kept, why: `${manifest.css.path} 를 적용한 뒤에 고쳤어요. 되돌리면 그 고침도 사라져서 아무것도 바꾸지 않았어요. 그래도 되돌리려면 unapply --force(지금 파일은 design/studio 에 남겨요)` };
      saved = `design/studio/before-unapply${extname(p)}`;
      put(join(root, saved), now);
    }
    put(p, manifest.css.original);
    restored.push(manifest.css.path);
  }
  for (const [f, h] of Object.entries(manifest.files)) {
    if (f === "design/design.json") continue;
    const p = join(root, f);
    if (!existsSync(p)) continue;
    if (hash(read(p)) === h) { rmSync(p); restored.push(f); } else kept.push(`${f}(고쳐져 있어 그대로 둠)`);
  }
  const skill = join(root, ".claude/skills/design-system");
  if (existsSync(skill) && !readdirSync(skill).length) rmSync(skill, { recursive: true });
  for (const f of ["CLAUDE.md", "AGENTS.md"]) {
    const t = read(join(root, f));
    const i = t?.indexOf(START) ?? -1;
    if (i < 0) continue;
    const rest = (t.slice(0, i).trimEnd() + "\n" + t.slice(t.indexOf(END) + END.length).trimStart()).trim();
    if (rest) put(join(root, f), rest + "\n"); else rmSync(join(root, f));
    restored.push(f);
  }
  const pkgText = read(join(root, "package.json"));
  if (pkgText) {
    const pkg = JSON.parse(pkgText);
    if (pkg.scripts?.["design:check"] === SCRIPT) { delete pkg.scripts["design:check"]; put(join(root, "package.json"), JSON.stringify(pkg, null, /^(\s+)"/m.exec(pkgText)?.[1] ?? 2) + "\n"); restored.push("package.json"); }
  }
  rmSync(path);
  const fonts = manifest.packages?.filter((n) => { const j = JSON.parse(read(join(root, "package.json")) ?? "{}"); return j.dependencies?.[n]; }) ?? [];
  return { ok: true, restored, kept, ...(saved ? { saved } : {}), ...(fonts.length ? { todo: [`글꼴 패키지는 남아 있어요. 안 쓰면 지우세요: ${fonts.join(", ")}`] } : {}) };
}
