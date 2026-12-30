// identity.json 스키마와 투영.
// 범위 밖 값은 가장 가까운 허용값으로 투영하고 notices 로 알린다. 스키마에 없는 키는 거부한다.
import { hexToOklch } from "./color.mjs";

export const GENERATOR_VERSION = "1.0.0";

export const ENUMS = {
  "accent.chroma": ["muted", "balanced", "vivid"],
  contrast: ["soft", "standard", "high"],
  density: ["compact", "default", "comfortable"],
  "type.hierarchy": ["weight", "size", "display", "statement"],
  shape: ["square", "subtle", "rounded", "soft", "pill"],
  surface: ["line", "mixed", "fill", "rule"],
  depth: ["flat", "subtle", "raised"],
  motion: ["minimal", "standard"],
  "accent.scope": ["minimal", "standard"],
  "neutral.tint": ["none", "faint", "tinted", "paper"],
};

/** 글꼴 짝 — 오픈 라이선스만. family 는 CSS font-family 머리. heading 이 없으면 본문 글꼴로 제목까지 쓴다. face 는 "같은 인상인가"를 재는 묶음 이름 */
export const TYPE_PAIRS = {
  pretendard: { sans: '"Pretendard Variable", Pretendard', mono: "ui-monospace, SFMono-Regular, Menlo, Consolas", license: "OFL-1.1" },
  "pretendard-plex-mono": { sans: '"Pretendard Variable", Pretendard', mono: '"IBM Plex Mono", ui-monospace, Menlo', license: "OFL-1.1" },
  "plex-kr": { sans: '"IBM Plex Sans KR", "Pretendard Variable", Pretendard', mono: '"IBM Plex Mono", ui-monospace, Menlo', license: "OFL-1.1" },
  "noto-serif-reading": { sans: '"Pretendard Variable", Pretendard', mono: "ui-monospace, Menlo, Consolas", reading: '"Noto Serif KR", serif', license: "OFL-1.1" },
  "gothic-a1": { sans: '"Gothic A1"', mono: '"IBM Plex Mono", ui-monospace, Menlo', face: "gothic-a1", license: "OFL-1.1" },
  "gowun-batang": { sans: '"Pretendard Variable", Pretendard', heading: '"Gowun Batang"', mono: "ui-monospace, Menlo, Consolas", face: "gowun-batang", license: "OFL-1.1" },
  hahmlet: { sans: '"Pretendard Variable", Pretendard', heading: '"Hahmlet Variable", Hahmlet', mono: "ui-monospace, Menlo, Consolas", face: "hahmlet", license: "OFL-1.1" },
  jua: { sans: '"Pretendard Variable", Pretendard', heading: "Jua", mono: "ui-monospace, Menlo, Consolas", face: "jua", license: "OFL-1.1" },
  "do-hyeon": { sans: '"Pretendard Variable", Pretendard', heading: '"Do Hyeon"', mono: "ui-monospace, Menlo, Consolas", face: "do-hyeon", license: "OFL-1.1" },
  "gowun-dodum": { sans: '"Gowun Dodum"', mono: "ui-monospace, Menlo, Consolas", face: "gowun-dodum", license: "OFL-1.1" },
  atkinson: { sans: '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", "Pretendard Variable", Pretendard', mono: "ui-monospace, Menlo, Consolas", face: "atkinson", license: "OFL-1.1" },
  "archivo-jetbrains": { sans: '"Archivo Variable", Archivo, "Pretendard Variable", Pretendard', mono: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Menlo', face: "archivo", license: "OFL-1.1" },
  "source-serif-hanken": { sans: '"Hanken Grotesk Variable", "Hanken Grotesk", "Pretendard Variable", Pretendard', heading: '"Source Serif 4 Variable", "Source Serif 4", "Noto Serif KR Variable", "Noto Serif KR"', mono: "ui-monospace, Menlo, Consolas", face: "source-serif", license: "OFL-1.1" },
  "bricolage-public": { sans: '"Public Sans Variable", "Public Sans", "Pretendard Variable", Pretendard', heading: '"Bricolage Grotesque Variable", "Bricolage Grotesque", "Pretendard Variable", Pretendard', mono: "ui-monospace, Menlo, Consolas", face: "bricolage", license: "OFL-1.1" },
  schibsted: { sans: '"Schibsted Grotesk Variable", "Schibsted Grotesk", "Pretendard Variable", Pretendard', mono: "ui-monospace, Menlo, Consolas", face: "schibsted", license: "OFL-1.1" },
};

/** 말투 프리셋 id. 정의는 engine/content/voices.mjs */
export const VOICES = ["plain-friendly", "clear-formal", "terse-pro", "warm-support"];
/** 옛 이름 → 지금 이름(읽을 때만 받아 준다) */
export const VOICE_ALIASES = { "calm-haeyo": "plain-friendly", "plain-hamnida": "clear-formal", "friendly-haeyo": "warm-support", terse: "terse-pro" };

const TOP_KEYS = new Set(["$schema", "presetBase", "generatorVersion", "label", "accent", "contrast", "density", "type", "voice", "shape", "surface", "depth", "motion", "neutral"]);
const SUB_KEYS = { accent: new Set(["hue", "chroma", "scope", "hex", "pin"]), type: new Set(["pair", "hierarchy"]), neutral: new Set(["tint", "hue", "pin"]) };

function normalizeVoice(v, notices) {
  if (v === undefined) return DEFAULTS.voice;
  if (VOICES.includes(v)) return v;
  if (VOICE_ALIASES[v]) {
    notices.push(`voice "${v}" → "${VOICE_ALIASES[v]}"(이름 바뀜)`);
    return VOICE_ALIASES[v];
  }
  notices.push(`voice "${v}" 없음 → ${DEFAULTS.voice}`);
  return DEFAULTS.voice;
}

export const DEFAULTS = {
  accent: { hue: 41, chroma: "balanced", scope: "minimal" },
  contrast: "standard",
  density: "default",
  type: { pair: "pretendard", hierarchy: "weight" },
  voice: "plain-friendly",
  shape: "square",
  surface: "line",
  depth: "flat",
  motion: "minimal",
  neutral: { tint: "faint", hue: "accent" },
};

function nearest(list, value, key, notices) {
  if (list.includes(value)) return value;
  const fallback = DEFAULTS_FLAT[key];
  notices.push(`${key}: "${value}" 는 허용값(${list.join("·")})이 아니라 "${fallback}" 로 바꿈`);
  return fallback;
}

const DEFAULTS_FLAT = {
  "accent.chroma": DEFAULTS.accent.chroma, contrast: DEFAULTS.contrast, density: DEFAULTS.density,
  "type.hierarchy": DEFAULTS.type.hierarchy, shape: DEFAULTS.shape, surface: DEFAULTS.surface, depth: DEFAULTS.depth,
  motion: DEFAULTS.motion, "accent.scope": DEFAULTS.accent.scope, "neutral.tint": DEFAULTS.neutral.tint,
};

function checkKeys(input) {
  for (const k of Object.keys(input)) {
    if (!TOP_KEYS.has(k)) throw new Error(`identity: 알 수 없는 키 "${k}"`);
    const sub = SUB_KEYS[k];
    if (!sub || typeof input[k] !== "object") continue;
    for (const s of Object.keys(input[k])) if (!sub.has(s)) throw new Error(`identity: 알 수 없는 키 "${k}.${s}"`);
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** 브랜드 색 고정(accent.pin): 라이트·다크 각각 정확한 색을 쓴다. 대비가 모자라면 생성기가 명도만 고치고 알린다 */
function normalizePin(pin) {
  if (pin === undefined) return null;
  if (typeof pin === "string") pin = { light: pin, dark: pin };
  if (typeof pin !== "object" || !HEX.test(pin.light ?? "") || !HEX.test(pin.dark ?? "")) throw new Error("identity: accent.pin 은 \"#RRGGBB\" 또는 { light: \"#RRGGBB\", dark: \"#RRGGBB\" }");
  return { light: pin.light.toUpperCase(), dark: pin.dark.toUpperCase() };
}

/** 바탕 고정(neutral.pin): 시안의 바탕·패널·글자·보조 글자·선 색을 그대로 쓴다. 나머지 무채색(hover·muted 등)은 이 색들에서 푼다 */
export const NEUTRAL_PIN_KEYS = ["bg", "subtle", "text", "textSecondary", "border"];
function normalizeNeutralPin(pin) {
  if (pin === undefined) return undefined;
  const bad = () => { throw new Error(`identity: neutral.pin 은 { light: {${NEUTRAL_PIN_KEYS.join(", ")}}, dark: {…} } — 값은 "#RRGGBB"`); };
  if (typeof pin !== "object" || pin === null) bad();
  const out = {};
  for (const mode of ["light", "dark"]) {
    const m = pin[mode];
    if (typeof m !== "object" || m === null) bad();
    for (const k of Object.keys(m)) if (!NEUTRAL_PIN_KEYS.includes(k)) bad();
    if (!HEX.test(m.bg ?? "") || !HEX.test(m.text ?? "")) bad();
    out[mode] = Object.fromEntries(Object.entries(m).map(([k, v]) => { if (!HEX.test(v)) bad(); return [k, v.toUpperCase()]; }));
  }
  return out;
}

function projectHue(accent, notices) {
  if (accent.pin?.light) return Math.round(hexToOklch(accent.pin.light).h);
  if (accent.hex) {
    const { h } = hexToOklch(accent.hex);
    notices.push(`accent.hex ${accent.hex} 에서 색상각 ${Math.round(h)}° 만 씀(채도는 단계값)`);
    return Math.round(h);
  }
  const hue = Number(accent.hue ?? DEFAULTS.accent.hue);
  if (!Number.isFinite(hue)) throw new Error("identity: accent.hue 가 숫자가 아님");
  const wrapped = ((Math.round(hue) % 360) + 360) % 360;
  if (wrapped !== hue) notices.push(`accent.hue ${hue} → ${wrapped}`);
  return wrapped;
}

/** 조합 제약. 막지 않고 고친 뒤 알린다 */
export const CONSTRAINTS = [
  { id: "compact-shape", when: (i) => i.density === "compact" && ["rounded", "soft", "pill"].includes(i.shape), fix: (i) => ({ ...i, shape: "subtle" }), why: "compact 에서 큰 모서리 금지" },
  { id: "high-fill", when: (i) => i.contrast === "high" && i.surface === "fill", fix: (i) => ({ ...i, surface: "mixed" }), why: "high 대비에서 면 구분만 쓰면 경계가 흐려짐" },
];

/** 입력 → 정규화된 정체성 + 알림. 같은 입력이면 같은 결과 */
export function normalize(input = {}) {
  checkKeys(input);
  const notices = [];
  const accent = input.accent ?? {};
  const type = input.type ?? {};
  const neutral = input.neutral === "auto" || input.neutral === undefined ? DEFAULTS.neutral : input.neutral;
  let id = {
    presetBase: input.presetBase ?? null,
    generatorVersion: GENERATOR_VERSION,
    label: input.label ?? null,
    accent: {
      hue: projectHue(accent, notices),
      chroma: nearest(ENUMS["accent.chroma"], accent.chroma ?? DEFAULTS.accent.chroma, "accent.chroma", notices),
      scope: nearest(ENUMS["accent.scope"], accent.scope ?? DEFAULTS.accent.scope, "accent.scope", notices),
      ...(accent.pin !== undefined ? { pin: normalizePin(accent.pin) } : {}),
    },
    contrast: nearest(ENUMS.contrast, input.contrast ?? DEFAULTS.contrast, "contrast", notices),
    density: nearest(ENUMS.density, input.density ?? DEFAULTS.density, "density", notices),
    type: {
      pair: TYPE_PAIRS[type.pair ?? DEFAULTS.type.pair] ? type.pair ?? DEFAULTS.type.pair : (notices.push(`type.pair "${type.pair}" 없음 → pretendard`), "pretendard"),
      hierarchy: nearest(ENUMS["type.hierarchy"], type.hierarchy ?? DEFAULTS.type.hierarchy, "type.hierarchy", notices),
    },
    voice: normalizeVoice(input.voice, notices),
    shape: nearest(ENUMS.shape, input.shape ?? DEFAULTS.shape, "shape", notices),
    surface: nearest(ENUMS.surface, input.surface ?? DEFAULTS.surface, "surface", notices),
    depth: nearest(ENUMS.depth, input.depth ?? DEFAULTS.depth, "depth", notices),
    motion: nearest(ENUMS.motion, input.motion ?? DEFAULTS.motion, "motion", notices),
    neutral: {
      tint: nearest(ENUMS["neutral.tint"], neutral.tint ?? DEFAULTS.neutral.tint, "neutral.tint", notices),
      hue: neutral.hue === undefined || neutral.hue === "accent" ? "accent" : ((Math.round(Number(neutral.hue)) % 360) + 360) % 360,
      ...(neutral.pin !== undefined ? { pin: normalizeNeutralPin(neutral.pin) } : {}),
    },
  };
  for (const c of CONSTRAINTS) {
    if (!c.when(id)) continue;
    id = c.fix(id);
    notices.push(`제약 ${c.id}: ${c.why}`);
  }
  return { identity: id, notices };
}

/** 저장용: 입력값만. 기본값과 같은 키도 남겨 생성기 기본값이 바뀌어도 결과가 그대로이게 한다 */
/** 강조 손잡이 덮어쓰기. 색상각·hex 를 새로 고르면 바탕의 고정 색(pin)은 버린다 — 남기면 고른 색이 무시된다 */
export function mergeAccent(base = {}, over = {}) {
  const merged = { ...base, ...over };
  if (("hue" in over || "hex" in over) && !("pin" in over)) delete merged.pin;
  return merged;
}

export function toStored(identity) {
  const { generatorVersion, presetBase, label, ...knobs } = identity;
  return { $schema: "https://raw.githubusercontent.com/forgen-team/design/main/plugin/engine/identity/identity.schema.json", presetBase, generatorVersion, label, ...knobs };
}
