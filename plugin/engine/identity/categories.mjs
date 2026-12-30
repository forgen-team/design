// 범주 색 8개(출처·태그·형광펜처럼 여러 색이 필요한 곳).
// 색상각을 고르게 나누고, 글자로도 쓸 수 있게 가장 불리한 표면 위 4.5:1 로 명도를 푼다. 바탕(subtle)은 옅게.
import { oklchToHex, relativeLuminance } from "./color.mjs";

export const CATEGORY_HUES = [25, 70, 120, 165, 210, 255, 300, 345];
const C = { solid: 0.12, subtle: { light: 0.035, dark: 0.045 } };

export function categoryColors(mode, worst, solveL) {
  const toward = mode === "light" ? -1 : 1;
  const out = {};
  CATEGORY_HUES.forEach((h, i) => {
    const subtle = oklchToHex({ L: mode === "light" ? 0.955 : 0.27, C: C.subtle[mode], h });
    // 범주 바탕과 글자용 최악 표면 중 더 불리한 쪽(라이트는 더 어두운, 다크는 더 밝은) 위에서 4.5:1
    const [a, b] = [relativeLuminance(subtle), relativeLuminance(worst)];
    const ref = mode === "light" ? (a < b ? subtle : worst) : a > b ? subtle : worst;
    out[`color-cat-${i + 1}`] = solveL(ref, 4.5, { h, C: C.solid, toward });
    out[`color-cat-${i + 1}-subtle`] = subtle;
  });
  return out;
}
