# content

Obsidian에서 직접 고치는 곳. 글, 홈/소개 문구, 이미지, 시리즈가 여기 모여 있다.
**기준: 사람이 읽고 고치는 글·문구·이미지는 `content/`, 그것을 렌더링하는 코드·UI 크롬은 `src/`.**
내비게이션, 버튼 라벨, 접근성 문구처럼 화면 뼈대에 붙는 UI 문구는 `src/i18n/ui.ts`에 남긴다.

## 구조

```
content/
  site.yml               siteName, social
  pages/
    home.kr.md, home.en.md     frontmatter(title, description). 홈 제목·설명이자 OG/RSS/검색 설명의 원천
    about.kr.md, about.en.md   frontmatter(title, description) + 본문. description을 비우면 홈 설명을 쓴다
  posts/<slug>/
    index.kr.md, index.en.md   글. EN은 번역이 있을 때만
    cover.jpg, img-1.png ...   글 이미지 (글과 같은 폴더)
  series/<slug>.yml       시리즈 (제목/설명 kr/en, 표지)
  _templates/post.md      새 글 템플릿
```

## Obsidian에서 쓰기

- Vault(`eddysong-vault/`)에 `drafts/`(비공개 초안)와 `blog/`(이 repo 클론)를 둔다.
- Obsidian 설정 > 파일 및 링크 > 제외된 파일에 repo의 코드/빌드 폴더를 넣어 숨긴다:
  `blog/node_modules`, `blog/dist`, `blog/.astro`, `blog/src`, `blog/public`, `blog/assets`, `blog/scripts`, `blog/tests`.
- 글은 `content/posts/<slug>/index.<lang>.md`. 폴더 이름과 `slug`, 파일 접미사와 `lang`이 같아야 한다.
- 이미지는 글과 같은 폴더에 붙여넣고 `![설명](./image.png)`처럼 상대 경로로 참조한다. 표지는 `cover: ./cover.jpg`.
- 새 글은 `_templates/post.md`를 복사해 쓴다. `draft: true`인 글은 페이지에 나가지 않지만, repo에 올리면 공개되므로 초안은 `drafts/`에 둔다.
- 번역 글은 같은 폴더에 `index.en.md`로 두고 `translationKey`를 KR 글과 같게 한다.
- 시리즈는 `content/series/<slug>.yml`. 표지 이미지를 쓰면 `content/series/`에 두고 `cover: ./<slug>.png`처럼 참조한다.
- 이미지 alt에는 내용을 설명하는 말을 쓴다. "본문 이미지", "image" 같은 자리표시는 `npm run check:content`가 막는다.
- Obsidian CLI는 에이전트가 `npm run vault`로만 쓴다. `obsidian`을 직접 호출하지 않는다.
- 저장한 뒤 `npm run check:content`와 `npm run build`가 통과해야 한다. 규칙을 어기면 검사가 실패한다.
- 새 글과 의미 있는 수정은 프리뷰를 본 뒤 공개한다. Vault의 `blog/` 클론이 프리뷰 브랜치에 있는 동안 Obsidian에서 고친 내용은 그 브랜치에 들어간다. 배포가 끝나면 `main`으로 돌아온다.
