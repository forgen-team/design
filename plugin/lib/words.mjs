// 설정 이름과 값을 사람이 읽는 말로. 시안의 "바뀐 것"과 decisions.md 가 함께 쓴다
const NAMES = {
  "accent.hue": "강조색의 색상", "accent.chroma": "강조색의 선명함", "accent.scope": "강조색을 쓰는 범위", "accent.pin": "브랜드 색",
  "neutral.tint": "바탕의 색 기운", "neutral.hue": "바탕의 색상", "type.pair": "글꼴", "type.hierarchy": "제목을 돋보이게 하는 방법",
  density: "촘촘함", shape: "모서리", surface: "묶음을 나누는 방법", depth: "그림자", contrast: "글자 대비", motion: "움직임", voice: "말투",
};
const VALUES = {
  "accent.chroma": { muted: "차분하게", balanced: "보통", vivid: "선명하게" },
  "accent.scope": { minimal: "표시에만", standard: "주 버튼까지" },
  "neutral.tint": { none: "없음", faint: "아주 옅게", tinted: "옅게", paper: "색 종이" },
  "type.hierarchy": { weight: "굵기로", size: "크기로", display: "큰 제목으로", statement: "아주 큰 제목으로" },
  density: { compact: "촘촘하게", default: "보통", comfortable: "넉넉하게" },
  shape: { square: "각지게", subtle: "살짝 둥글게", rounded: "둥글게", soft: "많이 둥글게", pill: "알약 모양" },
  surface: { line: "선으로 두르기", mixed: "선과 바탕색", fill: "바탕색으로", rule: "윗선 하나로" },
  depth: { flat: "없음", subtle: "약하게", raised: "또렷하게" },
  contrast: { soft: "부드럽게", standard: "보통", high: "또렷하게" },
  motion: { minimal: "거의 없음", standard: "보통" },
};
const COLORS = {
  background: "바탕", foreground: "글자", "muted-foreground": "흐린 글자", card: "상자 바탕", primary: "주 버튼", "primary-foreground": "주 버튼 글자", "primary-pressed": "눌린 주 버튼",
  brand: "강조", "brand-text": "강조 글자", "brand-subtle": "옅은 강조 바탕", border: "선", input: "입력칸 선", ring: "선택 테두리", destructive: "위험", success: "성공", warning: "주의", accent: "가리킨 줄 바탕", secondary: "보조 버튼", muted: "흐린 바탕",
};
const SIZES = {
  "size-title": "제목 크기", "size-heading": "소제목 크기", "size-base": "본문 크기", "size-sm": "작은 글자 크기", "size-xs": "가장 작은 글자 크기", "title-weight": "제목 굵기", "title-tracking": "제목 자간",
  "radius-control": "버튼 모서리", "radius-container": "상자 모서리", "radius-overlay": "창 모서리", "control-sm": "작은 버튼 높이", "control-md": "버튼 높이", "control-lg": "큰 버튼 높이", "row-h": "줄 높이", gap: "간격", "section-gap": "구역 간격", "box-pad": "상자 안 여백",
};
const MODES = { light: "밝게", dark: "어둡게" };

export const colorName = (mode, k) => `${COLORS[k] ?? k} 색(${MODES[mode]})`;
export function nameOf(key, part) {
  if (part !== "tweaks") return NAMES[key] ?? key;
  const [group, k] = [key.slice(0, key.indexOf(".")), key.slice(key.indexOf(".") + 1)];
  return MODES[group] ? colorName(group, k) : SIZES[k] ?? k;
}
export const valueOf = (key, v) => (v === undefined || v === null ? null : VALUES[key]?.[v] ?? (key.endsWith(".hue") ? `${v}°` : v));
