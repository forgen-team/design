// 생성 결과 → CSS 문자열. v1 tokens.css 와 같은 변수 이름·같은 테마 선택자(data-theme, prefers-color-scheme).
// 정적 토큰 중 정체성과 무관한 것(간격·z·글자 크기 작은 단계)은 여기 없다 — 받는 쪽(플러그인은 lib/theme.mjs)이 정한다.
const decls = (map, indent = "  ") => Object.entries(map).map(([k, v]) => `${indent}--${k}: ${v};`).join("\n");

import { RULES } from "./generate.mjs";

const DENSITY_KEYS = ["control-h-sm", "control-h-md", "control-h-lg", "row-h", "cell-px"];

/** 밀도 전역 모드: 정체성 기본값은 :root, data-density 로 화면·영역마다 바꿀 수 있다. 굵은 포인터(터치)는 44px 하한 */
function densityModes() {
  const blocks = Object.entries(RULES.density).map(([name, vals]) => {
    const map = Object.fromEntries(DENSITY_KEYS.map((k, i) => [k, `${vals[i]}px`]));
    map["input-h"] = `${vals[2]}px`;
    return `[data-density="${name}"] {\n${decls(map)}\n}`;
  });
  // 터치에서는 밀도와 무관하게 컨트롤을 44px(--touch-target)로. 모든 밀도의 컨트롤 높이가 44 이하라 덮어써도 줄지 않는다
  return `${blocks.join("\n\n")}\n\n@media (pointer: coarse) {\n  :root,\n  [data-density] {\n    --control-h-sm: var(--touch-target);\n    --control-h-md: var(--touch-target);\n  }\n}`;
}

export function toCss(generated, { header = true } = {}) {
  const { identity } = generated;
  const head = header ? `/* 디자인 토큰 ${identity.generatorVersion} — 생성 파일. 입력: ${identity.label ?? identity.presetBase ?? "identity.json"} */\n` : "";
  const darkBody = `  color-scheme: dark;\n${decls(generated.dark)}`;
  return `${head}:root {
${decls(generated.static)}
  color-scheme: light;
${decls(generated.light)}
}

[data-theme="dark"] {
${darkBody}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
${darkBody.split("\n").map((l) => "  " + l).join("\n")}
  }
}

${densityModes()}
`;
}
