---
name: setup
description: 이 프로젝트의 디자인 시스템을 처음부터 끝까지 세팅한다. "디자인 세팅해 줘", "디자인 시스템 만들어 줘", "우리 제품에 맞는 색·테마 정해 줘", "AI 티 안 나게 디자인해 줘" 같은 요청과, 웹에서 정한 디자인을 주소와 코드로 가져와 달라는 요청에 쓴다. 이미 정한 디자인을 고치는 일은 refine 을 쓴다.
---

# 디자인 세팅

제품 이야기를 듣고, 서로 확실히 다른 안을 그 제품의 화면으로 보여 주고, 의견을 받아 다듬은 뒤 프로젝트에 넣는다. 끝나면 사용자가 디자인을 더 신경 쓰지 않아도 되어야 한다. 사용자가 쓰는 언어로 말한다.

명령은 모두 `node "${CLAUDE_PLUGIN_ROOT}/cli.mjs" <명령>` 이다. 아래에서는 `design <명령>` 으로 줄여 적는다. 결과는 JSON 이다. 사용자의 프로젝트 폴더에서 돌린다. 다른 폴더에서 돌릴 때는 꼭 `--cwd <프로젝트 폴더>` 를 붙인다(안 붙이면 그 폴더에 `design/` 이 생긴다).

## 1. 프로젝트 읽기

`design detect`. `designed: true` 면 이미 정한 디자인이 있으니 refine 스킬로 간다. `session: true` 면 하던 시안이 있으니 `design status` 를 보고 이어서 한다.

README, 화면 코드, 라우트를 읽어 이 제품이 무엇이고 어떤 화면이 있는지 파악한다. 읽어서 알 수 있는 것은 묻지 않는다.

웹에서 정한 디자인을 가져와 달라고 하면(주소와 코드를 준다) `design pull <주소> --code <코드>` 를 돌리고 바로 5번으로 간다. 하던 시안이 있어 막히면 바꿔 넣어도 되는지 묻고 `--force` 를 붙인다.

## 2. 제품 이야기

모르는 것만 한 번에 묻는다(최대 네 가지).

- 누가 쓰고, 그 사람은 어떤 상황에 있나(서서, 급하게, 하루 종일, 가끔)
- 가장 자주 하는 일 하나
- 이미 정해진 것: 브랜드 색, 로고, 글꼴
- 좋아하는 것과 싫어하는 것: 제품·가게·물건 이름이면 된다

"깔끔하게", "모던하게" 같은 말은 어느 제품에나 맞는 말이다. 무엇과 비교해 그런지 되묻는다.

## 3. 안 만들기

`design options` 로 고를 수 있는 설정과 글꼴을 본다. 안은 3~4개.

**모양은 출발점에서 시작한다.** `design start "<제품 이름>" --kind tool|app|site` 를 돌리면 이 제품에만 해당하는 출발점 네 개가 나온다. `kind` 는 하루 종일 쓰는 업무 도구면 `tool`, 할 일을 하러 들르는 서비스(예약·주문 관리)면 `app`, 보여 주고 파는 곳(가게·소개)이면 `site`. 안마다 하나씩 쓴다: `identity` 를 그 안의 `identity` 에 그대로 옮기고 `accent` 와 `voice` 를 더한다. `type.pair` 는 그 출발점의 `fonts` 가운데 제품에 맞는 것으로 바꿔도 된다. 그냥 고르면 어느 제품이든 "각진 모서리에 줄, 큰 간판 글씨" 로 쏠리기 때문이다. 제품과 정말 안 맞는 축만 바꾸고, 바꾼 까닭을 `why` 에 적는다. 화면 배치도 출발점의 모양에 맞춘다: `fill` 이면 면으로, `line` 이면 상자로, `rule` 이면 줄로 나누고, `mixed` 면 중요한 것만 상자에 담고 나머지는 줄로 나눈다.

**색은 이 제품의 세계에서 가져온다.** 재료, 장소, 물건, 서류, 간판에서 찾고 `why` 에 그 출처를 적는다. "신뢰감을 주는 파랑" 은 출처가 아니다. 안마다 출발점이 달라야 한다. 하나는 안전한 길, 하나는 예상 밖의 길로 둔다.

`hue` 는 OKLCH 색상각이다(빨강 27, 주황 55, 노랑 85, 초록 145, 청록 195, 파랑 255, 보라 295, 자주 345 쯤). HSL 각도와 다르다. 보라 계열은 AI 화면에 너무 흔해 브랜드 색이 아니면 막힌다. `neutral.hue` 는 바탕에 도는 색 기운의 색상각이다(`tint` 가 `none` 이면 안 쓰인다).

