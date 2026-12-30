// 문구 규칙 세트. 구조: id / 원칙 / 검사 질문 / 금지(슬롭 id 또는 설명) / Before→After.
// policy/25-copy.md 의 v1 규칙을 이 구조로 옮기고, 자동 검사가 가능한 것은 auto 에 검사 이름을 적었다.
export const RULES = [
  { id: "C-01", principle: "정확성이 먼저다. 모르는 것·실패한 것을 숨기지 않는다", question: "이 문장이 사실과 다르게 읽힐 여지가 있나?", bans: ["empty-promise"], before: "곧 준비돼요", after: "요약은 약 10초 걸려요", auto: null },
  { id: "C-02", principle: "말투 프리셋의 문체 하나만 쓴다(해요체·합쇼체·명사형 섞지 않기)", question: "문장 끝이 모두 같은 문체인가?", bans: ["plain 해라체"], before: "저장했습니다. 다시 열어 보세요", after: "저장했어요. 다시 열어 보세요", auto: "register" },
  { id: "C-03", principle: "버튼은 동사 + 대상. '확인'·'OK' 단독 금지", question: "버튼만 읽고 무엇이 일어나는지 아는가?", bans: ["bare-confirm"], before: "확인", after: "팀원 추가", auto: "slop" },
  { id: "C-04", principle: "같은 행동에 같은 동사(삭제/제거, 승인/버림 섞지 않기)", question: "이 앱에서 같은 행동을 다른 낱말로 부른 곳이 있나?", bans: [], before: "삭제 … 제거", after: "삭제 … 삭제", auto: "verbs" },
  { id: "C-05", principle: "오류는 무엇이 + 왜 + 할 일. 사용자를 탓하지 않는다", question: "읽고 나서 다음에 뭘 할지 아는가?", bans: ["something-wrong", "invalid", "oops"], before: "문제가 발생했습니다", after: "목록을 불러오지 못했어요. 네트워크를 확인하고 다시 시도해 주세요", auto: "slop" },
  { id: "C-06", principle: "빈 상태는 왜 비었는지 + 다음 행동 하나", question: "처음 온 사람이 무엇을 하면 채워지는지 아는가?", bans: ["welcome"], before: "데이터가 없습니다", after: "아직 가져온 글이 없어요 [주소 넣기]", auto: null },
  { id: "C-07", principle: "형용사·감탄·장식 대신 하는 일", question: "지우면 뜻이 줄어드는 낱말인가?", bans: ["hype", "exclaim", "emoji"], before: "강력한 AI 로 손쉽게 요약하세요!", after: "AI 가 3줄로 요약해요", auto: "slop" },
  { id: "C-08", principle: "내부 용어·기술 코드·영문 원문 오류를 화면에 내지 않는다", question: "이 낱말을 사용자가 아는가?", bans: ["internal-term"], before: "HTTP 503 · ECONNRESET", after: "서버에 잠시 연결할 수 없어요", auto: "slop" },
  { id: "C-09", principle: "위험 맥락(오류·결제·삭제·권한·법적 고지)은 말투와 무관하게 진지·사실적. 유머·완곡어 금지, 위험 용어는 그대로", question: "말투를 바꿔도 이 문장의 내용이 같은가?", bans: ["oops", "exclaim"], before: "앗, 지워 버렸네요", after: "'주간 보고'를 삭제했어요 [되돌리기]", auto: "danger" },
  { id: "C-10", principle: "날짜·시각·숫자·금액은 포맷터로만(손 조립 금지)", question: "`${n}분` 처럼 직접 붙인 곳이 있나?", bans: [], before: "`${m}월 ${d}일`", after: "formatDate(iso)", auto: "lint:no-hand-format" },
  { id: "C-11", principle: "헤더·패널 설명 문장, 화면 이름 반복을 쓰지 않는다", question: "이 문장이 없어도 화면을 쓸 수 있나?", bans: [], before: "여기에서 팀원을 관리할 수 있어요", after: "(지운다)", auto: null },
  { id: "C-12", principle: "링크·버튼 이름은 목적지·결과를 말한다", question: "이 이름만 따로 읽어도 어디로 가는지 아는가?", bans: ["click-here"], before: "여기를 누르세요", after: "결제 수단 보기", auto: "slop" },
];
