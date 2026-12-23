/**
 * Google Apps Script 백엔드 (Google Sheets + Claude API 연동용)
 * Script Properties 설정 항목:
 *  - SPREADSHEET_ID: 연동할 Google Sheets ID
 *  - ADMIN_PASSWORD: 교사 대시보드 비밀번호
 *  - CLASS_CODE: 학생 제출용 학급코드
 *  - ANTHROPIC_API_KEY: (선택) AI 세특 초안 생성용 Claude API 키
 */

function doGet(e) {
  const page = (e && e.parameter && e.parameter.page) || "student";
  const file = page === "admin" ? "admin" : "student";
  const title = page === "admin" ? "교사용 대시보드 - 교과 세특 자기평가서" : "교과 세특 자기평가서 작성";
  return HtmlService.createHtmlOutputFromFile(file)
    .setTitle(title)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag("viewport", "width=device-width, initial-scale=1.0");
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");
    const action = payload.action;

    if (action === "submitEvaluation") return jsonResponse(handleSubmitEvaluation(payload));
    if (action === "adminLogin") return jsonResponse(handleAdminData(payload));
    if (action === "generateDraft") return jsonResponse(handleGenerateDraft(payload));
    if (action === "checkForbiddenWords") return jsonResponse(handleCheckForbiddenWords(payload));
    if (action === "saveDraft") return jsonResponse(handleSaveDraft(payload));

    return jsonResponse({ ok: false, error: "알 수 없는 action입니다." });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getProps() {
  return PropertiesService.getScriptProperties();
}

function getSpreadsheet() {
  const id = getProps().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("SPREADSHEET_ID가 Script Properties에 설정되지 않았습니다.");
  return SpreadsheetApp.openById(id);
}

function safeEquals_(a, b) {
  const s1 = String(a || "");
  const s2 = String(b || "");
  if (s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i++) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

function sanitizeCell_(value) {
  const str = String(value ?? "");
  return /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
}

function truncate_(value, maxLen) {
  return String(value ?? "").trim().slice(0, maxLen);
}

function verifyAdmin(password) {
  const saved = getProps().getProperty("ADMIN_PASSWORD");
  if (!saved || !safeEquals_(password, saved)) {
    throw new Error("관리자 인증에 실패했습니다.");
  }
}

function handleSubmitEvaluation(payload) {
  const classCode = getProps().getProperty("CLASS_CODE") || "";
  if (classCode && !safeEquals_(payload.classCode, classCode)) {
    return { ok: false, error: "학급코드가 올바르지 않습니다." };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSpreadsheet().getSheetByName("responses");
    if (!sheet) throw new Error("responses 시트를 찾을 수 없습니다.");

    const now = new Date();
    sheet.appendRow([
      now,
      sanitizeCell_(truncate_(payload.subject, 50)),
      sanitizeCell_(truncate_(payload.class_no, 10)),
      sanitizeCell_(truncate_(payload.student_id, 20)),
      sanitizeCell_(truncate_(payload.name, 30)),
      Math.min(4, Math.max(1, Number(payload.rubric_1) || 1)),
      Math.min(4, Math.max(1, Number(payload.rubric_2) || 1)),
      Math.min(4, Math.max(1, Number(payload.rubric_3) || 1)),
      Math.min(4, Math.max(1, Number(payload.rubric_4) || 1)),
      Math.min(4, Math.max(1, Number(payload.rubric_5) || 1)),
      sanitizeCell_(truncate_(payload.q_topic, 600)),
      sanitizeCell_(truncate_(payload.q_process, 800)),
      sanitizeCell_(truncate_(payload.q_trouble, 600)),
      sanitizeCell_(truncate_(payload.q_reflection, 600)),
      "",
      "",
      ""
    ]);
    return { ok: true, timestamp: now.toISOString() };
  } finally {
    lock.releaseLock();
  }
}

function handleAdminData(payload) {
  verifyAdmin(payload.password);
  const ss = getSpreadsheet();
  const rosterSheet = ss.getSheetByName("roster");
  const respSheet = ss.getSheetByName("responses");

  return {
    ok: true,
    roster: readSheetAsObjects(rosterSheet),
    responses: readSheetAsObjects(respSheet)
  };
}

function handleGenerateDraft(payload) {
  verifyAdmin(payload.password);
  const apiKey = getProps().getProperty("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return { ok: false, error: "ANTHROPIC_API_KEY가 설정되지 않았습니다." };
  }

  const prompt = [
    "너는 고등학교 교과 세부능력 및 특기사항(세특) 작성 전문가야.",
    "아래 학생의 자기평가서를 바탕으로 객관적이고 구체적인 세특 초안을 한국어로 작성해 줘.",
    "규칙: 명사형 종결(~함, ~임, ~드러냄), 과장 금지, 학생의 탐구 과정과 문제 해결 역량 강조, 450~650바이트 내외.",
    `과목: ${payload.subject}`,
    `탐구 주제 및 동기: ${payload.q_topic}`,
    `수행 과정 및 역할: ${payload.q_process}`,
    `어려웠던 점과 해결 과정: ${payload.q_trouble}`,
    `배우고 느낀 점 및 진로 연계: ${payload.q_reflection}`
  ].join("\n");

  const url = "https://api.anthropic.com/v1/messages";
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    payload: JSON.stringify({
      model: "claude-3-5-sonnet-latest",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }]
    }),
    muteHttpExceptions: true
  });
  const data = JSON.parse(res.getContentText());
  const draft =
    data.content && data.content[0] && data.content[0].text
      ? data.content[0].text
      : "";

  return { ok: true, draft };
}

