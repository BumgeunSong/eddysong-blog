# eddysong-blog 에이전트 가이드

eddysong.com 블로그. Astro 정적 사이트, Markdown 글, Cloudflare Pages 배포. **Public repo**다.

## 절대 규칙

- **초안, 비밀키, 개인정보를 repo에 넣지 않는다.** 초안은 repo 밖(`eddysong-vault/drafts/`)에서 쓰고, 퇴고가 끝난 글만 `content/`에 넣는다. 한 번 push된 내용은 git 기록에 남는다.
- **사람이 고치는 콘텐츠는 `content/`, 코드는 `src/`다.** 글, 홈/소개 문구, 사이트 이름·설명, 이미지, 시리즈는 `content/`. 내비게이션·버튼 라벨·접근성 문구 같은 UI 크롬은 `src/i18n/ui.ts`. 이 기준은 `content/README.md`에도 적혀 있다.
- **기본 흐름은 "프리뷰 → 확인 → 배포"다.** 새 글과 의미 있는 수정은 반드시 프리뷰를 본 뒤 공개한다. Obsidian은 WYSIWYG이 아니라 결과를 눈으로 확인할 수 없기 때문이다.
- `src/` 코드 변경(또는 `content/`와 섞인 변경)은 항상 PR로 올리고 owner가 병합한다. 에이전트는 `src/` PR을 병합하지 않는다.
- 도메인 전환, Cloudflare/GoDaddy/Ghost 계정 변경은 owner가 한다.
- 다크 모드는 아직 없다(라이트 전용). 임의로 추가하지 않는다.
- **`git add -A` 금지.** 반드시 경로를 지정해 add한다. 예: `git add content/posts/<slug>/`.
- **Obsidian CLI는 `npm run vault`로만 쓴다.** `obsidian`을 직접 호출하지 않는다. 허용 명령은 `search`, `read`, `create`, `unresolved`, `move`뿐이다 (`npm run vault -- --help`).

## 프리뷰와 배포 절차

### owner가 "프리뷰 올려"라고 하면

1. `npm run check:content && npm run check:scope && npm run build && npm test`로 검증한다. `check:scope`가 `content/` 밖 변경을, `check:content`가 위키링크·이미지 `alt`·`description`을, `build`가 `series`·`translationKey` 같은 스키마를 잡는다. 실패하면 에러 메시지대로 고치고, 남은 위반은 보고한다.
2. 글 하나당 브랜치를 `main`에서 딴다. 새 글은 `post/<slug>`, 수정은 `edit/<slug>`. 한국어 커밋 메시지로 커밋하고 push한 뒤 PR을 연다. 커밋 메시지는 왜 바꿨는지를 드러낸다.
3. Cloudflare Pages 프리뷰 URL이 뜰 때까지 기다렸다가 주소를 보고한다. `cf pages deployments list --project-name eddysong-blog --env preview`로 확인한다.
4. 프리뷰 주소의 해당 글 페이지와 OG 이미지가 200인지 확인하고, 모바일 폭 스크린샷 확인 결과를 한 줄로 보고한다.

### owner가 프리뷰를 보고 "수정 반영해"라고 하면

- 같은 브랜치에 새 커밋으로 반영하고 push한다. 프리뷰 주소는 같다. PR을 새로 열지 않는다.

### owner가 "배포해"라고 하면

1. `npm run check:content && npm run check:scope && npm run build && npm test`로 검증한다.
2. content PR을 merge commit으로 병합하고 원격 브랜치를 삭제한다.
3. 로컬 클론을 `main`으로 되돌려 pull한다.
4. Cloudflare production 배포가 성공했는지 `cf`로 확인하고 주소를 보고한다.

### 예외

- 오탈자 한두 글자, 링크 수정처럼 표시에 영향이 거의 없는 수정은 owner가 "바로 배포해"라고 명시할 때만 `main`에 직접 push한다. 에이전트가 스스로 예외를 적용하지 않는다.
- `eddysong-vault/drafts/`는 repo 밖이다. 거기서 내용을 가져올 때는 owner가 지정한 파일만 `content/`로 복사한다.

## 커밋

커밋은 한 가지 의도만 담는 atomic 단위로 나누고, 메시지는 한국어로 왜 바꿨는지를 드러낸다.

## 명령

