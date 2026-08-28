# Gosu Scheduling

학생별 공부 시간표를 작성하고, 인쇄용 PDF로 저장하며, 클라우드(Supabase)에 백업/공유할 수 있는 웹 기반 스케쥴러입니다.

## 주요 기능

- **기간/요일별 일정 편집**: 달력 기간과 적용 날짜 범위, 대상 요일을 지정해 일정을 입력하면 해당 조건에 맞는 날짜에 자동으로 반영됩니다.
- **드래그 앤 드롭 정렬**: [Sortable.js](https://github.com/SortableJS/Sortable)를 이용해 일정 항목의 순서를 자유롭게 변경할 수 있습니다.
- **글자 크기 / 인쇄 배율 조절**: 일정 글자 크기와 PDF 인쇄 배율을 슬라이더/셀렉트로 실시간 조정할 수 있습니다.
- **JSON 백업/복원**: 작성한 시간표를 JSON 파일로 내보내거나 불러올 수 있습니다.
- **클라우드 저장/불러오기**: 관리자 로그인 후 [Supabase](https://supabase.com/)에 시간표를 저장하고, 학생 이름으로 검색해 목록에서 불러오거나 삭제할 수 있습니다.
- **인쇄/PDF 출력**: 완성된 시간표를 인쇄 최적화 레이아웃으로 출력할 수 있습니다.

## 기술 스택

- HTML / CSS / Vanilla JavaScript (별도 빌드 과정 없음)
- [Supabase JS SDK](https://supabase.com/docs/reference/javascript) — 인증 및 데이터 저장
- [Sortable.js](https://github.com/SortableJS/Sortable) — 드래그 앤 드롭
- Google Fonts (Noto Sans KR)

## 프로젝트 구조

```
├── index.html              # 메인 페이지 (관리자 로그인 + 스케쥴러 UI)
├── css/
│   └── style.css           # 전체 스타일
├── js/
│   ├── script.js           # 스케쥴러 로직 (달력, 일정, 인쇄, 온라인 저장 등)
│   └── supabase-config.js  # Supabase 프로젝트 연결 설정
└── images/                  # 로고 및 파비콘
```

## 실행 방법

별도의 빌드나 패키지 설치 없이 정적 파일만으로 동작합니다.

```bash
git clone git@github.com:SYJ7144/Gosu_scheduling_program.git
cd Gosu_scheduling_program
# 아래 중 편한 방법으로 로컬 서버를 띄워 index.html을 엽니다
npx serve .
# 또는
python3 -m http.server 8000
```

브라우저에서 접속 후, 관리자 계정으로 로그인하면 시간표 편집 화면이 표시됩니다.

## Supabase 설정

`js/supabase-config.js`에 프로젝트 URL과 **publishable(anon) key**가 설정되어 있습니다. 이 키는 클라이언트에 공개되는 것을 전제로 하며, 실제 데이터 접근 제어는 Supabase의 Row Level Security(RLS) 정책으로 관리합니다. 다른 프로젝트에 연결하려면 이 값을 자신의 Supabase 프로젝트 정보로 교체하세요.

```js
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_...';
```

> ⚠️ `service_role`(secret) 키는 절대 클라이언트 코드에 넣지 마세요.

## 만든 사람

made by SYJ
