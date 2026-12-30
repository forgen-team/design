// 조사 고르기: 앞말의 받침에 따라 이/가, 을/를, 은/는, 과/와, 으로/로. 숫자·영문은 읽는 소리로 받침을 정한다.
const DIGIT_BATCHIM = { 0: true, 1: true, 2: false, 3: true, 4: false, 5: false, 6: true, 7: true, 8: true, 9: false };
const DIGIT_RIEUL = { 1: true, 7: true, 8: true };
// 영문은 읽는 소리 근사: 자음으로 끝나면 받침(Slack→슬랙, Git→깃), -le 은 ㄹ(Google→구글), 모음·r·s·y 끝은 받침 없음
const LATIN_BATCHIM = /([bdgkmnptlBDGKMNPTL]|ck|ng|le)$/;

/** 마지막 글자 받침: 없음 false, 있음 true, ㄹ 받침 "rieul" */
function batchim(word) {
  const w = String(word).replace(/[\s)\]"'’”]+$/u, "");
  const ch = w.at(-1) ?? "";
  const code = ch.charCodeAt(0) - 0xac00;
  if (code >= 0 && code <= 11171) {
    const jong = code % 28;
    return jong === 0 ? false : jong === 8 ? "rieul" : true;
  }
  if (/\d/.test(ch)) return DIGIT_RIEUL[ch] ? "rieul" : DIGIT_BATCHIM[ch];
  if (/[A-Za-z]/.test(ch)) return LATIN_BATCHIM.test(w) ? (/(l|le)$/i.test(w) ? "rieul" : true) : false;
  return false;
}

const PAIRS = { "이/가": ["이", "가"], "을/를": ["을", "를"], "은/는": ["은", "는"], "과/와": ["과", "와"], "이에요/예요": ["이에요", "예요"], "이라/라": ["이라", "라"] };

/** josa("파일", "을/를") → "파일을" */
export function josa(word, pair) {
  if (pair === "만" || pair === "도") return `${word}${pair}`;
  const b = batchim(word);
  if (pair === "으로/로") return `${word}${b && b !== "rieul" ? "으로" : "로"}`;
  const p = PAIRS[pair];
  if (!p) throw new Error(`모르는 조사 ${pair}`);
  return `${word}${b ? p[0] : p[1]}`;
}
