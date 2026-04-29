# Ampersand 세션 신청 사이트 — 스펙 문서

## 1. 프로젝트 개요

Ampersand 학회 회원들이 정해진 일시에 열리는 세션을 조회하고 신청·취소할 수 있는 웹 애플리케이션.  
신청/취소 이력은 Notion에 자동 기록되며, 신청 현황은 실시간으로 반영된다.

---

## 2. 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | Next.js 16 (App Router) |
| 언어 | TypeScript |
| 데이터베이스 | Supabase (PostgreSQL + Realtime) |
| 외부 연동 | Notion API |
| 배포 | Vercel |
| 스타일링 | Tailwind CSS (black/gray/white 팔레트만 사용) |

---

## 3. 아키텍처 개요

```
사용자 브라우저
    │
    ▼
Next.js (Vercel)
├── /app/page.tsx          ← 세션 목록 + 신청 UI
├── /app/api/register      ← 신청 처리 Route Handler
├── /app/api/cancel        ← 취소 처리 Route Handler
└── /data/sessions.ts      ← 세션 데이터 하드코딩

         │ Supabase JS SDK
         ▼
Supabase
├── registrations 테이블   ← 신청 내역 저장
└── Realtime               ← 변경사항 실시간 push

         │ Notion SDK
         ▼
Notion Database            ← 신청/취소 이력 자동 기록
```

---

## 4. 세션 데이터 (하드코딩)

세션 목록은 코드베이스 내 `/src/data/sessions.ts`에서 직접 관리한다.  
새 세션 추가·수정은 이 파일만 편집 후 재배포한다.

```ts
// src/data/sessions.ts

export type Session = {
  id: string;          // 고유 식별자 (slug, e.g. "session-01")
  title: string;       // 세션 제목
  host: string;        // 발표자/진행자 이름
  description: string; // 세션 설명 (1–3문장)
  date: string;        // ISO 8601, e.g. "2025-05-10T14:00:00+09:00"
  location: string;    // 장소, e.g. "공학관 301호"
  capacity: number;    // 최대 신청 인원 (0 = 제한 없음)
};

export const sessions: Session[] = [
  {
    id: "session-01",
    title: "Next.js App Router 딥다이브",
    host: "홍길동",
    description: "Next.js 13+ App Router의 핵심 개념과 실전 패턴을 살펴봅니다.",
    date: "2025-05-10T14:00:00+09:00",
    location: "공학관 301호",
    capacity: 30,
  },
  // ... 세션 추가
];
```

---

## 5. 데이터베이스 스키마 (Supabase)

### 5.1 `registrations` 테이블

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | `uuid` PK default `gen_random_uuid()` | 신청 고유 ID |
| `session_id` | `text` NOT NULL | 세션 ID (`sessions.ts`의 `id`와 일치) |
| `name` | `text` NOT NULL | 신청자 이름 |
| `password_hash` | `text` NOT NULL | bcrypt 해시된 비밀번호 |
| `created_at` | `timestamptz` default `now()` | 신청 일시 |
| `cancelled_at` | `timestamptz` nullable | 취소 일시 (null이면 유효한 신청) |

```sql
create table registrations (
  id            uuid primary key default gen_random_uuid(),
  session_id    text not null,
  name          text not null,
  password_hash text not null,
  created_at    timestamptz not null default now(),
  cancelled_at  timestamptz
);

-- 동일 세션에 같은 이름의 유효 신청이 중복되지 않도록
create unique index unique_active_registration
  on registrations (session_id, name)
  where cancelled_at is null;
```

### 5.2 Row Level Security

- `SELECT`: 누구나 허용 (신청자 이름·수 공개)
- `INSERT` / `UPDATE`: 서버 Route Handler에서 Supabase Service Role Key로만 접근 (클라이언트 직접 접근 차단)

---

## 6. 페이지 구조 및 UI

### 6.1 `/` — 메인 페이지 (세션 목록)

```
┌─────────────────────────────────────────┐
│  AMPERSAND                              │  ← 헤더 (흰 배경 / 검정 텍스트)
├─────────────────────────────────────────┤
│  세션 목록                              │
│                                         │
│  ┌──────────────────────────────────┐   │
│  │  [세션 카드]                      │   │
│  │  제목 / 발표자                    │   │
│  │  날짜 · 장소                      │   │
│  │  신청자 N / 정원 M                │   │  ← 실시간 갱신
│  │  [신청하기 버튼]                  │   │
│  └──────────────────────────────────┘   │
│  ...                                    │
└─────────────────────────────────────────┘
```

**세션 카드 상태 분기**

