# Google Sheets 실제 연동 및 배포 가이드

이 문서는 현재 `localStorage` 가상 데이터 모드로 동작하는 **교과 세특 자기평가서 웹페이지**를 실제 **Google Sheets + Google Apps Script(GAS) + Gemini API** 환경에 연결·배포하는 절차입니다.

---

## 1단계. Google Sheets 준비

1. 새 Google 스프레드시트를 생성합니다.
2. 하단 탭에서 아래 **3개 시트**를 만듭니다. (이름 대소문자 주의)
   - `roster`
   - `responses`
   - `config`
3. 각 시트의 **1행(헤더)**에 아래 컬럼명을 순서대로 입력합니다.

### `roster` (학생 명단)
| A | B | C | D |
| :--- | :--- | :--- | :--- |
| `subject` | `class_no` | `student_id` | `name` |

> 예시: `정보` | `1` | `20101` | `김서연`

### `responses` (제출 응답 및 세특 초안)
| A | B | C | D | E | F~J | K | L | M | N | O | P | Q |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `timestamp` | `subject` | `class_no` | `student_id` | `name` | `rubric_1` ~ `rubric_5` | `q_topic` | `q_process` | `q_trouble` | `q_reflection` | `ai_draft` | `final_draft` | `updated_at` |

### `config` (선택)
- 과목명, 루브릭 문항 설명, AI 프롬프트 가이드 메모용으로 자유롭게 활용합니다.

4. 스프레드시트 URL에서 **문서 ID**를 복사해 둡니다.
   - 예: `https://docs.google.com/spreadsheets/d/`**`<SPREADSHEET_ID>`**`/edit`

---

## 2단계. Google Apps Script 코드 등록

1. 스프레드시트 상단 메뉴 → **확장 프로그램 > Apps Script**를 엽니다.
2. 기본 `Code.gs` 내용을 모두 지우고, 이 프로젝트의 [Code.gs](file:///c:/Users/AI실/Desktop/자기평가서%20웹페이지%20및%20분석/gas/Code.gs) 내용을 복사해 붙여 넣고 저장(`Ctrl+S`)합니다.
3. 좌측 톱니바퀴 **프로젝트 설정 > 스크립트 속성(Script Properties)**에서 아래 속성을 추가합니다.

| 속성 이름 | 값 예시 | 설명 |
| :--- | :--- | :--- |
| `SPREADSHEET_ID` | `1AbC...` | 1단계에서 복사한 스프레드시트 ID |
| `ADMIN_PASSWORD` | `원하는_비밀번호` | 교사용 대시보드 로그인 비밀번호 |
| `CLASS_CODE` | `2026` | 학생 제출용 학급코드 |
| `ANTHROPIC_API_KEY` | `sk-ant-...` | (선택) Anthropic Console에서 발급받은 Claude API 키 |

---

## 3단계. 웹 앱(Web App)으로 배포

1. Apps Script 우측 상단 **배포 > 새 배포** 클릭
2. 유형 선택(톱니바퀴) → **웹 앱** 선택
3. 설정:
   - **실행 사용자**: `나` (교사 본인 계정)
   - **액세스 권한**: `모든 사용자` (학생이 로그인 없이 제출하려면 필수)
4. **배포** 클릭 → 권한 승인(고급 → 안전하지 않음으로 이동 → 허용)
5. 발급된 **웹 앱 URL** (`https://script.google.com/macros/s/.../exec`)을 복사합니다.

---

## 4단계. 프론트엔드 정적 웹 호스팅 (무료)

- **GitHub Pages** 또는 **Netlify Drop**에 아래 4개 파일을 업로드합니다.
  - `index.html`, `admin.html`, `styles.css`, `mock-data.js`
- 업로드 후 발급된 링크 중:
  - 학생용: `https://<주소>/index.html` (학생에게 학급코드와 함께 공유)
  - 교사용: `https://<주소>/admin.html` (교사 본인만 즐겨찾기)

---

## 5단계. 프론트엔드에서 실제 API 연결 시 체크 포인트

프론트엔드에서 GAS 웹 앱 URL로 요청을 보낼 때는 CORS preflight를 피하기 위해 `Content-Type: text/plain;charset=utf-8`을 사용합니다.

```javascript
async function callGas(apiUrl, payload) {
  const res = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}
```

- 학생 제출: `callGas(API_URL, { action: "submitEvaluation", classCode, subject, ... })`
- 교사 로그인/조회: `callGas(API_URL, { action: "adminLogin", password })`
- AI 세특 초안 생성: `callGas(API_URL, { action: "generateDraft", password, subject, q_topic, ... })`
- 초안 저장: `callGas(API_URL, { action: "saveDraft", password, subject, student_id, ai_draft, final_draft })`
