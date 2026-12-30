// 한국어 포맷터. 화면 코드는 날짜·시각·숫자·금액·단위를 직접 붙이지 않고 이 함수만 쓴다(lint: no-hand-format).
// 시간대 기본 Asia/Seoul. now 를 넘기면 상대 시간이 고정된다(테스트·캡처).
const TZ = "Asia/Seoul";
const tag = (locale) => (locale === "en" ? "en-US" : "ko-KR");
const toDate = (v) => (v instanceof Date ? v : new Date(v));

/** "12월 26일" / 다른 해면 "2025년 12월 26일" */
export function formatDate(value, { locale = "ko", now = new Date(), weekday = false, timeZone = TZ } = {}) {
  const d = toDate(value);
  const year = (x) => new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone }).format(x);
  const opts = { month: "long", day: "numeric", timeZone };
  if (year(d) !== year(toDate(now))) opts.year = "numeric";
  if (weekday) opts.weekday = "short";
  return new Intl.DateTimeFormat(tag(locale), opts).format(d);
}

/** "오후 7:05" */
export function formatTime(value, { locale = "ko", timeZone = TZ } = {}) {
  return new Intl.DateTimeFormat(tag(locale), { hour: "numeric", minute: "2-digit", timeZone }).format(toDate(value));
}

/** "12월 26일 오후 7:05" */
export function formatDateTime(value, opts = {}) {
  return `${formatDate(value, opts)} ${formatTime(value, opts)}`;
}

/** "방금" · "5분 전" · "3시간 전" · "어제" · "6일 전" · 30일 넘으면 날짜 */
export function formatRelative(value, { locale = "ko", now = new Date(), timeZone = TZ } = {}) {
  const diffSec = Math.round((toDate(value).getTime() - toDate(now).getTime()) / 1000);
  if (Math.abs(diffSec) < 60) return locale === "en" ? "just now" : "방금";
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const min = Math.round(diffSec / 60);
  if (Math.abs(min) < 60) return rtf.format(min, "minute");
  const hour = Math.round(min / 60);
  if (Math.abs(hour) < 24) return rtf.format(hour, "hour");
  const day = Math.round(hour / 24);
  if (Math.abs(day) < 30) return rtf.format(day, "day");
  return formatDate(value, { locale, now, timeZone });
}

/** "1,284" */
export function formatNumber(n, { locale = "ko" } = {}) {
  return new Intl.NumberFormat(tag(locale)).format(n);
}

/** 한국어 큰 수: 12,340 → "1.2만", 123,456,789 → "1.2억". 정확한 값이 필요하면 formatNumber */
export function formatCompact(n, { locale = "ko" } = {}) {
  return new Intl.NumberFormat(tag(locale), { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** 금액: ko "12,000원", en "$12.00". currency 를 주면 그 통화 */
export function formatMoney(amount, { locale = "ko", currency } = {}) {
  if (locale === "ko" && (!currency || currency === "KRW")) return `${formatNumber(Math.round(amount))}원`;
  return new Intl.NumberFormat(tag(locale), { style: "currency", currency: currency ?? "USD" }).format(amount);
}

/** 단위: ko "12분"·"3개"·"8명", en "12 min"·"3 items"·"8 people" */
const UNITS = {
  minute: { ko: "분", en: ["min", "min"] },
  hour: { ko: "시간", en: ["hr", "hr"] },
  day: { ko: "일", en: ["day", "days"] },
  item: { ko: "개", en: ["item", "items"] },
  person: { ko: "명", en: ["person", "people"] },
  times: { ko: "번", en: ["time", "times"] },
};
export function formatUnit(n, unit, { locale = "ko" } = {}) {
  const u = UNITS[unit];
  if (!u) throw new Error(`모르는 단위 ${unit}`);
  if (locale === "ko") return `${formatNumber(n)}${u.ko}`;
  return `${formatNumber(n, { locale })} ${n === 1 ? u.en[0] : u.en[1]}`;
}

/** 걸린 시간: 75 → "1시간 15분", en "1 hr 15 min" */
export function formatDuration(minutes, { locale = "ko" } = {}) {
  const h = Math.floor(minutes / 60), m = Math.round(minutes % 60);
  const parts = [];
  if (h) parts.push(formatUnit(h, "hour", { locale }));
  if (m || !h) parts.push(formatUnit(m, "minute", { locale }));
  return parts.join(" ");
}

/** 파일 크기: 1536 → "1.5KB" */
export function formatBytes(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${i === 0 ? v : Math.round(v * 10) / 10}${units[i]}`;
}
