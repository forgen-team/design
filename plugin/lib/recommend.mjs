// 상황 문장 → 그 프로젝트의 부품으로 추천. 판정은 제품 종류(tool·app·site)를 따른다
import { TERMS, SITUATIONS, VERDICTS, KINDS } from "./terms.mjs";

const byId = new Map(TERMS.map((t) => [t.id, t]));
const flat = (v) => String(v).toLowerCase().replace(/[\s_-]+/g, "");

/** 이 제품 종류에서의 판정 글자(u·c·a) */
export const verdictOf = (term, kind) => term.fit[KINDS[kind] ?? 0];

/** 부품 이름을 프로젝트에 있는 것(have)과 없는 것(add)으로 나눈다. components: [{name, path}] */
export function partsFor(term, components = []) {
  const have = [];
  const add = [];
  for (const p of term.parts) {
    const hit = components.find((c) => flat(c.name) === flat(p));
    if (hit) have.push({ name: hit.name, path: hit.path });
    else add.push(p);
  }
  return { have, add };
}

export function describe(term, { kind = "tool", components = [] } = {}) {
  const v = verdictOf(term, kind);
  return { id: term.id, name: term.ko, verdict: VERDICTS[v], when: term.when, how: term.how, ...partsFor(term, components) };
}

/** 이름으로 용어 찾기. 띄어쓰기는 보지 않고, 한 글자(칩·탭)는 이름 속 낱말과 맞춘다 */
export function findTerms(text) {
  const q = flat(text ?? "");
  if (!q) return [];
  const names = (t) => [t.ko, t.en].flatMap((n) => [n, ...n.replace(/\(([^)]*)\)/g, "/$1").split(/[/·]/)]).map((n) => n.trim().toLowerCase());
  const score = (t) => Math.max(...names(t).map((n) => {
    if (flat(n) === q) return 2;
    if (q.length === 1) return n.split(/\s+/).includes(q) ? 1 : 0;
    return flat(n).length > 1 && (q.includes(flat(n)) || flat(n).includes(q)) ? 1 : 0;
  }));
  return TERMS.map((t) => ({ t, s: score(t) })).filter((x) => x.s).sort((a, b) => b.s - a.s).map((x) => x.t);
}

/** 상황 하나의 추천. 이 제품 종류에서 안 쓰는 것은 추천에서 빼고 "뺄 것"으로 옮긴다 */
export function situation(s, ctx = {}) {
  const kind = ctx.kind ?? "tool";
  const pick = s.pick.map((id) => byId.get(id));
  const ok = pick.filter((t) => verdictOf(t, kind) !== "a");
  const out = [...pick.filter((t) => verdictOf(t, kind) === "a"), ...s.skip.map((id) => byId.get(id)).filter((t) => verdictOf(t, kind) !== "u")];
  return { id: s.id, task: s.task, why: s.why, pick: ok.map((t) => describe(t, ctx)), skip: [...new Set(out)].map((t) => describe(t, ctx)) };
}

/** 여럿이 똑같이 맞으면 흔한 말(고르기·선택)로 걸린 상황은 뒤로 */
const COMMON = new Set(["고르", "선택", "골라"]);

export function recommend(text, ctx = {}) {
  const q = String(text ?? "").trim().toLowerCase();
  const exact = SITUATIONS.filter((s) => s.id === q || s.task === q);
  const hits = exact.length ? exact : SITUATIONS.map((s) => ({ s, n: s.keys.reduce((n, k) => n + (q.includes(k) ? (COMMON.has(k) ? 0.5 : 1) : 0), 0) })).filter((h) => h.n).sort((a, b) => b.n - a.n).slice(0, 3).map((h) => h.s);
  const terms = exact.length ? [] : findTerms(text).slice(0, 5).map((t) => describe(t, ctx));
  return { matched: hits.map((s) => situation(s, ctx)), terms, ...(hits.length || terms.length ? {} : { situations: SITUATIONS.map(({ id, task }) => ({ id, task })) }) };
}
