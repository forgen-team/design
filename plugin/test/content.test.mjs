import { test } from "node:test";
import assert from "node:assert/strict";
import { VOICE_DEFS, TONE_AXES, voicePairs, FRAMES, frame, lintCopy, registerOf, stem, josa, RULES, SLOP, formatDate, formatTime, formatRelative, formatNumber, formatCompact, formatMoney, formatUnit, formatDuration, formatBytes } from "../engine/content/index.mjs";
import { VOICES } from "../engine/identity/index.mjs";

const NOW = "2026-12-26T19:00:00+09:00";
const VARS = { thing: "가져온 글", thingEn: "articles", how: "구독할 주소를 넣으면 1시간마다 새 글을 가져와요", howFormal: "구독할 주소를 넣으면 1시간마다 새 글을 가져옵니다", howEn: "Add a feed URL to fetch new posts every hour.", action: "주소 넣기", actionEn: "Add feed", name: "주간 보고", role: "팀장", roleEn: "team leads", back: "오늘로", backEn: "Go to Today", cause: "카드 한도를 넘었어요", causeFormal: "카드 한도를 넘었습니다", causeNoun: "카드 한도 초과", causeEn: "Your card limit was exceeded", format: "CSV", who: "minji@example.com" };

test("말투 id 가 정체성 스키마(VOICES)와 같다", () => {
  assert.deepEqual(Object.keys(VOICE_DEFS).sort(), [...VOICES].sort());
});

test("말투: 톤은 −1~+1(극단 금지), 톤·안티 톤 단어 각 3개 이하, 모든 쌍이 L1≥3 또는 문체 상이", () => {
  for (const [id, v] of Object.entries(VOICE_DEFS)) {
    for (const k of TONE_AXES) assert.ok([-1, 0, 1].includes(v.tone[k]), `${id}.${k}`);
    assert.ok(v.toneWords.length <= 3 && v.antiToneWords.length <= 3, id);
  }
  const bad = voicePairs().filter((p) => !p.ok);
  assert.deepEqual(bad, []);
});

test("모든 틀이 말투마다 자기 문체로 규칙 통과(ko), 슬롭 0(ko·en)", () => {
  for (const situation of Object.keys(FRAMES)) {
    for (const voice of Object.keys(VOICE_DEFS)) {
      for (const locale of ["ko", "en"]) {
        const f = frame(situation, voice, locale, VARS);
        const items = [{ text: f.title }, ...(f.desc ? [{ text: f.desc }] : []), ...(f.action ? [{ text: f.action, kind: "button" }] : [])];
        assert.deepEqual(lintCopy(items, { voice, locale }), [], `${situation}/${voice}/${locale}`);
      }
    }
  }
});

test("말투: 위험 맥락 틀은 말투가 달라도 내용이 같다(같은 문체면 글자까지 같고, 다른 문체는 어미만 다름)", () => {
  for (const [situation, f] of Object.entries(FRAMES)) {
    if (!f.danger) continue;
    const by = Object.fromEntries(Object.keys(VOICE_DEFS).map((v) => [v, frame(situation, v, "ko", VARS)]));
    assert.deepEqual(by["warm-support"], by["plain-friendly"], `${situation}: 같은 해요체인데 다름`);
    assert.equal(stem(by["clear-formal"].desc ?? ""), stem(by["plain-friendly"].desc ?? ""), `${situation}: 합쇼체 내용 다름`);
    for (const locale of ["en"]) {
      const texts = Object.keys(VOICE_DEFS).map((v) => JSON.stringify(frame(situation, v, locale, VARS)));
      assert.equal(new Set(texts).size, 1, `${situation}/${locale}`);
    }
  }
});

test("위험 아닌 틀은 말투마다 실제로 다르다(따뜻한 말투가 기본과 같은 문장만 내면 프리셋 의미 없음)", () => {
  const a = frame("empty", "plain-friendly", "ko", VARS), b = frame("empty", "warm-support", "ko", VARS);
  assert.notDeepEqual(a, b);
});

test("문체 판별", () => {
  assert.equal(registerOf("저장했어요."), "haeyo");
  assert.equal(registerOf("저장했습니다"), "hamnida");
  assert.equal(registerOf("삭제하시겠습니까?"), "hamnida");
  assert.equal(registerOf("저장됨"), "noun");
  assert.equal(registerOf("다시 시도 필요."), "noun");
  assert.equal(registerOf("인증서 회전 주기가 생긴다."), "plain");
  assert.equal(registerOf("팀원"), null);
});