브랜드 색이 정해져 있으면 `product.brand` 에 적고, 모든 안의 `accent.pin` 에 쓴다(`"#1F4D7A"`, 어두운 화면의 색이 따로 있으면 `{ "light": "#…", "dark": "#…" }`). 이때 `hue` 는 이 색에서 다시 계산된다. 주 버튼까지 브랜드 색으로 칠하려면 `accent.scope` 를 `standard` 로 둔다. `minimal` 이면 버튼은 먹색이고 브랜드 색은 표시에만 쓰인다. 안끼리는 바탕·글꼴·모양·촘촘함으로 갈라진다.

**화면은 이 제품의 진짜 화면이다.** 가장 자주 하는 일의 화면 하나, 목록이나 상세 하나, 입력이나 빈 상태 하나로 2~3장을 HTML 조각으로 쓴다.

- 실제로 있을 법한 이름·값·길이로 채운다. 긴 이름, 0원, 품절, 지난 날짜도 넣는다. 지어낸 후기나 실적 숫자는 넣지 않는다
- 부품은 `ds-` 클래스를 쓴다: `ds-btn(-primary·-outline·-ghost·-danger·-sm·-lg·-block)`, `ds-field`·`ds-label`·`ds-input`·`ds-hint`·`ds-error`, `ds-check`, `ds-switch`, `ds-box(-raised)`, `ds-list`·`ds-row`·`ds-row-main`·`ds-row-title`, `ds-badge(-brand·-success·-warning·-danger)`, `ds-tabs`·`ds-tab`, `ds-segment`, `ds-table`, `ds-nav`, `ds-tabbar`, `ds-dialog`, `ds-menu`, `ds-notice`, `ds-progress`, `ds-empty`, `ds-skeleton`, `ds-link`. 안의 것들을 고르게 띄우는 묶음은 `ds-stack`. 글자는 `ds-display`·`ds-title`·`ds-heading`·`ds-body`·`ds-meta`·`ds-num`·`ds-reading`
- 상태가 있는 부품은 이렇게 쓴다

```html
<label><input type="checkbox" class="ds-check" checked> 문자로 알림 받기</label>
<label><input type="checkbox" role="switch" class="ds-switch"> 자동 결제</label>
<div class="ds-segment"><button aria-pressed="true">오늘</button><button aria-pressed="false">이번 주</button></div>
<div class="ds-tabs" role="tablist"><button class="ds-tab" role="tab" aria-selected="true">예약</button><button class="ds-tab" role="tab" aria-selected="false">지난 예약</button></div>
<div class="ds-field"><label class="ds-label" for="tel">전화번호</label><input class="ds-input" id="tel" aria-invalid="true"><p class="ds-error">숫자만 적어 주세요</p></div>
<nav class="ds-nav"><a href="#" aria-current="page">예약</a><a href="#">내 정보</a></nav>
<nav class="ds-tabbar"><a href="#" aria-current="page">예약</a><a href="#">내 정보</a></nav>
<div class="ds-progress"><span style="width:40%"></span></div>
```

- `ds-nav` 는 옆에 세로로 세우는 메뉴, `ds-tabbar` 는 폰 아래 메뉴다. 위에 가로로 놓을 메뉴는 `ds-tabs` 를 쓴다
- 화면 이름은 시안 위에 그대로 보이니 사용자가 쓰는 말로 짓는다("홈", "예약하기")
- 가장자리 여백(`--page`)은 이미 들어 있다. 끝까지 닿아야 하는 띠에는 `ds-bleed` 를 붙인다
- 조각 맨 바깥에 놓은 것들은 저절로 띄워진다. 묶음(상자, 카드, 구역) 안은 저절로 띄워지지 않으니 `ds-stack` 을 함께 붙이거나 `gap` 을 준다: `<div class="ds-box ds-stack">`. 제목·라벨·입력 칸·단추가 서로 붙은 곳이 없어야 한다
- 배치는 조각 안의 `<style>` 로 쓴다. 글꼴은 `var(--font-title)`·`var(--font-body)`·`var(--font-code)`, 상자 테두리는 `border: var(--box-border)`(색이 아니라 테두리 한 벌이다). 색·모서리·간격·그림자는 `var(--primary)`, `var(--radius-container)`, `var(--gap)`, `var(--section-gap)` 처럼 변수만 쓴다. 폭에 따라 바뀌는 것은 `@container (max-width: 640px)` 로 쓴다
- 스크립트는 돌지 않는다. 사진 자리는 실제 사진이 있으면 쓰고, 없으면 그 물건을 SVG 로 단순하게 그리거나 자리를 비운다
- 안마다 배치도 달라야 한다. 색만 바꾼 같은 화면은 다른 안이 아니다. 안마다 다른 화면 파일은 그 안의 `screens` 에 적는다. 모든 안이 자기 `screens` 를 가지면 맨 위의 `screens` 는 빼도 된다

