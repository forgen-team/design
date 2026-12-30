export type Chroma = "muted" | "balanced" | "vivid";
export type VoiceId = "plain-friendly" | "clear-formal" | "terse-pro" | "warm-support";
export declare const VOICES: readonly VoiceId[];
export declare const VOICE_ALIASES: Record<string, VoiceId>;
export interface IdentityInput {
  $schema?: string;
  presetBase?: string | null;
  generatorVersion?: string;
  label?: string | null;
  accent?: { hue?: number; hex?: string; chroma?: Chroma; scope?: "minimal" | "standard"; /** 브랜드 색 고정(라이트·다크 각각) */ pin?: { light: string; dark: string } };
  contrast?: "soft" | "standard" | "high";
  density?: "compact" | "default" | "comfortable";
  type?: { pair?: string; hierarchy?: "weight" | "size" | "display" | "statement" };
  voice?: VoiceId;
  shape?: "square" | "subtle" | "rounded" | "soft" | "pill";
  surface?: "line" | "mixed" | "fill" | "rule";
  depth?: "flat" | "subtle" | "raised";
  motion?: "minimal" | "standard";
  neutral?: "auto" | { tint?: "none" | "faint" | "tinted" | "paper"; hue?: "accent" | number; pin?: NeutralPin };
}
/** 바탕 고정 — 테마별 바탕·패널·글자·보조 글자·선 색("#RRGGBB"). bg·text 는 필수 */
export interface NeutralPinMode { bg: string; text: string; subtle?: string; textSecondary?: string; border?: string }
export interface NeutralPin { light: NeutralPinMode; dark: NeutralPinMode }

export interface Identity extends Required<Omit<IdentityInput, "$schema" | "neutral">> {
  neutral: { tint: "none" | "faint" | "tinted" | "paper"; hue: "accent" | number; pin?: NeutralPin };
}
export interface Generated {
  identity: Identity;
  notices: string[];
  light: Record<string, string>;
  dark: Record<string, string>;
  static: Record<string, string>;
  seed: Record<string, string>;
  attrs: Record<string, string>;
}
export interface Warning { level: "hard" | "near" | "strong"; id: string; message: string }
export declare const GENERATOR_VERSION: string;
export declare const ENUMS: Record<string, readonly string[]>;
export declare const TYPE_PAIRS: Record<string, { sans: string; mono: string; heading?: string; reading?: string; face?: string; license: string }>;
export declare const THRESHOLD: number;
export declare const COLOR_THRESHOLD: number;
export declare function generate(input?: IdentityInput): Generated;
export declare function normalize(input?: IdentityInput): { identity: Identity; notices: string[] };
export declare function toStored(identity: Identity): IdentityInput;
/** 강조 손잡이 덮어쓰기. 색상각·hex 를 새로 고르면 고정 색(pin)은 버린다 */
export declare function mergeAccent(base?: IdentityInput["accent"], over?: IdentityInput["accent"]): NonNullable<IdentityInput["accent"]>;
export declare function toCss(generated: Generated, opts?: { header?: boolean }): string;
export declare function checkContrast(generated: Generated): Array<{ mode: string; fg: string; bg: string; ratio: number; min: number; pass: boolean }>;
export declare function clusterCheck(input: IdentityInput): { nearest: { name: string; total: number }; warnings: Warning[] };
export declare function distanceOf(a: IdentityInput, b: IdentityInput): { color: number; categorical: number; total: number };
export declare function coveringArray(): Array<Record<string, string | number>>;
export declare function toIdentity(row: Record<string, string | number>, i: number): IdentityInput;
