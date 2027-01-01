# eddysong-blog 에이전트 가이드

eddysong.com 블로그. Astro 정적 사이트, Markdown 글, Cloudflare Pages 배포. **Public repo**다.

## 절대 규칙

- **초안, 비밀키, 개인정보를 repo에 넣지 않는다.** 초안은 repo 밖(Obsidian 별도 폴더)에서 쓰고, 퇴고가 끝난 글만 repo에 넣는다. 한 번 push된 내용은 git 기록에 남는다.
- **main에 직접 push하지 않는다.** 글은 브랜치 + PR로 올리고, PR의 Cloudflare Pages 프리뷰를 owner가 확인한 뒤 병합한다.
- 병합, 도메인 전환, Cloudflare/GoDaddy/Ghost 계정 변경은 owner가 한다.
- 다크 모드는 아직 없다(라이트 전용). 임의로 추가하지 않는다.

## 커밋

커밋은 한 가지 의도만 담는 atomic 단위로 나누고, 메시지는 한국어로 왜 바꿨는지를 드러낸다.

## 명령

```bash
npm install
npm run dev       # http://localhost:4321 (/ 는 /kr/ 로 이동)
npm run build     # astro check(타입, 스키마) + astro build. 이게 통과해야 한다.
npm run preview   # dist/ 확인
npm test          # frontmatter 검증이 빌드를 막는지 시험 (임시 복사본에서 빌드를 여러 번 돌려서 1~2분 걸린다)
```

Node 24가 필요하다 (`mise.toml`: `node = "24"`). 로컬에는 `mise install`로 설치한다. Orca worktree는 `orca.yaml`의 setup(`npm ci`)이 의존성을 설치한다. Cloudflare Pages의 `NODE_VERSION`도 `24`로 맞춘다 (`mise.toml`과 같은 값).

## 글 추가

파일 위치와 frontmatter의 `lang`, `slug`가 반드시 일치해야 한다.

```
src/content/posts/kr/<slug>.md
src/content/posts/en/<slug>.md
```

```markdown
---
title: "글 제목"
description: "한두 문장 요약. 목록, RSS, OG, 검색 결과에 쓰인다. (300자 이내)"
date: 2026-12-28            # 발행일. 정렬 기준이다.
lang: kr                    # kr | en
translationKey: "my-post"   # 같은 글의 kr/en이 같은 값을 쓴다
slug: "my-post"             # 주소. /kr/my-post/. 소문자, 숫자, 하이픈만.
series: ai-verification     # 선택. src/content/series/<slug>.json 의 slug
draft: false                # 선택, 기본 false
cover: ../../../assets/posts/my-post/cover.jpg   # 선택
coverAlt: "표지 설명"        # 선택
---

본문 (Markdown)
```