내보이기 전에 스스로 묻는다: 제품 이름을 다른 업종으로 바꿔도 이 화면이 말이 되나? 된다면 아직 이 제품의 디자인이 아니다. 가운데 정렬한 큰 제목 + 버튼 두 개 + 카드 세 장, 제목 위의 작은 대문자 글, 상자마다 얹은 아이콘, 왼쪽 색 띠는 쓰지 않는다.

프로젝트 밖의 임시 폴더에 화면 파일과 `proposals.json` 을 쓰고, 프로젝트 폴더에서 `design propose <임시 폴더>/proposals.json` 을 돌린다. 화면 파일 경로는 `proposals.json` 옆을 기준으로 읽는다. 내용은 `design/studio` 로 옮겨지니 임시 파일은 지워도 된다. 고쳐서 다시 돌리면 열려 있는 시안도 새로 그려진다.

```json
{
  "product": { "name": "", "summary": "무엇을 하는 제품인가", "users": "", "frequency": "", "kind": "tool | app | site", "keep": [], "avoid": [] },
  "screens": { "홈": "home.html" },
  "proposals": [
    {
      "id": "a", "name": "안 이름", "why": "어디에서 온 색과 모양인가",
      "identity": { "accent": { "hue": 150, "chroma": "muted", "scope": "standard" }, "neutral": { "tint": "paper", "hue": 95 }, "type": { "pair": "hahmlet", "hierarchy": "display" }, "density": "default", "shape": "subtle", "surface": "line", "depth": "flat", "contrast": "standard", "motion": "minimal", "voice": "plain-friendly" },
      "tweaks": {},
      "screens": { "홈": "a-home.html" }
    }
  ]
}
```

`problems` 가 나오면 그 안을 고쳐 다시 돌린다. 글자가 안 읽히거나, 흔한 AI 룩이거나, 안끼리 비슷하면 막힌다. 막힌 까닭을 피하려고 값만 살짝 옮기지 않는다. 색이 막혔으면 제품에서 다른 색을 찾고, 색과 글꼴의 조합이 막혔으면 같은 출발점의 다른 글꼴을 쓴다.

## 4. 시안 보기

`design studio` 를 뒤에서 띄우고(계속 떠 있다) 주소를 알려 준다. 4620 번을 이미 쓰고 있으면 `--port` 로 바꾼다. 브라우저 도구가 있으면 먼저 직접 열어 밝은 화면·어두운 화면·폰 폭을 확인하고, 넘치거나 겹친 곳을 고친 뒤에 보여 준다.

각 안을 한 줄로 소개하고, 추천 하나와 그 까닭을 말한다. 그다음 `design wait` 를 뒤에서 돌려 사용자가 시안에서 고르거나 의견을 보낼 때까지 기다린다. 사용자가 대화로 말하면 그 말을 같은 방식으로 처리한다(`design choose <id>`).

여기부터는 refine 스킬의 "의견 반영" 과 같다. 사용자가 [정하기]를 누를 때까지 되풀이한다.

## 5. 프로젝트에 넣기

`approved` 가 오면 무엇이 바뀌는지 말하고 `design apply --install` 을 돌린다. 글꼴 패키지가 설치되고, 원래 CSS 에서 겹치는 값은 걷어 낸다. `design unapply` 로 되돌릴 수 있다.

- `todo` 에 나온 일을 모두 한다
- `missing` 은 상황별 추천에는 있지만 프로젝트에 없는 부품이다. 지금 화면에 필요한 것만 더한다
- `design check` 가 찾은 어긋난 곳을 고친다. 이미 있던 화면의 직접 적은 색도 이름으로 바꾼다
- 기존 화면이 많아 어긋난 곳이 수십 개면, 자주 쓰는 화면부터 고치고 남은 개수를 사용자에게 알린다. 까닭이 있는 색(지도 회사 로고 등)은 그 줄 위에 `design-ignore: 까닭` 을 적는다
- 앱을 빌드하고 띄워 밝은 화면·어두운 화면·폰 폭을 눈으로 확인한다

끝나면 고른 디자인, 바뀐 파일, 확인한 것을 짧게 알린다. 앞으로 AI 가 이 디자인을 따르도록 `CLAUDE.md` 와 `.claude/skills/design-system` 이 생겼다는 것, `design/studio` 까지 커밋하면 다른 사람이 이어서 다듬고 되돌릴 수 있다는 것도 말한다. 띄운 시안 서버는 끈다.