```bash
npm install
npm run dev       # http://localhost:4321 (/ 는 /kr/ 로 이동)
npm run build     # astro check(타입, 스키마) + astro build. 이게 통과해야 한다.
npm run preview   # dist/ 확인
npm run icons:generate  # public/favicon.svg에서 PNG 아이콘(180, 192, 512)을 다시 만든다 (sharp)
npm test          # frontmatter 검증과 검사 스크립트 시험 (임시 복사본에서 빌드를 여러 번 돌려서 1~2분 걸린다)
npm run vault -- search "질의"   # Obsidian CLI 래퍼. 허용 명령만 실행하고 15초에 끊는다
npm run check:content            # content/ 사전 검사: 위키링크, 이미지 파일/alt, description
npm run check:scope              # content/ 밖 변경이 있으면 실패 (글 작업 브랜치용)
```

Node 24가 필요하다 (`mise.toml`: `node = "24"`). 로컬에는 `mise install`로 설치한다. Orca worktree는 `orca.yaml`의 setup(`npm ci`)이 의존성을 설치한다. Cloudflare Pages의 `NODE_VERSION`도 `24`로 맞춘다 (`mise.toml`과 같은 값).

## 글 추가

파일 위치와 frontmatter의 `lang`, `slug`가 반드시 일치해야 한다.

```
content/posts/<slug>/index.kr.md
content/posts/<slug>/index.en.md   # 번역이 있을 때만
```

```markdown
---
title: "글 제목"
description: "한두 문장 요약. 목록, RSS, OG, 검색 결과에 쓰인다. (300자 이내)"
date: 2026-12-28            # 발행일. 정렬 기준이다.
lang: kr                    # kr | en. 파일 접미사와 같아야 한다
translationKey: "my-post"   # 같은 글의 kr/en이 같은 값을 쓴다
slug: "my-post"             # 주소. /kr/my-post/. 폴더 이름과 같고 소문자, 숫자, 하이픈만.
series: ai-verification     # 선택. content/series/<slug>.yml 의 slug
draft: false                # 선택, 기본 false
cover: ./cover.jpg          # 선택. 글 폴더 기준 상대 경로
coverAlt: "표지 설명"        # 선택
---

본문 (Markdown)
```