- 알 수 없는 필드, 빠진 필수 필드, 잘못된 `lang`, 없는 `series`, 파일 위치 불일치, 중복 slug와 translationKey는 **빌드가 실패**한다. 에러 메시지를 읽고 고친다. 스키마는 `src/content.config.ts`, 추가 규칙은 `src/lib/content.ts`, `src/lib/postRules.ts`에 있다.
- 예약 슬러그(`feed`, `about`, `books`, `series`, `rss.xml`, `404`)는 쓸 수 없다. 고정 페이지와 주소가 겹친다.
- `draft: true`인 글은 페이지, RSS, sitemap, OG 어디에도 나가지 않는다. 그래도 **repo에 올리는 순간 공개된다**. 초안은 repo 밖에 둔다.
- 글 안의 다른 글 링크는 `/kr/<slug>/`처럼 언어 포함 상대 경로로 쓴다.
- 코드 블록에는 언어를 적는다 (```` ```ts ````).

## 번역 짝 만들기

1. KR 글을 먼저 게시한다.
2. `src/content/posts/en/<slug>.md`를 만든다. **`translationKey`는 KR 글과 같은 값**, `lang: en`. `slug`는 영어로 새로 정해도 되고(`/en/<slug>/`) KR과 같아도 된다. 파일명은 slug와 같아야 한다.
3. 짝이 맺어지면 언어 전환 버튼이 서로의 글로 이동하고, `hreflang` 링크가 양쪽에 생긴다.
4. 짝이 없는 글은 전환 버튼이 숨겨진다. 한쪽 언어로만 있어도 된다.
5. `series`는 짝 글끼리 같은 값이어야 한다 (다르면 빌드 실패). 시리즈는 해당 언어 글이 1편 이상 있을 때만 그 언어에서 보인다.
6. EN 시리즈 문구는 `src/content/series/<slug>.json`의 `en` 항목에 추가한다. EN 글이 있는데 `en` 문구가 없으면 빌드가 실패한다.

## 시리즈

`src/content/series/<slug>.json`. 시리즈는 **주제 묶음**이며 순서 필드가 없다. 시리즈 안 글은 발행일(`date`) 오름차순이다.

```json
{
  "slug": "ai-verification",
  "kr": { "title": "...", "description": "..." },
  "en": { "title": "...", "description": "..." },
  "cover": "../../assets/series/ai-verification.png"
}
```

`cover`가 없으면 제목을 얹은 placeholder 그래픽이 나온다. 표지 이미지는 `src/assets/series/`에 넣고 `cover`로 지정한다 (세로 3:4 권장).

## 이미지

- 글 이미지: `src/assets/posts/<slug>/`. 글에서는 상대 경로로 참조한다. `![설명](../../../assets/posts/<slug>/img-1.png)` (글이 `src/content/posts/<lang>/`에 있으므로 `../../../`).
- 항상 **alt 텍스트를 쓴다.** 장식용이면 빈 alt.
- 큰 원본을 넣어도 된다. 빌드 때 webp로 줄이고 반응형 크기를 만든다.
- 개인정보가 보이는 스크린샷(이메일, 토큰, 주소)을 올리지 않는다.

## 기타 데이터

- 섹션 공개 설정: `src/site.config.ts`의 `openSections`. `feed`나 `books`를 `true`로 바꾸면 내비게이션 탭, 홈 링크, 페이지(`/<lang>/feed/`, `/<lang>/books/`), sitemap이 다시 생긴다. `false`면 모두 빌드에서 빠진다. 예약 슬러그(`feed`, `books`)는 그대로 두어 나중에 열어도 글 주소와 겹치지 않는다.
- UI 문구: `src/i18n/ui.ts` (kr/en). 하드코딩하지 않는다.
- Books 페이지 데이터: `src/data/books.ts` (지금은 placeholder).
- About 문구: `src/i18n/ui.ts`의 `about.body`.
- 옛 주소 리다이렉트: `public/_redirects`. **줄마다 `301`을 명시한다** (생략하면 302). 예외는 root의 `/ /kr/ 302` 하나다 (301은 브라우저에 오래 캐시된다).

## 디자인 규칙 (스타일을 바꿀 때)

흑백 ink-on-paper. 잉크 `#18181b`, 본문 `#0a0a0a`, 보조 `#52525c`, 헤어라인 `#e5e5e5` 1px, 라운드 10px(큰 카드 14px), **그림자 없음**. 영문 작은 라벨(`.label`)의 자간 0.28em은 **영문에만** 쓴다 (한글에 쓰지 않는다). 폰트: 제목 Hahmlet 600(사이트 글자만 추린 서브셋, `src/assets/fonts/`), 본문 Pretendard, 라벨 Inter. 모두 자체 호스팅한다 (CDN 금지). 클라이언트 JS는 쓰지 않는다.

## 게시 전 확인

1. 브랜치를 만들어 글을 추가한다.
2. `npm run build`가 통과해야 한다.
3. `npm run preview`로 글 상세, 목록, (있다면) 언어 전환을 확인한다.
4. PR을 연다. Cloudflare Pages 프리뷰 URL에서 확인한다.
5. owner가 병합하면 배포된다. 에이전트는 병합하지 않는다.
