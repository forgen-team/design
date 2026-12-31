import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, relative } from "node:path";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer, request } from "node:http";
import { TERMS, SITUATIONS } from "../lib/terms.mjs";
import { recommend } from "../lib/recommend.mjs";
import { build, contrastFails, diff, patchIdentity } from "../lib/system.mjs";
import { starts } from "../lib/start.mjs";
import { nameOf } from "../lib/words.mjs";
import { aiLook, differences } from "../lib/look.mjs";
import { detect } from "../lib/detect.mjs";
import * as session from "../lib/session.mjs";
import { apply, unapply, patchCss } from "../lib/apply.mjs";
import { serve } from "../studio/server.mjs";
import { coveringArray, toIdentity, TYPE_PAIRS } from "../engine/identity/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const PRODUCT = { name: "콩마루", summary: "동네 두부 가게 예약 주문", users: "퇴근길 이웃", kind: "site", keep: [], avoid: [] };
const TOFU = { id: "tofu", name: "콩물", why: "불린 콩의 색", identity: { accent: { hue: 125, chroma: "muted", scope: "standard" }, neutral: { tint: "paper", hue: 110 }, type: { pair: "do-hyeon", hierarchy: "statement" }, shape: "soft", surface: "fill", density: "comfortable" } };
const STEEL = { id: "steel", name: "압착기", why: "스테인리스 작업대", identity: { accent: { hue: 235, chroma: "muted", scope: "minimal" }, neutral: { tint: "tinted", hue: 235 }, type: { pair: "plex-kr", hierarchy: "size" }, shape: "square", surface: "rule", density: "compact" } };
const input = (over = {}) => structuredClone({ product: PRODUCT, screens: { home: "home.html" }, proposals: [TOFU, STEEL], ...over });
const html = () => '<h1 class="ds-title">오늘 두부</h1><button class="ds-btn ds-btn-primary">두 모 담기</button>';

const SHADCN_CSS = `@import "tailwindcss";
@import "@fontsource-variable/geist";

@custom-variant dark (&:is(.dark *));

@theme inline {
    --font-sans: 'Geist Variable', sans-serif;
    --color-primary: var(--primary);
    --color-mine: var(--mine);
    --radius-lg: var(--radius);
}

:root {
    --primary: oklch(0.205 0 0);
    --mine: #123456;
    --radius: 0.625rem;
}

.dark {
    --primary: oklch(0.922 0 0);
}

@layer base {
  body {
    @apply bg-background;
  }
}
`;
function project({ css = SHADCN_CSS, tailwind = "^4.3.0", shadcn = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), "design-plugin-"));
  const put = (p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };
  put("package.json", JSON.stringify({ name: "kong", scripts: { dev: "vite" }, dependencies: { react: "19", ...(tailwind ? { tailwindcss: tailwind } : {}) }, devDependencies: { vite: "8" } }, null, 2) + "\n");
  put("src/index.css", css);
  if (shadcn) {
    put("components.json", JSON.stringify({ tailwind: { css: "src/index.css" }, aliases: { ui: "@/components/ui" } }));
    put("src/components/ui/button.tsx", 'const b = cva("rounded-lg", { variants: { size: { default:\n "h-8 px-2" } } })');
    put("src/components/ui/dropdown-menu.tsx", 'const c = "bg-black/10"');
  }
  return { root, put };
}
const snapshot = (dir, base = dir) => Object.fromEntries(readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? Object.entries(snapshot(p, base)) : [[relative(base, p), readFileSync(p, "utf8")]]; }));

