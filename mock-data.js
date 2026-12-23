(function () {
  const STORAGE_KEY = "seteuk_eval_responses_v1";
  const API_URL_KEY = "seteuk_gas_api_url_v1";

  function getApiUrl() {
    return (localStorage.getItem(API_URL_KEY) || "").trim();
  }

  function setApiUrl(url) {
    const trimmed = (url || "").trim();
    if (trimmed) {
      localStorage.setItem(API_URL_KEY, trimmed);
    } else {
      localStorage.removeItem(API_URL_KEY);
    }
    return trimmed;
  }

  async function callGas(payload) {
    const url = getApiUrl();
    if (!url) throw new Error("GAS Web App URL이 설정되지 않았습니다.");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return res.json();
  }

  const CONFIG = {
    classCode: "2026",
    adminPassword: "teacher2026",
    subjects: ["정보", "인공지능 기초"],
    rubrics: [
      { id: "rubric_1", label: "핵심 개념 이해", desc: "수업에서 다룬 핵심 개념과 원리를 정확히 이해하고 설명할 수 있다." },
      { id: "rubric_2", label: "탐구 설계 능력", desc: "스스로 탐구 주제를 정하고 문제 해결 과정을 논리적으로 설계했다." },
      { id: "rubric_3", label: "문제 해결 및 구현", desc: "적절한 도구·알고리즘을 활용하여 문제를 끝까지 해결했다." },
      { id: "rubric_4", label: "협력 및 의사소통", desc: "모둠 활동에서 의견을 존중하고 자신의 아이디어를 명확히 전달했다." },
      { id: "rubric_5", label: "성찰 및 진로 연계", desc: "활동 결과를 돌아보고 향후 학습 및 진로와 연결하여 확장했다." }
    ],
    scaleLabels: [
      { value: 4, text: "매우 그렇다 (4)" },
      { value: 3, text: "그렇다 (3)" },
      { value: 2, text: "보통이다 (2)" },
      { value: 1, text: "노력 필요 (1)" }
    ]
  };

  const ROSTER = [
    // 정보 - 1반 (5명)
    { subject: "정보", class_no: "1", student_id: "20101", name: "김서연" },
    { subject: "정보", class_no: "1", student_id: "20102", name: "이준호" },
    { subject: "정보", class_no: "1", student_id: "20103", name: "박지민" },
    { subject: "정보", class_no: "1", student_id: "20104", name: "최민수" },
    { subject: "정보", class_no: "1", student_id: "20105", name: "정하은" },
    // 정보 - 2반 (5명)
    { subject: "정보", class_no: "2", student_id: "20201", name: "강도윤" },
    { subject: "정보", class_no: "2", student_id: "20202", name: "윤서아" },
    { subject: "정보", class_no: "2", student_id: "20203", name: "조현우" },
    { subject: "정보", class_no: "2", student_id: "20204", name: "한지우" },
    { subject: "정보", class_no: "2", student_id: "20205", name: "임예준" },
    // 인공지능 기초 - 1반 (4명)
    { subject: "인공지능 기초", class_no: "1", student_id: "30101", name: "송채원" },
    { subject: "인공지능 기초", class_no: "1", student_id: "30102", name: "배성민" },
    { subject: "인공지능 기초", class_no: "1", student_id: "30103", name: "오수빈" },
    { subject: "인공지능 기초", class_no: "1", student_id: "30104", name: "홍태양" }
  ];

  const SEED_RESPONSES = [
    {
      timestamp: "2026-12-22 14:12",
      subject: "정보",
      class_no: "1",
      student_id: "20101",
      name: "김서연",
      rubric_1: 4, rubric_2: 4, rubric_3: 4, rubric_4: 3, rubric_5: 4,
      q_topic: "교내 급식 잔반 데이터를 활용한 요일별·메뉴별 잔반량 예측 및 분석 탐구를 진행함. 환경 동아리 활동 중 버려지는 음식물 쓰레기 문제에 관심이 생겨 선정함.",
      q_process: "파이썬 pandas 라이브러리로 한 학기 급식 데이터를 전처리하고, 결측치를 보정한 뒤 matplotlib으로 요일별·메뉴별 시각화 그래프를 직접 작성함. 팀에서 데이터 정제와 시각화 코드를 담당함.",
      q_trouble: "날짜 형식이 통일되지 않아 그래프 x축이 뒤섞이는 문제가 발생함. datetime 형식으로 일괄 변환하고 주 단위 평균을 계산해 가독성을 높였음.",
      q_reflection: "데이터 분석에서 전처리 과정이 결과의 신뢰도를 좌우한다는 점을 깨달음. 향후 환경공학과 진학 후 스마트 자원 관리 시스템을 연구해 보고 싶음.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-22 14:25",
      subject: "정보",
      class_no: "1",
      student_id: "20102",
      name: "이준호",
      rubric_1: 3, rubric_2: 4, rubric_3: 3, rubric_4: 4, rubric_5: 3,
      q_topic: "학교 도서관 도서 대출 기록을 분석하여 학년별 인기 도서 추천 알고리즘을 간단히 구현하는 프로젝트를 진행함.",
      q_process: "장르별 대출 빈도를 딕셔너리 자료구조로 집계하고, 사용자가 선호 장르를 입력하면 상위 3권을 추천하는 콘솔 프로그램을 작성함. 발표 자료 제작과 시연도 맡음.",
      q_trouble: "대출 건수가 동일한 도서가 정렬될 때 순서가 바뀌는 문제가 있었는데, 출판 연도와 가나다순을 보조 정렬 기준으로 추가해 해결함.",
      q_reflection: "기본적인 자료구조만으로도 실생활 문제를 해결할 수 있다는 자신감을 얻었으며, 협업 필터링 알고리즘을 추가로 학습하고 싶음.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-22 15:03",
      subject: "정보",
      class_no: "1",
      student_id: "20103",
      name: "박지민",
      rubric_1: 4, rubric_2: 3, rubric_3: 4, rubric_4: 4, rubric_5: 4,
      q_topic: "시각장애인을 위한 간단한 웹 접근성 체크리스트 및 대체텍스트 자동 점검 도구를 탐구함.",
      q_process: "HTML img 태그의 alt 속성 누락 여부를 검사하는 자바스크립트 코드를 작성하고, 실제 학교 홈페이지 구조를 예시로 개선 방안을 정리함.",
      q_trouble: "동적으로 생성되는 이미지 요소가 초기 검사에서 빠지는 문제를 발견해, 페이지 로드 완료 이벤트 이후 다시 탐색하도록 수정함.",
      q_reflection: "기술은 편리함뿐 아니라 모두를 포용해야 한다는 점을 배움. UX 디자인과 웹 프론트엔드 진로를 함께 탐색할 계획임.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-22 16:18",
      subject: "정보",
      class_no: "2",
      student_id: "20201",
      name: "강도윤",
      rubric_1: 3, rubric_2: 3, rubric_3: 3, rubric_4: 4, rubric_5: 3,
      q_topic: "우리 반 시험 일정과 수행평가 마감을 한눈에 정리하는 정적 웹 대시보드 제작에 참여함.",
      q_process: "CSS Grid 레이아웃으로 달력형 UI를 구성하고, 중요도별 색상 태그 기능을 구현함. 모둠원들과 주기적으로 피드백을 주고받으며 디자인을 다듬음.",
      q_trouble: "모바일 화면에서 표가 잘리는 문제가 있었으나 미디어 쿼리를 적용해 카드형으로 전환되도록 개선함.",
      q_reflection: "사용자 입장에서 화면을 설계하는 중요성을 이해했고, 반응형 웹 기술을 더 깊이 익히고 싶음.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-22 16:40",
      subject: "정보",
      class_no: "2",
      student_id: "20202",
      name: "윤서아",
      rubric_1: 4, rubric_2: 4, rubric_3: 3, rubric_4: 3, rubric_5: 4,
      q_topic: "암호학의 기초인 시저 암호와 치환 암호의 보안 취약점을 분석하고 파이썬으로 빈도수 공격을 시뮬레이션함.",
      q_process: "영문 기사 텍스트에 시저 암호를 적용한 뒤, 알파벳 출현 빈도 분석만으로 키를 추정해 복호화하는 프로그램을 제작함.",
      q_trouble: "특수문자와 공백이 빈도 계산에 포함되어 오차가 발생했으나, 알파벳만 필터링하는 조건문을 추가해 정확도를 높임.",
      q_reflection: "현대 암호 기술의 필요성을 체감했으며 정보보안 전문가 진로에 대한 목표가 뚜렷해짐.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-22 17:05",
      subject: "정보",
      class_no: "2",
      student_id: "20204",
      name: "한지우",
      rubric_1: 3, rubric_2: 3, rubric_3: 2, rubric_4: 4, rubric_5: 3,
      q_topic: "디지털 발자국과 개인정보 유출 사례를 조사하고, 안전한 비밀번호 생성 규칙을 안내하는 카드뉴스 웹페이지를 만듦.",
      q_process: "실제 사례 조사와 문구 작성을 담당하고, 모둠원과 함께 HTML 구조에 배치함. 발표 시간에 청중 질의응답을 주도함.",
      q_trouble: "내용이 너무 길어 가독성이 떨어졌으나 핵심 키워드 중심으로 요약하고 아이콘을 배치해 전달력을 높임.",
      q_reflection: "정보 윤리가 일상생활에서 얼마나 중요한지 실감함. 미디어·커뮤니케이션 분야와 디지털 리터러시를 연계해 탐구하고 싶음.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-23 09:15",
      subject: "인공지능 기초",
      class_no: "1",
      student_id: "30101",
      name: "송채원",
      rubric_1: 4, rubric_2: 4, rubric_3: 4, rubric_4: 4, rubric_5: 4,
      q_topic: "Teachable Machine을 활용해 교내 분리배출 품목(페트병, 캔, 종이팩) 이미지 분류 모델을 제작함.",
      q_process: "품목별 60장 이상의 이미지를 다양한 각도와 조명에서 직접 촬영해 학습 데이터를 구축하고, 웹캠 실시간 분류 테스트와 혼동 행렬 분석을 수행함.",
      q_trouble: "투명 페트병과 유리병의 오분류가 잦아 배경이 단순한 사진 대신 실제 분리배출함 주변 환경 데이터를 추가해 재학습시켜 정확도를 개선함.",
      q_reflection: "AI 모델의 성능은 알고리즘만큼 데이터의 다양성과 품질에 달려 있음을 체득함. 인공지능 윤리와 편향성 문제까지 탐구를 확장하고 싶음.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-23 09:42",
      subject: "인공지능 기초",
      class_no: "1",
      student_id: "30102",
      name: "배성민",
      rubric_1: 3, rubric_2: 4, rubric_3: 3, rubric_4: 3, rubric_5: 4,
      q_topic: "교내 민원 건의함 문장 데이터를 감성 분석하여 긍정/부정/중립으로 분류하는 자연어 처리 미니 프로젝트를 수행함.",
      q_process: "학생들이 자주 쓰는 표현 100개를 수집·라벨링하고, 키워드 가중치 기반 분류기와 간단한 머신러닝 모델의 결과를 비교 분석함.",
      q_trouble: "반어법이나 줄임말('좋네요 ㅋ')을 긍정으로 오분류하는 한계를 발견하고, 문맥 기반 모델의 필요성을 보고서에 정리함.",
      q_reflection: "자연어 처리의 어려움과 재미를 동시에 느낌. 향후 컴퓨터공학 및 언어학 융합 분야를 탐색해 보고 싶음.",
      ai_draft: "",
      final_draft: ""
    },
    {
      timestamp: "2026-12-23 10:11",
      subject: "인공지능 기초",
      class_no: "1",
      student_id: "30103",
      name: "오수빈",
      rubric_1: 4, rubric_2: 3, rubric_3: 3, rubric_4: 4, rubric_5: 3,
      q_topic: "인공지능 추천 알고리즘의 필터 버블 현상을 주제로 설문조사와 해결 방안을 탐구함.",
      q_process: "학생 30명을 대상으로 영상 플랫폼 추천 경험 설문을 진행하고, 결과를 시각화해 알고리즘 투명성의 중요성을 발표함.",
      q_trouble: "설문 응답 수가 적어 일반화가 어려운 점을 보완하기 위해 추가 인터뷰 사례 5건을 함께 분석함.",
      q_reflection: "AI 기술을 비판적으로 수용하고 인간 중심적으로 설계해야 한다는 시각을 기름.",
      ai_draft: "",
      final_draft: ""
    }
  ];

  function loadResponses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_RESPONSES));
        return SEED_RESPONSES.slice();
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : SEED_RESPONSES.slice();
    } catch (e) {
      return SEED_RESPONSES.slice();
    }
  }

  function saveResponses(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function addResponse(record) {
    const list = loadResponses();
    list.unshift(record);
    saveResponses(list);
    return list;
  }

  function updateDraft(subject, studentId, aiDraft, finalDraft) {
    const list = loadResponses();
    const idx = list.findIndex(
      (r) => r.subject === subject && String(r.student_id) === String(studentId)
    );
    if (idx !== -1) {
      if (aiDraft !== undefined) list[idx].ai_draft = aiDraft;
      if (finalDraft !== undefined) list[idx].final_draft = finalDraft;
      list[idx].updated_at = formatNow();
      saveResponses(list);
      return list[idx];
    }
    return null;
  }

  function resetMockData() {
    saveResponses(SEED_RESPONSES.slice());
    return SEED_RESPONSES.slice();
  }

  function formatNow() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function calcNeisBytes(text) {
    let bytes = 0;
    for (const ch of text || "") {
      bytes += ch.charCodeAt(0) > 127 ? 3 : 1;
    }
    return bytes;
  }

  function generateMockDraft(r) {
    const avg =
      (Number(r.rubric_1) +
        Number(r.rubric_2) +
        Number(r.rubric_3) +
        Number(r.rubric_4) +
        Number(r.rubric_5)) /
      5;

    const strength =
      avg >= 3.6
        ? "핵심 개념을 깊이 이해하고 주도적으로 탐구를 설계하는 역량이 매우 우수함."
        : avg >= 3.0
        ? "교과 핵심 개념을 성실히 익히고 탐구 과정에 적극적으로 참여하는 태도를 보임."
        : "기초 개념을 바탕으로 탐구 활동에 꾸준히 참여하며 점진적으로 성장하는 모습을 보임.";

    const firstSentence = (s) => {
      if (!s) return "";
      return s.trim().replace(/[.!?]+$/, "");
    };

    const topic = firstSentence(r.q_topic);
    const process = firstSentence(r.q_process);
    const trouble = firstSentence(r.q_trouble);
    const reflection = firstSentence(r.q_reflection);

    return `${topic} 활동에서 높은 관심을 보임. ${process} 과정을 통해 실무적인 문제 해결 능력을 기름. 특히 ${trouble} 등 시행착오를 스스로 진단하고 개선하는 집요함이 돋보임. ${reflection} 등 향후 진로와 교과 역량을 연계하여 확장하려는 의지를 드러내며, ${strength}`;
  }

  window.SeteukStore = {
    CONFIG,
    ROSTER,
    getApiUrl,
    setApiUrl,
    callGas,
    loadResponses,
    saveResponses,
    addResponse,
    updateDraft,
    resetMockData,
    formatNow,
    calcNeisBytes,
    generateMockDraft
  };
})();