| 상태 | 표시 |
|------|------|
| 정원 미달, 미신청 | "신청하기" 버튼 활성화 |
| 정원 마감 | "마감" 배지, 버튼 비활성화 |
| 본인 신청 완료 | "신청 완료" 배지, "취소하기" 버튼 노출 |
| 세션 종료(날짜 지남) | "종료된 세션" 배지, 버튼 없음 |

### 6.2 신청 모달 (Sheet / Dialog)

세션 카드의 "신청하기" 클릭 시 인라인 모달 오픈.

```
┌────────────────────────────────┐
│  세션명                    [X] │
│                                │
│  이름  [ ___________________ ] │
│  비밀번호 [ _______________ ]  │
│  (취소 시 필요한 비밀번호입니다)│
│                                │
│            [신청 확인]         │
└────────────────────────────────┘
```

- 이름 + 비밀번호 입력 후 제출
- 에러 메시지: "이미 신청된 이름입니다" / "정원이 마감되었습니다"

### 6.3 취소 모달

"취소하기" 클릭 시 오픈.

```
┌────────────────────────────────┐
│  신청 취소                 [X] │
│                                │
│  이름  [ ___________________ ] │
│  비밀번호 [ _______________ ]  │
│                                │
│         [취소 확인]            │
└────────────────────────────────┘
```

- 이름 + 비밀번호 일치 시에만 취소 처리
- 불일치 시: "이름 또는 비밀번호가 올바르지 않습니다"

---

## 7. API Route Handlers

### 7.1 `POST /api/register`

**Request body**
```json
{
  "sessionId": "session-01",
  "name": "홍길동",
  "password": "1234"
}
```

**처리 순서**
1. `sessions.ts`에서 `sessionId` 유효성 검사
2. 정원 초과 여부 확인 (`cancelled_at IS NULL` 행 수 카운트)
3. 동명 유효 신청 중복 확인
4. `bcrypt.hash(password)` → `registrations` 테이블 INSERT
5. Notion API로 신청 이력 페이지 생성
6. 성공 응답 반환

**Response**
```json
{ "ok": true }
// or
{ "ok": false, "error": "DUPLICATE" | "CAPACITY_FULL" | "SESSION_NOT_FOUND" }
```

### 7.2 `POST /api/cancel`

**Request body**
```json
{
  "sessionId": "session-01",
  "name": "홍길동",
  "password": "1234"
}
```

**처리 순서**
1. `registrations`에서 `session_id + name + cancelled_at IS NULL` 행 조회
2. `bcrypt.compare(password, password_hash)` 검증
3. 일치 시 `cancelled_at = now()` UPDATE
4. Notion API로 취소 이력 업데이트 (기존 페이지에 취소 표시)
5. 성공 응답 반환

**Response**
```json
{ "ok": true }
// or
{ "ok": false, "error": "NOT_FOUND" | "WRONG_PASSWORD" }
```

---

## 8. 실시간 신청 현황

Supabase Realtime을 사용해 `registrations` 테이블의 변경을 클라이언트에 push한다.

```ts
// 클라이언트 컴포넌트에서
const channel = supabase
  .channel("registrations")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "registrations" },
    () => {
      // 세션별 신청자 수 재조회하여 UI 갱신
      refetchCounts();
    }
  )
  .subscribe();
```

- 신청자 이름 목록은 공개 노출 (세션 카드에 "신청자: 홍길동, 김철수…" 형태)
- 신청자 수만 표시할지, 이름 목록을 표시할지는 운영 정책에 따라 결정 (기본: 이름 목록 공개)

---

## 9. Notion 연동

### 9.1 Notion Database 구조

| 컬럼명 | 타입 | 설명 |
|--------|------|------|
| 이름 | Title | 신청자 이름 |
| 세션 | Select | 세션 제목 |
| 상태 | Select | `신청` / `취소` |
| 신청일시 | Date | 신청한 시각 |
| 취소일시 | Date | 취소한 시각 (nullable) |

### 9.2 연동 흐름

**신청 시**
```
POST /api/register 성공
    → notion.pages.create({
        parent: { database_id: NOTION_DB_ID },
        properties: {
          이름: { title: [{ text: { content: name } }] },
          세션: { select: { name: sessionTitle } },
          상태: { select: { name: "신청" } },
          신청일시: { date: { start: new Date().toISOString() } },
        }
      })
```

**취소 시**
```
POST /api/cancel 성공
    → notion.pages.update({
        page_id: notionPageId,   ← registrations 테이블에 notion_page_id 컬럼 추가 저장
        properties: {
          상태: { select: { name: "취소" } },
          취소일시: { date: { start: new Date().toISOString() } },
        }
      })
```

