const $ = (id) => document.getElementById(id);
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k.includes("-")) n.setAttribute(k, v); else n[k] = v;
  n.append(...kids.filter(Boolean));
  return n;
}
const ui = { target: null, compare: null, screen: null, theme: "light", width: "wide", pick: false };
let data = null;
let picked = null;
let pickedFrame = null;

let timer;
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("on"), 2600);
}

async function post(path, body = {}) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) { toast(j.error); throw new Error(j.error); }
  await refresh();
  return j;
}

const views = () => (data.versions.length ? data.versions : data.proposals);
const nameOf = (t) => (t.startsWith("v:") ? `${t.slice(2)}판` : data.proposals.find((p) => p.target === t).name);
const go = (target, compare = null) => { ui.target = target; ui.compare = compare; draw(); };

function frames() {
  // 안을 하나 고르기 전에는 모든 안을 나란히 보여 준다
  const targets = ui.target ? [ui.compare, ui.target].filter(Boolean) : views().map((v) => v.target);
  const stage = $("stage");
  stage.className = `${ui.target ? "" : "grid"} ${ui.width === "phone" ? "phone" : ""}`;
  const key = JSON.stringify([targets.map((t) => [t, views().find((v) => v.target === t)?.rev]), ui.screen, ui.theme]);
  if (stage.dataset.key === key) return;
  stage.dataset.key = key;
  stage.replaceChildren(...targets.map((t) => {
    const f = el("iframe", { title: `${nameOf(t)} ${ui.screen}`, src: `/frame?target=${encodeURIComponent(t)}&screen=${encodeURIComponent(ui.screen)}&theme=${ui.theme}` });
    f.dataset.target = t;
    return el("figure", {}, el("figcaption", {}, el("span", { textContent: nameOf(t) }), !ui.target && el("button", { textContent: "크게 보기", onclick: () => go(t) })), f);
  }));
}

function swatches(p) {
  return el("div", { className: "sw" }, ...p.swatches.map(([name, light, dark]) => {
    const i = el("i", { title: name });
    i.style.background = ui.theme === "dark" ? dark : light;
    return i;
  }));
}

const item = (on, title, sub, onclick, extra) => el("button", { className: "item", onclick, ...(on ? { "aria-current": "true" } : {}) }, el("strong", { textContent: title }), el("p", { className: "soft", textContent: sub }), extra);

function proposalSide() {
  return [el("section", {},
    el("div", { className: "row" }, el("h2", { textContent: "안" }), ui.target && el("button", { textContent: "나란히 보기", onclick: () => go(null) })),
    ...data.proposals.map((p) => item(ui.target === p.target, p.name, p.why, () => go(p.target), swatches(p))))];
}

const chip = (v) => { const i = el("i", { className: "chip" }); i.style.background = v; return i; };
/** 앞뒤 값. 색이면 색 조각을 곁들인다. 새로 생긴 것은 그 값만 */
function changed({ from, to }) {
  const say = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? [chip(v), v] : [String(v ?? "없음")]);
  return from === null ? say(to) : [...say(from), " → ", ...say(to)];
}

function versionSide() {
  const cur = data.versions.find((v) => v.target === ui.target);
  const prev = data.versions[data.versions.indexOf(cur) - 1];
  const last = data.versions.at(-1);
  const out = [el("section", {}, el("h2", { textContent: "판" }), ...data.versions.toReversed().map((v) => item(v === cur, `${v.v}판`, v.why, () => go(v.target))))];
  if (prev) out.push(el("section", {},
    el("div", { className: "row" }, el("h2", { textContent: "바뀐 것" }), el("button", { textContent: "앞뒤 나란히", "aria-pressed": String(Boolean(ui.compare)), onclick: () => go(ui.target, ui.compare ? null : prev.target) })),
    el("ul", {}, ...cur.changes.map((c) => el("li", {}, el("strong", { textContent: c.what }), el("p", { className: "soft" }, ...changed(c)))))));
  if (cur !== last) out.push(el("button", { textContent: `${cur.v}판으로 되돌리기`, onclick: () => post("/revert", { v: cur.v }) }));
  return out;
}

function feedbackItem(f) {
  const right = f.status === "open"
    ? el("button", { className: "link", textContent: "지우기", onclick: () => post("/feedback/remove", { id: f.id }) })
    : el("span", { className: "soft", textContent: `${f.v}판에 반영` });
  return el("li", {}, el("div", { className: "row" }, el("button", { className: "link", textContent: f.label, onclick: () => show(f) }), right), el("p", { textContent: f.note }), f.reply && el("p", { className: "soft", textContent: f.reply }));
}

function side() {
  const last = data.versions.at(-1);
  const open = data.feedback.filter((f) => f.status === "open");
  const done = data.feedback.filter((f) => f.status === "done").toReversed().sort((a, b) => b.v - a.v);
  const waiting = open.length > 0 && open.every((f) => data.sent.includes(f.id));
  const out = last ? versionSide() : proposalSide();
  if (open.length) out.push(el("section", {}, el("h2", { textContent: `의견 ${open.length}` }), el("ul", {}, ...open.map(feedbackItem))));
  if (done.length) out.push(el("section", {}, el("h2", { textContent: "반영한 의견" }), el("ul", {}, ...done.map(feedbackItem))));
  const actions = [
    open.length && el("button", { className: last ? "primary" : "", textContent: waiting ? "반영을 기다리는 중" : "의견 보내기", disabled: waiting, onclick: () => post("/send").then((r) => toast(`의견 ${r.sent}개를 보냈어요`)) }),
    !last && ui.target && el("button", { className: "primary", textContent: "이 안으로 다듬기", onclick: () => post("/choose", { id: ui.target.slice(2) }).then(() => go("v:1")) }),
    last && !open.length && el("button", { className: "primary", textContent: data.approved === last.v ? `${last.v}판으로 정함` : `${last.v}판으로 정하기`, disabled: data.approved === last.v, onclick: () => post("/approve").then(() => toast("이 디자인으로 정했어요")) }),
  ].filter(Boolean);
  if (actions.length) out.push(el("div", { className: "actions row" }, ...actions));
  $("side").replaceChildren(...out);
}

