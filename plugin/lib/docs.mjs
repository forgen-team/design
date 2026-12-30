// 정한 것 → 사람과 AI 가 읽는 문서
import { VOICE_DEFS, RULES } from "../engine/content/index.mjs";
import { TERMS, TERM_GROUPS, SITUATIONS, VERDICTS } from "./terms.mjs";
import { situation, verdictOf, partsFor } from "./recommend.mjs";
import { PAIR_INFO } from "./fonts.mjs";

const KO = {
  kind: { tool: "일하는 도구", app: "소비자 앱", site: "소개·가게 사이트" },
  density: { compact: "촘촘하게", default: "보통", comfortable: "넉넉하게" },
  shape: { square: "직각", subtle: "아주 살짝 둥글게", rounded: "둥글게", soft: "크게 둥글게", pill: "알약 모양" },
  surface: { line: "선으로 나눈다", fill: "옅은 면으로 나눈다", mixed: "옅은 면과 선을 함께 쓴다", rule: "상자 없이 굵은 윗선으로 나눈다" },
  depth: { flat: "그림자 없음(떠 있는 창만)", subtle: "아주 옅은 그림자", raised: "눌러 볼 수 있는 상자만 그림자" },
};
const cell = (s) => String(s).replaceAll("|", "\\|");
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");

const ROLES = [
  ["background", "화면 바탕"], ["foreground", "본문 글자"], ["foreground-soft", "덜 중요한 글자"], ["muted-foreground", "보조 정보(시각·출처)"],
  ["primary", "그 화면의 주 버튼 하나"], ["brand", "지금 있는 곳·진행·강조 표시"], ["brand-text", "링크"], ["brand-subtle", "고른 항목의 바탕"],
  ["card", "상자 바탕"], ["popover", "떠 있는 창·입력 칸 바탕"], ["accent", "마우스를 올린 바탕"], ["border", "나누는 선"], ["input", "입력 칸 테두리"],
  ["destructive", "삭제·실패"], ["success", "끝남·정상"], ["warning", "확인이 필요함"],
];

function componentRules(b) {
  const id = b.identity;
  const s = b.static;
  const box = KO.surface[id.surface];
  return [
    ["버튼", `높이 ${s["control-md"]}(작게 ${s["control-sm"]}, 크게 ${s["control-lg"]}), 모서리 ${s["radius-control"]}. 주 버튼(primary)은 한 화면에 하나. 나머지는 outline·ghost. 이름은 동사 + 대상`, "올림·눌림·초점·꺼짐·보내는 중(두 번 눌리지 않게)"],
    ["입력 칸", `높이 ${s["control-lg"]}, 라벨은 늘 칸 위에. 테두리는 input 색`, "초점·오류(칸 아래에 고치는 법)·꺼짐"],
    ["상자(카드)", `${box}. 안 여백 ${s["box-pad"].split(" ")[0]}, 모서리 ${s["radius-container"]}. 상자 안에 상자를 넣지 않는다`, "누를 수 있는 상자만 올림 표시"],
    ["목록", `한 줄 높이 ${s["row-h"]} 이상, 줄 사이는 선 하나. 제목 하나 + 보조 정보 한 줄 + 동작 하나`, "불러오는 중·0건·실패"],
    ["배지", "상태를 글자로 적는다. 한 줄에 하나, 색만으로 뜻을 전하지 않는다", "정상·주의·실패·기본"],
    ["떠 있는 창", `모서리 ${s["radius-overlay"]}. 제목은 하려는 일, 버튼은 동작 이름. 안내만 하는 창은 만들지 않는다`, "Esc·바깥 누르기·닫기 버튼, 열릴 때 초점 이동"],
    ["알림(토스트)", "일이 끝난 직후 짧게. 되돌릴 수 있으면 [되돌리기]", "성공·실패"],
    ["빈 화면", "왜 비었는지 + 다음 행동 하나. 그림으로 채우지 않는다", "처음·검색 0건·실패를 나눈다"],
  ];
}