> `notion_page_id` 컬럼을 `registrations` 테이블에 추가해 신청 row와 Notion 페이지를 1:1 연결한다.

### 9.3 Notion 스키마 추가 (`registrations` 테이블)

```sql
alter table registrations add column notion_page_id text;
```

---

## 10. 환경 변수

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # 서버 전용, 클라이언트 노출 금지

# Notion
NOTION_API_KEY=
NOTION_DATABASE_ID=

# 보안
BCRYPT_ROUNDS=10                  # bcrypt 해싱 라운드 (기본 10)
```

---

## 11. 디자인 시스템

### 11.1 컬러 팔레트 (Tailwind)

| 용도 | 클래스 | 설명 |
|------|--------|------|
| 배경 | `bg-white` / `bg-gray-50` | 페이지/카드 배경 |
| 카드 테두리 | `border-gray-200` | 세션 카드 테두리 |
| 본문 텍스트 | `text-gray-900` | 제목 |
| 보조 텍스트 | `text-gray-500` | 날짜, 장소, 설명 |
| 기본 버튼 | `bg-black text-white` | 신청하기 |
| 취소 버튼 | `border border-gray-400 text-gray-700` | 취소하기 (outline) |
| 마감 배지 | `bg-gray-200 text-gray-500` | 정원 마감 상태 |
| 완료 배지 | `bg-black text-white` | 본인 신청 완료 상태 |
| 구분선 | `border-gray-100` | 섹션 구분 |

### 11.2 타이포그래피

- 폰트: `font-sans` (시스템 폰트 스택)
- 헤더 로고: `text-2xl font-bold tracking-tight`
- 세션 제목: `text-lg font-semibold`
- 본문/설명: `text-sm text-gray-500`

### 11.3 레이아웃

- 최대 너비: `max-w-2xl mx-auto` (모바일 우선, 단일 컬럼)
- 세션 카드: 세로 스택, 카드 간 `gap-4`
- 패딩: `px-4 py-6`

---

## 12. 파일 구조

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  ← 세션 목록 (Server Component)
│   ├── api/
│   │   ├── register/route.ts     ← 신청 API
│   │   └── cancel/route.ts       ← 취소 API
│   └── globals.css
├── components/
│   ├── SessionCard.tsx           ← 세션 카드 (Client Component)
│   ├── RegisterModal.tsx         ← 신청 모달
│   └── CancelModal.tsx           ← 취소 모달
├── data/
│   └── sessions.ts               ← 세션 하드코딩 데이터
└── lib/
    ├── supabase.ts               ← Supabase 클라이언트 (server / client 분리)
    ├── notion.ts                 ← Notion 클라이언트 + 헬퍼
    └── password.ts               ← bcrypt 래퍼
```

---

## 13. 배포 (Vercel)

1. GitHub 레포지토리에 푸시
2. Vercel에서 레포 연결 → Next.js 프레임워크 자동 감지
3. Environment Variables에 [섹션 10] 환경 변수 입력
4. Supabase 대시보드 → Authentication → URL Configuration에 Vercel 도메인 추가
5. `main` 브랜치 push 시 자동 배포

---

## 14. 보안 고려사항

| 항목 | 대응 |
|------|------|
| 비밀번호 저장 | bcrypt 해시 (평문 저장 금지) |
| API 직접 접근 | Supabase RLS + Service Role Key는 서버 전용 |
| 환경 변수 | `SUPABASE_SERVICE_ROLE_KEY`, `NOTION_API_KEY`는 `NEXT_PUBLIC_` 접두사 사용 금지 |
| 입력값 검증 | 이름/비밀번호 최대 길이 제한 (name ≤ 50자, password ≤ 100자) |
| Rate Limiting | Vercel Edge Config 또는 미들웨어로 IP당 분당 요청 제한 권장 |

---

## 15. 구현 순서 (권장)

1. **세션 데이터 작성** — `src/data/sessions.ts` 채우기
2. **Supabase 설정** — 테이블 생성, RLS 설정, Realtime 활성화
3. **기본 UI** — 세션 목록 페이지, 카드 컴포넌트
4. **신청 API + 모달** — `POST /api/register`, RegisterModal
5. **실시간 연동** — Supabase Realtime 구독으로 신청 수 갱신
6. **취소 API + 모달** — `POST /api/cancel`, CancelModal
7. **Notion 연동** — 신청/취소 시 Notion DB 기록
8. **배포** — Vercel 환경 변수 설정 후 배포
