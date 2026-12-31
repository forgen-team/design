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
  "foreground-soft": "덜 진한 글자", "card-foreground": "상자 글자", popover: "뜬 창 바탕", "popover-foreground": "뜬 창 글자", "secondary-foreground": "보조 버튼 글자", "accent-foreground": "가리킨 줄 글자", "brand-foreground": "강조 바탕 위 글자",
  "destructive-foreground": "위험 바탕 위 글자", "destructive-subtle": "옅은 위험 바탕", "success-foreground": "성공 바탕 위 글자", "success-subtle": "옅은 성공 바탕", "warning-foreground": "주의 바탕 위 글자", "warning-subtle": "옅은 주의 바탕", overlay: "창 뒤 가림막",
  "chart-1": "그래프 1번", "chart-2": "그래프 2번", "chart-3": "그래프 3번", "chart-4": "그래프 4번", "chart-5": "그래프 5번",
  sidebar: "옆 메뉴 바탕", "sidebar-foreground": "옆 메뉴 글자", "sidebar-primary": "옆 메뉴 주 버튼", "sidebar-primary-foreground": "옆 메뉴 주 버튼 글자", "sidebar-accent": "옆 메뉴 고른 줄 바탕", "sidebar-accent-foreground": "옆 메뉴 고른 줄 글자", "sidebar-border": "옆 메뉴 선", "sidebar-ring": "옆 메뉴 선택 테두리",
  "elevation-1": "낮은 그림자", "elevation-2": "높은 그림자", "elevation-overlay": "창 그림자",
};
const SIZES = {
  "size-title": "제목 크기", "size-heading": "소제목 크기", "size-base": "본문 크기", "leading-title": "제목 줄 간격", "leading-heading": "소제목 줄 간격", "size-sm": "작은 글자 크기", "size-xs": "가장 작은 글자 크기", "title-weight": "제목 굵기", "title-tracking": "제목 자간",
  "radius-control": "버튼 모서리", "radius-container": "상자 모서리", "radius-overlay": "창 모서리", "control-sm": "작은 버튼 높이", "control-md": "버튼 높이", "control-lg": "큰 버튼 높이", "row-h": "줄 높이", gap: "간격", "section-gap": "구역 간격", "box-pad": "상자 안 여백",
  "font-body": "본문 글꼴", "font-title": "제목 글꼴", "font-code": "코드 글꼴", "font-reading": "긴 글 글꼴", "box-bg": "상자 바탕", "box-border": "상자 테두리", "box-top": "상자 윗선",
  "motion-fast": "빠른 움직임 시간", "motion-base": "보통 움직임 시간", "motion-slow": "느린 움직임 시간", "ease-out": "나타나는 움직임", "ease-in": "사라지는 움직임",
};
const MODES = { light: "밝게", dark: "어둡게" };

export const colorName = (mode, k) => `${COLORS[k] ?? k}${k.startsWith("elevation") ? "" : " 색"}(${MODES[mode]})`;
export function nameOf(key, part) {
  if (part !== "tweaks") return NAMES[key] ?? key;
  const [group, k] = [key.slice(0, key.indexOf(".")), key.slice(key.indexOf(".") + 1)];
  return MODES[group] ? colorName(group, k) : SIZES[k] ?? k;
}
export const valueOf = (key, v) => (v === undefined || v === null ? null : VALUES[key]?.[v] ?? (key.endsWith(".hue") ? `${v}°` : v));