/**
 * Claude API 기반 학생 답변 금지어(기재금지·부적절 표현) 검사
 */
function handleCheckForbiddenWords(payload) {
  const props = getProps();
  const classCode = props.getProperty("CLASS_CODE") || "";
  const adminPw = props.getProperty("ADMIN_PASSWORD") || "";
  const isAuthorized =
    (adminPw && safeEquals_(payload.password, adminPw)) ||
    (classCode && safeEquals_(payload.classCode, classCode));
  if (!isAuthorized) {
    return { ok: false, error: "인증이 필요합니다. (학급코드 또는 관리자 비밀번호 확인)" };
  }

  const apiKey = props.getProperty("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return { ok: false, error: "ANTHROPIC_API_KEY가 설정되지 않았습니다." };
  }

  const customWords = Array.isArray(payload.customWords) && payload.customWords.length
    ? payload.customWords.join(", ")
    : "없음";

  const prompt = [
    "너는 한국 고등학교 교과 세특 자기평가서 검수 전문가야.",
    "아래 학생 답변에서 금지어 또는 부적절한 표현이 포함되었는지 검사해 줘.",
    "검사 기준:",
    "1. 학교생활기록부(NEIS) 기재 금지 표현 (사교육/학원명, 특정 대학·기관명, 외부 대회·수상, 어학시험/자격증, 수능/모의고사 성적 등)",
    "2. 욕설, 비속어, 혐오 표현, 장난성·부적절한 표현",
    `3. 교사 지정 추가 금지어: ${customWords}`,
    "반드시 아래 JSON 형식으로만 응답해 (코드블록 없이 순수 JSON):",
    '{"hasForbidden": true 또는 false, "items": [{"word": "발견된 표현", "category": "기재금지|비속어|사용자금지어", "reason": "짧은 사유", "suggestion": "대체 표현 제안"}]}',
    "--- 학생 답변 ---",
    `Q1(주제): ${payload.q_topic || ""}`,
    `Q2(과정): ${payload.q_process || ""}`,
    `Q3(해결): ${payload.q_trouble || ""}`,
    `Q4(성찰): ${payload.q_reflection || ""}`
  ].join("\n");

  const url = "https://api.anthropic.com/v1/messages";
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    payload: JSON.stringify({
      model: "claude-3-5-sonnet-latest",
      max_tokens: 800,
      messages: [{ role: "user", content: prompt }]
    }),
    muteHttpExceptions: true
  });

  const data = JSON.parse(res.getContentText());
  const rawText =
    data.content && data.content[0] && data.content[0].text
      ? data.content[0].text.trim()
      : "{}";

  try {
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const result = JSON.parse(cleaned);
    return {
      ok: true,
      hasForbidden: Boolean(result.hasForbidden),
      items: Array.isArray(result.items) ? result.items : []
    };
  } catch (e) {
    return { ok: true, hasForbidden: false, items: [], raw: rawText };
  }
}

