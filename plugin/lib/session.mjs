// 시안 작업 기록(design/studio/session.json). 서버와 명령이 함께 쓰므로 잠그고, 한 번에 바꿔치기한다
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, openSync, closeSync, unlinkSync, statSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { build, contrastFails, diff, patchIdentity, patchTweaks } from "./system.mjs";
import { aiLook, differences, MIN_AXES } from "./look.mjs";

export const studioDir = (root) => join(root, "design/studio");
const file = (root) => join(studioDir(root), "session.json");
export const screensDir = (root, target) => join(studioDir(root), "screens", target.replace(":", "-"));

export function load(root) {
  if (!existsSync(file(root))) return null;
  return JSON.parse(readFileSync(file(root), "utf8"));
}

export function save(root, session) {
  mkdirSync(studioDir(root), { recursive: true });
  const tmp = `${file(root)}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(session, null, 2) + "\n");
  renameSync(tmp, file(root));
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** 읽고 → 고치고 → 쓰기를 한 덩어리로 */
export function update(root, fn) {
  mkdirSync(studioDir(root), { recursive: true });
  const lock = join(studioDir(root), ".lock");
  for (let i = 0; ; i++) {
    try { closeSync(openSync(lock, "wx")); break; } catch (e) {
      if (e.code !== "EEXIST") throw e;
      // 죽은 프로세스가 남긴 잠금은 10초 뒤 치운다
      try { if (Date.now() - statSync(lock).mtimeMs > 10_000) unlinkSync(lock); } catch (x) { if (x.code !== "ENOENT") throw x; }
      if (i > 400) throw new Error("시안 기록이 잠겨 있어요");
      sleep(25);
    }
  }
  try {
    const session = load(root);
    const result = fn(session);
    if (session) save(root, session);
    return result;
  } finally { unlinkSync(lock); }
}

const need = (cond, msg) => { if (!cond) throw new Error(msg); };
const ID = /^[a-z0-9][a-z0-9-]{0,30}$/;
// 화면 이름은 시안 위에 그대로 보인다. 파일 이름도 되므로 글자·숫자·빈칸·- 만
const SCREEN = /^[\p{L}\p{N}](?:[\p{L}\p{N} -]{0,29}[\p{L}\p{N}])?$/u;

function writeScreens(root, target, screens) {
  const dir = screensDir(root, target);
  mkdirSync(dir, { recursive: true });
  for (const [name, html] of Object.entries(screens)) writeFileSync(join(dir, `${name}.html`), html);
}
/** 화면 이름을 본 뒤에 파일을 읽는다. 하나라도 어긋나면 아무것도 쓰지 않는다 */
function readScreens(list, readScreen) {
  for (const name of Object.keys(list ?? {})) need(SCREEN.test(name), `화면 이름은 글자·숫자·빈칸·- 만: ${name}`);
  return Object.fromEntries(Object.entries(list ?? {}).map(([n, p]) => [n, readScreen(p)]));
}
function copyScreens(root, from, to, names) {
  mkdirSync(screensDir(root, to), { recursive: true });
  for (const n of names) copyFileSync(join(screensDir(root, from), `${n}.html`), join(screensDir(root, to), `${n}.html`));
}
/** 그 안·판의 화면 이름. 폴더가 아니라 기록을 본다(적은 차례대로, 예전 시안의 파일은 섞이지 않게) */
export function screenNames(session, target) {
  const [t, id] = target.split(":");
  return (t === "v" ? session.versions.find((x) => x.v === Number(id)) : session.proposals.find((x) => x.id === id))?.screens ?? [];
}
export const screenHtml = (root, target, name) => {
  need(SCREEN.test(name ?? "") && /^[pv]:[a-z0-9-]+$/.test(target), "화면 주소가 올바르지 않음");
  return readFileSync(join(screensDir(root, target), `${name}.html`), "utf8");
};

/** 막힌 짝을 사람 말로. 칠한 면과 선은 글자가 아니다 */
const unreadable = (f) => `${["primary", "input", "ring"].includes(f.fg) ? "바탕과 구분이 안 됨" : "글자가 안 읽힘"} — ${f.mode} ${f.fg} / ${f.bg} ${f.ratio} < ${f.min}`;

const designOf = (product, x) => ({ product, brand: product.brand, identity: x.identity, tweaks: x.tweaks ?? {}, rules: x.rules ?? [] });
export function designAt(session, target) {
  const [t, id] = target.split(":");
  if (t === "v") { const v = session.versions.find((x) => x.v === Number(id)); need(v, `${id}판이 없음`); return v.design; }
  const p = session.proposals.find((x) => x.id === id);
  need(p, `안 ${id} 이 없음`);
  return designOf(session.product, p);
}
export const current = (session) => session.versions.at(-1);

/** 안 묶음 검사. 막을 것(problems)이 있으면 저장하지 않는다 */
export function reviewProposals(input) {
  const problems = [];
  const notes = [];
  const { product, proposals } = input;
  need(product?.name && product?.summary && product?.users, "product 에 name·summary·users 가 있어야 해요");
  need(["tool", "app", "site"].includes(product.kind), "product.kind 는 tool·app·site 중 하나");
  need(Array.isArray(proposals) && proposals.length >= 2, "proposals 가 둘 이상 있어야 해요");
  const ids = new Set();
  for (const p of proposals) {
    need(ID.test(p.id ?? "") && !ids.has(p.id), `안 id 가 비었거나 겹침: ${p.id}`);
    ids.add(p.id);
    need(p.name && p.why, `안 ${p.id}: name·why 가 있어야 해요`);
    const { identity, notices } = patchIdentity({}, p.identity);
    p.identity = identity;
    if (notices.length) notes.push(`${p.id}: ${notices.join(" / ")}`);
    const d = designOf(product, p);
    for (const f of contrastFails(build(d))) problems.push(`${p.id}: ${unreadable(f)}`);
    for (const w of aiLook(d)) (w.level === "hard" ? problems : notes).push(`${p.id}: ${w.message}`);
  }
  for (let i = 0; i < proposals.length; i++) for (let j = i + 1; j < proposals.length; j++) {
    const ax = differences(designOf(product, proposals[i]), designOf(product, proposals[j]));
    if (ax.length < MIN_AXES) problems.push(`${proposals[i].id} 와 ${proposals[j].id} 가 비슷함 — 다른 점이 ${ax.join("·") || "없음"} 뿐(${MIN_AXES}가지 넘게 달라야 함)`);
  }
  return { problems, notes };
}

export function propose(root, input, readScreen) {
  const review = reviewProposals(input);
  if (review.problems.length) return { ok: false, ...review };
  const screens = Object.fromEntries(input.proposals.map((p) => {
    const list = { ...input.screens, ...p.screens };
    need(Object.keys(list).length, `안 ${p.id}: 보여 줄 화면이 없어요(screens)`);
    return [p.id, readScreens(list, readScreen)];
  }));
  const session = { product: input.product, proposals: input.proposals.map((p) => ({ ...p, screens: Object.keys(screens[p.id]) })), chosen: null, versions: [], feedback: [], events: [], approved: null };
  // 기록을 맨 나중에 쓴다. 도중에 꺼져도 없는 화면을 가리키는 기록이 남지 않게
  for (const [id, s] of Object.entries(screens)) writeScreens(root, `p:${id}`, s);
  save(root, session);
  return { ok: true, ...review, proposals: session.proposals.map((p) => p.id) };
}

/** 이미 정한 디자인을 다시 다듬을 때: 지금 설정을 1판으로 놓고 시작 */
export function reopen(root, design, list, readScreen) {
  const screens = readScreens(list, readScreen);
  need(Object.keys(screens).length, "보여 줄 화면이 없어요(screens)");
  const session = { product: design.product, proposals: [], chosen: null, versions: [{ v: 1, at: new Date().toISOString(), why: "지금 디자인", design, screens: Object.keys(screens), changes: [], feedback: [] }], feedback: [], events: [], approved: null };
  writeScreens(root, "v:1", screens);
  save(root, session);
  return session;
}

export const event = (s, type, data = {}) => { s.events.push({ n: s.events.length + 1, type, at: new Date().toISOString(), ...data }); };

export function choose(root, id) {
  return update(root, (s) => {
    need(s, "시안이 아직 없어요");
    need(!s.versions.length, "이미 고른 안을 다듬는 중이에요. 처음 안으로 돌아가려면 1판으로 되돌리세요");
    const design = designAt(s, `p:${id}`);
    s.chosen = id;
    s.versions = [{ v: 1, at: new Date().toISOString(), why: `「${s.proposals.find((p) => p.id === id).name}」 안에서 시작`, design, screens: screenNames(s, `p:${id}`), changes: [], feedback: [] }];
    // 안을 보며 남긴 의견은 모두 1판으로 이어진다. 다른 안의 것은 어느 안을 보고 한 말인지 적고, 자리는 1판과 맞지 않아 지운다
    const names = s.versions[0].screens;
    for (const f of s.feedback) {
      if (f.target !== `p:${id}`) Object.assign(f, { label: `「${s.proposals.find((p) => `p:${p.id}` === f.target).name}」 안 · ${f.label}`, path: "", screen: names.includes(f.screen) ? f.screen : names[0] });
      f.target = "v:1";
    }
    copyScreens(root, `p:${id}`, "v:1", screenNames(s, `p:${id}`));
    event(s, "chosen", { id });
    return { v: 1 };
  });
}

export function addFeedback(root, f) {
  return update(root, (s) => {
    need(s, "시안이 아직 없어요");
    need(typeof f.note === "string" && f.note.trim() && f.note.length <= 2000, "의견을 적어 주세요");
    need(/^[pv]:[a-z0-9-]+$/.test(f.target ?? ""), "어느 안·판의 의견인지 올바르지 않음");
    designAt(s, f.target);
    const row = { id: `f${s.feedback.reduce((m, x) => Math.max(m, Number(x.id.slice(1))), 0) + 1}`, target: f.target, screen: String(f.screen ?? ""), path: String(f.path ?? "").slice(0, 4000), label: String(f.label ?? "화면 전체").slice(0, 80), note: f.note.trim(), at: new Date().toISOString(), status: "open" };
    s.feedback.push(row);
    return row;
  });
}

/** 의견을 설정에 반영해 새 판을 만든다. 글자가 안 읽히게 되면 만들지 않는다 */
export function revise(root, input, readScreen) {
  return update(root, (s) => {
    need(s?.versions.length, "먼저 안을 하나 골라야 해요");
    need(input.why, "why(무엇을 왜 고쳤는지)가 있어야 해요");
    const prev = current(s);
    const { identity, notices } = patchIdentity(prev.design.identity, input.identity);
    const tweaks = patchTweaks(prev.design.tweaks, input.tweaks);
    const dropped = new Set(input.removeRules ?? []);
    const rules = [...prev.design.rules.filter((r) => !dropped.has(r.text)), ...(input.rules ?? [])];
    for (const r of input.rules ?? []) need(r.area && r.text, "rules 는 {area, text}");
    const design = { ...prev.design, identity, tweaks, rules };
    const fails = contrastFails(build(design));
    if (fails.length) return { ok: false, problems: fails.map(unreadable) };
    const screens = readScreens(input.screens, readScreen);
    const done = input.feedback ?? [];
    for (const d of done) need(s.feedback.some((f) => f.id === d.id), `의견 ${d.id} 이 없음`);
    const changes = diff(prev.design, design);
    for (const r of input.rules ?? []) changes.push({ what: `규칙(${r.area})`, from: null, to: r.text });
    for (const t of dropped) changes.push({ what: "규칙", from: t, to: null });
    for (const n of Object.keys(screens)) changes.push({ what: `화면 ${n}`, from: "이전 배치", to: "새 배치" });
    need(changes.length, "바뀐 것이 없어요");
    const v = prev.v + 1;
    copyScreens(root, `v:${prev.v}`, `v:${v}`, prev.screens);
    writeScreens(root, `v:${v}`, screens);
    s.versions.push({ v, at: new Date().toISOString(), why: input.why, design, screens: [...new Set([...prev.screens, ...Object.keys(screens)])], changes, feedback: done.map((d) => d.id) });
    for (const d of done) Object.assign(s.feedback.find((f) => f.id === d.id), { status: "done", reply: d.reply ?? "", v });
    s.approved = null;
    return { ok: true, v, changes, notices: [...new Set([...notices, ...build(design).notices])], warnings: aiLook(design).map((w) => w.message) };
  });
}

export function revert(root, n) {
  return update(root, (s) => {
    need(s?.versions.length, "되돌릴 판이 없어요");
    const to = s.versions.find((x) => x.v === Number(n));
    need(to, `${n}판이 없음`);
    const prev = current(s);
    need(to.v !== prev.v, "지금 판이에요");
    const v = prev.v + 1;
    copyScreens(root, `v:${to.v}`, `v:${v}`, to.screens);
    s.versions.push({ v, at: new Date().toISOString(), why: `${to.v}판으로 되돌림`, design: to.design, screens: to.screens, changes: diff(prev.design, to.design), feedback: [] });
    // 되돌린 판 뒤에 반영했던 의견은 다시 열린다
    for (const f of s.feedback) if (f.status === "done" && f.v > to.v) { f.status = "open"; delete f.v; for (const e of s.events) if (e.ids) e.ids = e.ids.filter((x) => x !== f.id); }
    s.approved = null;
    event(s, "reverted", { to: to.v, v });
    return { v };
  });
}

/** 시안 기록과 화면을 한 덩어리로(다른 컴퓨터로 옮길 때) */
export function pack(root) {
  const session = load(root);
  need(session, "시안이 아직 없어요");
  const targets = [...session.proposals.map((p) => `p:${p.id}`), ...session.versions.map((v) => `v:${v.v}`)];
  return { format: 1, session, screens: Object.fromEntries(targets.map((t) => [t, Object.fromEntries(screenNames(session, t).map((n) => [n, screenHtml(root, t, n)]))])) };
}

/** pack 을 풀어 놓는다. 밖에서 온 것이라 모두 확인한 뒤에 쓴다 */
export function unpack(root, bundle, { force = false } = {}) {
  need(bundle?.format === 1 && bundle.session?.product && Array.isArray(bundle.session.proposals) && Array.isArray(bundle.session.versions) && Array.isArray(bundle.session.feedback) && Array.isArray(bundle.session.events), "디자인 파일이 아니에요");
  const { session } = bundle;
  need(session.versions.length && session.approved === current(session).v, "아직 정하지 않은 디자인이에요. 웹에서 [정하기]를 먼저 눌러 주세요");
  need(force || !existsSync(file(root)), "이 프로젝트에 하던 시안이 있어요. 바꿔 넣으려면 --force 를 붙여 주세요");
  const targets = [...session.proposals.map((p) => { need(ID.test(p.id ?? ""), "안 id 가 올바르지 않음"); return `p:${p.id}`; }), ...session.versions.map((v) => { need(Number.isInteger(v.v) && v.v > 0, "판 번호가 올바르지 않음"); return `v:${v.v}`; })];
  for (const t of targets) {
    build(designAt(session, t));
    for (const n of screenNames(session, t)) need(SCREEN.test(n) && typeof bundle.screens?.[t]?.[n] === "string", `화면이 빠졌거나 이름이 올바르지 않음: ${n}`);
  }
  for (const t of targets) writeScreens(root, t, Object.fromEntries(screenNames(session, t).map((n) => [n, bundle.screens[t][n]])));
  save(root, session);
  return { name: session.product.name, v: session.approved };
}
