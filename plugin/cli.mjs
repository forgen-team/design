#!/usr/bin/env node
// design 플러그인 명령. 결과는 JSON 한 덩어리(에이전트가 읽는다)
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, join, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import { detect, findRoot } from "./lib/detect.mjs";
import * as session from "./lib/session.mjs";
import { build } from "./lib/system.mjs";
import { apply, unapply } from "./lib/apply.mjs";
import { starts } from "./lib/start.mjs";
import { recommend } from "./lib/recommend.mjs";
import { PAIR_INFO } from "./lib/fonts.mjs";
import { ENUMS } from "./engine/identity/index.mjs";
import { VOICE_DEFS } from "./engine/content/index.mjs";

const HELP = `design — 제품에 어울리는 디자인을 정하고, 프로젝트에 넣고, 지킨다

  detect                    프로젝트 읽기(기술·색·부품)
  options                   고를 수 있는 설정과 글꼴
  start "<제품 이름>" --kind tool|app|site   안마다 쓸 출발점(제품마다 다름)
  propose <안.json>         안 묶음을 검사하고 시안으로 올리기
  studio [--port 4620]      시안 열기(계속 떠 있음)
  wait [--after 번호]       시안에서 고르기·의견·확정이 올 때까지 기다리기
  status                    지금 판과 열린 의견
  choose <안 id>            안 고르기
  revise <고침.json>        의견을 반영해 새 판 만들기
  revert <판>               그 판으로 되돌리기
  reopen <화면.json>        정해 둔 디자인을 다시 다듬기
  pull <주소> --code <코드> [--force]   웹에서 정한 디자인을 이 프로젝트로 받기
  apply [--install]         프로젝트에 넣기(--install 은 글꼴 패키지까지)
  unapply [--force]         넣은 것 되돌리기(--force 는 그 뒤에 고친 CSS 까지)
  check [파일…]             어긋난 곳 찾기
  recommend "<하려는 일>"   상황에 맞는 부품

프로젝트 폴더에서 돌린다. 다른 곳에서 돌릴 때는 --cwd <프로젝트 폴더>`;

const VALUE_FLAGS = ["--port", "--after", "--cwd", "--kind", "--code"];
const [cmd, ...rest] = process.argv.slice(2);
const flag = (n) => { const i = rest.indexOf(`--${n}`); return i < 0 ? undefined : rest[i + 1]; };
const args = rest.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(rest[i - 1]));
const cwd = resolve(flag("cwd") ?? process.cwd());
const root = () => findRoot(cwd);
const out = (o) => console.log(typeof o === "string" ? o : JSON.stringify(o, null, 2));
const must = (v, msg) => { if (!v) throw new Error(msg); return v; };
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

/** 입력 JSON 과, 그 파일 옆을 기준으로 읽는 화면 파일 */
function input(path) {
  const file = resolve(cwd, must(path, "입력 파일을 적어 주세요"));
  return { data: readJson(file), screen: (p) => readFileSync(isAbsolute(p) ? p : resolve(file, "..", p), "utf8") };
}

