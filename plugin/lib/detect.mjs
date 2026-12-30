// 프로젝트 읽기: 쓰는 기술, 이미 있는 색·글꼴·부품. 파일은 바꾸지 않는다
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative, basename, extname } from "node:path";

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "out", "coverage", "design", ".claude", "vendor", ".turbo", ".svelte-kit", ".astro"]);
const read = (p) => { try { return readFileSync(p, "utf8"); } catch { return null; } };

const json = (p) => { const t = read(p); if (t === null) return null; try { return JSON.parse(t); } catch { throw new Error(`${p} 를 읽지 못했어요(JSON 형식 오류)`); } };

export function findRoot(cwd) {
  let d = cwd;
  for (;;) {
    if (existsSync(join(d, "design/design.json")) || existsSync(join(d, "design/studio/session.json")) || existsSync(join(d, "package.json")) || existsSync(join(d, ".git"))) return d;
    const up = dirname(d);
    if (up === d) return cwd;
    d = up;
  }
}

export function walk(root, exts, limit = 3000) {
  const out = [];
  const stack = [root];
  while (stack.length && out.length < limit) {
    const d = stack.pop();
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!SKIP.has(e.name) && !e.name.startsWith(".")) stack.push(join(d, e.name)); }
      else if (e.isFile() && exts.includes(extname(e.name))) out.push(join(d, e.name));
    }
  }
  return out.sort();
}

const major = (range) => { const m = /(\d+)/.exec(range ?? ""); return m ? Number(m[1]) : null; };
function tailwindVersion(root, deps) {
  for (let d = root; ; d = dirname(d)) {
    const v = json(join(d, "node_modules/tailwindcss/package.json"))?.version;
    if (v) return major(v);
    if (dirname(d) === d) break;
  }
  return major(deps.tailwindcss);
}

const FRAMEWORKS = [["next", "next"], ["astro", "astro"], ["@sveltejs/kit", "svelte"], ["svelte", "svelte"], ["nuxt", "vue"], ["vue", "vue"], ["@react-router/dev", "react-router"], ["react", "react"]];
const CSS_GUESS = ["src/index.css", "src/app/globals.css", "app/globals.css", "src/styles/globals.css", "src/styles/global.css", "src/app.css", "app/app.css", "styles/globals.css", "src/style.css", "src/styles.css", "style.css", "styles.css", "css/style.css"];

