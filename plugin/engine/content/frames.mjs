// 상황별 문장 틀 — 말투마다 한 벌. danger: true 인 상황(오류·삭제·권한·결제·법적 고지)은
// 말투와 무관하게 같은 내용·같은 진지한 어조이고, 문체(종결어미)만 말투를 따른다(한 화면에 문체가 섞이지 않게).
import { josa } from "./josa.mjs";

const T = (o) => o; // 틀 표 가독성용

/** 상황 → { danger, ko: {voice: (v) => {title, desc?, action?}}, en: 같은 모양 } */
export const FRAMES = {
  empty: {
    danger: false,
    ko: {
      "plain-friendly": (v) => T({ title: `아직 ${josa(v.thing, "이/가")} 없어요`, desc: v.how ? `${v.how}.` : undefined, action: v.action }),
      "clear-formal": (v) => T({ title: `아직 ${josa(v.thing, "이/가")} 없습니다`, desc: v.howFormal ? `${v.howFormal}.` : undefined, action: v.action }),
      "terse-pro": (v) => T({ title: `${v.thing} 없음`, action: v.action }),
      "warm-support": (v) => T({ title: `아직 ${josa(v.thing, "이/가")} 없어요`, desc: v.how ? `${v.how}. 한 번만 해 두면 다음부터는 알아서 해요.` : undefined, action: v.action }),
    },
    en: {
      "plain-friendly": (v) => T({ title: `No ${v.thingEn} yet`, desc: v.howEn, action: v.actionEn }),
      "clear-formal": (v) => T({ title: `There are no ${v.thingEn} yet`, desc: v.howEn, action: v.actionEn }),
      "terse-pro": (v) => T({ title: `No ${v.thingEn}`, action: v.actionEn }),
      "warm-support": (v) => T({ title: `No ${v.thingEn} yet`, desc: v.howEn ? `${v.howEn} After that, it runs on its own.` : undefined, action: v.actionEn }),
    },
  },
  filterEmpty: {
    danger: false,
    ko: {
      "plain-friendly": (v) => T({ title: `조건에 맞는 ${josa(v.thing, "이/가")} 없어요`, action: "필터 지우기" }),
      "clear-formal": (v) => T({ title: `조건에 맞는 ${josa(v.thing, "이/가")} 없습니다`, action: "필터 지우기" }),
      "terse-pro": (v) => T({ title: `조건에 맞는 ${v.thing} 없음`, action: "필터 지우기" }),
      "warm-support": (v) => T({ title: `조건에 맞는 ${josa(v.thing, "이/가")} 없어요`, desc: "조건을 하나씩 빼 보세요.", action: "필터 지우기" }),
    },
    en: {
      "plain-friendly": (v) => T({ title: `No ${v.thingEn} match these filters`, action: "Clear filters" }),
      "clear-formal": (v) => T({ title: `No ${v.thingEn} match the selected filters`, action: "Clear filters" }),
      "terse-pro": (v) => T({ title: `No matching ${v.thingEn}`, action: "Clear filters" }),
      "warm-support": (v) => T({ title: `No ${v.thingEn} match these filters`, desc: "Try removing one filter at a time.", action: "Clear filters" }),
    },
  },
  saved: {
    danger: false,
    ko: {
      "plain-friendly": (v) => T({ title: `${josa(v.thing, "을/를")} 저장했어요` }),
      "clear-formal": (v) => T({ title: `${josa(v.thing, "을/를")} 저장했습니다` }),
      "terse-pro": (v) => T({ title: `${v.thing} 저장됨` }),
      "warm-support": (v) => T({ title: `${josa(v.thing, "을/를")} 저장했어요` }),
    },
    en: {
      "plain-friendly": (v) => T({ title: `Saved ${v.thingEn}` }),
      "clear-formal": (v) => T({ title: `${v.thingEn} saved` }),
      "terse-pro": (v) => T({ title: `${v.thingEn} saved` }),
      "warm-support": (v) => T({ title: `Saved ${v.thingEn}` }),
    },
  },
  /** 내보내기 끝남(토스트). v.format = "CSV" 등 파일 형식 */
  exported: {
    danger: false,
    ko: {
      "plain-friendly": (v) => T({ title: `${josa(v.thing, "을/를")} ${v.format} 파일로 내보냈어요` }),
      "clear-formal": (v) => T({ title: `${josa(v.thing, "을/를")} ${v.format} 파일로 내보냈습니다` }),
      "terse-pro": (v) => T({ title: `${v.thing} ${v.format} 내보냄` }),
      "warm-support": (v) => T({ title: `${josa(v.thing, "을/를")} ${v.format} 파일로 내보냈어요`, desc: "받은 파일은 표 프로그램에서 바로 열 수 있어요." }),
    },
    en: {
      "plain-friendly": (v) => T({ title: `Exported ${v.thingEn} as ${v.format}` }),
      "clear-formal": (v) => T({ title: `${v.thingEn} exported as ${v.format}` }),
      "terse-pro": (v) => T({ title: `${v.thingEn} exported (${v.format})` }),
      "warm-support": (v) => T({ title: `Exported ${v.thingEn} as ${v.format}`, desc: "You can open the file in any spreadsheet app." }),
    },
  },
  /** 초대 보냄(토스트). v.who = 받는 사람(메일 주소·이름), v.role = 들어올 역할 */
  invited: {
    danger: false,
    ko: {
      "plain-friendly": (v) => T({ title: `${v.who}에게 초대를 보냈어요`, desc: v.role ? `수락하면 ${josa(v.role, "으로/로")} 들어와요.` : undefined }),
      "clear-formal": (v) => T({ title: `${v.who}에게 초대를 보냈습니다`, desc: v.role ? `수락하면 ${josa(v.role, "으로/로")} 참여합니다.` : undefined }),
      "terse-pro": (v) => T({ title: `${v.who} 초대 보냄`, desc: v.role ? `역할: ${v.role}` : undefined }),
      "warm-support": (v) => T({ title: `${v.who}에게 초대를 보냈어요`, desc: v.role ? `수락하면 ${josa(v.role, "으로/로")} 함께해요. 메일이 안 보이면 스팸함도 봐 달라고 전해 주세요.` : undefined }),
    },
    en: {
      "plain-friendly": (v) => T({ title: `Invitation sent to ${v.who}`, desc: v.roleEn ? `They'll join as ${v.roleEn} once they accept.` : undefined }),
      "clear-formal": (v) => T({ title: `An invitation has been sent to ${v.who}`, desc: v.roleEn ? `They will join as ${v.roleEn} upon acceptance.` : undefined }),
      "terse-pro": (v) => T({ title: `Invited ${v.who}`, desc: v.roleEn ? `Role: ${v.roleEn}` : undefined }),
      "warm-support": (v) => T({ title: `Invitation sent to ${v.who}`, desc: v.roleEn ? `They'll join as ${v.roleEn} once they accept. If it's not in their inbox, ask them to check spam.` : undefined }),
    },
  },
  // ---------- 위험 맥락: 아래는 말투가 바뀌어도 내용이 같다 ----------
  loadFailed: {
    danger: true,
    ko: danger({
      haeyo: (v) => ({ title: `${josa(v.thing, "을/를")} 불러오지 못했어요`, desc: v.cause ? `${v.cause}. 다시 시도해 주세요.` : "다시 시도해 주세요.", action: "다시 시도" }),
      hamnida: (v) => ({ title: `${josa(v.thing, "을/를")} 불러오지 못했습니다`, desc: v.cause ? `${v.causeFormal}. 다시 시도해 주십시오.` : "다시 시도해 주십시오.", action: "다시 시도" }),
      noun: (v) => ({ title: `${v.thing} 불러오지 못함`, desc: v.cause ? `${v.causeNoun}. 다시 시도 필요.` : "다시 시도 필요.", action: "다시 시도" }),
    }),
    en: dangerEn((v) => ({ title: `Couldn't load ${v.thingEn}`, desc: v.causeEn ? `${v.causeEn}. Try again.` : "Try again.", action: "Try again" })),
  },
  confirmDelete: {
    danger: true,
    ko: danger({
      haeyo: (v) => ({ title: `${josa(`'${v.name}'`, "을/를")} 삭제할까요?`, desc: "삭제하면 되돌릴 수 없어요.", action: "삭제" }),
      hamnida: (v) => ({ title: `${josa(`'${v.name}'`, "을/를")} 삭제하시겠습니까?`, desc: "삭제하면 되돌릴 수 없습니다.", action: "삭제" }),
      noun: (v) => ({ title: `'${v.name}' 삭제`, desc: "삭제하면 되돌릴 수 없음.", action: "삭제" }),
    }),
    en: dangerEn((v) => ({ title: `Delete "${v.name}"?`, desc: "This can't be undone.", action: "Delete" })),
  },
  forbidden: {
    danger: true,
    ko: danger({
      haeyo: (v) => ({ title: `이 화면은 ${josa(v.role, "만")} 볼 수 있어요`, action: v.back }),
      hamnida: (v) => ({ title: `이 화면은 ${josa(v.role, "만")} 볼 수 있습니다`, action: v.back }),
      noun: (v) => ({ title: `${v.role} 전용 화면`, action: v.back }),
    }),
    en: dangerEn((v) => ({ title: `Only ${v.roleEn} can view this page`, action: v.backEn })),
  },
  paymentFailed: {
    danger: true,
    ko: danger({
      haeyo: (v) => ({ title: "결제하지 못했어요", desc: `${v.cause}. 결제 수단을 확인해 주세요. 돈은 빠져나가지 않았어요.`, action: "결제 수단 확인" }),
      hamnida: (v) => ({ title: "결제하지 못했습니다", desc: `${v.causeFormal}. 결제 수단을 확인해 주십시오. 돈은 빠져나가지 않았습니다.`, action: "결제 수단 확인" }),
      noun: (v) => ({ title: "결제 실패", desc: `${v.causeNoun}. 결제 수단 확인 필요. 출금 없음.`, action: "결제 수단 확인" }),
    }),
    en: dangerEn((v) => ({ title: "Payment failed", desc: `${v.causeEn}. Check your payment method. You were not charged.`, action: "Check payment method" })),
  },
};

// "만" 은 받침과 무관 — josa 표에 없는 조사는 그대로 붙인다
function danger(byRegister) {
  const wrap = (fn) => (v) => fn({ ...v });
  return { "plain-friendly": wrap(byRegister.haeyo), "warm-support": wrap(byRegister.haeyo), "clear-formal": wrap(byRegister.hamnida), "terse-pro": wrap(byRegister.noun) };
}
function dangerEn(fn) {
  return { "plain-friendly": fn, "warm-support": fn, "clear-formal": fn, "terse-pro": fn };
}

/** frame("empty", "plain-friendly", "ko", {thing: "가져온 글"}) */
export function frame(situation, voice, locale, vars) {
  const f = FRAMES[situation];
  if (!f) throw new Error(`모르는 상황 ${situation}`);
  const fn = f[locale]?.[voice];
  if (!fn) throw new Error(`틀 없음 ${situation}/${voice}/${locale}`);
  const out = fn(vars ?? {});
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined));
}