- 알 수 없는 필드, 빠진 필수 필드, 잘못된 `lang`, 없는 `series`, 파일 위치 불일치(폴더 이름 ≠ `slug`, 파일 접미사 ≠ `lang`), 중복 slug와 translationKey, 깨진 이미지 상대 경로는 **빌드가 실패**한다. 에러 메시지를 읽고 고친다. 스키마는 `src/content.config.ts`, 추가 규칙은 `src/lib/content.ts`, `src/lib/postRules.ts`에 있다.
- 예약 슬러그(`feed`, `about`, `books`, `series`, `rss.xml`, `404`)는 쓸 수 없다. 고정 페이지와 주소가 겹친다.
- `draft: true`인 글은 페이지, RSS, sitemap, OG 어디에도 나가지 않는다. 그래도 **repo에 올리는 순간 공개된다**. 초안은 repo 밖 `eddysong-vault/drafts/`에 둔다.
- 글 안의 다른 글 링크는 `/kr/<slug>/`처럼 언어 포함 상대 경로로 쓴다.
- 코드 블록에는 언어를 적는다 (```` ```ts ````).

## 번역 짝 만들기

1. KR 글을 먼저 게시한다.
2. `content/posts/<slug>/index.en.md`를 만든다. **`translationKey`는 KR 글과 같은 값**, `lang: en`. `slug`는 영어로 새로 정해도 되고(`/en/<slug>/`) KR과 같아도 된다. KR과 다른 slug를 쓰면 폴더도 그 slug로 따로 둔다.
3. 짝이 맺어지면 언어 전환 버튼이 서로의 글로 이동하고, `hreflang` 링크가 양쪽에 생긴다.
4. 짝이 없는 글은 전환 버튼이 숨겨진다. 한쪽 언어로만 있어도 된다.
5. `series`는 짝 글끼리 같은 값이어야 한다 (다르면 빌드 실패). 시리즈는 해당 언어 글이 1편 이상 있을 때만 그 언어에서 보인다.
6. EN 시리즈 문구는 `content/series/<slug>.yml`의 `en` 항목에 추가한다. EN 글이 있는데 `en` 문구가 없으면 빌드가 실패한다.

## 시리즈

`content/series/<slug>.yml`. 시리즈는 **주제 묶음**이며 순서 필드가 없다. 시리즈 안 글은 발행일(`date`) 오름차순이다.

```yaml
slug: ai-verification
kr:
  title: "시리즈 제목"
  description: "시리즈 설명"
en:
  title: "Series title"
  description: "Series description"
cover: ./ai-verification.png   # 선택. content/series/ 기준 상대 경로
```

`cover`가 없으면 제목을 얹은 placeholder 그래픽이 나온다. 표지 이미지는 `content/series/`에 넣고 `cover`로 지정한다 (세로 3:4 권장).

## 이미지

- 글 이미지: `content/posts/<slug>/`. 글과 같은 폴더에 둔다 (Obsidian 붙여넣기와 같은 구조).
- 글에서는 상대 경로로 참조한다. `![설명](./img-1.png)`, 표지는 `cover: ./cover.jpg`.
- 항상 **alt 텍스트를 쓴다.** 장식용이면 빈 alt.
- 큰 원본을 넣어도 된다. 빌드 때 webp로 줄이고 반응형 크기를 만든다.
- 개인정보가 보이는 스크린샷(이메일, 토큰, 주소)을 올리지 않는다.
- 사이트 아이콘: `public/favicon.svg`가 원본이다. `public/apple-touch-icon.png`(180px), `public/icon-192.png`, `public/icon-512.png`는 `npm run icons:generate`로 SVG에서 다시 만든다(이미 있는 sharp 사용).

## 편집 문구와 기타 데이터

- 사이트 이름·소셜 링크: `content/site.yml`.
- 홈 hero와 사이트 제목·설명: `content/pages/home.<lang>.md`의 frontmatter(`title`, `description`). 홈 HTML title(`에디의 인셉션 · Eddy Song`)과 OG·Twitter·RSS·검색 설명도 이 두 값에서 파생한다.
- 소개 페이지: `content/pages/about.<lang>.md`의 frontmatter(`title`, `description`)와 본문.
- UI 문구(내비게이션, 버튼, 접근성, 피드/책/404 등): `src/i18n/ui.ts` (kr/en). 하드코딩하지 않는다.
- 섹션 공개 설정: `src/site.config.ts`의 `openSections`. `feed`나 `books`를 `true`로 바꾸면 내비게이션 탭, 홈 링크, 페이지(`/<lang>/feed/`, `/<lang>/books/`), sitemap이 다시 생긴다. `false`면 모두 빌드에서 빠진다. 예약 슬러그(`feed`, `books`)는 그대로 두어 나중에 열어도 글 주소와 겹치지 않는다.
- Books 페이지 데이터: `src/data/books.ts` (지금은 placeholder).
- 옛 주소 리다이렉트: `public/_redirects`. **줄마다 `301`을 명시한다** (생략하면 302). 예외는 root의 `/ /kr/ 302` 하나다 (301은 브라우저에 오래 캐시된다).

## 디자인 규칙 (스타일을 바꿀 때)

흑백 ink-on-paper. 잉크 `#18181b`, 본문 `#0a0a0a`, 보조 `#52525c`, 헤어라인 `#e5e5e5` 1px, 라운드 10px(큰 카드 14px), **그림자 없음**. 영문 작은 라벨(`.label`)의 자간 0.28em은 **영문에만** 쓴다 (한글에 쓰지 않는다). 폰트: 제목 Hahmlet 600(사이트 글자만 추린 서브셋, `src/assets/fonts/`), 본문 Pretendard, 라벨 Inter. 모두 자체 호스팅한다 (CDN 금지). 클라이언트 JS는 쓰지 않는다.

## 게시 전 확인

1. `content/`만 바꿨으면 "배포해" 절차를 따른다. `src/`를 바꿨으면 브랜치를 만들어 작업한다.
2. `npm run build`가 통과해야 한다.
3. `npm run preview`로 글 상세, 목록, (있다면) 언어 전환을 확인한다.
4. `src/` 변경은 PR을 연다. Cloudflare Pages 프리뷰 URL에서 확인하고, owner가 병합하면 배포된다. 에이전트는 병합하지 않는다.
5. 공개 전 확인이 필요한 글은 owner가 "프리뷰로 올려"라고 할 때만 브랜치를 따서 PR을 연다.
