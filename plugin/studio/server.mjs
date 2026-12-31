// 시안 서버. 이 컴퓨터에서만 열리고, 화면(HTML)은 스크립트 없이 보여 준다
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { load, update, designAt, choose, addFeedback, revert, screenNames, screenHtml, event, current } from "../lib/session.mjs";
import { build, varsCss } from "../lib/system.mjs";
import { fontLoad, PAIR_INFO } from "../lib/fonts.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const asset = (f) => readFileSync(join(here, f), "utf8");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const FRAME_CSP = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: https:; frame-ancestors 'self'";

/** inspect·font 는 다른 서버가 이 화면을 낼 때 주소를 바꾸는 자리 */
export function frame(root, session, { target, screen, theme }, { inspect = "/inspect.js", font = (u) => u } = {}) {
  const b = build(designAt(session, target));
  const mode = theme === "dark" ? "dark" : "light";
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${esc(screen)}</title>
${fontLoad(b.identity.type.pair).web.map((u) => `<link rel="stylesheet" href="${esc(font(u))}">`).join("\n")}
<style>:root{color-scheme:${mode};${varsCss(b[mode], "")}${varsCss(b.static, "")}}
*,::before,::after{box-sizing:border-box}
html{min-height:100%;background:var(--background);scrollbar-width:thin}
body{--page:clamp(16px,4vw,40px);margin:0;padding:var(--page);color:var(--foreground);font:400 var(--size-base)/1.6 var(--font-body);word-break:keep-all;overflow-wrap:break-word;container-type:inline-size;-webkit-font-smoothing:antialiased}
img,svg{max-width:100%}
.ds-bleed{margin-inline:calc(-1 * var(--page));padding-inline:var(--page)}
body>:nth-child(1 of :not(style)).ds-bleed,body>:nth-child(1 of :not(style))>:nth-child(1 of :not(style)).ds-bleed{margin-top:calc(-1 * var(--page))}
/* 층에 넣어 조각의 <style> 이 늘 이긴다. 조각이 간격을 안 정한 자리는 여기서 띄운다 */
@layer ds, flow;
@layer ds{${readFileSync(join(here, "../assets/components.css"), "utf8")}}
@layer flow{
body>:not(style)~:not(style){margin-top:var(--gap)}
body>:not(style)~.ds-heading{margin-top:var(--section-gap)}
body>.ds-meta+:is(.ds-title,.ds-display),body>:is(.ds-title,.ds-display,.ds-heading)+:is(.ds-body,.ds-meta){margin-top:calc(var(--gap) / 2)}
}</style></head><body>
${screenHtml(root, target, screen)}
<script src="${esc(inspect)}"></script></body></html>`;
}

export function state(root) {
  const s = load(root);
  if (!s) return { empty: true };
  const look = (target) => {
    const b = build(designAt(s, target));
    const screens = screenNames(s, target);
    // 같은 이름으로 다시 올려도 열린 시안이 새로 그려지게 내용의 지문을 함께 준다
    const rev = createHash("sha256").update(JSON.stringify([designAt(s, target), screens.map((n) => screenHtml(root, target, n))])).digest("hex").slice(0, 12);
    return { target, rev, screens, swatches: ["background", "card", "foreground", "primary", "brand", "border"].map((k) => [k, b.light[k], b.dark[k]]), font: PAIR_INFO[b.identity.type.pair].mood };
  };
  return {
    product: s.product.name, chosen: s.chosen, approved: s.approved,
    proposals: s.proposals.map((p) => ({ id: p.id, name: p.name, why: p.why, ...look(`p:${p.id}`) })),
    versions: s.versions.map((v) => ({ v: v.v, why: v.why, changes: v.changes, ...look(`v:${v.v}`) })),
    feedback: s.feedback,
    sent: s.events.filter((e) => e.type === "feedback").flatMap((e) => e.ids),
  };
}

export const POST = {
  "/choose": (root, b) => choose(root, String(b.id)),
  "/feedback": (root, b) => addFeedback(root, b),
  "/feedback/remove": (root, b) => update(root, (s) => { s.feedback = s.feedback.filter((f) => !(f.id === b.id && f.status === "open")); return {}; }),
  "/revert": (root, b) => revert(root, b.v),
  "/send": (root) => update(root, (s) => {
    const open = s.feedback.filter((f) => f.status === "open").map((f) => f.id);
    if (!open.length) throw new Error("보낼 의견이 없어요");
    event(s, "feedback", { ids: open });
    return { sent: open.length };
  }),
  "/approve": (root) => update(root, (s) => {
    if (!s.versions.length) throw new Error("먼저 안을 골라 주세요");
    s.approved = current(s).v;
    event(s, "approved", { v: s.approved });
    return { approved: s.approved };
  }),
};

export function serve(root, port = 4620) {
  const server = createServer((req, res) => {
    const send = (code, type, body, extra = {}) => { res.writeHead(code, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra }); res.end(body); };
    const json = (code, o) => send(code, "application/json", JSON.stringify(o));
    // 다른 사이트가 이 서버를 부르지 못하게: 주소는 이 컴퓨터, 쓰기는 같은 출처의 JSON 만
    const host = req.headers.host ?? "";
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) return json(403, { error: "이 컴퓨터에서만 열 수 있어요" });
    const url = new URL(req.url, "http://x");
    if (req.method === "POST") {
      if (req.headers.origin !== `http://${host}` || !/^application\/json/.test(req.headers["content-type"] ?? "")) return json(403, { error: "허용하지 않는 요청" });
      const act = POST[url.pathname];
      if (!act) return json(404, { error: "없는 주소" });
      let body = "";
      req.on("data", (c) => { body += c; if (body.length > 20_000) req.destroy(); });
      req.on("end", () => { try { json(200, act(root, JSON.parse(body || "{}"))); } catch (e) { json(400, { error: e.message }); } });
      return undefined;
    }
    try {
      switch (url.pathname) {
        case "/": return send(200, "text/html", asset("shell.html"));
        case "/shell.css": return send(200, "text/css", asset("shell.css"));
        case "/shell.js": case "/inspect.js": return send(200, "text/javascript", asset(url.pathname.slice(1)));
        case "/state": return json(200, state(root));
        case "/frame": return send(200, "text/html", frame(root, load(root), Object.fromEntries(url.searchParams)), { "content-security-policy": FRAME_CSP });
        default: return json(404, { error: "없는 주소" });
      }
    } catch (e) { return json(400, { error: e.message }); }
  });
  return new Promise((ok, no) => {
    server.once("error", no);
    server.listen(port, "127.0.0.1", () => ok({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}
