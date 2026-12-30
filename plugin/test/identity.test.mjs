import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { join, dirname } from "node:path";
import { color, generate, normalize, toCss, checkContrast, clusterCheck, distanceOf, THRESHOLD, COLOR_THRESHOLD, coveringArray, toIdentity, verifyCoverage } from "../engine/identity/index.mjs";
import { calibrate } from "../engine/identity/calibrate.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const load = (dir) => Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "catalog.json").map((f) => [f.replace(".json", ""), JSON.parse(readFileSync(join(dir, f), "utf8"))]));
const PRESETS = load(join(repo, "engine/identity/presets"));

test("색 계산: CIEDE2000 은 Sharma(2005) 시험값과 맞고, WCAG 대비·hex 왕복이 맞다", () => {
  assert.equal(color.ciede2000([50, 2.6772, -79.7751], [50, 0, -82.7485]).toFixed(4), "2.0425");
  assert.equal(color.ciede2000([50, -1.3802, -84.2814], [50, 0, -82.7485]).toFixed(4), "1.0000");
  assert.equal(color.ciede2000([2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514]).toFixed(4), "0.9082");
  assert.equal(color.contrast("#FFFFFF", "#000000").toFixed(2), "21.00");
  for (const h of ["#EA580C", "#0969DA", "#18181B", "#FFFFFF"]) assert.equal(color.oklchToHex(color.hexToOklch(h)), h);
});

test("스키마: 모르는 키는 거부, 범위 밖 값은 투영하고 알림, 제약은 고친 뒤 알림", () => {
  assert.throws(() => normalize({ colour: "red" }), /알 수 없는 키/);
  assert.throws(() => normalize({ accent: { saturation: 1 } }), /accent.saturation/);
  const a = normalize({ accent: { hue: 400, chroma: "neon" } });
  assert.equal(a.identity.accent.hue, 40);
  assert.equal(a.identity.accent.chroma, "balanced");
  assert.equal(a.notices.length, 2);
  assert.equal(normalize({ accent: { hex: "#EA580C" } }).identity.accent.hue, 41);
  const c = normalize({ density: "compact", shape: "rounded" });
  assert.equal(c.identity.shape, "subtle");
  assert.ok(c.notices.some((n) => n.includes("compact-shape")));
});

test("재현성: 같은 입력은 같은 토큰·같은 CSS", () => {
  for (const p of Object.values(PRESETS)) {
    assert.deepEqual(generate(p), generate(JSON.parse(JSON.stringify(p))));
    assert.equal(toCss(generate(p)), toCss(generate(p)));
  }
});

test("CSS: 밀도 세 모드와 터치 하한이 들어 있다", () => {
  const css = toCss(generate({ density: "compact" }));
  for (const d of ["compact", "default", "comfortable"]) assert.ok(css.includes(`[data-density="${d}"]`));
  assert.ok(css.includes("--control-h-md: 32px")); // compact 기본값이 :root 에
  assert.ok(css.includes("@media (pointer: coarse)"));
  assert.ok(!css.includes("seed-radius"), "다른 디자인 시스템의 변수는 만들지 않는다");
});

test("기본 프리셋: 대비 매트릭스 전부 통과", () => {
  for (const [name, p] of Object.entries(PRESETS)) assert.deepEqual(checkContrast(generate(p)), [], name);
});

test("기본 프리셋: 제네릭 앵커 근접 경고 0, 프리셋 쌍은 모두 임계 이상 떨어짐", () => {
  for (const [name, p] of Object.entries(PRESETS)) assert.deepEqual(clusterCheck(p).warnings, [], name);
  const names = Object.keys(PRESETS);
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++) {
      const d = distanceOf(PRESETS[names[i]], PRESETS[names[j]]).total;
      assert.ok(d >= THRESHOLD, `${names[i]}–${names[j]} ${d}`);
    }
});

test("군집 하드 규칙: 인디고·보라·테라코타는 잡고 공개 시스템 파랑은 두다", () => {
  const ids = (hex) => clusterCheck({ accent: { hex } }).warnings.map((w) => w.id);
  assert.ok(ids("#6366F1").includes("violet-accent"));
  assert.ok(ids("#7C3AED").includes("violet-accent"));
  assert.ok(ids("#D97757").includes("terracotta-accent"));
  assert.deepEqual(ids("#0969DA"), []);
});

test("조합 검증: 2-way 커버링 배열이 모든 쌍을 덮고, 샘플 전부 대비 통과", () => {
  const rows = coveringArray();
  assert.equal(verifyCoverage(rows), 0);
  rows.forEach((r, i) => assert.deepEqual(checkContrast(generate(toIdentity(r, i))), [], `cover-${i + 1}`));
});