test("문구 검사가 슬롭·문체 섞임·해라체·단독 확인 버튼을 잡는다", () => {
  const v = lintCopy([
    "앗, 문제가 발생했습니다!",
    "저장했습니다.",
    "목록을 불러온다.",
    { text: "확인", kind: "button" },
    { text: "확인", kind: "text" },
    "강력한 AI 로 손쉽게 요약하세요 ✨",
    "HTTP 503",
    "요약 없음",
  ], { voice: "plain-friendly" });
  const ids = v.map((x) => x.id);
  for (const id of ["oops", "something-wrong", "exclaim", "mixed-register", "plain-in-ui", "bare-confirm", "hype", "emoji", "internal-term"]) assert.ok(ids.includes(id), id);
  assert.equal(v.filter((x) => x.text === "요약 없음").length, 0, "명사형 상태 라벨은 허용");
  assert.equal(v.filter((x) => x.id === "bare-confirm").length, 1, "버튼일 때만");
});

test("규칙 세트 구조: id·원칙·질문·Before→After, bans 는 슬롭 사전 id 이거나 설명", () => {
  const slopIds = new Set(SLOP.map((s) => s.id));
  assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length);
  for (const r of RULES) {
    assert.ok(r.principle && r.question && r.before && r.after, r.id);
    for (const b of r.bans) assert.ok(slopIds.has(b) || b.includes(" "), `${r.id}: ${b}`);
  }
});

test("조사", () => {
  assert.equal(josa("파일", "을/를"), "파일을");
  assert.equal(josa("글", "이/가"), "글이");
  assert.equal(josa("가져온 글", "이/가"), "가져온 글이");
  assert.equal(josa("보고서", "이/가"), "보고서가");
  assert.equal(josa("'주간 보고'", "을/를"), "'주간 보고'를");
  assert.equal(josa("서울", "으로/로"), "서울로");
  assert.equal(josa("집", "으로/로"), "집으로");
  assert.equal(josa("3", "이/가"), "3이");
  assert.equal(josa("2", "을/를"), "2를");
  assert.equal(josa("Slack", "을/를"), "Slack을");
});

test("포맷터: 날짜·시각·상대 시간(시간대 Asia/Seoul 고정)", () => {
  assert.equal(formatDate("2026-11-25T10:00:00+09:00", { now: NOW }), "11월 25일");
  assert.equal(formatDate("2025-03-11T00:00:00Z", { now: NOW }), "2025년 3월 11일");
  assert.equal(formatDate("2026-12-26T00:30:00+09:00", { now: NOW, weekday: true }), "12월 26일 (토)");
  assert.equal(formatDate("2026-12-25T16:00:00Z", { now: NOW }), "12월 26일", "UTC 날짜가 아니라 서울 날짜");
  assert.equal(formatTime("2026-12-26T19:05:00+09:00"), "오후 7:05");
  assert.equal(formatRelative("2026-12-26T18:59:30+09:00", { now: NOW }), "방금");
  assert.equal(formatRelative("2026-12-26T14:00:00+09:00", { now: NOW }), "5시간 전");
  assert.equal(formatRelative("2026-12-25T19:00:00+09:00", { now: NOW }), "어제");
  assert.equal(formatRelative("2026-12-20T19:00:00+09:00", { now: NOW }), "6일 전");
  assert.equal(formatRelative("2026-10-02T19:00:00+09:00", { now: NOW }), "10월 2일");
  assert.equal(formatRelative("2026-12-26T14:00:00+09:00", { now: NOW, locale: "en" }), "5 hours ago");
});

test("포맷터: 숫자·금액·단위·시간·크기", () => {
  assert.equal(formatNumber(1284), "1,284");
  assert.equal(formatCompact(12340), "1.2만");
  assert.equal(formatCompact(123456789), "1.2억");
  assert.equal(formatMoney(12000), "12,000원");
  assert.equal(formatMoney(12, { locale: "en" }), "$12.00");
  assert.equal(formatUnit(12, "minute"), "12분");
  assert.equal(formatUnit(1, "item", { locale: "en" }), "1 item");
  assert.equal(formatUnit(8, "person", { locale: "en" }), "8 people");
  assert.equal(formatDuration(75), "1시간 15분");
  assert.equal(formatDuration(0), "0분");
  assert.equal(formatBytes(1536), "1.5KB");
});

