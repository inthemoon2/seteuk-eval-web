# TRD: 교과 세특 자기평가서 웹페이지 및 분석 시스템

## 1. 시스템 아키텍처
별도 서버 구축 없이 **정적 웹 프론트엔드 + Google Apps Script(GAS) 웹앱 API + Google Sheets DB**로 구성한다.

```text
[학생 브라우저 (HTML/CSS/JS)] ──POST (submit)──┐
                                              ├──> [Google Apps Script Web App] <──> [Google Sheets DB]
[교사 브라우저 (HTML/CSS/JS)] ──POST (admin)───┘              │
                                                              └──> [AI API (Gemini 등, 선택적 연동)]
```

## 2. 기술 스택
| 계층 | 기술 | 선정 사유 |
| :--- | :--- | :--- |
| **프론트엔드** | HTML5, CSS3, Vanilla JS (ES6+) | 빌드 과정 없이 가볍고 정적 호스팅(GitHub Pages / Netlify / GAS HTML Service)에 즉시 배포 가능 |
| **차트/시각화** | Chart.js (CDN) | 경량, 반응형, 루브릭 분포 및 제출률 차트 구현 용이 |
| **백엔드/API** | Google Apps Script (Web App) | 무료, Google Sheets와 네이티브 연동, `PropertiesService`로 시크릿 안전 보관 |
| **데이터베이스** | Google Sheets | 교사가 직접 열람·백업·편집 가능, 엑셀/CSV 호환성 최고 |
| **AI 연동** | Gemini API (REST `UrlFetchApp`) | GAS에서 서버 사이드로 호출하여 교사의 API 키를 클라이언트에 노출하지 않음 |

## 3. 환경 변수 및 시크릿 관리
Google Apps Script의 `Project Settings > Script Properties`에 저장한다.
- `ADMIN_PASSWORD_HASH` (또는 `ADMIN_PASSWORD`): 교사 대시보드 접근용 비밀번호
- `CLASS_CODE`: 학생 제출 시 확인하는 학급코드(과목별 분리 가능)
- `SPREADSHEET_ID`: 연동할 Google Sheets 문서 ID
- `GEMINI_API_KEY`: 세특 초안 생성용 AI API 키 (미설정 시 프론트엔드에서 안내 및 수동 편집/프롬프트 복사 기능으로 폴백)

## 4. API 엔드포인트 설계 (GAS Web App 단일 URL, `action` 분기)
CORS 이슈를 최소화하기 위해 `POST` 요청 시 `Content-Type: text/plain;charset=utf-8`로 JSON 문자열을 전송한다.

| Action | 인증 | 설명 |
| :--- | :--- | :--- |
| `getMeta` | 공개 | 담당 과목 목록, 루브릭 문항, 서술형 문항 정의 반환 |
| `submitEvaluation` | `classCode` | 학생 자기평가서 유효성 검증 후 `responses` 시트에 행 추가 |
| `adminLogin` | `password` | 교사 비밀번호 검증 및 대시보드 초기 데이터(응답/명단/통계) 반환 |
| `generateDraft` | `password` | 지정 학생 응답을 기반으로 AI 세특 초안 생성 후 결과 반환 및 시트 저장 |
| `saveDraft` | `password` | 교사가 수정한 세특 초안을 `responses` 시트 해당 행에 저장 |

## 5. 핵심 기술 고려사항
1. **동시성 제어 (학생 동시 제출)**
   - 수업 시간에 여러 학생이 동시에 제출할 수 있으므로, `submitEvaluation` 내에서 `LockService.getScriptLock()`을 사용하여 최대 10초 대기 후 시트에 `appendRow`를 수행해 행 덮어쓰기를 방지한다.
2. **중복 제출 처리**
   - 동일 `(과목, 학번)`으로 재제출 시, 기본 정책은 새 행을 추가하고 타임스탬프 기준 최신 응답을 대시보드에 표시(또는 기존 행 업데이트 옵션 선택 가능).
3. **세특 바이트 수 계산**
   - NEIS 기준 한글 3byte, 영문/숫자/공백 1byte로 프론트엔드에서 실시간 계산하여 교사에게 표시한다.
4. **보안**
   - `adminLogin` 외의 모든 관리자 액션은 매 요청마다 비밀번호(또는 GAS `CacheService`에 저장된 단기 세션 토큰)를 검증한다.
   - 학생 제출 데이터 렌더링 시 `textContent` 또는 HTML 이스케이프를 적용하여 XSS를 방지한다.