function handleSaveDraft(payload) {
  verifyAdmin(payload.password);
  const sheet = getSpreadsheet().getSheetByName("responses");
  const values = sheet.getDataRange().getValues();
  for (let i = values.length - 1; i >= 1; i--) {
    if (
      String(values[i][1]) === String(payload.subject) &&
      String(values[i][3]) === String(payload.student_id)
    ) {
      sheet.getRange(i + 1, 15).setValue(payload.ai_draft || "");
      sheet.getRange(i + 1, 16).setValue(payload.final_draft || "");
      sheet.getRange(i + 1, 17).setValue(new Date());
      return { ok: true };
    }
  }
  return { ok: false, error: "해당 학생 응답을 찾을 수 없습니다." };
}

function readSheetAsObjects(sheet) {
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = row[i]));
    return obj;
  });
}

/**
 * 원클릭 시트·헤더 자동 생성 함수
 * Apps Script 편집기 상단에서 setupSheets 선택 후 ▶ 실행
 */
function setupSheets() {
  const ss = getSpreadsheet();
  const defs = {
    roster: ["subject", "class_no", "student_id", "name"],
    responses: [
      "timestamp", "subject", "class_no", "student_id", "name",
      "rubric_1", "rubric_2", "rubric_3", "rubric_4", "rubric_5",
      "q_topic", "q_process", "q_trouble", "q_reflection",
      "ai_draft", "final_draft", "updated_at"
    ],
    config: ["key", "value", "note"]
  };

  Object.keys(defs).forEach((name) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    const headers = defs[name];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
  });

  // 기본 config 안내 행 추가 (비어 있을 때만)
  const configSheet = ss.getSheetByName("config");
  if (configSheet && configSheet.getLastRow() === 1) {
    configSheet.getRange(2, 1, 2, 3).setValues([
      ["subjects", "정보, 인공지능 기초", "담당 과목 목록 (쉼표 구분)"],
      ["prompt_style", "명사형 종결(~함, ~임, ~드러냄)", "AI 세특 초안 작성 규칙"]
    ]);
  }
}

/**
 * 가상 학생 명단(roster) 자동 채우기 함수
 * Apps Script 편집기에서 seedMockRoster 선택 후 ▶ 실행
 */
function seedMockRoster() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("roster");
  if (!sheet) throw new Error("roster 시트를 찾을 수 없습니다. 먼저 setupSheets()를 실행하세요.");

  const mockRows = [
    ["정보", "1", "20101", "김서연"],
    ["정보", "1", "20102", "이준호"],
    ["정보", "1", "20103", "박지민"],
    ["정보", "1", "20104", "최민수"],
    ["정보", "1", "20105", "정하은"],
    ["정보", "2", "20201", "강도윤"],
    ["정보", "2", "20202", "윤서아"],
    ["정보", "2", "20203", "조현우"],
    ["정보", "2", "20204", "한지우"],
    ["정보", "2", "20205", "임예준"],
    ["인공지능 기초", "1", "30101", "송채원"],
    ["인공지능 기초", "1", "30102", "배성민"],
    ["인공지능 기초", "1", "30103", "오수빈"],
    ["인공지능 기초", "1", "30104", "홍태양"]
  ];

  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, mockRows.length, 4).setValues(mockRows);
}
