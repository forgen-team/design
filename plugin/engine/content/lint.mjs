// 문구 검사: 문자열 목록을 말투 기준으로 검사한다. 화면 디텍터(tools/quality)와 테스트가 같은 함수를 쓴다.
import { SLOP } from "./slop.mjs";
import { VOICE_DEFS } from "./voices.mjs";
import { sentences, registerOf } from "./register.mjs";

/**
 * @param {Array<string | {text: string, kind?: "button"|"text", where?: string}>} items
 * @param {{voice: string, locale?: "ko"|"en"}} opts
 */
export function lintCopy(items, { voice, locale = "ko" }) {
  const def = VOICE_DEFS[voice];
  if (!def) throw new Error(`모르는 말투 ${voice}`);
  const out = [];
  for (const raw of items) {
    const item = typeof raw === "string" ? { text: raw, kind: "text" } : raw;
    const text = String(item.text ?? "").trim();
    if (!text) continue;
    for (const s of SLOP) {
      if (s.buttonOnly && item.kind !== "button") continue;
      if (s.re.test(text)) out.push({ rule: "slop", id: s.id, text, where: item.where, why: s.why, instead: s.instead });
    }
    if (locale !== "ko" || item.kind === "button") continue;
    for (const sentence of sentences(text)) {
      const reg = registerOf(sentence);
      // 명사형("요약 없음", "저장됨")은 상태 라벨이라 어느 말투에서나 허용. 문장 어미(해요·합쇼·해라)만 본다
      if (!reg || reg === "noun") continue;
      if (reg === "plain") out.push({ rule: "register", id: "plain-in-ui", text: sentence, where: item.where, why: "해라체는 화면 문구에 쓰지 않는다", instead: def.register });
      else if (reg !== def.register) out.push({ rule: "register", id: "mixed-register", text: sentence, where: item.where, why: `말투 ${voice} 는 ${def.register}`, instead: def.register });
    }
  }
  return out;
}
