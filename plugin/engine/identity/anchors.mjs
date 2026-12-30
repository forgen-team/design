// 비교 기준 팔레트(라이트 테마, 5역할). 값은 공식 소스에서 확인(2026-12-26) — 출처는 identity/anchors/README.md.
// generic: AI 생성 화면이 수렴하는 기본값. public: 공개 디자인 시스템(임계 보정용).
// 범주: font(generic-sans|system|own), radius px(버튼·카드 대표값), surface(line|fill).
export const ANCHORS = {
  generic: {
    "shadcn-neutral": { bg: "#FFFFFF", text: "#0A0A0A", muted: "#737373", border: "#E5E5E5", accent: "#171717", font: "generic-sans", radius: 10, surface: "line" },
    "tailwind-indigo": { bg: "#FFFFFF", text: "#111827", muted: "#6B7280", border: "#E5E7EB", accent: "#6366F1", font: "generic-sans", radius: 8, surface: "line" },
    "tailwind-indigo-600": { bg: "#FFFFFF", text: "#111827", muted: "#6B7280", border: "#E5E7EB", accent: "#4F46E5", font: "generic-sans", radius: 8, surface: "line" },
    "purple-on-white": { bg: "#FFFFFF", text: "#111827", muted: "#6B7280", border: "#E5E7EB", accent: "#7C3AED", font: "generic-sans", radius: 12, surface: "line" },
    "violet-500": { bg: "#FFFFFF", text: "#111827", muted: "#6B7280", border: "#E5E7EB", accent: "#8B5CF6", font: "generic-sans", radius: 12, surface: "line" },
    "terracotta-default": { bg: "#FFFFFF", text: "#111827", muted: "#6B7280", border: "#E5E7EB", accent: "#D97757", font: "generic-sans", radius: 8, surface: "line" },
  },
  public: {
    primer: { bg: "#FFFFFF", text: "#1F2328", muted: "#59636E", border: "#D1D9E0", accent: "#0969DA", font: "own", radius: 6, surface: "line" },
    carbon: { bg: "#FFFFFF", text: "#161616", muted: "#525252", border: "#C6C6C6", accent: "#0F62FE", font: "own", radius: 0, surface: "line" },
    fluent2: { bg: "#FFFFFF", text: "#242424", muted: "#616161", border: "#D1D1D1", accent: "#0F6CBD", font: "system", radius: 4, surface: "line" },
    atlassian: { bg: "#FFFFFF", text: "#292A2E", muted: "#505258", border: "#DDDEDD", accent: "#1868DB", font: "own", radius: 6, surface: "line" },
    material3: { bg: "#FEF7FF", text: "#1D1B20", muted: "#49454F", border: "#CAC4D0", accent: "#6750A4", font: "generic-sans", radius: 12, surface: "fill" },
    polaris: { bg: "#F1F1F1", text: "#303030", muted: "#616161", border: "#E3E3E3", accent: "#303030", font: "generic-sans", radius: 8, surface: "fill" },
    geist: { bg: "#FFFFFF", text: "#171717", muted: "#4D4D4D", border: "#EBEBEB", accent: "#0070F7", font: "own", radius: 6, surface: "line" },
    "shadcn-neutral": { bg: "#FFFFFF", text: "#0A0A0A", muted: "#737373", border: "#E5E5E5", accent: "#171717", font: "generic-sans", radius: 10, surface: "line" },
  },
};

/** 금지 글꼴(하드 규칙) */
export const GENERIC_FONTS = ["Inter", "Roboto", "Arial", "Open Sans", "Lato", "Space Grotesk", "system-ui"];