const COMMANDS = {
  detect: () => out(detect(cwd)),
  options() {
    const b = build({});
    out({
      identity: { ...ENUMS, "accent.hue": "0~359(OKLCH 색상각)", "accent.pin": "#RRGGBB(정해진 브랜드 색)", "neutral.hue": "0~359(바탕의 색 기운)", "type.pair": "아래 fonts 의 이름", voice: "아래 voices 의 이름" },
      fonts: Object.fromEntries(Object.entries(PAIR_INFO).map(([k, v]) => [k, `${v.mood}${v.ko ? "" : " (한글은 Pretendard 등으로 채움)"}`])),
      voices: Object.fromEntries(Object.entries(VOICE_DEFS).map(([k, v]) => [k, v.label])),
      tweaks: { colors: Object.keys(b.light), static: Object.keys(b.static) },
    });
  },
  start: () => out(starts(args.join(" "), { kind: flag("kind"), ko: detect(cwd).existing.lang === "ko" || /[가-힣]/.test(args.join(" ")) })),
  propose() { const i = input(args[0]); const r = session.propose(root(), i.data, i.screen); out(r); return r.ok ? 0 : 1; },
  async studio() {
    const { serve } = await import("./studio/server.mjs");
    out({ url: (await serve(root(), Number(flag("port") ?? 4620))).url });
  },
  async wait() {
    const r = root();
    const after = Number(flag("after") ?? must(session.load(r), "시안이 아직 없어요").events.length);
    for (;;) {
      const s = session.load(r);
      const events = s.events.filter((x) => x.n > after);
      if (events.length) return out({ events, last: s.events.length, feedback: s.feedback.filter((f) => f.status === "open") });
      await new Promise((ok) => setTimeout(ok, 1000));
    }
  },
  status() {
    const s = must(session.load(root()), "시안이 아직 없어요");
    const v = s.versions.at(-1);
    out({
      chosen: s.chosen, version: v?.v ?? null, approved: s.approved, lastEvent: s.events.length,
      screens: v ? session.screenNames(s, `v:${v.v}`).map((n) => join(session.screensDir(root(), `v:${v.v}`), `${n}.html`)) : [],
      design: v?.design ?? null, feedback: s.feedback.filter((f) => f.status === "open"),
    });
  },
  choose: () => out(session.choose(root(), must(args[0], "안 id 를 적어 주세요"))),
  revise() { const i = input(args[0]); const r = session.revise(root(), i.data, i.screen); out(r); return r.ok ? 0 : 1; },
  revert: () => out(session.revert(root(), must(args[0], "판 번호를 적어 주세요"))),
  reopen() {
    const i = input(args[0]);
    session.reopen(root(), readJson(join(root(), "design/design.json")), i.data.screens, i.screen);
    out({ v: 1 });
  },
  async pull() {
    const url = new URL(must(args[0], "받을 주소를 적어 주세요"));
    must(url.protocol === "https:" || ["127.0.0.1", "localhost"].includes(url.hostname), "https 주소만 받아요");
    const res = await fetch(url, { headers: { authorization: `Bearer ${must(flag("code"), "--code 로 코드를 적어 주세요")}` }, redirect: "error", signal: AbortSignal.timeout(30_000) });
    must(res.status !== 401, "코드가 틀렸거나 시간이 지났어요. 웹에서 새로 만들어 주세요");
    must(res.ok, `디자인을 받지 못했어요(${res.status})`);
    out(session.unpack(root(), await res.json(), { force: rest.includes("--force") }));
  },
  apply() {
    const project = detect(cwd);
    const s = session.load(project.root);
    must(!s || s.approved, "아직 확정하지 않은 시안이에요. 시안에서 [정하기]를 눌러 주세요");
    const r = apply(project.root, project);
    if (r.install && rest.includes("--install")) {
      execFileSync(r.install[0], r.install.slice(1), { cwd: project.root, stdio: ["ignore", "ignore", "inherit"] });
      r.installed = true;
    }
    out(r);
  },
  unapply() { const r = unapply(root(), { force: rest.includes("--force") }); out(r); return r.ok ? 0 : 1; },
  async check() {
    const file = join(root(), "design/check.mjs");
    must(existsSync(file), "이 프로젝트에는 아직 디자인을 넣지 않았어요");
    const found = (await import(pathToFileURL(file).href)).check(args.map((a) => resolve(cwd, a)));
    out(found);
    return found.some((f) => f.level === "error") ? 1 : 0;
  },
  recommend() {
    const p = detect(cwd);
    const file = join(p.root, "design/design.json");
    const kind = existsSync(file) ? readJson(file).product?.kind : undefined;
    out(recommend(args.join(" "), { kind: kind ?? "tool", components: p.components }));
  },
};

if (!Object.hasOwn(COMMANDS, cmd ?? "") || rest.includes("--help")) {
  out(HELP);
  process.exitCode = !cmd || cmd === "help" || process.argv.includes("--help") ? 0 : 1;
} else {
  try {
    process.exitCode = (await COMMANDS[cmd]()) ?? 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