test("색 손잡이 전수(색상각 15° × 채도 × 대비 × 틴트 × 면 × 강조 범위 = 6912): 대비 전부 통과", async () => {
  // 색상각을 나눠 여러 일꾼이 함께 센다. 조합은 하나도 빼지 않는다
  const parts = 6;
  const run = (part) => new Promise((ok, no) => new Worker(new URL("./contrast.worker.mjs", import.meta.url), { workerData: { part, parts } }).once("message", ok).once("error", no));
  const done = await Promise.all(Array.from({ length: parts }, (_, i) => run(i)));
  assert.equal(done.reduce((n, d) => n + d.count, 0), 6912);
  assert.equal(done.reduce((n, d) => n + d.fails, 0), 0);
});

test("임계 보정(decisions/0003): 두 분포가 겹치지 않고 상수가 보정값과 같다", () => {
  const c = calibrate(PRESETS);
  assert.equal(c.overlap, false);
  assert.equal(c.color.overlap, false);
  assert.equal(c.threshold, THRESHOLD);
  assert.equal(c.color.threshold, COLOR_THRESHOLD);
});

test("카탈로그: 프리셋 파일과 카탈로그 항목이 1:1, 태그는 정의된 값만", () => {
  const cat = JSON.parse(readFileSync(join(repo, "engine/identity/presets/catalog.json"), "utf8"));
  assert.deepEqual(Object.keys(cat.presets).sort(), Object.keys(PRESETS).sort());
  for (const [name, p] of Object.entries(cat.presets)) {
    for (const [axis, values] of Object.entries(p.tags)) for (const v of values) assert.ok(cat.tags[axis].includes(v), `${name} ${axis}=${v}`);
    assert.equal(PRESETS[name].presetBase, name);
  }
});

test("브랜드 색 고정(accent.pin): 대비가 되면 그 색을 그대로, 모자라면 명도만 고친다", () => {
  const g = generate({ accent: { pin: { light: "#294D7A", dark: "#9DB7DE" } } });
  assert.equal(g.light["color-accent"], "#294D7A");
  assert.equal(g.light["color-accent-text"], "#294D7A");
  assert.equal(g.dark["color-accent"], "#9DB7DE");
  assert.equal(g.identity.accent.hue, 255);
  // 흰 바탕에서 너무 옅은 색은 그대로 쓰지 않는다
  const pale = generate({ accent: { pin: { light: "#C9D5E6", dark: "#9DB7DE" } } });
  assert.notEqual(pale.light["color-accent-text"], "#C9D5E6");
  assert.ok(color.contrast(pale.light["color-accent-text"], pale.light["color-bg"]) >= 4.5);
  assert.deepEqual(normalize({ accent: { pin: "#294d7a" } }).identity.accent.pin, { light: "#294D7A", dark: "#294D7A" });
  assert.throws(() => normalize({ accent: { pin: { light: "#294D7A" } } }), /accent\.pin/);
  assert.throws(() => normalize({ accent: { pin: "blue" } }), /accent\.pin/);
});

test("바탕 고정(neutral.pin): 고정한 색은 그대로, pin 없는 입력은 그대로, 잘못된 값은 거부", () => {
  const pin = {
    light: { bg: "#F5F4F1", subtle: "#ECEAE5", text: "#17181A", textSecondary: "#5D6066", border: "#DCDAD5" },
    dark: { bg: "#131416", text: "#ECEBE7" },
  };
  const base = { accent: { hue: 255 } };
  const g = generate({ ...base, neutral: { tint: "faint", pin } });
  assert.equal(g.light["color-bg"], "#F5F4F1");
  assert.equal(g.light["color-bg-subtle"], "#ECEAE5");
  assert.equal(g.light["color-text"], "#17181A");
  assert.equal(g.light["color-text-secondary"], "#5D6066");
  assert.equal(g.light["color-border"], "#DCDAD5");
  assert.equal(g.dark["color-bg"], "#131416");
  assert.equal(g.dark["color-text"], "#ECEBE7");
  // 고정하지 않은 무채는 고정 색에서 푼다 — muted 글자는 바탕 대비 4.5 이상
  assert.ok(color.contrast(g.light["color-text-muted"], g.light["color-surface-hover"]) >= 4.5);
  // pin 이 없으면 예전 결과 그대로
  assert.deepEqual(generate({ ...base, neutral: { tint: "faint" } }).light, generate(base).light);
  assert.throws(() => normalize({ neutral: { pin: { light: { bg: "#FFF" }, dark: { bg: "#000000", text: "#FFFFFF" } } } }), /neutral\.pin/);
  assert.throws(() => normalize({ neutral: { pin: { light: { bg: "#FFFFFF", text: "#000000", glow: "#FF0000" }, dark: { bg: "#000000", text: "#FFFFFF" } } } }), /neutral\.pin/);
});
