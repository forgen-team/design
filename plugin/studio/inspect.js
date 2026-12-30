// 시안 안에서: 누르거나 끌어서 짚은 곳을 바깥 화면에 알려 준다
(() => {
  let on = false;
  let held = false; // 의견 창이 떠 있는 동안에는 고른 곳을 붙들어 둔다
  let sel = [];
  let inner = []; // 넓히기 전에 골랐던 것들(좁게 되돌아갈 때)
  let from = null;
  const style = document.createElement("style");
  style.textContent = "[data-hot]{outline:2px solid #0b6bcb !important;outline-offset:2px !important}html[data-pick],html[data-pick] *{cursor:crosshair !important;user-select:none !important;-webkit-user-select:none !important}#pick-area{position:fixed;z-index:2147483647;border:1px solid #0b6bcb;background:rgb(11 107 203 / .14);pointer-events:none}";
  document.head.append(style);
  const area = document.createElement("div");
  area.id = "pick-area";
  const root = (el) => el === document.body || el === document.documentElement;

  const pathOne = (el) => {
    const out = [];
    for (let e = el; e && !root(e); e = e.parentElement) out.unshift(`${e.tagName.toLowerCase()}:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`);
    return out.length ? `body > ${out.join(" > ")}` : "body";
  };
  const labelOne = (el) => {
    if (root(el)) return "화면 전체";
    const text = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ");
    return (text.length > 40 ? `${text.slice(0, 40)}…` : text) || el.tagName.toLowerCase();
  };
  const heat = (els) => { for (const e of document.querySelectorAll("[data-hot]")) e.removeAttribute("data-hot"); for (const e of els) e.setAttribute("data-hot", ""); };

  const box = (el) => el.getBoundingClientRect();
  const kids = (el) => [...el.children].filter((e) => !["STYLE", "SCRIPT"].includes(e.tagName) && box(e).width * box(e).height > 0);
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const size = (r) => r.width * r.height;
  const union = (els) => { const rs = els.map(box); const [left, top, right, bottom] = [Math.min(...rs.map((r) => r.left)), Math.min(...rs.map((r) => r.top)), Math.max(...rs.map((r) => r.right)), Math.max(...rs.map((r) => r.bottom))]; return { left, top, right, bottom, width: right - left, height: bottom - top }; };
  /** 그린 네모와 얼마나 같은 자리인가(1 이면 똑같음) */
  const fit = (els, r) => { const u = union(els); const both = overlap(u, r); return both / (size(u) + size(r) - both); };
  /** 끌어서 그린 네모에 들어온 것. 바깥에서 안으로 내려가며 네모와 가장 잘 맞는 덩어리(또는 여럿)를 고른다. 비슷하면 바깥 것 */
  function inside(r) {
    let best = [document.body];
    let score = 0;
    for (let cur = document.body; cur;) {
      const list = kids(cur);
      const hit = list.filter((e) => overlap(box(e), r) >= Math.min(size(box(e)), size(r)) * 0.15);
      const full = hit.filter((e) => overlap(box(e), r) >= size(box(e)) * 0.6);
      const got = full.length ? full : hit;
      if (!got.length) break;
      const s = fit(got, r);
      if (s > score + 0.05) { best = got.length === list.length && list.length > 1 && !root(cur) ? [cur] : got; score = s; }
      cur = got.length === 1 ? got[0] : null;
    }
    return best;
  }

  function tell() {
    heat(sel);
    const rs = sel.map(box);
    parent.postMessage({ picked: {
      path: sel.map(pathOne).join(", "),
      label: labelOne(sel[0]) + (sel.length > 1 ? ` 외 ${sel.length - 1}곳` : ""),
      x: Math.min(...rs.map((r) => r.left)), top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)),
      wider: !root(sel[0]), narrower: inner.length > 0,
    } }, location.origin);
  }
  const pick = (els) => { sel = els; inner = []; held = true; tell(); };
  /** 감싼 것과 크기가 같은 껍데기는 건너뛴다: 눌러도 달라 보이지 않는다 */
  function widen() {
    const now = Math.max(...sel.map((e) => size(box(e))));
    let up = sel[0].parentElement;
    while (!root(up) && sel.length === 1 && size(box(up)) <= now * 1.02) up = up.parentElement;
    inner.push(sel);
    sel = [root(up) ? document.body : up];
    tell();
  }

  addEventListener("message", (e) => {
    if (e.origin !== location.origin) return;
    const m = e.data;
    if ("pick" in m) { on = m.pick; document.documentElement.toggleAttribute("data-pick", on); getSelection().removeAllRanges(); if (!on) { held = false; heat([]); } }
    if (m.step === "wider" && sel.length && !root(sel[0])) widen();
    if (m.step === "narrower" && inner.length) { sel = inner.pop(); tell(); }
    if (m.release) { held = false; heat([]); }
    if (m.show) { const els = [...document.querySelectorAll(m.show)]; heat(els); els[0]?.scrollIntoView({ block: "center" }); }
  });

  addEventListener("mouseover", (e) => { if (on && !held && !from) heat(root(e.target) ? [] : [e.target]); });
  addEventListener("pointerdown", (e) => {
    if (!on || e.button) return;
    e.preventDefault();
    from = { x: e.clientX, y: e.clientY, drag: false };
    document.documentElement.setPointerCapture(e.pointerId);
  }, true);
  addEventListener("mousedown", (e) => { if (on) e.preventDefault(); }, true);
  const rect = (e) => { const [left, right] = [from.x, e.clientX].sort((a, b) => a - b); const [top, bottom] = [from.y, e.clientY].sort((a, b) => a - b); return { left, right, top, bottom, width: right - left, height: bottom - top }; };
  addEventListener("pointermove", (e) => {
    if (!from) return;
    const r = rect(e);
    if (!from.drag && Math.max(r.width, r.height) < 6) return;
    if (!from.drag) { from.drag = true; document.documentElement.append(area); }
    Object.assign(area.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    heat(inside(r));
  }, true);
  addEventListener("pointerup", (e) => {
    if (!from) return;
    const r = from.drag && rect(e);
    from = null;
    area.remove();
    pick(r ? inside(r) : [document.elementFromPoint(e.clientX, e.clientY) ?? document.body]);
  }, true);
  addEventListener("pointercancel", () => { from = null; area.remove(); heat([]); }, true);
  // 시안의 링크·폼은 다른 곳으로 가지 않는다
  addEventListener("click", (e) => { if (on || e.target.closest("a")) e.preventDefault(); }, true);
  addEventListener("submit", (e) => e.preventDefault(), true);
  parent.postMessage({ ready: true }, location.origin);
})();