function mainCss(root, shadcn, tailwind) {
  if (shadcn?.tailwind?.css && existsSync(join(root, shadcn.tailwind.css))) return shadcn.tailwind.css;
  if (tailwind) {
    const hit = walk(root, [".css"]).find((f) => /@import\s+["']tailwindcss["']|@tailwind\s+base/.test(read(f) ?? ""));
    if (hit) return relative(root, hit);
  }
  return CSS_GUESS.find((p) => existsSync(join(root, p))) ?? null;
}

function darkMode(css, root, shadcn, tailwind) {
  const custom = /@custom-variant\s+dark\s+\(([^;]+)\);/.exec(css ?? "")?.[1];
  if (custom) {
    const attr = /\[(data-[\w-]+)=["']?(\w+)["']?\]/.exec(custom);
    return attr ? `[${attr[1]}="${attr[2]}"]` : ".dark";
  }
  if (tailwind === 3) {
    const cfg = ["js", "cjs", "mjs", "ts"].map((e) => read(join(root, `tailwind.config.${e}`))).find(Boolean) ?? "";
    if (/darkMode\s*:\s*(\[\s*)?["'](class|selector)["']/.test(cfg)) return ".dark";
  }
  if (shadcn || /(^|\n)\s*\.dark\s*\{/.test(css ?? "")) return ".dark";
  if (/\[data-theme=["']?dark["']?\]/.test(css ?? "")) return '[data-theme="dark"]';
  return "media";
}

function components(root, shadcn) {
  const dirs = [];
  if (shadcn?.aliases?.ui) {
    const tail = shadcn.aliases.ui.replace(/^[@~#]\//, "");
    dirs.push(join(root, "src", tail), join(root, tail), join(root, "app", tail));
  }
  dirs.push(join(root, "src/components/ui"), join(root, "components/ui"), join(root, "src/components"), join(root, "components"), join(root, "src/lib/components"), join(root, "app/components"));
  const dir = dirs.find((d) => existsSync(d) && statSync(d).isDirectory());
  if (!dir) return { dir: null, list: [] };
  const list = readdirSync(dir, { withFileTypes: true })
    .filter((e) => (e.isFile() && /\.(tsx|jsx|vue|svelte|astro)$/.test(e.name) && !/\.(test|spec|stories)\./.test(e.name)) || (e.isDirectory() && !e.name.startsWith(".") && e.name !== "ui"))
    .map((e) => ({ name: basename(e.name, extname(e.name)), path: relative(root, join(dir, e.name)) }));
  return { dir: relative(root, dir), list };
}

/** 부품 기본 높이의 간격 단위 수(h-8 → 8)와 모서리 단계(rounded-lg → lg) */
function buttonShape(root, list) {
  const src = read(join(root, list.find((c) => c.name.toLowerCase() === "button")?.path ?? "없음"));
  if (!src) return null;
  const h = /default:\s*["'`\n\s]*h-(\d+)/.exec(src)?.[1] ?? /\bh-(\d+)\b/.exec(src)?.[1];
  const r = /\brounded-(sm|md|lg|xl|full)\b/.exec(src)?.[1];
  return { step: h ? Number(h) : null, radius: r ?? null };
}

/** 클래스를 합치는 도구(tailwind-merge 또는 cn)를 부르는 파일. 우리가 더한 글자 크기 이름을 알려 줘야 색 이름으로 오해하지 않는다 */
function mergeFile(root, deps) {
  const tool = ["tailwind-merge", "cn"].find((n) => deps[n]);
  if (!tool) return null;
  const from = new RegExp(`from\\s+["']${tool}(?:/config)?["']`);
  const hits = walk(root, [".ts", ".tsx", ".js", ".jsx", ".mjs"]).filter((f) => from.test(read(f) ?? ""));
  // 부품마다 도구를 바로 부르는 프로젝트도 있다. 우리가 고칠 곳은 그것을 다시 내보내는 파일
  const hit = hits.find((f) => /export/.test(read(f)) && !/[jt]sx$/.test(f)) ?? hits[0];
  return hit ? { tool, path: relative(root, hit), direct: hits.length - 1, ready: hits.length === 1 && /["']heading["']/.test(read(hit)) } : null;
}

function existingLook(css, root) {
  const root0 = /:root\s*\{([^}]*)\}/.exec(css ?? "")?.[1] ?? "";
  const vars = Object.fromEntries([...root0.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const files = walk(root, [".tsx", ".jsx", ".vue", ".svelte", ".astro", ".html", ".css"], 400);
  const colors = new Map();
  let ko = 0;
  for (const f of files) {
    const t = read(f) ?? "";
    ko += (t.match(/[가-힣]/g) ?? []).length;
    for (const m of t.matchAll(/#[0-9a-fA-F]{6}\b|\b(?:bg|text|border|from|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g)) colors.set(m[0], (colors.get(m[0]) ?? 0) + 1);
  }
  return {
    vars: Object.fromEntries(["primary", "background", "foreground", "accent", "radius"].filter((k) => vars[k]).map((k) => [k, vars[k]])),
    colorsInCode: [...colors].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([value, count]) => ({ value, count })),
    lang: ko > 40 || files.some((f) => /<html[^>]*\slang=["'{]*ko\b/.test(read(f) ?? "")) ? "ko" : "other",
  };
}

export function detect(cwd) {
  const root = findRoot(cwd);
  const pkg = json(join(root, "package.json"));
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const shadcn = json(join(root, "components.json"));
  const tailwind = deps.tailwindcss || shadcn ? tailwindVersion(root, deps) : null;
  const cssPath = mainCss(root, shadcn, tailwind);
  const css = cssPath ? read(join(root, cssPath)) : null;
  const comps = components(root, shadcn);
  const readme = read(join(root, "README.md"));
  const pm = [["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lock", "bun"], ["bun.lockb", "bun"]].find(([f]) => existsSync(join(root, f)))?.[1] ?? "npm";
  return {
    root, name: pkg?.name ?? basename(root), about: pkg?.description ?? readme?.split("\n").filter((l) => l.trim()).slice(0, 4).join(" ").slice(0, 300) ?? null,
    framework: FRAMEWORKS.find(([d]) => deps[d])?.[1] ?? "none",
    bundler: Boolean(pkg && (deps.vite || deps.next || deps.astro || deps.webpack || deps["@sveltejs/kit"] || deps.nuxt || deps["react-scripts"] || deps["@react-router/dev"] || deps.parcel)),
    vite: Boolean(deps.vite || deps.astro || deps["@sveltejs/kit"] || deps.nuxt || deps["@react-router/dev"]),
    packageManager: pkg ? pm : null, tailwind, shadcn: Boolean(shadcn), css: cssPath, dark: darkMode(css, root, shadcn, tailwind),
    hslTriplets: tailwind === 3 && /--background:\s*[\d.]+\s+[\d.]+%\s+[\d.]+%/.test(css ?? ""),
    components: comps.list, componentsDir: comps.dir, button: buttonShape(root, comps.list), merge: mergeFile(root, deps),
    existing: existingLook(css, root),
    designed: existsSync(join(root, "design/design.json")), session: existsSync(join(root, "design/studio/session.json")),
  };
}