export function designMd(design, b, project) {
  const id = b.identity;
  const p = design.product ?? {};
  const v = VOICE_DEFS[id.voice];
  const s = b.static;
  const mine = design.rules ?? [];
  const area = (name) => mine.filter((r) => r.area === name).map((r) => `- ${r.text}`);
  const known = ["화면 배치", "색", "글", "부품"];
  return `# ${p.name ?? project.name} 디자인

화면을 만들거나 고칠 때 이 문서를 따른다. 값은 \`design/theme.css\` 에 있고, 여기 적힌 이름으로만 쓴다.

## 이 제품

- 무엇: ${p.summary ?? "—"}
- 누가: ${p.users ?? "—"}
- 얼마나 자주: ${p.frequency ?? "—"}
- 종류: ${KO.kind[p.kind] ?? KO.kind.tool}
${p.keep?.length ? `- 지킬 느낌: ${p.keep.join(", ")}\n` : ""}${p.avoid?.length ? `- 피할 느낌: ${p.avoid.join(", ")}\n` : ""}
## 화면 배치

- 한 화면에 할 일 하나. 그 일의 버튼이 가장 먼저 눈에 들어온다
- 간격: 묶음 안 ${s.gap}, 묶음 사이 ${s["section-gap"]}. 가까운 것끼리 붙이고 다른 것은 띄운다
- 촘촘함: ${KO.density[id.density]}. 구분: ${KO.surface[id.surface]}
- 제목 아래에 화면을 설명하는 문장을 붙이지 않는다
- 폰 폭(390px)에서 옆으로 넘치지 않는다. 폰에서 누르는 곳은 44px 이상이 되게, 버튼이 이보다 낮으면 높이나 누르는 둘레를 넓힌다
${area("화면 배치").join("\n")}

## 색

${table(["이름", "밝을 때", "어두울 때", "쓰는 곳"], ROLES.map(([k, use]) => [`\`${k}\``, b.light[k], b.dark[k], use]))}

- 색 값을 코드에 직접 적지 않는다. ${project.tailwind ? "`bg-primary`, `text-muted-foreground` 처럼" : "`var(--primary)` 처럼"} 이름으로 쓴다
- ${id.accent.scope === "minimal" ? "brand 는 지금 있는 곳·진행·링크에만 쓴다. 주 버튼은 글자색과 같은 진한 색이다" : "brand 색은 주 버튼과 지금 있는 곳에 쓴다. 큰 면을 칠하지 않는다"}
- 어두운 화면은 같은 이름이 저절로 바뀐다. 따로 색을 고르지 않는다
${area("색").join("\n")}

## 글자

- 제목 ${b.static["font-title"].split(",")[0]}, 본문 ${b.static["font-body"].split(",")[0]} — ${PAIR_INFO[id.type.pair].mood}
- 크기: 화면 제목 ${s["size-title"]}, 구역 제목 ${s["size-heading"]}, 본문 ${s["size-base"]}, 부품 ${s["size-sm"]}, 보조 ${s["size-xs"]}. 이 다섯만 쓴다${project.tailwind ? " (`text-title`, `text-heading`, `text-base`, `text-sm`, `text-xs`)" : ""}
- 제목 굵기는 ${s["title-weight"]} 하나. 숫자는 자릿수가 맞게 \`tabular-nums\`

## 모양과 움직임

- 모서리: ${KO.shape[id.shape]} — 조작 요소 ${s["radius-control"]}, 상자 ${s["radius-container"]}, 떠 있는 창 ${s["radius-overlay"]}
- 그림자: ${KO.depth[id.depth]}
- 움직임: 바뀐 것을 알릴 때만. ${s["motion-fast"]}(누름)·${s["motion-base"]}(나타남)·${s["motion-slow"]}(큰 창)

## 부품

${table(["부품", "모양", "꼭 갖출 상태"], componentRules(b))}
${area("부품").length ? `\n${area("부품").join("\n")}\n` : ""}
상황에 맞는 부품은 \`design/components.md\` 에서 찾는다.

## 글

- 말투: ${v.label}. ${v.toneWords.join("·")} / 피할 것: ${v.antiToneWords.join("·")}
${RULES.filter((r) => !r.auto?.startsWith("lint:")).map((r) => `- ${r.principle}${r.before ? ` — 「${r.before}」 → 「${r.after}」` : ""}`).join("\n")}
${area("글").join("\n")}
${mine.some((r) => !known.includes(r.area)) ? `\n## 이 제품만의 규칙\n\n${mine.filter((r) => !known.includes(r.area)).map((r) => `- ${r.area}: ${r.text}`).join("\n")}\n` : ""}
## AI 가 만든 티를 내지 않는다

- 보라·남색 그라데이션, 유리 효과(뒤 흐림), 빛나는 그림자
- 가운데 정렬한 큰 제목 + 짧은 설명 + 버튼 두 개 + 카드 세 장으로 이어지는 틀
- 모든 것을 같은 둥근 상자에 담기, 상자마다 아이콘 하나씩 얹기, 왼쪽에 색 띠를 붙인 상자
- 제목 위의 작은 영문 대문자 표시, 뜻 없는 01·02·03 번호, 이모지
- 지어낸 후기·숫자·회사 로고, "손쉽게"·"강력한" 같은 형용사

## 확인

\`node design/check.mjs\` 가 어긋난 색·모서리·그라데이션·문구를 찾는다. 까닭이 있어 남길 때는 그 줄 위에 \`design-ignore: 까닭\` 을 주석으로 적는다.
`.replace(/\n{3,}/g, "\n\n");
}

