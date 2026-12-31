# design

만들려는 제품에 어울리는 디자인 시스템을 함께 정하고 프로젝트에 넣어 주는 Claude Code 플러그인.

제품 이야기를 하면 서로 다른 안을 그 제품의 실제 화면으로 보여 준다. 시안에서 고칠 곳을 짚어 말하면 디자인 시스템이 바뀌고, 바뀐 시안이 다시 나온다. 정하면 색·글꼴·간격·부품 모양·문구 말투·검사가 프로젝트에 들어간다. 그 뒤에 AI 가 만드는 화면은 이 시스템을 따른다.

## 설치

Claude Code 에서:

```
/plugin marketplace add forgen-team/design
/plugin install design@forgen-design
```

Node 22 이상이 필요하다. 다른 패키지는 받지 않는다.

## 쓰기

프로젝트 폴더에서 말로 시작한다.

```
디자인 세팅해 줘
```

1. 프로젝트를 읽고, 모르는 것만 묻는다: 누가 쓰는지, 가장 자주 하는 일, 정해진 색이나 로고, 좋아하는 것과 싫어하는 것
2. 시안이 브라우저에 열린다. 안을 나란히 보고, 밝게·어둡게, 폰 폭으로 바꿔 본다
3. 시안에서 한 곳을 누르거나 영역을 끌어 의견을 남긴다. 의견마다 무엇이 바뀌었는지와 앞뒤 화면이 나란히 나온다. 어느 판으로든 되돌릴 수 있다
4. [정하기]를 누르면 프로젝트에 들어간다

웹에서 정한 디자인이 있으면 주소와 코드를 주고 "이 디자인 가져와 줘" 라고 말한다. 바로 4번 다음부터 이어진다.

나중에 바꾸고 싶으면 "카드 좀 덜 둥글게", "디자인 다시 보자" 처럼 말한다.

## 들어가는 것

| 파일 | 내용 |
|---|---|
| `design/theme.css`, `design/fonts.css` | 밝은 화면·어두운 화면 색, 글꼴, 크기, 간격, 모서리, 그림자, 움직임 |
| `design/components.md` | 부품마다 모양과 상태, 하려는 일마다 쓸 부품과 뺄 것(이 프로젝트의 부품 이름으로) |
| `design/DESIGN.md` | 배치와 문구 말투 |
| `design/decisions.md` | 무엇을 왜 골랐고 무엇을 버렸는지 |
| `design/check.mjs` | 어긋난 색·크기·문구를 찾는 검사 |
| `design/design.json` | 위 파일을 만드는 원본 |
| `CLAUDE.md`(또는 `AGENTS.md`) | AI 가 화면을 만들기 전에 읽을 짧은 안내 |

지금 쓰는 부품은 그대로 두고 테마만 입힌다. Tailwind 4·3, shadcn/ui, 일반 CSS 를 지원한다. `unapply` 로 넣기 전으로 되돌린다.

## AI 티를 거르는 방법

- 안을 보여 주기 전에 흔한 AI 기본값(보라 강조색, 테라코타, 크림색 바탕에 명조 제목, shadcn 기본 화면, 흔한 기본 글꼴)을 막는다. 널리 쓰는 디자인 시스템과 가까우면 알린다
- 제품마다 다른 출발점(모서리·바탕·구분 방식·글꼴)에서 시작해, 제품이 달라도 같은 모양으로 쏠리지 않게 한다
- 안끼리는 색·바탕·글꼴·모서리·구분 방식·촘촘함·제목 크기 가운데 셋 이상이 달라야 한다. 색만 바꾼 안은 막힌다
- 색은 목표 대비를 먼저 정하고 만든다. 글자가 안 읽히는 안은 막힌다
- 흔한 AI 문구와 장식을 검사가 잡는다

## 밖으로 보내는 것

플러그인은 사용 정보를 모으지 않는다. 시안 서버는 `127.0.0.1` 에만 열리고, 시안의 글꼴은 Google Fonts 와 jsDelivr 에서 받는다.

## English

A Claude Code plugin that works out a design system for the product you are building and installs it in your project. It shows distinct directions as real screens of your product, lets you point at any part of a screen and comment, revises, and writes themes, fonts, component rules, copy rules and a checker into your repo. Your existing components stay. Supports Tailwind 4 and 3, shadcn/ui, and plain CSS. Studio UI and copy checks are Korean-first.

```
/plugin marketplace add forgen-team/design
/plugin install design@forgen-design
```

## 개발

```sh
npm test                             # 설치할 것 없음
claude --plugin-dir ./plugin         # 고친 플러그인으로 열기
claude plugin validate ./plugin
```

기여는 [CONTRIBUTING](CONTRIBUTING.md), 보안은 [SECURITY](SECURITY.md), 결정은 [`decisions/`](decisions/), 라이선스는 [Apache-2.0](LICENSE).
