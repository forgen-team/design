// 글꼴 짝마다 불러올 파일. npm 은 묶음 도구가 있는 프로젝트, web 은 묶음 도구가 없을 때와 시안에서 쓴다.
import { TYPE_PAIRS } from "../engine/identity/index.mjs";

const g = (family, axes = "") => `https://fonts.googleapis.com/css2?family=${family.replaceAll(" ", "+")}${axes}&display=swap`;
const v = (pkg) => ({ pkg, css: [pkg] });
const FACES = {
  pretendard: { pkg: "pretendard", css: ["pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css"], web: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" },
  plexKr: { pkg: "@fontsource/ibm-plex-sans-kr", css: ["400", "500", "600", "700"].map((w) => `@fontsource/ibm-plex-sans-kr/${w}.css`), web: g("IBM Plex Sans KR", ":wght@400;500;600;700") },
  plexMono: { pkg: "@fontsource/ibm-plex-mono", css: ["400", "500"].map((w) => `@fontsource/ibm-plex-mono/${w}.css`), web: g("IBM Plex Mono", ":wght@400;500") },
  notoSerifKr: { ...v("@fontsource-variable/noto-serif-kr"), web: g("Noto Serif KR", ":wght@400..700") },
  gothicA1: { pkg: "@fontsource/gothic-a1", css: ["400", "500", "600", "700"].map((w) => `@fontsource/gothic-a1/${w}.css`), web: g("Gothic A1", ":wght@400;500;600;700") },
  gowunBatang: { pkg: "@fontsource/gowun-batang", css: ["@fontsource/gowun-batang/400.css", "@fontsource/gowun-batang/700.css"], web: g("Gowun Batang", ":wght@400;700") },
  gowunDodum: { pkg: "@fontsource/gowun-dodum", css: ["@fontsource/gowun-dodum/400.css"], web: g("Gowun Dodum") },
  hahmlet: { ...v("@fontsource-variable/hahmlet"), web: g("Hahmlet", ":wght@400..700") },
  jua: { pkg: "@fontsource/jua", css: ["@fontsource/jua/400.css"], web: g("Jua") },
  doHyeon: { pkg: "@fontsource/do-hyeon", css: ["@fontsource/do-hyeon/400.css"], web: g("Do Hyeon") },
  atkinson: { ...v("@fontsource-variable/atkinson-hyperlegible-next"), web: g("Atkinson Hyperlegible Next", ":wght@400..700") },
  archivo: { ...v("@fontsource-variable/archivo"), web: g("Archivo", ":wght@400..700") },
  jetbrains: { ...v("@fontsource-variable/jetbrains-mono"), web: g("JetBrains Mono", ":wght@400..700") },
  sourceSerif: { ...v("@fontsource-variable/source-serif-4"), web: g("Source Serif 4", ":wght@400..700") },
  hanken: { ...v("@fontsource-variable/hanken-grotesk"), web: g("Hanken Grotesk", ":wght@400..700") },
  bricolage: { ...v("@fontsource-variable/bricolage-grotesque"), web: g("Bricolage Grotesque", ":wght@400..700") },
  publicSans: { ...v("@fontsource-variable/public-sans"), web: g("Public Sans", ":wght@400..700") },
  schibsted: { ...v("@fontsource-variable/schibsted-grotesk"), web: g("Schibsted Grotesk", ":wght@400..700") },
};

/** 짝 → 글꼴, 제목 굵기·자간, 어울리는 인상. weight 는 그 글꼴에 실제로 있는 굵기만 쓴다 */
export const PAIR_INFO = {
  pretendard: { faces: ["pretendard"], weight: 700, tracking: "-0.02em", mood: "담백하고 중립. 글이 많은 화면", ko: true },
  "pretendard-plex-mono": { faces: ["pretendard", "plexMono"], weight: 700, tracking: "-0.02em", mood: "담백한 본문에 기계 느낌의 숫자·코드", ko: true },
  "plex-kr": { faces: ["plexKr", "plexMono"], weight: 600, tracking: "-0.01em", mood: "각이 있고 기술적. 도구·기록", ko: true },
  "noto-serif-reading": { faces: ["pretendard", "notoSerifKr"], weight: 700, tracking: "-0.02em", mood: "읽는 글만 명조. 문서·읽을거리", ko: true },
  "gothic-a1": { faces: ["gothicA1", "plexMono"], weight: 700, tracking: "-0.025em", mood: "또렷하고 사무적. 접수·행정", ko: true },
  "gowun-batang": { faces: ["pretendard", "gowunBatang"], weight: 700, tracking: "-0.02em", mood: "조용하고 손이 간 느낌. 공예·숙소·책", ko: true },
  hahmlet: { faces: ["pretendard", "hahmlet"], weight: 600, tracking: "-0.03em", mood: "단단하고 개성 있는 부리. 음식·브랜드", ko: true },
  jua: { faces: ["pretendard", "jua"], weight: 400, tracking: "0", mood: "둥글고 살가움. 아이·동네·놀이", ko: true },
  "do-hyeon": { faces: ["pretendard", "doHyeon"], weight: 400, tracking: "0", mood: "간판 글씨. 시장·포스터·행사", ko: true },
  "gowun-dodum": { faces: ["gowunDodum"], weight: 400, tracking: "-0.01em", mood: "얇고 조용한 손글씨 뼈대. 일기·생활", ko: true },
  atkinson: { faces: ["atkinson", "pretendard"], weight: 700, tracking: "-0.01em", mood: "글자 구별이 가장 쉬움. 의료·공공·어르신", ko: false },
  "archivo-jetbrains": { faces: ["archivo", "jetbrains", "pretendard"], weight: 650, tracking: "-0.02em", mood: "단단한 그로테스크와 코드. 개발 도구", ko: false },
  "source-serif-hanken": { faces: ["sourceSerif", "hanken", "notoSerifKr", "pretendard"], weight: 600, tracking: "-0.015em", mood: "편집된 지면. 연구·매체", ko: false },
  "bricolage-public": { faces: ["bricolage", "publicSans", "pretendard"], weight: 700, tracking: "-0.02em", mood: "비뚤고 활기 있는 제목. 지역·문화", ko: false },
  schibsted: { faces: ["schibsted", "pretendard"], weight: 700, tracking: "-0.02em", mood: "신문사의 단정한 산세리프. 뉴스·정리", ko: false },
};

for (const k of Object.keys(TYPE_PAIRS)) if (!PAIR_INFO[k]) throw new Error(`글꼴 정보가 없는 짝: ${k}`);

export function fontLoad(pair) {
  const faces = PAIR_INFO[pair].faces.map((f) => FACES[f]);
  return { packages: faces.map((f) => f.pkg), css: faces.flatMap((f) => f.css), web: faces.map((f) => f.web) };
}
