// 슬롭 문구 사전: AI 가 기본으로 내놓는 빈 문장·과장·감탄·내부 용어. 화면 문구에 나오면 실패.
// 각 항목: id, 패턴, 왜 나쁜지, 대신 쓸 것.
export const SLOP = [
  { id: "oops", re: /\b(oops|whoops|uh[- ]oh)\b|앗[,!]|이런[,!]|어머[,!]/i, why: "실패를 귀엽게 포장한다", instead: "무엇이 안 됐는지 + 할 일" },
  { id: "something-wrong", re: /something went wrong|문제가 발생했(습니다|어요)|오류가 발생했(습니다|어요)|알 수 없는 오류/i, why: "무엇이 왜 안 됐는지 말하지 않는다", instead: "\"목록을 불러오지 못했어요\" + 원인" },
  { id: "invalid", re: /유효하지 않은|올바르지 않은 (값|입력)|\binvalid (input|value)\b/i, why: "사용자를 탓하고 고칠 방법이 없다", instead: "\"6~168 사이 숫자로 적어 주세요\"" },
  { id: "welcome", re: /오신 것을 환영합니다|환영해요!|\bwelcome to\b/i, why: "업무 도구에서 자리만 차지한다", instead: "지운다" },
  { id: "hype", re: /손쉽게|간편하게|강력한|원활한|혁신적인|차세대|한 차원 높은|\b(seamless(ly)?|effortless(ly)?|powerful|supercharge|unlock|elevate|revolutioni[sz]e|cutting-edge|next-gen)\b/i, why: "기능 대신 형용사", instead: "무엇을 하는지 동사로" },
  { id: "empty-promise", re: /최고의 경험|더 나은 경험|여정을 시작|\byour journey\b|\bbest experience\b/i, why: "내용 없는 약속", instead: "지운다" },
  { id: "please-wait", re: /잠시만 기다려 주세요[.!]?$|\bplease wait\b/i, why: "얼마나·무엇을 기다리는지 없다", instead: "\"요약 중 · 약 10초\"" },
  { id: "emoji", re: /\p{Extended_Pictographic}/u, why: "업무 화면 장식", instead: "지운다" },
  { id: "exclaim", re: /!(?!=)/, why: "느낌표 금지", instead: "마침표" },
  { id: "bare-confirm", re: /^(확인|OK|Ok|완료|예|아니요|Yes|No|Submit|제출)$/, why: "버튼만 보고 무엇이 일어나는지 모른다", instead: "동사 + 대상(\"팀원 추가\")", buttonOnly: true },
  { id: "internal-term", re: /\b(null|undefined|NaN|payload|exception|stack ?trace|HTTP \d{3}|ECONN\w+|UTC)\b/, why: "내부 용어·기술 코드", instead: "사용자 말로" },
  { id: "click-here", re: /여기를 (클릭|누르)|\bclick here\b/i, why: "링크 이름이 목적지를 말하지 않는다", instead: "목적지를 이름으로" },
];