test("자립: 플러그인 안의 import 는 node 내장과 자기 파일뿐", () => {
  const files = Object.entries(snapshot(join(here, ".."))).filter(([f]) => /\.m?js$/.test(f));
  assert.ok(files.length > 20);
  for (const [f, text] of files) for (const m of text.matchAll(/^\s*(?:import|export)[^"'\n]*from\s+["']([^"']+)["']/gm)) assert.match(m[1], /^(node:|\.{1,2}\/)/, `${f} → ${m[1]}`);
});

test("용어·상황: 92개, 가리키는 id 가 모두 있고, 제품 종류에 따라 추천이 달라진다", () => {
  assert.equal(TERMS.length, 92);
  const ids = new Set(TERMS.map((t) => t.id));
  assert.equal(ids.size, 92);
  for (const s of SITUATIONS) for (const id of [...s.pick, ...s.skip]) assert.ok(ids.has(id), `${s.id} → ${id}`);
  for (const t of TERMS) assert.match(t.fit, /^[uca]{3}$/, t.id);
  const nav = (kind) => recommend("화면 이동", { kind }).matched.find((m) => m.id === "navigate").pick.map((p) => p.id);
  assert.ok(nav("app").includes("tabbar"));
  assert.ok(!nav("tool").includes("tabbar"));
  assert.equal(recommend("날짜 고르기").matched[0].id, "date");
  const del = recommend("글 삭제", { kind: "tool", components: [{ name: "DropdownMenu", path: "src/ui/DropdownMenu.tsx" }] }).matched[0];
  assert.deepEqual(del.pick[0].have, [{ name: "DropdownMenu", path: "src/ui/DropdownMenu.tsx" }]);
  assert.deepEqual(del.pick[1].add, ["sonner"]);
});

test("설정 조합 전부와 글꼴 짝 전부: 화면에서 겹치는 글자·바탕이 읽힌다", () => {
  for (const [i, r] of coveringArray().entries()) assert.deepEqual(contrastFails(build({ identity: toIdentity(r, i) })), [], JSON.stringify(r));
  for (const pair of Object.keys(TYPE_PAIRS)) assert.ok(build({ identity: { type: { pair } } }).static["title-weight"]);
});

test("바뀐 것: 모든 값에 사람이 읽을 이름이 있다", () => {
  const b = build({});
  for (const part of ["light", "dark", "static"]) for (const k of Object.keys(b[part])) assert.notEqual(nameOf(`${part}.${k}`, "tweaks").replace(/( 색)?\(.*\)$/, ""), k);
});

test("AI 룩: shadcn 기본·크림+명조+주황·보라는 막고, 브랜드 색이면 알리기만 한다", () => {
  const hard = (d) => aiLook(d).filter((w) => w.level === "hard").map((w) => w.id);
  assert.ok(hard({ identity: { accent: { hue: 200 }, neutral: { tint: "none" }, shape: "rounded" } }).includes("shadcn-default"));
  assert.ok(hard({ identity: { accent: { hue: 40, scope: "standard" }, neutral: { tint: "paper", hue: 85 }, type: { pair: "hahmlet" } } }).includes("cream-serif"));
  const violet = { identity: { accent: { hue: 285, chroma: "vivid", scope: "standard" } } };
  assert.ok(hard(violet).includes("violet-accent"));
  assert.ok(!hard({ ...violet, brand: "#6D4AFF" }).includes("violet-accent"));
  assert.deepEqual(hard({ identity: patchIdentity({}, TOFU.identity).identity }), []);
});

test("안 올리기: 비슷한 안·읽히지 않는 색은 막고, 다른 안은 올린다", () => {
  const { root } = project();
  const near = { ...structuredClone(TOFU), id: "near", identity: { ...TOFU.identity, accent: { hue: 130, chroma: "muted", scope: "standard" } } };
  assert.match(session.propose(root, input({ proposals: [TOFU, near] }), html).problems.join(), /비슷함/);
  const dim = { ...structuredClone(STEEL), tweaks: { light: { foreground: "#CCCCCC" } } };
  assert.match(session.propose(root, input({ proposals: [TOFU, dim] }), html).problems.join(), /안 읽힘/);
  assert.equal(session.load(root), null);
  assert.ok(session.propose(root, input(), html).ok);
  assert.ok(differences({ identity: TOFU.identity }, { identity: STEEL.identity }).length >= 5);
});

test("다듬기: 의견 3개가 설정·화면·기록에 남고, 되돌리면 의견이 다시 열린다", () => {
  const { root } = project();
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  const f = ["색이 세요", "더 촘촘하게", "목록을 줄로"].map((note) => session.addFeedback(root, { target: "v:1", screen: "home", path: "body > h1:nth-child(1)", label: "오늘 두부", note }));
  assert.deepEqual(f.map((x) => x.id), ["f1", "f2", "f3"]);
  const r = session.revise(root, { why: "차분하게", identity: { density: "compact" }, tweaks: { light: { brand: "#4A6B3A" } }, rules: [{ area: "화면 배치", text: "목록은 줄로" }], screens: { home: "x" }, feedback: f.map((x) => ({ id: x.id, reply: "고침" })) }, () => "<p>새 배치</p>");
  assert.ok(r.ok);
  assert.deepEqual(r.changes.map((c) => c.what), ["강조 색(밝게)", "촘촘함", "모서리", "규칙(화면 배치)", "화면 home"]);
  assert.equal(session.screenHtml(root, "v:1", "home"), html());
  assert.equal(session.screenHtml(root, "v:2", "home"), "<p>새 배치</p>");
  assert.ok(session.load(root).feedback.every((x) => x.status === "done" && x.v === 2));
  assert.equal(session.revise(root, { why: "흐리게", tweaks: { light: { foreground: "#DDDDDD" } } }, html).ok, false);
  assert.throws(() => session.revise(root, { why: "없음" }, html), /바뀐 것이 없어요/);
  session.revert(root, 1);
  const s = session.load(root);
  assert.deepEqual(s.versions.at(-1).design, s.versions[0].design);
  assert.equal(session.screenHtml(root, "v:3", "home"), html());
  assert.ok(s.feedback.every((x) => x.status === "open"));
});

test("적용과 되돌리기: 결과물이 모두 생기고, 되돌리면 처음과 똑같다", () => {
  const { root } = project();
  const before = snapshot(root);
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  const r = apply(root, detect(root));
  for (const f of ["design/design.json", "design/theme.css", "design/fonts.css", "design/DESIGN.md", "design/components.md", "design/decisions.md", "design/check.mjs", ".claude/skills/design-system/SKILL.md", "CLAUDE.md"]) assert.ok(existsSync(join(root, f)), f);
  const css = readFileSync(join(root, "src/index.css"), "utf8");
  assert.match(css, /@import "\.\.\/design\/fonts\.css";\n@import "\.\.\/design\/theme\.css";/);
  assert.ok(!/--primary|geist|--radius|\.dark \{/i.test(css), css);
  assert.match(css, /--mine: #123456/);
  assert.match(css, /--color-mine/);
  assert.match(css, /@layer base/);
  const theme = readFileSync(join(root, "design/theme.css"), "utf8");
  assert.match(theme, /\.dark \{\n {2}color-scheme: dark;/);
  assert.match(theme, /--spacing: 0\.3125rem/); // 버튼 h-8 이 40px 이 되게
  assert.deepEqual(r.install.slice(0, 2), ["npm", "install"]);
  assert.match(readFileSync(join(root, "design/components.md"), "utf8"), /src\/components\/ui\/dropdown-menu\.tsx/);
  assert.match(readFileSync(join(root, "design/decisions.md"), "utf8"), /압착기/);
  // 다시 적용해도 같은 결과
  const once = snapshot(root);
  apply(root, detect(root));
  assert.deepEqual(snapshot(root), once);
  assert.deepEqual(unapply(root).kept, []);
  const after = snapshot(root);
  for (const f of Object.keys(after)) if (f.startsWith("design/")) delete after[f];
  assert.deepEqual(after, before);
});

test("적용한 뒤 사용자가 고친 파일은 되돌리기가 지우지 않는다", () => {
  const { root, put } = project();
  session.propose(root, input(), html);
  session.choose(root, "steel");
  apply(root, detect(root));
  put("design/DESIGN.md", "내가 고친 문서");
  put("CLAUDE.md", `# 내 지침\n\n${readFileSync(join(root, "CLAUDE.md"), "utf8")}`);
  const r = unapply(root);
  assert.match(r.kept.join(), /DESIGN\.md/);
  assert.equal(readFileSync(join(root, "design/DESIGN.md"), "utf8"), "내가 고친 문서");
  assert.equal(readFileSync(join(root, "CLAUDE.md"), "utf8"), "# 내 지침\n");
});

test("Tailwind 3 와 일반 CSS 도 넣는다", () => {
  const v3 = project({ tailwind: "^3.4.0", css: "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n@layer base {\n  :root {\n    --background: 0 0% 100%;\n    --primary: 222 47% 11%;\n  }\n}\n" });
  session.propose(v3.root, input(), html);
  session.choose(v3.root, "tofu");
  const a = apply(v3.root, detect(v3.root));
  assert.ok(a.todo.some((t) => t.includes("tailwind-preset")));
  assert.match(readFileSync(join(v3.root, "design/theme.css"), "utf8"), /--primary: [\d.]+ [\d.]+% [\d.]+%;/);
  assert.match(readFileSync(join(v3.root, "design/tailwind-preset.cjs"), "utf8"), /hsl\(var\(--primary\) \/ <alpha-value>\)/);
  const plain = project({ tailwind: null, shadcn: false, css: "body { margin: 0; }\n" });
  session.propose(plain.root, input(), html);
  session.choose(plain.root, "tofu");
  apply(plain.root, detect(plain.root));
  assert.match(readFileSync(join(plain.root, "src/index.css"), "utf8"), /^@import "\.\.\/design\/fonts\.css";\n@import "\.\.\/design\/theme\.css";\n@import "\.\.\/design\/components\.css";/);
  assert.match(readFileSync(join(plain.root, "design/theme.css"), "utf8"), /prefers-color-scheme: dark/);
});

test("patchCss: 넣을 것이 없으면 그대로", () => {
  const same = '@import "design/theme.css";\n';
  assert.equal(patchCss(same, { owned: new Set(), imports: ["./design/theme.css"], dropFonts: false }).css, same);
  assert.equal(patchCss(".a { color: red; }\n", { owned: new Set(["primary"]), imports: [], dropFonts: false }).css, ".a { color: red; }\n");
});

test("검사: 어긋난 색·그라데이션·문구를 잡고, 정상 코드와 까닭을 적은 줄은 넘긴다", async () => {
  const { root, put } = project();
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  apply(root, detect(root));
  const { checkText } = await import(pathToFileURL(join(root, "design/check.mjs")).href);
  const rules = (t, f = "a.tsx") => checkText(t, f).map((x) => x.rule);
  assert.deepEqual(rules('<div className="bg-blue-500 text-white">'), ["palette"]);
  assert.deepEqual(rules('<div style={{ color: "#ff0000" }}>'), ["raw-color"]);
  assert.deepEqual(rules("a { background: #fff; }", "a.css"), ["raw-color"]);
  assert.deepEqual(rules('<div className="bg-linear-to-r from-primary">'), ["gradient"]);
  assert.deepEqual(rules("<h1>손쉽게 주문하세요</h1>"), ["copy-hype"]);
  assert.deepEqual(rules("<Button>확인</Button>"), ["copy-bare-confirm"]);
  assert.deepEqual(rules("<span>확인</span>"), []);
  for (const ok of ['<a href="#menu">메뉴</a>', '<div className="bg-primary text-title rounded-xl">두부 두 모</div>', "// 옛 색 #ff0000", '<a href="/a#123456">글</a>', "const n = rows.filter((x) => x > 3 && x < 9)"]) assert.deepEqual(rules(ok), [], ok);
  assert.deepEqual(rules('// design-ignore: 지도 회사 로고 색\n<i style="color:#03C75A">'), []);
  assert.equal(spawnSync("node", ["design/check.mjs"], { cwd: root }).status, 0);
  put("src/Bad.tsx", '<p className="text-gray-500">두부</p>');
  const bad = spawnSync("node", ["design/check.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /src\/Bad\.tsx:1 {2}\[palette\]/);
  put("design/theme.css", "/* 고침 */");
  assert.match(spawnSync("node", ["design/check.mjs"], { cwd: root, encoding: "utf8" }).stdout, /직접 고침/);
});

test("시안 서버: 다른 출처의 쓰기와 다른 호스트를 막고, 고르기·의견·정하기가 된다", async () => {
  const { root } = project();
  session.propose(root, input(), html);
  const { server, url } = await serve(root, 0);
  const port = Number(new URL(url).port);
  const call = (method, path, body, headers = {}) => new Promise((ok, no) => {
    const r = request({ host: "127.0.0.1", port, method, path, headers: { "content-type": "application/json", origin: url, ...headers } }, (res) => { let t = ""; res.on("data", (c) => (t += c)); res.on("end", () => ok({ status: res.statusCode, text: t, headers: res.headers })); });
    r.on("error", no);
    r.end(body && JSON.stringify(body));
  });
  try {
    assert.equal((await call("POST", "/choose", { id: "tofu" }, { origin: "https://evil.example" })).status, 403);
    assert.equal((await call("GET", "/state", null, { host: "evil.example:80" })).status, 403);
    assert.equal((await call("GET", "/frame?target=p:tofu&screen=../../session&theme=light")).status, 400);
    const f = await call("GET", "/frame?target=p:tofu&screen=home&theme=dark");
    assert.match(f.text, /color-scheme:dark/);
    assert.match(f.headers["content-security-policy"], /script-src 'self'/);
    assert.equal((await call("POST", "/approve")).status, 400);
    assert.equal((await call("POST", "/choose", { id: "tofu" })).status, 200);
    assert.equal((await call("POST", "/send")).status, 400);
    assert.equal((await call("POST", "/feedback", { target: "v:1", screen: "home", path: "body", note: "좋아요" })).status, 200);
    assert.equal((await call("POST", "/send")).status, 200);
    assert.equal((await call("POST", "/approve")).status, 200);
    assert.deepEqual(session.load(root).events.map((e) => e.type), ["chosen", "feedback", "approved"]);
  } finally { server.close(); }
});

test("명령: 확정하지 않은 시안은 넣지 않는다", () => {
  const { root } = project();
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  const cli = join(here, "../cli.mjs");
  const r = spawnSync("node", [cli, "apply"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /확정하지 않은/);
  assert.equal(JSON.parse(execFileSync("node", [cli, "detect"], { cwd: root, encoding: "utf8" })).tailwind, 4);
});

test("테마: 상자를 안 쓰는 디자인이면 shadcn 카드도 윗선만 남고, 글꼴 조각을 박지 않게 할 일로 알린다", () => {
  const { root } = project();
  session.propose(root, input(), html);
  session.choose(root, "steel");
  apply(root, detect(root));
  assert.match(readFileSync(join(root, "design/theme.css"), "utf8"), /\[data-slot="card"\] \{[^}]*border-top: var\(--box-top\)/);
  const { root: other } = project();
  session.propose(other, input(), html);
  session.choose(other, "tofu");
  const r = apply(other, detect(other));
  assert.doesNotMatch(readFileSync(join(other, "design/theme.css"), "utf8"), /border-top: var\(--box-top\)/);
  assert.match(r.todo.join(), /assetsInlineLimit/);
});

test("시안: 다시 올리면 예전 화면이 섞이지 않고, 적은 차례대로 보인다", () => {
  const { root } = project();
  session.propose(root, input({ screens: { "옛 화면": "a", home: "b" } }), html);
  session.propose(root, input({ screens: { "주문하기": "a", "가게": "b" } }), html);
  assert.deepEqual(session.screenNames(session.load(root), "p:tofu"), ["주문하기", "가게"]);
  assert.throws(() => session.propose(root, input({ screens: { "../x": "a" } }), html), /화면 이름/);
  session.choose(root, "tofu");
  session.revise(root, { why: "촘촘", identity: { density: "compact" }, screens: { "빈 화면": "c" } }, html);
  assert.deepEqual(session.screenNames(session.load(root), "v:2"), ["주문하기", "가게", "빈 화면"]);
});

const V3_CSS = "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n@layer base {\n  :root {\n    --primary: 222 47% 11%;\n  }\n}\n";

test("세부 조정: 강조 색 하나를 바꾸면 같은 색을 쓰던 자리가 함께 바뀌고 읽힌다", () => {
  const identity = patchIdentity({}, TOFU.identity).identity;
  const before = build({ identity });
  for (const [name, hex] of [["primary", "#1F4D7A"], ["brand", "#1F4D7A"], ["brand", "#7FB2E5"]]) {
    const b = build({ identity, tweaks: { light: { [name]: hex } } });
    const stale = Object.keys(b.light).filter((k) => before.light[k] === before.light[name] && b.light[k] === before.light[name]);
    assert.deepEqual(stale.filter((k) => name === "primary" || !k.includes("primary")), [], `${name} ${hex}`);
    if (name === "brand") assert.equal(b.light.primary, before.light.primary);
    assert.deepEqual(contrastFails(b), [], `${name} ${hex}`);
  }
  const own = build({ identity, tweaks: { light: { primary: "#1F4D7A", ring: "#17181A" } } });
  assert.equal(own.light.ring, "#17181A");
  // 처음 조정한 값도 앞 값을 보여 준다
  assert.equal(diff({ identity, tweaks: {}, rules: [] }, { identity, tweaks: { light: { primary: "#1F4D7A" } }, rules: [] })[0].from, before.light.primary);
  assert.match(build({ identity, tweaks: { static: { "size-xs": "1rem" } } }).notices.join(), /글자 크기 단계/);
});

test("테마: 그림자가 없는 디자인도 초점 고리를 지우지 않고, 맨 rounded·shadow 가 정한 값이 된다", () => {
  for (const tailwind of ["^4.3.0", "^3.4.0"]) {
    const { root } = project({ tailwind, css: tailwind === "^3.4.0" ? V3_CSS : SHADCN_CSS });
    session.propose(root, input(), html);
    session.choose(root, "steel");
    apply(root, detect(root));
    const theme = readFileSync(join(root, "design/theme.css"), "utf8");
    assert.doesNotMatch(theme, /--elevation-[\w-]+: none/);
    if (tailwind === "^3.4.0") assert.match(readFileSync(join(root, "design/tailwind-preset.cjs"), "utf8"), /"?borderRadius"?: \{\s*"?DEFAULT"?[\s\S]*"?boxShadow"?: \{\s*"?DEFAULT"?/);
    else assert.match(theme, /--shadow: var\(--elevation-1\);[\s\S]*--radius: /);
  }
});

test("할 일: 부품 높이·클래스 합치기·설정 방식은 그 프로젝트에 맞게 알리고, 끝낸 것은 다시 알리지 않는다", () => {
  const { root, put } = project({ tailwind: "^3.4.0", css: V3_CSS });
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  pkg.dependencies["tailwind-merge"] = "3";
  put("package.json", JSON.stringify(pkg, null, 4));
  put("tailwind.config.js", "export default { content: [] }\n");
  put("src/lib/utils.ts", 'import { twMerge } from "tailwind-merge";\nexport const cn = (...a) => twMerge(a);\n');
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  const first = apply(root, detect(root));
  assert.match(first.todo.join("\n"), /import design from/);
  assert.match(first.todo.join("\n"), /버튼 기본 h-10\(40px\)/);
  assert.match(first.todo.join("\n"), /src\/lib\/utils\.ts 의 twMerge/);
  assert.ok(first.files.includes("CLAUDE.md") && first.files.includes("package.json"));
  assert.doesNotMatch(readFileSync(join(root, "src/index.css"), "utf8"), /@layer base/);
  put("src/lib/utils.ts", 'import { extendTailwindMerge } from "tailwind-merge";\nconst m = extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["heading", "title"] }] } } });\n');
  put("src/components/ui/button.tsx", 'const b = cva("rounded-lg", { variants: { size: { default: "h-10 px-2" } } })');
  put("tailwind.config.js", 'import design from "./design/tailwind-preset.cjs";\nexport default { presets: [design], content: [] }\n');
  put("vite.config.ts", "export default { build: { assetsInlineLimit: () => false } }\n");
  assert.deepEqual(apply(root, detect(root)).todo, []);
  unapply(root);
  assert.match(readFileSync(join(root, "package.json"), "utf8"), /^ {4}"name"/m);

  // 요즘 shadcn 은 tailwind-merge 대신 cn 패키지를 쓴다
  const v4 = project();
  const p4 = JSON.parse(readFileSync(join(v4.root, "package.json"), "utf8"));
  p4.dependencies.cn = "^0.5.2";
  v4.put("package.json", JSON.stringify(p4));
  v4.put("src/lib/utils.ts", 'export { cn } from "cn";\n');
  v4.put("src/components/ui/button.tsx", 'import { cn } from "cn";\nexport const b = cn("h-8");\n');
  session.propose(v4.root, input(), html);
  session.choose(v4.root, "tofu");
  assert.match(apply(v4.root, detect(v4.root)).todo.join("\n"), /src\/lib\/utils\.ts 의 cn 을 createCn.*다른 파일 1개/);
});

test("되돌리기: 적용한 뒤 고친 CSS 가 있으면 멈추고, --force 면 고친 것을 남기고 되돌린다", () => {
  const css = "body { margin: 0; }\n";
  const { root, put } = project({ tailwind: null, shadcn: false, css });
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  const r = apply(root, detect(root));
  assert.deepEqual(r.missing, []);
  const mine = `${readFileSync(join(root, "src/index.css"), "utf8")}.mine { gap: 1px; }\n`;
  put("src/index.css", mine);
  const before = snapshot(root);
  const stop = unapply(root);
  assert.equal(stop.ok, false);
  assert.deepEqual(snapshot(root), before);
  const done = unapply(root, { force: true });
  assert.ok(done.ok);
  assert.equal(readFileSync(join(root, "src/index.css"), "utf8"), css);
  assert.equal(readFileSync(join(root, done.saved), "utf8"), mine);
  assert.ok(!existsSync(join(root, "design/theme.css")));
});

test("읽기: html lang 이 ko 면 한글이 적어도 한국어 제품, 명령에 --help 를 붙이면 설명만", () => {
  const { root, put } = project();
  put("index.html", '<!doctype html><html lang="ko"><body></body></html>');
  assert.equal(detect(root).existing.lang, "ko");
  const r = spawnSync("node", [join(here, "../cli.mjs"), "studio", "--help"], { cwd: root, encoding: "utf8", timeout: 5000 });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /--cwd/);
});

test("검사: 걸린 곳을 낱말째 보여 준다", async () => {
  const { root } = project();
  session.propose(root, input(), html);
  session.choose(root, "tofu");
  apply(root, detect(root));
  const { checkText } = await import(pathToFileURL(join(root, "design/check.mjs")).href);
  assert.match(JSON.stringify(checkText('<p className="text-[72px] bg-blue-500/50">', "a.tsx")), /bg-blue-500\/50/);
  assert.match(JSON.stringify(checkText('<p className="text-[72px]">', "a.tsx")), /text-\[72px\]/);
});

test("시안: 같은 이름으로 다시 올려도 지문이 달라 열린 화면이 새로 그려진다", async () => {
  const { state } = await import("../studio/server.mjs");
  const { root } = project();
  session.propose(root, input(), html);
  const a = state(root).proposals.map((p) => p.rev);
  assert.deepEqual(state(root).proposals.map((p) => p.rev), a);
  session.propose(root, input(), () => "<p>새 배치</p>");
  assert.ok(state(root).proposals.every((p, i) => p.rev !== a[i]));
});

test("출발점: 같은 제품은 늘 같고, 안끼리 다르고, 제품이 다르면 고르게 퍼진다", () => {
  const names = Array.from({ length: 200 }, (_, i) => `제품 ${i}`);
  const first = {};
  const AXES = [(x) => x.shape, (x) => x.surface, (x) => x.neutral.tint];
  for (const [i, name] of names.entries()) {
    const kind = ["tool", "app", "site"][i % 3];
    const s = starts(name, { kind });
    assert.deepEqual(starts(name, { kind }), s);
    assert.equal(s.length, 4);
    assert.equal(new Set(s.flatMap((x) => Object.keys(x.fonts))).size, s.flatMap((x) => Object.keys(x.fonts)).length);
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) assert.ok(AXES.filter((f) => f(s[a].identity) !== f(s[b].identity)).length >= 2, name);
    for (const [k, f] of AXES.entries()) { first[k] ??= {}; const v = f(s[0].identity); first[k][v] = (first[k][v] ?? 0) + 1; }
  }
  for (const [k, n] of Object.entries(first)) { assert.equal(Object.keys(n).length, 4, k); for (const c of Object.values(n)) assert.ok(c > 25 && c < 80, `${k} ${JSON.stringify(n)}`); }
  assert.throws(() => starts("두부", { kind: "x" }), /kind/);
  const house = { identity: patchIdentity({}, { accent: { hue: 58, chroma: "vivid", scope: "standard" }, neutral: { tint: "none" }, type: { pair: "do-hyeon", hierarchy: "statement" }, shape: "square", surface: "rule" }).identity };
  assert.ok(aiLook(house).some((w) => w.id === "house-look" && w.level === "hard"));
});

test("부품: 탭바와 메뉴는 링크로 쓰든 단추로 쓰든 같은 모양이다", () => {
  const css = readFileSync(join(here, "../assets/components.css"), "utf8");
  for (const c of ["ds-nav", "ds-tabbar"]) { assert.doesNotMatch(css, new RegExp(`\\.${c} a\\b`)); assert.match(css, new RegExp(`\\.${c} > :is\\(a, button\\) \\{[^}]*border: 0;[^}]*font:`)); }
});

test("시안: 저장하다 꺼져도 없는 화면을 가리키는 기록이 남지 않는다", () => {
  const { root } = project();
  assert.throws(() => session.propose(root, input(), (p) => { const h = html(p); return { toString() { throw new Error(h && "꺼짐"); } }; }));
  assert.equal(session.load(root), null);
  session.propose(root, input(), html);
  assert.throws(() => session.addFeedback(root, { target: "p:tofu:x", note: "가" }), /올바르지 않음/);
});

test("부품: 가로로만 넘기는 줄에는 세로 스크롤 막대가 생기지 않는다", () => {
  const css = readFileSync(join(here, "../assets/components.css"), "utf8");
  for (const c of ["ds-tabs", "ds-segment"]) assert.match(css, new RegExp(`\\.${c} \\{[^}]*overflow: auto hidden;`));
});

test("고르지 않은 안에 남긴 의견도 1판으로 이어져 눌러 보고 처리할 수 있다", () => {
  const { root } = project();
  session.propose(root, input({ screens: undefined, proposals: [{ ...TOFU, screens: { home: "a" } }, { ...STEEL, screens: { home: "a", list: "b" } }] }), html);
  session.addFeedback(root, { target: "p:steel", screen: "list", path: "main > h1", label: "제목", note: "이 제목이 좋다" });
  session.choose(root, "tofu");
  const s = session.load(root);
  const [f] = s.feedback;
  assert.equal(f.target, "v:1");
  assert.ok(s.versions[0].screens.includes(f.screen), "1판에 있는 화면이어야 눌러서 갈 수 있다");
  assert.equal(f.path, "", "다른 안의 자리를 1판에서 짚으면 엉뚱한 곳이 짚인다");
  assert.match(f.label, new RegExp(STEEL.name));
  assert.equal(f.status, "open");
});

test("시안: 간격을 안 정한 조각도 붙지 않고, 조각의 스타일이 부품보다 우선한다", async () => {
  const { frame } = await import("../studio/server.mjs");
  const { root } = project();
  session.propose(root, input(), html);
  const out = frame(root, session.load(root), { target: "p:tofu", screen: "home", theme: "light" });
  assert.match(out, /@layer ds, flow;/);
  assert.match(out, /@layer flow\{\s*body>:not\(style\)~:not\(style\)\{margin-top:var\(--gap\)\}/);
  const css = readFileSync(new URL("../assets/components.css", import.meta.url), "utf8");
  for (const c of ["ds-badge", "ds-segment"]) assert.match(css, new RegExp(`\\.${c} \\{[^}]*width: fit-content`), `${c} 가 격자 안에서 늘어나지 않는다`);
  assert.match(css, /\.ds-stack \{[^}]*gap: var\(--gap\)/);
});

test("웹에서 받기: 정한 디자인만 받고, 하던 시안은 덮지 않으며, 받은 뒤 바로 넣을 수 있다", async () => {
  const web = mkdtempSync(join(tmpdir(), "design-web-"));
  session.propose(web, input(), html);
  session.choose(web, "tofu");
  const { root } = project();
  assert.throws(() => session.unpack(root, session.pack(web)), /아직 정하지 않은/);
  session.update(web, (s) => { s.approved = 1; });
  const server = createServer((req, res) => { const ok = req.headers.authorization === "Bearer good"; res.writeHead(ok ? 200 : 401); res.end(ok ? JSON.stringify(session.pack(web)) : "{}"); });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const run = (...a) => new Promise((ok) => execFile("node", [join(here, "../cli.mjs"), ...a, "--cwd", root], (e, out, err) => ok({ code: e?.code ?? 0, out, err })));
  const url = `http://127.0.0.1:${server.address().port}/x`;
  try {
    assert.match((await run("pull", url, "--code", "bad")).err, /코드가 틀렸거나/);
    assert.match((await run("pull", "http://example.com/x", "--code", "good")).err, /https/);
    assert.deepEqual(JSON.parse((await run("pull", url, "--code", "good")).out), { name: "콩마루", v: 1 });
    assert.match((await run("pull", url, "--code", "good")).err, /--force/);
    assert.equal((await run("pull", url, "--code", "good", "--force")).code, 0);
    assert.equal((await run("apply")).code, 0);
    assert.ok(existsSync(join(root, "design/theme.css")));
  } finally { server.close(); }
});

test("웹에서 받기: 이름으로 폴더 밖에 쓰려는 파일은 막고 아무것도 쓰지 않는다", () => {
  const web = mkdtempSync(join(tmpdir(), "design-web-"));
  session.propose(web, input(), html);
  session.choose(web, "tofu");
  session.update(web, (s) => { s.approved = 1; });
  for (const spoil of [(b) => { b.session.versions[0].screens = ["../../x"]; b.screens["v:1"]["../../x"] = "x"; }, (b) => { b.session.versions[0].v = "../1"; b.session.approved = "../1"; }, (b) => { b.session.proposals[0].id = "../p"; }, (b) => { delete b.screens["v:1"]; }]) {
    const b = session.pack(web);
    spoil(b);
    const { root } = project();
    assert.throws(() => session.unpack(root, b));
    assert.equal(existsSync(join(root, "design")), false);
  }
});