/** 의견을 누르면 그 자리로 간다. 화면이 새로 뜨는 중이면 다 뜬 뒤에 */
function show(f) {
  const same = ui.target === f.target && ui.screen === f.screen;
  if (!same) { ui.screen = f.screen; go(f.target); }
  const frame = document.querySelector(`iframe[data-target="${CSS.escape(f.target)}"]`);
  const send = () => frame.contentWindow.postMessage({ show: f.path }, location.origin);
  if (same) send(); else frame.addEventListener("load", send, { once: true });
}

function draw() {
  document.body.toggleAttribute("data-empty", Boolean(data.empty));
  if (data.empty) { $("stage").replaceChildren(el("p", { className: "empty", textContent: "아직 만든 시안이 없어요" })); return; }
  const list = views();
  if (!list.some((v) => v.target === ui.target)) ui.target = data.versions.at(-1)?.target ?? null;
  if (!ui.target || !list.some((v) => v.target === ui.compare)) ui.compare = null;
  const { screens } = list.find((v) => v.target === ui.target) ?? list[0];
  if (!screens.includes(ui.screen)) ui.screen = screens[0];
  document.title = `${data.product} 시안`;
  $("product").textContent = data.product;
  $("screens").replaceChildren(...screens.map((n) => el("button", { textContent: n, onclick: () => { ui.screen = n; draw(); }, ...(n === ui.screen ? { "aria-current": "true" } : {}) })));
  for (const id of ["theme", "width"]) for (const b of $(id).children) b.setAttribute("aria-pressed", String(b.dataset.v === ui[id]));
  frames();
  side();
}

async function refresh() {
  const next = await (await fetch("/state")).json();
  if (JSON.stringify(next) === JSON.stringify(data)) return;
  const before = data?.versions?.length;
  data = next;
  // 새 판이 오면 앞 판과 나란히 보여 준다
  if (before && data.versions.length > before) {
    ui.target = data.versions.at(-1).target;
    ui.compare = data.versions.at(-2).target;
    toast(`${data.versions.at(-1).v}판이 나왔어요`);
  }
  draw();
}

for (const id of ["theme", "width"]) $(id).addEventListener("click", (e) => { if (e.target.dataset.v) { ui[id] = e.target.dataset.v; draw(); } });

function setPick(on) {
  ui.pick = on;
  $("pick").setAttribute("aria-pressed", String(on));
  for (const f of document.querySelectorAll("iframe")) f.contentWindow.postMessage({ pick: on }, location.origin);
}
$("pick").onclick = () => { setPick(!ui.pick); if (ui.pick) toast("누르면 하나, 끌면 영역을 짚어요"); };

const toFrame = (m) => pickedFrame?.contentWindow?.postMessage(m, location.origin);
function closeNote() { $("note").hidden = true; $("note-text").value = ""; toFrame({ release: true }); picked = null; pickedFrame = null; }
for (const id of ["wider", "narrower"]) $(id).onclick = () => { toFrame({ step: id }); $("note-text").focus(); };
$("note-cancel").onclick = closeNote;
addEventListener("keydown", (e) => { if (e.key === "Escape") { if ($("note").hidden) setPick(false); else closeNote(); } });
$("note-text").onkeydown = (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) $("note").requestSubmit(); };
$("note").onsubmit = async (e) => {
  e.preventDefault();
  await post("/feedback", { ...picked, note: $("note-text").value });
  closeNote();
  toast("의견을 남겼어요");
};

addEventListener("message", (e) => {
  if (e.origin !== location.origin) return;
  const f = [...document.querySelectorAll("iframe")].find((x) => x.contentWindow === e.source);
  if (!f) return;
  if (e.data.ready) f.contentWindow.postMessage({ pick: ui.pick }, location.origin);
  if (!e.data.picked) return;
  // 다른 판에서 새로 짚으면 앞서 짚은 표시는 지운다
  if (pickedFrame !== f) toFrame({ release: true });
  pickedFrame = f;
  const p = e.data.picked;
  picked = { target: f.dataset.target, screen: ui.screen, path: p.path, label: p.label };
  $("note-label").textContent = p.label;
  $("wider").disabled = !p.wider;
  $("narrower").disabled = !p.narrower;
  const n = $("note");
  n.hidden = false;
  // 짚은 곳 아래에, 자리가 없으면 위에
  const r = f.getBoundingClientRect();
  const h = n.offsetHeight;
  const below = r.top + p.bottom + 10;
  const top = below + h < innerHeight ? below : r.top + p.top - h - 10;
  n.style.left = `${Math.max(8, Math.min(r.left + p.x, innerWidth - n.offsetWidth - 8))}px`;
  n.style.top = `${Math.max(8, Math.min(top, innerHeight - h - 8))}px`;
  $("note-text").focus();
});

refresh();
setInterval(() => refresh().catch(() => toast("시안 서버가 꺼졌어요")), 1500);