const partText = (d, shadcn) => [d.have.map((h) => `\`${h.path}\``).join(", "), d.add.length ? (shadcn ? `없음: ${d.add.join(", ")}` : "아직 없음") : ""].filter(Boolean).join(" · ") || "부품 없이";

export function componentsMd(design, project) {
  const ctx = { kind: design.product?.kind ?? "tool", components: project.components };
  const add = (list) => (project.shadcn ? `없는 부품은 \`npx shadcn@latest add 이름\` 으로 더한다.` : list);
  return `# 상황별 부품

${KO.kind[ctx.kind] ?? KO.kind.tool}에 맞춰 골랐다. 위에 있는 것부터 쓴다. ${add("없는 부품은 `design/DESIGN.md` 의 부품 규칙으로 만든다.")}

${SITUATIONS.map((x) => situation(x, ctx)).map((x) => `## ${x.task}

${x.why}

${table(["쓸 것", "언제", "지킬 것", "이 프로젝트의 부품"], x.pick.map((d) => [d.name, d.when, d.how, partText(d, project.shadcn)]))}
${x.skip.length ? `\n빼는 것: ${x.skip.map((d) => `${d.name}(${d.how})`).join(" / ")}\n` : ""}`).join("\n")}
## 이름으로 찾기

${Object.entries(TERM_GROUPS).map(([g, name]) => `### ${name}\n\n${table(["이름", "판정", "언제·까닭", "지킬 것·대신"], TERMS.filter((t) => t.group === g).map((t) => [`${t.ko}(${t.en})`, VERDICTS[verdictOf(t, ctx.kind)], t.when, t.how]))}`).join("\n\n")}
`;
}

export function missingParts(design, project) {
  const kind = design.product?.kind ?? "tool";
  const need = new Set();
  for (const s of SITUATIONS) for (const id of s.pick) { const t = TERMS.find((x) => x.id === id); if (verdictOf(t, kind) !== "a") partsFor(t, project.components).add.forEach((n) => need.add(n)); }
  return [...need];
}

export function decisionsMd(session, design) {
  const chosen = session?.proposals?.find((p) => p.id === session.chosen);
  const lines = ["# 무엇을 왜 골랐나", ""];
  if (chosen) {
    lines.push("## 처음 고른 안", "", `**${chosen.name}** — ${chosen.why}`, "");
    const rest = session.proposals.filter((p) => p.id !== session.chosen);
    if (rest.length) lines.push("버린 안", "", ...rest.map((p) => `- ${p.name}: ${p.why}${p.rejected ? ` → 버린 까닭: ${p.rejected}` : ""}`), "");
  }
  const vs = (session?.versions ?? []).slice(1);
  if (vs.length) lines.push("## 시안을 보며 고친 것", "");
  for (const v of vs) {
    lines.push(`### ${v.v}판 (${v.at.slice(0, 10)})`, "", v.why, "");
    for (const id of v.feedback ?? []) { const f = session.feedback.find((x) => x.id === id); if (f) lines.push(`- 의견: "${f.note}" (${f.screen} · ${f.label})${f.reply ? ` → ${f.reply}` : ""}`); }
    for (const c of v.changes) lines.push(`- ${c.what}: ${c.from ?? "없음"} → ${c.to ?? "없음"}`);
    lines.push("");
  }
  if (!session) lines.push(`설정에서 바로 만들었다(시안 기록 없음). 정체성: ${JSON.stringify(design.identity)}`, "");
  return lines.join("\n");
}

export const skillMd = (design, project) => `---
name: design-system
description: ${design.product?.name ?? project.name} 의 화면·부품·문구를 만들거나 고칠 때 쓴다. 이 프로젝트의 색·글꼴·모양·부품·말투 규칙이 들어 있다.
---

1. \`design/DESIGN.md\` 를 읽는다. 색·글자 크기·모서리는 거기 적힌 이름으로만 쓴다.
2. 만들 화면의 상황을 \`design/components.md\` 에서 찾아 위에 있는 부품부터 쓴다. 이미 있는 부품(${project.componentsDir ?? "아직 없음"})을 먼저 쓰고, 새로 만들기는 마지막이다.
3. 불러오는 중·0건·실패·꺼짐 상태를 함께 만든다.
4. 끝나면 \`node design/check.mjs 고친파일\` 을 돌리고, 밝은 화면·어두운 화면·390px 폭을 눈으로 본다.

\`design/theme.css\`·\`design/fonts.css\` 는 생성 파일이라 직접 고치지 않는다. 디자인 자체를 바꾸고 싶다는 말이 나오면 design 플러그인의 다듬기(\`/design:refine\`)를 쓴다.
`;

export const agentNote = () => `## 디자인

화면·부품·문구를 만들거나 고칠 때는 \`design/DESIGN.md\` 를 먼저 읽고, 부품은 \`design/components.md\` 에서 상황에 맞게 고른다. 끝나면 \`node design/check.mjs\` 를 돌린다.`;
