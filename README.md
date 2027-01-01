# eddysong-blog

[eddysong.com](https://www.eddysong.com)의 소스. Astro(정적 출력) + Markdown, Cloudflare Pages에 배포한다.
글 쓰는 법과 에이전트 규칙은 [AGENTS.md](./AGENTS.md)를 본다.

- 주소는 `/kr/...`, `/en/...`로 나뉜다. `/`는 `/kr/`로 간다.
- 라이트 전용. 폰트는 자체 호스팅 (Hahmlet, Pretendard, Inter. 모두 OFL).
- 클라이언트 JS 없음.

## 로컬 실행

Node 24 (`mise.toml`: `node = "24"`). mise가 없으면 `brew install mise`로 설치한다.

```bash
mise install
npm install
npm run dev        # http://localhost:4321
```

## 빌드와 검증

```bash
npm run build      # astro check + astro build -> dist/
npm run preview    # dist/ 미리보기
npm run icons:generate  # public/favicon.svg에서 PNG 아이콘(applet-touch 180, 192, 512)을 다시 만든다 (sharp)
npm test           # frontmatter 스키마 검증이 빌드를 막는지 시험
```

## Cloudflare Pages 연결

owner가 Cloudflare 대시보드에서 한다.

1. Workers & Pages > Create > Pages > Connect to Git > `BumgeunSong/eddysong-blog`
2. 설정
   - Production branch: `main`
   - Framework preset: Astro (또는 None)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - 환경 변수: `NODE_VERSION` = `24` (`mise.toml`의 `node` 값과 같다)
3. 배포되면 `<프로젝트>.pages.dev`에서 확인한다. PR마다 프리뷰 URL이 생긴다.
4. 커스텀 도메인: **Pages 프로젝트에서 `www.eddysong.com`을 먼저 연결**한 뒤, GoDaddy에서 `www` CNAME을 `<프로젝트>.pages.dev`로 바꾼다. 순서가 바뀌면 522 에러가 난다.
5. 옛 Ghost 주소는 `public/_redirects`가 301로 `/kr/<slug>/`에 보낸다. 전환 후 옛 주소가 이동하는지 확인한다.

## 구조

```
content/                     사람이 고치는 콘텐츠 (Obsidian에서 연다)
  site.yml                   사이트 이름, 태그라인, 설명, 소셜 링크
  pages/                     홈, 소개 문구 (home.kr.md, about.kr.md ...)
  posts/<slug>/              글 (index.kr.md, index.en.md)과 글 이미지
  series/<slug>.yml          시리즈
  _templates/post.md         새 글 템플릿
  README.md                  Obsidian 사용법과 규칙 요약
src/                         코드
src/assets/                  프로필 이미지, 폰트
src/data/books.ts            Books 페이지 데이터 (placeholder)
src/i18n/lang.ts             지원 언어와 로케일 코드
src/i18n/ui.ts               UI 크롬 문구 사전 (내비게이션, 버튼, 접근성)
src/lib/                     컬렉션 조회·검증, 라우트·언어 헬퍼, OG 렌더링
src/layouts/Base.astro       HTML head, OG, hreflang
src/components/              Header, Footer, PostRow, SeriesCard, SocialLinks
src/pages/[lang]/            홈, feed, about, books, 글, 시리즈, rss
src/pages/site.webmanifest.ts  웹 매니페스트 (site.yml의 siteName)
src/pages/og/                빌드 때 만드는 OG 이미지 (satori + resvg)
assets/og-fonts/             OG 이미지용 폰트 (OFL)
public/                      _redirects, favicon.svg, PNG 아이콘, robots.txt
```

## 라이선스

글과 이미지의 저작권은 저자에게 있다. 폰트는 각 OFL 라이선스를 따른다.
