# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**PREDIVE** — 발표 자료를 업로드하고 XR 시뮬레이션으로 미리 연습할 수 있는 Next.js 앱.  
세션 신청 사이트(Next.js + Supabase) 스펙은 `SPEC.md`에 별도 문서화되어 있으며 향후 구현 예정.

## 기술 스택

- **Framework**: Next.js 16 (App Router)
- **UI**: React 19
- **Language**: TypeScript
- **Styling**: CSS Modules + `globals.css` (Tailwind 미사용)
- **Language setting**: `lang="ko"`

## 개발 명령어

```bash
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드
npm run start    # 프로덕션 서버
npm run lint     # ESLint 검사
```

테스트 프레임워크 없음.

## 아키텍처

### 레이아웃 구조

`src/app/layout.tsx`가 루트 레이아웃을 정의한다. 좌측 `<Sidebar />`와 우측 `<main>`으로 구성된 2-column flex 레이아웃(`app-container`)이 전체 뷰포트를 채운다.

```
app-container (display: flex, 100vh)
├── Sidebar   — 고정 너비 좌측 nav
└── main.main-content — flex: 1, 페이지 콘텐츠
```

### Server / Client Component 구분

| 파일 | 종류 | 이유 |
|------|------|------|
| `src/app/page.tsx` | Server Component | 상태·훅 없음 |
| `src/components/Sidebar.tsx` | Client Component | `usePathname()` 사용 |
| `src/components/PresentationCarousel.tsx` | Client Component | `useState`로 카드 인덱스 관리 |

### 스타일링 규칙

- 전역 리셋·레이아웃: `src/app/globals.css`
- 컴포넌트별 스타일: `*.module.css` (예: `Sidebar.module.css`, `page.module.css`)
- 현재 디자인 테마: 다크 (`#0b1422` 배경, 흰색 텍스트, 파란 계열 accent)
- **SPEC.md의 세션 신청 사이트는 블랙/그레이/화이트 팔레트만 사용**

### 데이터 하드코딩 패턴

`PresentationCarousel.tsx` 내 `presentations` 배열처럼 정적 데이터는 해당 컴포넌트 파일 상단에 직접 선언한다. 세션 신청 사이트에서는 `src/data/sessions.ts`로 분리 예정.

## 컨벤션

- App Router 사용 (`pages/` 디렉토리 사용 안 함)
- 새 페이지: `src/app/<route>/page.tsx` 생성 → `Sidebar.tsx` nav 링크 배열에도 항목 추가
- 컴포넌트: `src/components/` 에 배치, TypeScript로 작성
