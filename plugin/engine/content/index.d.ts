export type VoiceId = "plain-friendly" | "clear-formal" | "terse-pro" | "warm-support";
export type Register = "hamnida" | "haeyo" | "noun";
export type Locale = "ko" | "en";
export type Situation = "empty" | "filterEmpty" | "saved" | "exported" | "invited" | "loadFailed" | "confirmDelete" | "forbidden" | "paymentFailed";
export interface Rule { id: string; principle: string; question: string; bans: string[]; before: string; after: string; auto: string | null }
export interface Slop { id: string; re: RegExp; why: string; instead: string; buttonOnly?: boolean }
export interface VoiceDef { label: string; register: Register; tone: Record<"funny" | "casual" | "irreverent" | "enthusiastic", -1 | 0 | 1>; toneWords: string[]; antiToneWords: string[] }
export interface Framed { title: string; desc?: string; action?: string }
export interface CopyViolation { rule: "slop" | "register"; id: string; text: string; where?: string; why: string; instead: string }
export declare const RULES: Rule[];
export declare const SLOP: Slop[];
export declare const VOICE_DEFS: Record<VoiceId, VoiceDef>;
export declare const TONE_AXES: string[];
export declare const REGISTERS: Register[];
export declare const FRAMES: Record<Situation, { danger: boolean }>;
export declare function toneDistance(a: VoiceId, b: VoiceId): number;
export declare function voicePairs(): Array<{ a: VoiceId; b: VoiceId; distance: number; registerDiffers: boolean; ok: boolean }>;
export declare function frame(situation: Situation, voice: VoiceId, locale: Locale, vars?: Record<string, string>): Framed;
export declare function registerOf(sentence: string): Register | "plain" | null;
export declare function sentences(text: string): string[];
export declare function stem(text: string): string;
export declare function lintCopy(items: Array<string | { text: string; kind?: "button" | "text"; where?: string }>, opts: { voice: VoiceId; locale?: Locale }): CopyViolation[];
export declare function josa(word: string, pair: "이/가" | "을/를" | "은/는" | "과/와" | "으로/로" | "이에요/예요" | "이라/라" | "만" | "도"): string;
type DateIn = Date | string | number;
interface FmtOpts { locale?: Locale; now?: DateIn; timeZone?: string }
export declare function formatDate(value: DateIn, opts?: FmtOpts & { weekday?: boolean }): string;
export declare function formatTime(value: DateIn, opts?: FmtOpts): string;
export declare function formatDateTime(value: DateIn, opts?: FmtOpts): string;
export declare function formatRelative(value: DateIn, opts?: FmtOpts): string;
export declare function formatNumber(n: number, opts?: { locale?: Locale }): string;
export declare function formatCompact(n: number, opts?: { locale?: Locale }): string;
export declare function formatMoney(amount: number, opts?: { locale?: Locale; currency?: string }): string;
export declare function formatUnit(n: number, unit: "minute" | "hour" | "day" | "item" | "person" | "times", opts?: { locale?: Locale }): string;
export declare function formatDuration(minutes: number, opts?: { locale?: Locale }): string;
export declare function formatBytes(bytes: number): string;
