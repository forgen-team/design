// 한국어 문체(종결어미) 판별. 문장 끝만 본다 — 명사로 끝나는 라벨·버튼은 문장이 아니므로 검사하지 않는다.
/** 문체: hamnida 합쇼체, haeyo 해요체, noun 명사형(~함·~음·~기·명사 종결), plain 해라체(UI 에서 금지) */
export const REGISTERS = ["hamnida", "haeyo", "noun"];

const ENDINGS = [
  ["noun", /(필요|중요)$/], // "요" 로 끝나지만 명사
  ["hamnida", /(습니다|ㅂ니다|[가-힣]니다|십시오|습니까|[가-힣]니까)$/],
  ["haeyo", /(요)$/],
  ["plain", /([었았였했겠]다|[는은]다|[가-힣]ㄴ다|한다|된다|이다|없다|있다|않다|[가-힣]라)$/],
  ["noun", /([함음됨짐김]|[가-힣]기|없음|있음|필요|완료|중)$/],
];

function endsWithNieunDa(s) {
  if (!s.endsWith("다") || s.length < 2) return false;
  const code = s.charCodeAt(s.length - 2) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 === 4;
}

/** 문장으로 나눈다(마침표·물음표·느낌표·줄바꿈) */
export function sentences(text) {
  return String(text).split(/(?<=[.?!])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

/** 한 문장의 문체. 판별 못 하면 null(명사구 라벨 등) */
export function registerOf(sentence) {
  const s = sentence.replace(/[.?!…"'”’)\]\s]+$/u, "");
  if (!/[가-힣]$/.test(s)) return null;
  for (const [reg, re] of ENDINGS) if (re.test(s)) return reg;
  if (endsWithNieunDa(s)) return "plain"; // 온다·간다·쓴다(ㄴ 받침 + 다)
  return null;
}

/** 문장 끝 어미를 떼어 내용만 남긴다 — 위험 맥락 문구가 문체만 다른지 비교할 때 */
export function stem(text) {
  return sentences(text)
    .map((s) => s.replace(/[.?!]+$/, "")
      .replace(/(지 못했습니다|지 못했어요|지 못함)$/, "지 못함")
      .replace(/(할 수 없습니다|할 수 없어요|할 수 없음)$/, "할 수 없음")
      .replace(/(주십시오|주세요|필요)$/, "주세요")
      .replace(/(했습니다|했어요|함)$/, "함")
      .replace(/(됩니다|돼요|됨)$/, "됨")
      .replace(/(없습니다|없어요|없음)$/, "없음")
      .replace(/(있습니다|있어요|있음)$/, "있음")
      .replace(/(입니다|이에요|예요)$/, "")
      .replace(/(습니다|어요|아요|여요)$/, ""))
    .join(" ");
}
