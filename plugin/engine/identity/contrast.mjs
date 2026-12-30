// 대비 매트릭스: 생성한 최종 값으로 역할 쌍을 다시 검사한다(규칙만 믿지 않는다, 설계 §4.0.2).
import { contrast, flatten } from "./color.mjs";

/** [글자 역할, 배경 역할 목록, 최소 대비]. 글자 4.5, 비글자 UI 3(WCAG 2.2 1.4.11) */
export const PAIRS = [
  ["color-text", ["color-bg", "color-bg-subtle", "color-bg-elevated", "color-surface-hover", "color-surface-active", "color-bg-selected", "color-bg-muted"], 4.5],
  ["color-text-secondary", ["color-bg", "color-bg-subtle", "color-bg-elevated", "color-surface-hover", "color-bg-selected", "color-bg-muted"], 4.5],
  ["color-text-muted", ["color-bg", "color-bg-subtle", "color-bg-elevated", "color-surface-hover", "color-bg-muted"], 4.5],
  ["color-accent-text", ["color-bg", "color-bg-subtle", "color-bg-elevated", "color-surface-hover", "color-accent-subtle"], 4.5],
  ["color-on-accent", ["color-accent"], 4.5],
  ["color-inverse-text", ["color-inverse-bg"], 4.5],
  ["color-on-danger", ["color-danger"], 4.5],
  ["color-on-success", ["color-success"], 4.5],
  ["color-on-warning", ["color-warning"], 4.5],
  ["color-danger", ["color-bg", "color-danger-subtle"], 4.5],
  ["color-success", ["color-bg", "color-success-subtle"], 4.5],
  ["color-warning", ["color-bg", "color-warning-subtle"], 4.5],
  ["color-accent", ["color-bg", "color-bg-subtle", "color-bg-elevated"], 3],
  ["color-focus-ring", ["color-bg", "color-bg-subtle", "color-bg-elevated"], 3],
  ["color-border-strong", ["color-bg", "color-bg-elevated"], 3],
  ...Array.from({ length: 8 }, (_, i) => [`color-cat-${i + 1}`, ["color-bg", "color-bg-elevated", "color-surface-hover", `color-cat-${i + 1}-subtle`], 4.5]),
];

export function contrastMatrix(theme) {
  const rows = [];
  for (const [fg, bgs, min] of PAIRS) {
    for (const bgRole of bgs) {
      const bg = flatten(theme[bgRole], theme["color-bg"]);
      const ratio = contrast(flatten(theme[fg], bg), bg);
      rows.push({ fg, bg: bgRole, ratio: Math.round(ratio * 100) / 100, min, pass: ratio >= min });
    }
  }
  return rows;
}

export function checkContrast(generated) {
  const out = [];
  for (const mode of ["light", "dark"]) {
    for (const r of contrastMatrix(generated[mode])) if (!r.pass) out.push({ mode, ...r });
  }
  return out;
}
