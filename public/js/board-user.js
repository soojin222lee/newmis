// ============================================================
//  게시판 — 공지사항 · Q&A (사용자 화면)  — 담당: 남주
//
//  [2026.12.30] AS-IS base-front 를 옮김
//    · 공지사항 목록 · 상세   /base/user/board/notice/NoticeList · NoticeView
//    · Q&A 목록 · 등록 · 상세 /base/user/board/qna/QnaList · QnaRegistration(QuestionStorage) · QnaView
//  공유 파일은 index.html 스크립트 1줄만 고친다. 화면 칸 · 라우트 · 레일 버튼은 이 파일이 실행될 때
//  스스로 끼워 넣는다(CLAUDE.md 우회 기법 1 · 4, 업무함 approval-taskbox.js 와 같은 방식).
//    · 화면 칸   : .content 에 <div class="screen" id="s-board"> 추가
//    · 라우트    : SCREEN_ROUTES['s-board'] = 'board' · ROUTE_ACTIONS['board'] → showBoard()
//    · 레일      : v2AppRailHtml 데코레이터 — 유틸 줄에 [공지 · Q&A] (안 읽은 새 공지 N 배지)
//                  같은 자리에 있던 [AI 네비게이터] 버튼과 오른쪽 아래 AI 동그라미(#ai-chat-fab)는 뺌
//                  — 상단 오른쪽 [✦ AI에게 물어보기]와 겹침 (12/30 결정)
//    · 메인 팝업 : showMain 데코레이터 — 메인팝업 Y 인 공지를 메인에 들어올 때 팝업으로 (오늘 하루 보지 않기)
//
//  데이터: 관리자 목업(admin-asis.js, 별도 페이지 admin.html)과 같은 localStorage 키(budgetai.admin.asis.v1)의
//  notice · qna 를 읽고 쓴다 → 사용자가 올린 질문이 관리자 > 게시판 · 자료 관리 > Q&A 에 뜨고,
//  관리자가 단 답변이 여기 보인다. 저장된 것이 없으면 관리자 목업과 같은 글로 시작한다.
//
//  AS-IS 와 같게
//    · 공지 목록: 구분 · 제목 검색, 칸 구분 · 제목 · 조직 · 작성자 · 등록일 · 조회수, 10건씩. 제목을 누르면 상세(조회수 +1)
//    · 공지 상세: 구분 칩 · 제목 · 조직 · 작성자 · 등록일시 · 본문 · 첨부파일 · [목록]
//    · Q&A 목록: 구분 · 상태 · 제목 · 작성자 검색, [등록], 15건씩. 비공개 글(자물쇠 아이콘)과 답변예정 글은 작성자만 열림
//    · Q&A 등록: 구분 · 제목 · 공개여부 · 내용(Toast UI Editor WYSIWYG 475px · 기본 문구) · 첨부(여러 개) · 안내 문구 3줄 · [삭제(수정 때)] [저장] [취소] · 저장 확인 팝업 → 목록
//      답변 전 내 질문은 상세 없이 바로 이 입력 화면(QnaView saveQuestionMode). 본문 표시는 Toast UI Viewer. 편집기 · 뷰어는 관리자 목업과 같은 CDN 3.2.2 · 마크다운
//  관리자 쪽 결정(12/02)과 맞춤
//    · 구분 = 문의 유형(사용 방법 문의 · 데이터 확인 요청 · 오류 신고 · 권한 · 계정 요청 · 개선 요청 · 기타)
//    · 상태 = 답변예정 · 답변완료 2가지
//    · AS-IS 의 작성자 댓글 1회 왕복(사용자 댓글 → 댓글 답변)은 뺌 — 더 물을 것은 새 질문으로
//  AS-IS 에 없던 것
//    · 레일 배지(최근 7일 공지 중 안 읽은 건수) · 메인팝업 '오늘 하루 보지 않기' (AS-IS 메인 소스가 없어 제 해석)
// ============================================================

var BDU_KEY = 'budgetai.admin.asis.v1';        // 관리자 목업과 같은 저장소
var BDU_READ_KEY = 'bdu.read.v1';              // 읽은 공지 id
var BDU_POP_KEY = 'bdu.popHide.v1';            // 메인팝업 '오늘 하루 보지 않기' { id: 'YYYY-MM-DD' }
var BDU_NOTICE_TYPES = ['공지', '작업공지', '안내', '긴급작업공지'];
var BDU_QNA_TYPES = ['사용 방법 문의', '데이터 확인 요청', '오류 신고', '권한 · 계정 요청', '개선 요청', '기타'];
var BDU_QNA_STATES = ['답변예정', '답변완료'];
var BDU_SIZE = { notice: 10, qna: 15 };        // AS-IS 페이지 크기

// 화면 상태
var bduTab = 'notice';                         // 'notice' | 'qna'
var bduView = { notice: { mode: 'list', id: null }, qna: { mode: 'list', id: null } };   // mode: list | detail | form
var bduPage = { notice: 1, qna: 1 };
var BDU_Q0 = { notice: { type: '', title: '' }, qna: { type: '', state: '', title: '', writer: '' } };
var bduQ = { notice: Object.assign({}, BDU_Q0.notice), qna: Object.assign({}, BDU_Q0.qna) };          // 입력 중
var bduQApplied = { notice: Object.assign({}, BDU_Q0.notice), qna: Object.assign({}, BDU_Q0.qna) };   // [조회]로 걸린 조건
var bduAtt = [];                               // 질문 등록 · 수정 중 첨부(저장 전)
var bduEditId = null;                          // 질문 수정 중이면 그 id

function bduEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function bduToast(m) { if (typeof showToast === 'function') showToast(m); }
function bduPad(n) { return ('0' + n).slice(-2); }
function bduToday() { var d = new Date(); return d.getFullYear() + '-' + bduPad(d.getMonth() + 1) + '-' + bduPad(d.getDate()); }
function bduNow() { var d = new Date(); return bduToday() + ' ' + bduPad(d.getHours()) + ':' + bduPad(d.getMinutes()); }
function bduNum(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
function bduSize(b) { b = Number(b) || 0; return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function bduMe() {   // 로그인 사용자(목업) — 레일 사용자 칸과 같은 사람
  var u = (typeof homeUserNow === 'function') ? homeUserNow() : { name: '이봄', role: 'PM' };
  return { name: u.name, role: u.role, org: 'NOVA PMO팀' };
}
function bduBr(s) { return bduEsc(s).replace(/\n/g, '<br>'); }

// ── 데이터 (관리자 목업과 같은 저장소) ──
var BDU = { notice: [], qna: [] };
function bduSeedNotice() {   // admin-asis.js AAS_DEF.notice + admin-asis-board.js abdSeed 와 같은 글
  var rows = [
    ['긴급작업공지', '11/29(토) 02:00~06:00 시스템 정기 점검', 'Y', '데이터플랫폼팀', '배준우', '2026-11-25', 412, '점검 시간 동안 로그인이 제한됩니다.\n\n점검 대상: 예산관리 시스템 전체\n점검 시간: 11/29(토) 02:00 ~ 06:00\n점검 중에는 로그인과 저장이 되지 않습니다. 작업 중인 내용은 점검 전에 저장해 주세요.'],
    ['공지', '2026년 12월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-11-20', 286, '12월 마감은 12/26(금) 18시입니다.\n\n마감 뒤에는 12월 계획을 고칠 수 없습니다. 변경이 필요하면 마감 전에 원가조정에서 결재를 올려 주세요.'],
    ['안내', '원가조정 화면 Agent 제안 기능 사용 안내', 'N', 'AX ERP사업부 1팀', '신성호', '2026-11-12', 198, '예산 조정안 카드의 출처 태그를 확인하세요.\n\nAgent 가 만든 조정안은 카드 오른쪽 위에 출처(SCM · 구매 · CRM)가 붙습니다. [이대로 반영]을 누르면 원가조정 초안에 들어갑니다.'],
    ['작업공지', 'ERP 환율 연동 배치 시간 변경', 'N', '데이터플랫폼팀', '배준우', '2026-10-30', 77, '매일 07:00 → 06:30 으로 변경됩니다.'],
    ['공지', '2026년 하반기 프로젝트 원가 점검 일정', 'N', '재무팀', '고현수', '2026-10-21', 154, ''], ['안내', 'PO 발행 후 실적 반영 시점 안내', 'N', '구매팀', '이수빈', '2026-10-14', 203, ''],
    ['작업공지', '결재 시스템 연동 점검(10/11)', 'N', '데이터플랫폼팀', '배준우', '2026-10-08', 66, ''], ['공지', '추석 연휴 기간 시스템 운영 안내', 'N', '데이터플랫폼팀', '배준우', '2026-09-26', 341, ''],
    ['안내', '프로젝트 개설 신청서 작성 가이드 개정', 'N', 'AX ERP사업부 1팀', '신성호', '2026-09-15', 118, ''], ['공지', '9월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-09-03', 260, ''],
    ['작업공지', '원가현황 화면 성능 개선 배포(8/30)', 'N', '데이터플랫폼팀', '배준우', '2026-08-27', 92, ''], ['안내', '외주비 업체별 예산 입력 방법 안내', 'N', 'AX ERP사업부 2팀', '장재호', '2026-08-19', 175, ''],
    ['공지', '8월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-08-04', 248, ''], ['긴급작업공지', '7/25(금) 긴급 서버 점검', 'N', '데이터플랫폼팀', '배준우', '2026-07-24', 389, ''],
    ['안내', 'AI 레포트 화면 오픈 안내', 'N', '데이터사업부', '오세린', '2026-07-15', 422, ''], ['공지', '7월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-07-02', 233, ''],
    ['안내', '권한 신청 절차 변경 안내', 'N', '데이터플랫폼팀', '한민석', '2026-06-20', 137, ''], ['작업공지', 'ERP 계정과목 동기화 배치 추가', 'N', '데이터플랫폼팀', '배준우', '2026-06-10', 58, ''],
  ];
  var n = rows.length;
  return rows.map(function (x, i) {
    var r = { id: 1000 + n - i, type: x[0], title: x[1], pop: x[2], org: x[3], writer: x[4], date: x[5], views: x[6], body: x[7] || (x[1] + ' — 자세한 내용은 첨부를 확인하세요.'), start: '', files: [] };
    if (r.type === '긴급작업공지' && r.pop === 'Y') { r.start = '2026-11-26'; r.files = [{ name: '정기점검_안내.pdf', size: 248320 }]; }
    return r;
  });
}
function bduSeedQna() {      // admin-asis.js AAS_DEF.qna + abdSeed 를 관리자 쪽 변환(문의 유형 · 상태 2가지)까지 끝낸 모양으로
  var rows = [
    ['데이터 확인 요청', '외주비 PO가 원가현황에 안 보입니다', 'AX ERP사업부 2팀', '장재호', '2026-11-26', 14, 'PO 발행 후 하루가 지났는데 실적에 반영되지 않습니다.', '', true],
    ['사용 방법 문의', 'P레벨 단가가 바뀌면 계획 MM 금액도 바뀌나요?', 'AX ERP사업부 1팀', '윤가은', '2026-11-21', 31, '단가 변경 시점 이후 계획에도 적용되는지 궁금합니다.', '적용일 이후 월부터 새 단가로 다시 계산됩니다. 적용일 전 월의 계획 금액은 그대로입니다.', true],
    ['권한 · 계정 요청', '데이터 다운로드 권한 요청', '데이터사업부', '한민석', '2026-11-18', 9, '원가현황 엑셀 다운로드가 안 됩니다.', '', false],
    ['데이터 확인 요청', '투자 프로젝트 종료 후 실적 수정 가능 여부', '재무팀', '정다희', '2026-11-04', 22, '종료된 투자 프로젝트의 실적을 정정해야 합니다.', '', true],
    ['사용 방법 문의', '계획 MM 엑셀 업로드 양식 문의', 'AX ERP사업부 1팀', '윤가은', '2026-10-30', 18, '계획 MM 엑셀 업로드 양식 문의에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['오류 신고', '원가현황 화면이 느립니다', '데이터사업부', '한민석', '2026-10-24', 25, '원가현황 화면이 느립니다에 대해 알려 주세요.', '', true],
    ['사용 방법 문의', '인력추정 기준 연차 문의', 'AX ERP사업부 2팀', '장재호', '2026-10-17', 12, '인력추정 기준 연차 문의에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['개선 요청', '실행예산 버전 비교 방법', '재무팀', '정다희', '2026-10-09', 33, '실행예산 버전 비교 방법에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['사용 방법 문의', '투자 프로젝트 예산 이월 가능 여부', '재무팀', '정다희', '2026-09-29', 21, '투자 프로젝트 예산 이월 가능 여부에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['오류 신고', '외주 업체 추가가 안 됩니다', 'AX ERP사업부 2팀', '장재호', '2026-09-22', 16, '외주 업체 추가가 안 됩니다에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['권한 · 계정 요청', '로그인 후 메뉴가 안 보입니다', '데이터사업부', '오세린', '2026-09-12', 40, '로그인 후 메뉴가 안 보입니다에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['데이터 확인 요청', '경비 실적 반영 기준일 문의', 'AX ERP사업부 1팀', '윤가은', '2026-09-03', 27, '경비 실적 반영 기준일 문의에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['사용 방법 문의', 'P레벨 기준 변경 시 반영 시점', 'AX ERP사업부 1팀', '신성호', '2026-08-25', 19, 'P레벨 기준 변경 시 반영 시점에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['사용 방법 문의', '프로젝트 종료 신청 취소 방법', 'AX ERP사업부 2팀', '장재호', '2026-08-14', 23, '프로젝트 종료 신청 취소 방법에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['오류 신고', '엑셀 다운로드 파일이 깨집니다', '데이터사업부', '한민석', '2026-08-05', 31, '엑셀 다운로드 파일이 깨집니다에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['사용 방법 문의', '투자 심의 자료 첨부 위치', '재무팀', '정다희', '2026-07-28', 14, '투자 심의 자료 첨부 위치에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
    ['권한 · 계정 요청', '재료비 계획 수정 권한 문의', 'AX ERP사업부 1팀', '윤가은', '2026-07-16', 20, '재료비 계획 수정 권한 문의에 대해 알려 주세요.', '안내드린 방법으로 처리해 주세요.', true],
  ];
  var m = rows.length;
  return rows.map(function (x, i) {
    var r = { id: 500 + m - i, type: x[0], title: x[1], org: x[2], writer: x[3], date: x[4], views: x[5], q: x[6], a: x[7], state: x[7] ? '답변완료' : '답변예정', files: [], open: true, qOpen: x[8] !== false };
    r.at = r.date + ' 09:' + bduPad(i % 60);
    if (r.a) { r.aBy = '배준우'; r.aOrg = '데이터플랫폼팀'; r.aAt = r.date + ' 17:20'; }
    if (r.title.indexOf('외주비 PO') >= 0) r.files = [{ name: 'PO_화면캡처.png', size: 182300 }];
    return r;
  });
}
function bduLoad() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(BDU_KEY) || '{}') || {}; } catch (e) { saved = {}; }
  BDU.notice = Array.isArray(saved.notice) && saved.notice.length ? saved.notice : bduSeedNotice();
  BDU.qna = Array.isArray(saved.qna) && saved.qna.length ? saved.qna : bduSeedQna();
  // 관리자 쪽에 아직 id 가 없는 글(관리자 화면을 한 번도 안 연 저장소)이면 id 를 붙여 둠
  var n = BDU.notice.length; BDU.notice.forEach(function (r, i) { if (!r.id) r.id = 1000 + n - i; if (!r.files) r.files = []; });
  var m = BDU.qna.length; BDU.qna.forEach(function (r, i) {
    if (!r.id) r.id = 500 + m - i; if (!r.files) r.files = []; if (r.qOpen == null) r.qOpen = true;
    if (BDU_QNA_TYPES.indexOf(r.type) < 0) r.type = '기타';
    r.state = r.a ? '답변완료' : '답변예정';
  });
}
function bduPersist() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(BDU_KEY) || '{}') || {}; } catch (e) { saved = {}; }
  saved.notice = BDU.notice; saved.qna = BDU.qna;   // 다른 관리자 데이터(사용자 · 조직 · 메뉴 …)는 그대로 둠
  try { localStorage.setItem(BDU_KEY, JSON.stringify(saved)); } catch (e) { /* 저장 막힘 */ }
}
function bduReadSet() { try { var a = JSON.parse(localStorage.getItem(BDU_READ_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function bduMarkRead(id) { var a = bduReadSet(); if (a.indexOf(id) < 0) { a.push(id); try { localStorage.setItem(BDU_READ_KEY, JSON.stringify(a)); } catch (e) { /* 무시 */ } } }
// 레일 배지 — 최근 7일 안에 올라온 공지 중 안 읽은 것
function bduUnreadCount() {
  bduLoad();
  var lim = new Date(); lim.setDate(lim.getDate() - 7);
  var limS = lim.getFullYear() + '-' + bduPad(lim.getMonth() + 1) + '-' + bduPad(lim.getDate());
  var read = bduReadSet();
  return BDU.notice.filter(function (r) { return r.date >= limS && read.indexOf(r.id) < 0; }).length;
}
function bduFind(key, id) { return BDU[key].find(function (r) { return r.id === id; }) || null; }
function bduIsMine(r) { return r.writer === bduMe().name; }

// ── 스타일 (전용 접두사 bdu-) ──
(function bduInjectStyle() {
  if (document.getElementById('bdu-style')) return;
  var st = document.createElement('style'); st.id = 'bdu-style';
  st.textContent = `
   #ai-chat-fab{display:none!important}
   /* 프로젝트 현황(psv-) · 개설 관리(popen-) 와 같은 규칙 — 흰 카드 12px 모서리 · 라벨 위 입력칸 · 버튼 30px/12px/굵기 800(ui-system.js) · 알약 배지 */
   .bdu-wrap{max-width:1360px;margin:0 auto;padding:4px 2px 40px}
   .bdu-head{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:6px}
   .bdu-head h2{margin:0;font-size:20px;font-weight:900;letter-spacing:-.02em;color:#0f172a}
   .bdu-head p{margin:2px 0 0;font-size:14px;color:#64748b;line-height:1.55}
   .bdu-sp{flex:1}
   .bdu-ic{display:inline-block;flex:0 0 auto;width:14px;height:14px;vertical-align:-2px}
   /* 탭 */
   .bdu-tabs{display:flex;gap:2px;border-bottom:1px solid #e5e7eb;margin:12px 0 14px}
   .bdu-tabs button{display:inline-flex;align-items:center;gap:6px;border:0;background:none;padding:9px 16px;font:inherit;font-size:15px;font-weight:800;color:#64748b;cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-1px}
   .bdu-tabs button:hover{color:#1f2937}
   .bdu-tabs button.on{color:#1d4ed8;border-bottom-color:#2563eb}
   .bdu-tabs em{font-style:normal;font-weight:900;font-size:13px;background:#f1f5f9;color:#475569;border-radius:99px;padding:1px 8px}
   .bdu-tabs button.on em{background:#eaf1fe;color:#1d4ed8}
   /* 검색 패널 — 라벨 위, 입력칸 아래, 오른쪽에 버튼 */
   .bdu-search{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px 14px;margin:0 0 12px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) auto;gap:10px 14px;align-items:end}
   .bdu-search.two{grid-template-columns:minmax(0,1fr) minmax(0,2fr) auto}
   .bdu-sf label{display:block;font-size:13px;font-weight:800;color:#475569;margin-bottom:4px}
   .bdu-sf input,.bdu-sf select{width:100%;height:34px;box-sizing:border-box;border:1px solid #d1d5db;border-radius:8px;padding:0 10px;font-size:14px;font-family:inherit;color:#0f172a;background:#fff}
   .bdu-sf input:focus,.bdu-sf select:focus{outline:none;border-color:#1d4ed8;box-shadow:0 0 0 3px rgba(29,78,216,.12)}
   .bdu-sbtns{display:flex;gap:8px;align-items:center;padding-bottom:2px}
   /* 버튼 — ui-system.js 규칙과 동일 (M 30px · 12px · 800 · 8px / S 26px · 11.5px · 7px) */
   .bdu-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;height:30px;min-height:30px;padding:0 12px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;font-family:inherit;font-size:12px;font-weight:800;line-height:1;color:#1c2432;cursor:pointer;white-space:nowrap}
   .bdu-btn:hover:not(:disabled){background:#f8fafc;border-color:#94a3b8}
   .bdu-btn.pri{background:#2563eb;border-color:#2563eb;color:#fff}
   .bdu-btn.pri:hover:not(:disabled){background:#1d4ed8;border-color:#1d4ed8}
   .bdu-btn.danger{border-color:#f3c2cc;color:#c40025}
   .bdu-btn.danger:hover:not(:disabled){background:#fff1f3;border-color:#e88a9c}
   .bdu-btn.sm{height:26px;min-height:26px;padding:0 10px;font-size:11.5px;border-radius:7px}
   .bdu-btn:disabled{opacity:.45;cursor:default}
   .bdu-btn .bdu-ic{width:13px;height:13px}
   /* 목록 머리줄 — 총 N건 · 오른쪽 버튼 */
   .bdu-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 10px}
   .bdu-total{font-size:14px;color:#475569}
   .bdu-total strong{color:#1d4ed8;font-weight:800}
   .bdu-total span{color:#94a3b8;margin-left:6px}
   /* 표 */
   .bdu-tbl{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;font-size:14px}
   .bdu-tbl th{background:#f8fafc;text-align:left;padding:11px 12px;font-size:13.5px;font-weight:800;color:#475569;border-bottom:1px solid #e5e7eb;white-space:nowrap}
   .bdu-tbl td{padding:11px 12px;border-bottom:1px solid #f1f5f9;color:#1f2937;vertical-align:middle}
   .bdu-tbl tr:last-child td{border-bottom:0}
   .bdu-tbl th.c,.bdu-tbl td.c{text-align:center}
   .bdu-tbl th.r,.bdu-tbl td.r{text-align:right}
   .bdu-tbl td.mute{color:#64748b;white-space:nowrap}
   .bdu-tbl tr.row{cursor:pointer}
   .bdu-tbl tr.row:hover td{background:#f8faff}
   .bdu-tbl tr.locked td{color:#64748b}
   .bdu-title{display:flex;align-items:center;gap:6px;min-width:0}
   .bdu-title .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;color:#0f172a}
   .bdu-tbl tr.locked .bdu-title .t{font-weight:500;color:#475569}
   .bdu-title .pin{flex:none;display:inline-flex;color:#94a3b8}
   .bdu-title .pin .bdu-ic{width:15px;height:15px}
   /* 배지 — 알약 (popen-psts · psv-tbadge 와 같은 모양) */
   .bdu-tag{display:inline-block;border-radius:99px;padding:2px 9px;font-size:11.5px;font-weight:800;white-space:nowrap;line-height:1.5}
   .bdu-tag.blue{background:#e0f2fe;color:#0369a1}
   .bdu-tag.amber{background:#fef3c7;color:#92400e}
   .bdu-tag.red{background:#fee2e2;color:#991b1b}
   .bdu-tag.gray{background:#f1f5f9;color:#475569}
   .bdu-tag.green{background:#dcfce7;color:#166534}
   .bdu-tag.mine{background:#e0e7ff;color:#3730a3}
   .bdu-tag.new{background:#fee2e2;color:#b91c1c}
   .bdu-empty{text-align:center;color:#94a3b8;padding:40px 0!important;font-size:14px}
   /* 페이지 */
   .bdu-pager{display:flex;justify-content:center;align-items:center;gap:4px;margin-top:12px}
   .bdu-pager button{min-width:30px;height:30px;border:1px solid #d1d5db;background:#fff;border-radius:8px;font-family:inherit;font-size:12px;font-weight:700;color:#334155;cursor:pointer;padding:0 8px}
   .bdu-pager button:hover:not(:disabled):not(.on){border-color:#94a3b8;background:#f8fafc}
   .bdu-pager button.on{background:#2563eb;border-color:#2563eb;color:#fff;font-weight:800}
   .bdu-pager button:disabled{color:#cbd5e1;cursor:default}
   .bdu-foot{font-size:13px;color:#64748b;margin-top:12px;line-height:1.6}
   /* 상세 카드 (popen-card 와 같은 모양) */
   .bdu-act{display:flex;gap:8px;align-items:center;margin:8px 0 12px}
   .bdu-act .hint{font-size:13px;color:#64748b}
   .bdu-det{background:#fff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden}
   .bdu-det+.bdu-det{margin-top:12px}
   .bdu-det-h{display:flex;align-items:center;gap:10px;padding:16px 22px;border-bottom:1px solid #f1f5f9;flex-wrap:wrap}
   .bdu-det-h .sym{flex:none;width:28px;height:28px;border-radius:8px;background:#2563eb;color:#fff;font-weight:900;font-size:14px;display:inline-flex;align-items:center;justify-content:center}
   .bdu-det-h .sym.a{background:#0f766e}
   .bdu-det-h h3{margin:0;font-size:18px;font-weight:900;color:#0f172a;flex:1;min-width:200px;letter-spacing:-.3px}
   .bdu-det-h .meta{font-size:13px;color:#64748b;white-space:nowrap}
   .bdu-det-h .meta b{color:#334155;font-weight:700}
   .bdu-det-b{padding:18px 22px;font-size:15px;line-height:1.75;color:#1f2937;min-height:120px;white-space:normal}
   .bdu-det-b.ans{background:#f0fdfa}
   .bdu-det-b.none{color:#64748b;font-size:14px;min-height:0}
   .bdu-files{margin:0;padding:12px 22px 16px;border-top:1px dashed #e5e7eb;list-style:none;font-size:14px}
   .bdu-files li{display:flex;align-items:center;gap:6px;padding:3px 0;color:#1f2937}
   .bdu-files li .bdu-ic{color:#94a3b8}
   .bdu-files em{font-style:normal;color:#94a3b8;font-size:12.5px;margin-left:2px}
   .bdu-files .lab{display:block;font-size:12.5px;font-weight:800;color:#64748b;margin-bottom:4px}
   /* 입력 폼 (popen-form 과 같은 격자) */
   .bdu-form{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:20px 22px}
   .bdu-form .g{display:grid;grid-template-columns:150px minmax(0,1fr);gap:12px 14px;align-items:center;margin-top:14px}
   .bdu-form .g>label{font-size:13px;font-weight:700;color:#475569}
   .bdu-form .g>label .req{color:#dc2626;margin-left:3px}
   .bdu-form .g>label.top{align-self:start;padding-top:9px}
   .bdu-form .g .val{font-size:14px;color:#1f2937}
   .bdu-form select,.bdu-form input[type=text],.bdu-form textarea{width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:8px;padding:9px 11px;font-family:inherit;font-size:14px;color:#0f172a;background:#fff}
   .bdu-form select{height:36px;max-width:260px;padding:0 10px}
   .bdu-form textarea{min-height:220px;line-height:1.6;resize:vertical}
   .bdu-form select:focus,.bdu-form input:focus,.bdu-form textarea:focus{outline:none;border-color:#1d4ed8;box-shadow:0 0 0 3px rgba(29,78,216,.12)}
   .bdu-form .sw{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:#1f2937;cursor:pointer}
   .bdu-form .sw input{width:16px;height:16px;accent-color:#2563eb}
   .bdu-form .sw em{font-style:normal;color:#64748b;font-size:13px}
   .bdu-info{background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:11px 14px;font-size:13px;color:#92400e;line-height:1.65}
   .bdu-info div{padding:1px 0}
   .bdu-att{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
   .bdu-att-i{display:inline-flex;align-items:center;gap:6px;border:1px solid #e5e7eb;border-radius:8px;padding:4px 6px 4px 9px;font-size:13px;background:#f8fafc;color:#1f2937}
   .bdu-att-i .bdu-ic{color:#94a3b8}
   .bdu-att-i em{font-style:normal;color:#94a3b8;font-size:12px}
   .bdu-att-i button{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:6px;background:none;color:#64748b;cursor:pointer;padding:0}
   .bdu-att-i button:hover{background:#e2e8f0;color:#0f172a}
   .bdu-att-add{display:inline-flex;align-items:center;gap:4px;height:30px;box-sizing:border-box;border:1px dashed #94a3b8;border-radius:8px;padding:0 12px;font-size:12px;font-weight:800;color:#334155;cursor:pointer;background:#fff}
   .bdu-att-add:hover{border-color:#2563eb;color:#1d4ed8}
   .bdu-att-add input{display:none}
   .bdu-att-h{font-size:12.5px;color:#94a3b8;margin-top:6px}
   .bdu-form textarea#bdu-f-body{min-height:475px}
   .bdu-ed-load{font-size:12.5px;color:#94a3b8;margin-top:4px}
   .bdu-editor .toastui-editor-defaultUI{border:1px solid #d1d5db;border-radius:8px;font-family:inherit;background:#fff}
   .bdu-editor .toastui-editor-contents{font-size:14px;font-family:inherit}
   .bdu-md{white-space:normal}
   .bdu-md .toastui-editor-contents{font-size:15px;line-height:1.75;font-family:inherit;color:#1f2937}
   .bdu-md .toastui-editor-contents p{margin:0 0 8px}
   .bdu-pop-b .bdu-md .toastui-editor-contents{font-size:14.5px;line-height:1.7}
   .bdu-form-act{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid #f1f5f9}
   .bdu-form-act .bdu-sp{flex:1}
   /* 팝업 (psv-md 와 같은 모양) */
   .bdu-ov{position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:24px}
   .bdu-pop{background:#fff;border-radius:16px;border:1px solid #e8ecf3;width:min(620px,96vw);max-height:86vh;display:flex;flex-direction:column;overflow:hidden;animation:bduPopIn .2s ease;font-family:inherit;color:#0f172a}
   .bdu-pop.sm{width:min(440px,96vw)}
   @keyframes bduPopIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
   .bdu-pop-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 22px;border-bottom:1px solid #f1f5f9}
   .bdu-pop-h strong{display:inline-flex;align-items:center;gap:8px;font-size:18px;font-weight:900;color:#1e293b;letter-spacing:-.3px}
   .bdu-pop-h strong .bdu-ic{width:18px;height:18px;color:#dc2626}
   .bdu-pop-x{background:#f1f5f9;border:none;color:#64748b;border-radius:8px;padding:7px 12px;font-size:14px;font-weight:700;cursor:pointer;line-height:1;font-family:inherit}
   .bdu-pop-x:hover{background:#e2e8f0;color:#1e293b}
   .bdu-pop-b{padding:16px 22px;overflow:auto;flex:1;font-size:14.5px;line-height:1.7;color:#1f2937}
   .bdu-pop-b .one+.one{margin-top:14px;padding-top:14px;border-top:1px dashed #e5e7eb}
   .bdu-pop-b .one h4{margin:6px 0 4px;font-size:16px;font-weight:900;color:#0f172a}
   .bdu-pop-b .one .meta{font-size:13px;color:#64748b;margin-bottom:6px}
   .bdu-pop-f{display:flex;align-items:center;gap:8px;padding:12px 22px;border-top:1px solid #f1f5f9}
   .bdu-pop-f label{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:#334155;flex:1;cursor:pointer}
   .bdu-pop-f label input{accent-color:#2563eb;width:16px;height:16px}
   /* 레일 버튼 — shell-v2 .v2-util button 모양 그대로, 오른쪽에 안 읽은 건수 */
   .bdu-rail-n{min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#dc2626;color:#fff;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;justify-self:end}
   .v2-app-rail .v2-util button.bdu-rail{grid-template-columns:18px minmax(0,1fr) auto 12px}
   body.app-v2.v2-rail-min .v2-app-rail .v2-util button.bdu-rail{position:relative}
   body.app-v2.v2-rail-min .v2-app-rail .v2-util button.bdu-rail .bdu-rail-n{position:absolute;top:-4px;right:-6px;border:2px solid #fff;box-sizing:content-box;min-width:16px;height:16px;font-size:10.5px}
  `;
  document.head.appendChild(st);
})();

// ── 화면 칸 · 라우트 · 레일 · 메인 팝업 끼워 넣기 ──
(function bduMount() {
  function addScreen() {
    var box = document.querySelector('.main .content') || (document.getElementById('s-main') || {}).parentNode;
    if (!box || document.getElementById('s-board')) return;
    var d = document.createElement('div'); d.className = 'screen'; d.id = 's-board'; box.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addScreen); else addScreen();

  if (typeof SCREEN_ROUTES !== 'undefined') SCREEN_ROUTES['s-board'] = 'board';
  if (typeof ROUTE_ACTIONS !== 'undefined') ROUTE_ACTIONS['board'] = function () { showBoard(); };

  // 레일 유틸 줄 — [AI 네비게이터] 빼고 그 자리에 [공지 · Q&A] (shell-v2.js v2AppRailHtml 데코레이터, home-agent.js 뒤에 로드)
  if (typeof window.v2AppRailHtml === 'function' && !window.__bduRail) {
    window.__bduRail = true;
    var railBefore = window.v2AppRailHtml;
    window.v2AppRailHtml = function () {
      var html = railBefore.apply(this, arguments);
      html = html.replace(/<button onclick="openAiChat\('navi'\)"[\s\S]*?<\/button>\s*/, '');
      var mark = '<button onclick="openMenuPanel()"';   // [메뉴 보기] 바로 앞에
      var i = html.indexOf(mark);
      return i >= 0 ? html.slice(0, i) + bduRailBtnHtml() + html.slice(i) : html;
    };
  }
  // 메인 팝업 — 메인에 들어올 때(app.js showMain 데코레이터). 메인팝업 Y 공지 중 오늘 '보지 않기'를 안 누른 것
  if (typeof window.showMain === 'function' && !window.__bduMain) {
    window.__bduMain = true;
    var mainBefore = window.showMain;
    window.showMain = function () { var r = mainBefore.apply(this, arguments); setTimeout(bduMainPopup, 80); return r; };
  }
})();

// 선 아이콘 (이모지 대신 — ui-system.js 의 .uis-ic 와 같은 16×16 획 아이콘)
var BDU_IC = {
  bell: '<path d="M3 9.5v-1a5 5 0 0 1 10 0v1l1.2 2.3H1.8z M6.3 13.3a1.8 1.8 0 0 0 3.4 0"/>',
  clip: '<path d="M10.6 4.8 6.1 9.3a1.3 1.3 0 0 0 1.9 1.9l4.6-4.6a2.6 2.6 0 0 0-3.7-3.7L4.3 7.5a3.9 3.9 0 0 0 5.5 5.5l3.5-3.5"/>',
  lock: '<path d="M4.5 7.2V5.5a3.5 3.5 0 0 1 7 0v1.7"/><rect x="3" y="7.2" width="10" height="6.6" rx="1.4"/><path d="M8 10v1.4"/>',
  plus: '<path d="M8 3.2v9.6M3.2 8h9.6"/>',
  x: '<path d="M4 4l8 8M12 4l-8 8"/>'
};
function bduIc(k) {
  return '<svg class="bdu-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + BDU_IC[k] + '</svg>';
}

function bduRailBtnHtml() {
  var n = bduUnreadCount();
  var ic = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.2v3.6a1 1 0 0 0 1 1h2.2l5.3 3.1V4.1L6.7 7.2H4.5a1 1 0 0 0-1 1z"/><path d="M14.6 7.4a3.4 3.4 0 0 1 0 5.2"/></svg>';
  var e = typeof escAttr === 'function' ? escAttr : bduEsc;
  return '<button class="bdu-rail" onclick="showBoard()" title="' + e('공지사항 · Q&A' + (n ? ' — 새 공지 ' + n + '건' : '')) + '"><span>' + ic + '</span>공지 · Q&A'
    + (n ? '<b class="bdu-rail-n">' + n + '</b>' : '<b></b>') + '<i>›</i></button>';
}
function bduRefreshRail() { try { if (typeof v2MountRail === 'function' && document.getElementById('v2-app-rail')) v2MountRail(); } catch (e) { /* 무시 */ } }

// ============================================================
//  메인 팝업 (긴급 공지)
// ============================================================
function bduPopHidden() { try { return JSON.parse(localStorage.getItem(BDU_POP_KEY) || '{}') || {}; } catch (e) { return {}; } }
var bduPopShown = false;   // 이번 페이지 로드에서 한 번이라도 띄웠는지 (load 때 다시 띄우지 않게)
function bduMainPopup(onLoad) {                        // crud R — 메인에 들어올 때 메인팝업 Y 공지 띄우기
  if (!document.querySelector('#s-main.active') || document.getElementById('bdu-pop-ov')) return;
  if (onLoad && bduPopShown) return;
  bduLoad();
  var hid = bduPopHidden(), today = bduToday();
  var list = BDU.notice.filter(function (r) { return r.pop === 'Y' && hid[r.id] !== today; });
  if (!list.length) return;
  var body = list.map(function (r) {
    return '<div class="one"><span class="bdu-tag ' + bduNoticeTagCls(r.type) + '">' + bduEsc(r.type) + '</span><h4>' + bduEsc(r.title) + '</h4>'
      + '<div class="meta">' + bduEsc(r.org) + ' · ' + bduEsc(r.writer) + ' · ' + bduEsc(r.date) + '</div>' + bduMdHtml('body', r.body)
      + '<div style="margin-top:8px"><button class="bdu-btn" onclick="bduPopGo(' + r.id + ')">공지 자세히 보기 ›</button></div></div>';
  }).join('');
  var ov = document.createElement('div'); ov.id = 'bdu-pop-ov'; ov.className = 'bdu-ov';
  ov.innerHTML = '<div class="bdu-pop" role="dialog" aria-modal="true" aria-label="공지"><div class="bdu-pop-h"><strong>' + bduIc('bell') + '공지</strong><button class="bdu-pop-x" onclick="bduPopClose()" aria-label="닫기">닫기</button></div>'
    + '<div class="bdu-pop-b">' + body + '</div>'
    + '<div class="bdu-pop-f"><label><input type="checkbox" id="bdu-pop-today"> 오늘 하루 보지 않기</label><button class="bdu-btn pri" onclick="bduPopClose()">닫기</button></div></div>';
  ov.setAttribute('data-ids', list.map(function (r) { return r.id; }).join(','));
  document.body.appendChild(ov);
  bduPopShown = true;
  bduMdMount();
}
function bduPopClose() {                               // crud N — 팝업 닫기 (오늘 하루 보지 않기 반영)
  var ov = document.getElementById('bdu-pop-ov'); if (!ov) return;
  var chk = document.getElementById('bdu-pop-today');
  if (chk && chk.checked) {
    var hid = bduPopHidden(), today = bduToday();
    (ov.getAttribute('data-ids') || '').split(',').forEach(function (s) { if (s) hid[Number(s)] = today; });
    try { localStorage.setItem(BDU_POP_KEY, JSON.stringify(hid)); } catch (e) { /* 무시 */ }
  }
  ov.remove();
}
function bduPopGo(id) {                                // crud N — 팝업에서 공지 상세로
  bduPopClose();
  bduTab = 'notice'; bduView.notice = { mode: 'detail', id: id };
  showBoard(true);
  bduOpenNotice(id, true);
}

// ============================================================
//  게시판 화면
// ============================================================
function showBoard(keep) {                             // crud R — 게시판 열기 (레일 [공지 · Q&A] · #/board)
  bduLoad();
  if (!keep) { bduView.notice = { mode: 'list', id: null }; bduView.qna = { mode: 'list', id: null }; }
  if (typeof setScreen === 'function') setScreen('s-board');
  if (typeof tabTagProject === 'function') tabTagProject(null, '게시판', { kind: 'screen', screenId: 's-board' });
  renderBoard();
}
function bduSetTab(t) {                                // crud N — 공지사항 | Q&A 탭 전환
  bduTab = t; renderBoard();
}
function renderBoard() {
  var el = document.getElementById('s-board'); if (!el) return;
  var wait = BDU.qna.filter(function (r) { return bduIsMine(r) && r.state === '답변예정'; }).length;
  var tabs = '<div class="bdu-tabs">'
    + '<button class="' + (bduTab === 'notice' ? 'on' : '') + '" onclick="bduSetTab(\'notice\')">공지사항<em>' + BDU.notice.length + '</em></button>'
    + '<button class="' + (bduTab === 'qna' ? 'on' : '') + '" onclick="bduSetTab(\'qna\')">Q&A<em>' + BDU.qna.length + '</em>' + (wait ? ' <span class="bdu-tag amber" title="내 질문 중 답변을 기다리는 것">내 질문 답변예정 ' + wait + '</span>' : '') + '</button></div>';
  var body = bduTab === 'notice' ? bduNoticeSection() : bduQnaSection();
  el.innerHTML = '<div class="bdu-wrap"><div class="bdu-head"><div><h2>게시판</h2><p>공지사항을 보고, 시스템 사용 중 궁금한 것을 Q&A 로 물어봅니다. 답변은 운영자가 관리자 화면에서 답니다.</p></div></div>' + tabs + body + '</div>';
  if (bduTab === 'qna' && bduView.qna.mode === 'form') bduQnaEditor();   // 입력 화면이면 글 상자를 서식 편집기로
  bduMdMount();                                                           // 본문 칸은 Viewer 로
}

// ── 공통: 검색 · 페이지 ──
function bduQInput(key, k, v) { bduQ[key][k] = v; }      // crud N — 검색 조건 입력
function bduSearch(key) {                                // crud R — [조회]
  bduQApplied[key] = Object.assign({}, bduQ[key]); bduPage[key] = 1; renderBoard();
}
function bduReset(key) {                                 // crud N — [초기화]
  bduQ[key] = Object.assign({}, BDU_Q0[key]); bduQApplied[key] = Object.assign({}, BDU_Q0[key]); bduPage[key] = 1; renderBoard();
}
function bduGo(key, n) { bduPage[key] = n; renderBoard(); }   // crud N — 페이지 이동
function bduPaged(key, rows) {
  var size = BDU_SIZE[key], last = Math.max(1, Math.ceil(rows.length / size));
  if (bduPage[key] > last) bduPage[key] = last;
  var start = (bduPage[key] - 1) * size;
  return { part: rows.slice(start, start + size), start: start, last: last, page: bduPage[key] };
}
function bduPagerHtml(key, p) {
  if (p.last <= 1) return '';
  var h = '<div class="bdu-pager"><button onclick="bduGo(\'' + key + '\',' + (p.page - 1) + ')"' + (p.page <= 1 ? ' disabled' : '') + ' aria-label="이전">‹</button>';
  var from = Math.max(1, p.page - 2), to = Math.min(p.last, from + 4); from = Math.max(1, to - 4);
  for (var n = from; n <= to; n++) h += '<button class="' + (n === p.page ? 'on' : '') + '" onclick="bduGo(\'' + key + '\',' + n + ')">' + n + '</button>';
  return h + '<button onclick="bduGo(\'' + key + '\',' + (p.page + 1) + ')"' + (p.page >= p.last ? ' disabled' : '') + ' aria-label="다음">›</button></div>';
}
function bduSel(key, k, opts, cur, blank) {
  return '<select onchange="bduQInput(\'' + key + '\',\'' + k + '\',this.value)"><option value="">' + blank + '</option>'
    + opts.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + bduEsc(o) + '</option>'; }).join('') + '</select>';
}
function bduTxt(key, k, cur, ph) {
  return '<input type="text" value="' + bduEsc(cur) + '" placeholder="' + bduEsc(ph || '') + '" oninput="bduQInput(\'' + key + '\',\'' + k + '\',this.value)" onkeydown="if(event.key===\'Enter\')bduSearch(\'' + key + '\')">';
}
function bduFilesHtml(list) {
  if (!(list || []).length) return '';
  return '<ul class="bdu-files"><li class="lab">첨부파일 ' + list.length + '개</li>' + list.map(function (f) { return '<li>' + bduIc('clip') + bduEsc(f.name) + '<em>' + bduSize(f.size) + '</em></li>'; }).join('') + '</ul>';
}

// ============================================================
//  공지사항
// ============================================================
// ============================================================
//  서식 편집기 · 보기 — AS-IS 와 같은 Toast UI Editor(사용자 QuestionStorage: Editor WYSIWYG 475px · NoticeView/QnaView: Viewer)
//  관리자 목업(admin-asis-board.js · admin-asis-mail.js amsTuiLoad)과 같은 CDN 3.2.2 · 마크다운 저장 · Viewer 표시라서
//  사용자가 쓴 질문이 관리자 화면에서, 관리자 답변이 사용자 화면에서 서식 그대로 보입니다. 못 불러오면(인터넷 막힘) 글 상자 · 글자+줄바꿈으로.
// ============================================================
var BDU_TUI = { js: 'https://uicdn.toast.com/editor/3.2.2/toastui-editor-all.min.js', css: 'https://uicdn.toast.com/editor/3.2.2/toastui-editor.min.css', ko: 'https://uicdn.toast.com/editor/3.2.2/i18n/ko-kr.min.js' };
var BDU_TUI_STATE = '';   // '' | 'loading' | 'ok' | 'fail'
var BDU_ED = null, BDU_ED_HOST = null;   // 질문 편집기 인스턴스 · 붙인 칸
var BDU_Q_TEMPLATE = '[Q&A 작성]\n 1> 화면경로 :\n 2> 프로젝트번호 :\n 3> 문의내용 (상세 작성 필요) :';   // AS-IS QuestionStorage getQnaValue 기본 문구
function bduTuiLoad(done) {
  if (typeof AMS_TUI_STATE !== 'undefined' && AMS_TUI_STATE === 'ok') BDU_TUI_STATE = 'ok';   // 관리자 쪽이 먼저 불러온 경우
  if (BDU_TUI_STATE === 'ok' || BDU_TUI_STATE === 'fail') return done();
  (bduTuiLoad.q = bduTuiLoad.q || []).push(done);
  if (BDU_TUI_STATE === 'loading') return;
  BDU_TUI_STATE = 'loading';
  var fin = function (ok) { BDU_TUI_STATE = ok ? 'ok' : 'fail'; var q = bduTuiLoad.q || []; bduTuiLoad.q = []; q.forEach(function (f) { try { f(); } catch (e) { /* 무시 */ } }); };
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BDU_TUI.css; document.head.appendChild(css);
  var sc = document.createElement('script'); sc.src = BDU_TUI.js;
  var t = setTimeout(function () { if (BDU_TUI_STATE === 'loading') fin(false); }, 8000);
  sc.onload = function () {
    var ko = document.createElement('script'); ko.src = BDU_TUI.ko;
    ko.onload = ko.onerror = function () { clearTimeout(t); fin(!!(window.toastui && window.toastui.Editor)); };
    document.head.appendChild(ko);
  };
  sc.onerror = function () { clearTimeout(t); fin(false); };
  document.head.appendChild(sc);
}
function bduTuiOk() { return BDU_TUI_STATE === 'ok' && window.toastui && window.toastui.Editor; }
// 본문 칸 — 먼저 글자+줄바꿈으로 그리고(.bdu-md, data-md 에 원문), 편집기가 준비되면 Viewer 로 서식대로
function bduMdHtml(cls, md) { return '<div class="' + cls + ' bdu-md" data-md="' + bduEsc(md) + '">' + bduBr(md) + '</div>'; }
function bduMdMount() {
  bduTuiLoad(function () {
    if (!bduTuiOk() || !window.toastui.Editor.factory) return;
    Array.prototype.forEach.call(document.querySelectorAll('.bdu-md:not(.on)'), function (el) {
      var md = el.getAttribute('data-md') || ''; el.innerHTML = ''; el.classList.add('on');
      try { window.toastui.Editor.factory({ el: el, viewer: true, initialValue: md, usageStatistics: false }); } catch (e) { el.innerHTML = bduBr(md); }
    });
  });
}
// 질문 편집기 — 입력 화면의 글 상자(#bdu-f-body)를 Toast UI Editor 로 바꿈 (AS-IS: 높이 475px · WYSIWYG · 모드 전환 숨김 · 같은 도구)
function bduQnaEditor() {
  var host = document.getElementById('bdu-f-editor'); if (!host) return;
  BDU_ED = null; BDU_ED_HOST = null;
  bduTuiLoad(function () {
    host = document.getElementById('bdu-f-editor'); if (!host) return;
    var ta = document.getElementById('bdu-f-body'), val = ta ? ta.value : '', ld = host.querySelector('.bdu-ed-load');
    if (!bduTuiOk()) { if (ld) ld.textContent = '서식 편집기를 불러오지 못해(인터넷 연결 확인) 글 상자로 입력합니다.'; return; }
    host.innerHTML = ''; BDU_ED_HOST = host;
    BDU_ED = new window.toastui.Editor({ el: host, height: '475px', initialEditType: 'wysiwyg', previewStyle: 'vertical', hideModeSwitch: true, initialValue: val, language: 'ko-KR', usageStatistics: false,
      toolbarItems: [['heading', 'bold', 'italic', 'strike'], ['hr', 'quote'], ['ul', 'ol', 'task', 'indent', 'outdent'], ['table', 'image', 'link'], ['code', 'codeblock']] });
  });
}
function bduQnaBodyVal() {
  if (BDU_ED && BDU_ED_HOST && document.body.contains(BDU_ED_HOST)) return String(BDU_ED.getMarkdown() || '').trim();
  var ta = document.getElementById('bdu-f-body'); return ta ? String(ta.value).trim() : '';
}
function bduQnaBodyFocus() {
  if (BDU_ED && BDU_ED_HOST && document.body.contains(BDU_ED_HOST)) { BDU_ED.focus(); return; }
  var ta = document.getElementById('bdu-f-body'); if (ta) ta.focus();
}

// ============================================================
//  공지사항
// ============================================================
function bduNoticeTagCls(t) { return t === '긴급작업공지' ? 'red' : t === '작업공지' ? 'amber' : t === '안내' ? 'gray' : 'blue'; }
function bduNoticeSection() {
  var v = bduView.notice;
  if (v.mode === 'detail') return bduNoticeDetail(v.id);
  var q = bduQApplied.notice;
  var rows = BDU.notice.filter(function (r) {
    if (q.type && r.type !== q.type) return false;
    if (q.title && r.title.indexOf(q.title) < 0) return false;
    return true;
  });
  var read = bduReadSet(), p = bduPaged('notice', rows);
  var body = p.part.length ? p.part.map(function (r) {
    return '<tr class="row" onclick="bduOpenNotice(' + r.id + ')"><td class="c"><span class="bdu-tag ' + bduNoticeTagCls(r.type) + '">' + bduEsc(r.type) + '</span></td>'
      + '<td><span class="bdu-title"><span class="t" title="' + bduEsc(r.title) + '">' + bduEsc(r.title) + '</span>'
      + ((r.files || []).length ? '<span class="pin" title="첨부 ' + r.files.length + '개">' + bduIc('clip') + '</span>' : '')
      + (read.indexOf(r.id) < 0 && bduIsRecent(r.date) ? '<span class="bdu-tag new">새 글</span>' : '') + '</span></td>'
      + '<td class="c">' + bduEsc(r.org) + '</td><td class="c">' + bduEsc(r.writer) + '</td><td class="c mute">' + bduEsc(r.date) + '</td><td class="c mute">' + bduNum(r.views) + '</td></tr>';
  }).join('') : '<tr><td colspan="6" class="bdu-empty">조건에 맞는 공지가 없습니다.</td></tr>';
  var dq = bduQ.notice;
  return '<div class="bdu-search two">'
    + '<div class="bdu-sf"><label>구분</label>' + bduSel('notice', 'type', BDU_NOTICE_TYPES, dq.type, '전체') + '</div>'
    + '<div class="bdu-sf"><label>제목</label>' + bduTxt('notice', 'title', dq.title, '제목에 들어가는 말') + '</div>'
    + '<div class="bdu-sbtns"><button class="bdu-btn pri" onclick="bduSearch(\'notice\')">조회</button><button class="bdu-btn" onclick="bduReset(\'notice\')">초기화</button></div></div>'
    + '<div class="bdu-bar"><div class="bdu-total">총 <strong>' + rows.length + '</strong>건' + (rows.length ? '<span>' + (p.start + 1) + '–' + (p.start + p.part.length) + '번째</span>' : '') + '</div></div>'
    + '<table class="bdu-tbl"><colgroup><col style="width:120px"><col><col style="width:160px"><col style="width:90px"><col style="width:112px"><col style="width:80px"></colgroup>'
    + '<thead><tr><th class="c">구분</th><th>제목</th><th class="c">조직</th><th class="c">작성자</th><th class="c">등록일</th><th class="c">조회수</th></tr></thead><tbody>' + body + '</tbody></table>'
    + bduPagerHtml('notice', p)
    + '<div class="bdu-foot">※ 제목 줄을 누르면 내용을 봅니다. 긴급작업공지 중 운영자가 메인팝업으로 켠 글은 메인 화면에 들어올 때 팝업으로도 뜹니다.</div>';
}
function bduIsRecent(d) {
  var lim = new Date(); lim.setDate(lim.getDate() - 7);
  return d >= (lim.getFullYear() + '-' + bduPad(lim.getMonth() + 1) + '-' + bduPad(lim.getDate()));
}
function bduOpenNotice(id, silent) {                  // crud R — 공지 상세 (조회수 +1, 읽음 표시)
  var r = bduFind('notice', id); if (!r) return;
  if (!silent) { r.views = (Number(r.views) || 0) + 1; bduPersist(); }
  else if (bduReadSet().indexOf(id) < 0) { r.views = (Number(r.views) || 0) + 1; bduPersist(); }
  bduMarkRead(id);
  bduView.notice = { mode: 'detail', id: id };
  renderBoard(); bduRefreshRail();
  var el = document.getElementById('s-board'); if (el) el.scrollTop = 0;
}
function bduNoticeList() {                             // crud N — [목록]
  bduView.notice = { mode: 'list', id: null }; renderBoard();
}
function bduNoticeDetail(id) {
  var r = bduFind('notice', id);
  if (!r) return '<div class="bdu-act"><button class="bdu-btn" onclick="bduNoticeList()">← 목록</button></div><div class="bdu-det"><div class="bdu-det-b none">삭제되었거나 없는 공지입니다.</div></div>';
  return '<div class="bdu-act"><button class="bdu-btn" onclick="bduNoticeList()">← 목록</button></div>'
    + '<div class="bdu-det"><div class="bdu-det-h"><span class="bdu-tag ' + bduNoticeTagCls(r.type) + '">' + bduEsc(r.type) + '</span><h3>' + bduEsc(r.title) + '</h3>'
    + '<span class="meta"><b>' + bduEsc(r.org) + '</b> · ' + bduEsc(r.writer) + ' · 등록 ' + bduEsc(r.date) + (r.start ? ' · 게시일 ' + bduEsc(r.start) : '') + ' · 조회 ' + bduNum(r.views) + '</span></div>'
    + bduMdHtml('bdu-det-b', r.body) + bduFilesHtml(r.files) + '</div>';
}

// ============================================================
//  Q&A
// ============================================================
function bduQnaSection() {
  var v = bduView.qna;
  if (v.mode === 'detail') return bduQnaDetail(v.id);
  if (v.mode === 'form') return bduQnaForm();
  var q = bduQApplied.qna;
  var rows = BDU.qna.filter(function (r) {
    if (q.type && r.type !== q.type) return false;
    if (q.state && r.state !== q.state) return false;
    if (q.title && r.title.indexOf(q.title) < 0) return false;
    if (q.writer && r.writer.indexOf(q.writer) < 0) return false;
    return true;
  });
  var p = bduPaged('qna', rows);
  var body = p.part.length ? p.part.map(function (r) {
    var mine = bduIsMine(r), locked = !mine && (r.qOpen === false || r.open === false || r.state === '답변예정');
    return '<tr class="row' + (locked ? ' locked' : '') + '" onclick="bduOpenQna(' + r.id + ')"><td class="c"><span class="bdu-tag gray">' + bduEsc(r.type) + '</span></td>'
      + '<td><span class="bdu-title">' + (r.qOpen === false || r.open === false ? '<span class="pin" title="비공개 — 작성자만 볼 수 있습니다">' + bduIc('lock') + '</span>' : '')
      + '<span class="t" title="' + bduEsc(r.title) + '">' + bduEsc(r.title) + '</span>'
      + ((r.files || []).length ? '<span class="pin" title="첨부 ' + r.files.length + '개">' + bduIc('clip') + '</span>' : '') + (mine ? '<span class="bdu-tag mine">내 질문</span>' : '') + '</span></td>'
      + '<td class="c">' + bduEsc(r.org) + '</td><td class="c">' + bduEsc(r.writer) + '</td><td class="c mute">' + bduEsc(r.date) + '</td><td class="r mute">' + bduNum(r.views) + '</td>'
      + '<td><span class="bdu-tag ' + (r.state === '답변완료' ? 'green' : 'amber') + '">' + bduEsc(r.state) + '</span></td></tr>';
  }).join('') : '<tr><td colspan="7" class="bdu-empty">조건에 맞는 질문이 없습니다.</td></tr>';
  var dq = bduQ.qna;
  return '<div class="bdu-search">'
    + '<div class="bdu-sf"><label>문의 유형</label>' + bduSel('qna', 'type', BDU_QNA_TYPES, dq.type, '전체') + '</div>'
    + '<div class="bdu-sf"><label>상태</label>' + bduSel('qna', 'state', BDU_QNA_STATES, dq.state, '전체') + '</div>'
    + '<div class="bdu-sf"><label>제목</label>' + bduTxt('qna', 'title', dq.title, '제목에 들어가는 말') + '</div>'
    + '<div class="bdu-sf"><label>작성자</label>' + bduTxt('qna', 'writer', dq.writer, '이름') + '</div>'
    + '<div class="bdu-sbtns"><button class="bdu-btn pri" onclick="bduSearch(\'qna\')">조회</button><button class="bdu-btn" onclick="bduReset(\'qna\')">초기화</button></div></div>'
    + '<div class="bdu-bar"><div class="bdu-total">총 <strong>' + rows.length + '</strong>건' + (rows.length ? '<span>' + (p.start + 1) + '–' + (p.start + p.part.length) + '번째</span>' : '') + '</div><button class="bdu-btn pri" onclick="bduQnaNew()">' + bduIc('plus') + '질문 등록</button></div>'
    + '<table class="bdu-tbl"><colgroup><col style="width:140px"><col><col style="width:160px"><col style="width:90px"><col style="width:112px"><col style="width:72px"><col style="width:96px"></colgroup>'
    + '<thead><tr><th class="c">문의 유형</th><th>제목</th><th class="c">조직</th><th class="c">작성자</th><th class="c">등록일</th><th class="r">조회수</th><th>상태</th></tr></thead><tbody>' + body + '</tbody></table>'
    + bduPagerHtml('qna', p)
    + '<div class="bdu-foot">※ 비공개(자물쇠 표시) 질문과 답변예정인 질문은 작성자 본인만 열어 볼 수 있습니다. 답변이 달리면 상태가 답변완료로 바뀝니다.<br>※ 더 물을 것이 있으면 새 질문으로 등록해 주세요(질문에 댓글을 다는 기능은 없습니다).</div>';
}
function bduOpenQna(id) {                              // crud R — 질문 상세 (비공개 · 답변예정은 작성자만, AS-IS 문구)
  var r = bduFind('qna', id); if (!r) return;
  if (!bduIsMine(r)) {
    if (r.qOpen === false || r.open === false) { bduToast('비공개 질문입니다. 작성자 본인만 확인할 수 있습니다.'); return; }
    if (r.state === '답변예정') { bduToast('답변예정인 경우에는 작성자 본인만 확인하실 수 있습니다.'); return; }
    r.views = (Number(r.views) || 0) + 1; bduPersist();
  } else if (r.state === '답변예정' && !r.a) {
    bduQnaEdit(id); return;                            // AS-IS QnaView: 답변 전 내 질문은 상세 없이 바로 저장 모드(QuestionStorage)
  }
  bduView.qna = { mode: 'detail', id: id }; renderBoard();
  var el = document.getElementById('s-board'); if (el) el.scrollTop = 0;
}
function bduQnaList() {                                // crud N — [목록]
  bduView.qna = { mode: 'list', id: null }; bduEditId = null; bduAtt = []; renderBoard();
}
function bduQnaDetail(id) {
  var r = bduFind('qna', id);
  if (!r) return '<div class="bdu-act"><button class="bdu-btn" onclick="bduQnaList()">← 목록</button></div><div class="bdu-det"><div class="bdu-det-b none">삭제되었거나 없는 질문입니다.</div></div>';
  var mine = bduIsMine(r);
  // 내 질문이 답변 전이면 bduOpenQna 가 바로 입력 화면으로 보냄(AS-IS) → 여기는 답변이 달린 글 · 남의 글
  var act = '<div class="bdu-act"><button class="bdu-btn" onclick="bduQnaList()">← 목록</button><span class="bdu-sp"></span>'
    + (mine ? '<span class="hint">답변이 달린 질문은 고치거나 지울 수 없습니다. 더 물을 것은 새 질문으로 올려 주세요.</span>' : '') + '</div>';
  var q = '<div class="bdu-det"><div class="bdu-det-h"><span class="sym">Q</span><span class="bdu-tag gray">' + bduEsc(r.type) + '</span><h3>' + bduEsc(r.title) + '</h3>'
    + '<span class="meta"><b>' + bduEsc(r.org) + '</b> · ' + bduEsc(r.writer) + ' · ' + bduEsc(r.at || r.date) + ' · 조회 ' + bduNum(r.views) + (r.qOpen === false ? ' · <span class="bdu-tag gray">비공개</span>' : '') + '</span></div>'
    + bduMdHtml('bdu-det-b', r.q) + bduFilesHtml(r.files) + '</div>';
  var a = r.a
    ? '<div class="bdu-det"><div class="bdu-det-h"><span class="sym a">A</span><h3>답변</h3><span class="meta"><b>' + bduEsc(r.aOrg || '운영자') + '</b> · ' + bduEsc(r.aBy || '') + ' · ' + bduEsc(r.aAt || '') + (r.open === false ? ' · <span class="bdu-tag gray">비공개</span>' : '') + '</span></div>' + bduMdHtml('bdu-det-b ans', r.a) + '</div>'
    : '<div class="bdu-det"><div class="bdu-det-h"><span class="sym a">A</span><h3>답변</h3><span class="meta"><span class="bdu-tag amber">답변예정</span></span></div><div class="bdu-det-b none">아직 답변이 없습니다. 운영자가 답변을 달면 상태가 답변완료로 바뀝니다.</div></div>';
  return act + q + a;
}
function bduQnaNew() {                                 // crud N — [질문 등록] 입력 화면 열기
  bduEditId = null; bduAtt = []; bduView.qna = { mode: 'form', id: null }; renderBoard();
}
function bduQnaEdit(id) {                              // crud N — 내 질문 [수정] (답변 전만)
  var r = bduFind('qna', id); if (!r || !bduIsMine(r) || r.state !== '답변예정') return;
  bduEditId = id; bduAtt = JSON.parse(JSON.stringify(r.files || [])); bduView.qna = { mode: 'form', id: id }; renderBoard();
}
function bduQnaForm() {
  var r = bduEditId != null ? bduFind('qna', bduEditId) : null;
  var cur = r || { type: '', title: '', q: '', qOpen: true };
  var me = bduMe();
  var bodyVal = r ? cur.q : BDU_Q_TEMPLATE;   // 새 질문이면 AS-IS 기본 문구(화면경로 · 프로젝트번호 · 문의내용)
  return '<div class="bdu-act"><button class="bdu-btn" onclick="bduQnaList()">← 목록</button></div>'
    + '<div class="bdu-form"><div class="bdu-info"><div>※ 수주/매출 추정과 SG&A 추정은 Q&A로 문의를 받지 않으며 담당 조직에 문의 부탁 드립니다. (수주/매출 : Sales Operation팀, SG&A : 경영기획팀)</div>'
    + '<div>※ 타 시스템(구매시스템 · Finance 등) 관련 내용은 해당 시스템에 문의 후 Q&A 등록 부탁 드립니다.</div>'
    + '<div>※ 시스템 개선 요청은 Q&A로 접수받지 않으며, PMO 담당자와 협의하여 진행 부탁 드립니다.</div></div>'
    + '<div class="g">'
    + '<label>문의 유형<span class="req">*</span></label><div><select id="bdu-f-type"><option value="">선택</option>' + BDU_QNA_TYPES.map(function (t) { return '<option' + (t === cur.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + '<label>제목<span class="req">*</span></label><div><input type="text" id="bdu-f-title" maxlength="100" value="' + bduEsc(cur.title) + '" placeholder="무엇이 궁금한지 한 줄로"></div>'
    + '<label>공개여부</label><div><label class="sw"><input type="checkbox" id="bdu-f-open"' + (cur.qOpen === false ? '' : ' checked') + '> 공개 <em>— 끄면 작성자와 운영자만 봅니다</em></label></div>'
    + '<label>작성자</label><div class="val">' + bduEsc(me.name) + ' · ' + bduEsc(me.org) + '</div>'
    + '<label class="top">내용<span class="req">*</span></label><div id="bdu-f-editor" class="bdu-editor"><textarea id="bdu-f-body">' + bduEsc(bodyVal) + '</textarea><div class="bdu-ed-load">서식 편집기를 불러오는 중…</div></div>'
    + '<label class="top">첨부파일</label><div id="bdu-att">' + bduAttHtml() + '</div>'
    + '</div>'
    + '<div class="bdu-form-act">' + (r ? '<button class="bdu-btn danger" onclick="bduQnaAskDel(' + r.id + ')">삭제</button>' : '') + '<span class="bdu-sp"></span>'
    + '<button class="bdu-btn" onclick="bduQnaList()">취소</button><button class="bdu-btn pri" onclick="bduQnaSave()">' + (r ? '저장' : '등록') + '</button></div></div>';
}
function bduAttHtml() {
  return '<div class="bdu-att">' + bduAtt.map(function (f, n) { return '<span class="bdu-att-i">' + bduIc('clip') + bduEsc(f.name) + '<em>' + bduSize(f.size) + '</em><button type="button" onclick="bduAttDel(' + n + ')" title="첨부에서 없앰" aria-label="첨부 없앰">' + bduIc('x') + '</button></span>'; }).join('')
    + '<label class="bdu-att-add">' + bduIc('plus') + '파일 추가<input type="file" multiple onchange="bduAttAdd(this)"></label></div>'
    + '<div class="bdu-att-h">여러 개 올릴 수 있습니다. (목업: 이름 · 크기만 기록)</div>';
}
function bduAttAdd(el) {                               // crud C — 첨부 더하기 (목업: 이름 · 크기만)
  Array.prototype.forEach.call(el.files || [], function (f) { bduAtt.push({ name: f.name, size: f.size }); });
  var box = document.getElementById('bdu-att'); if (box) box.innerHTML = bduAttHtml();
}
function bduAttDel(n) {                                // crud D — 첨부 빼기
  bduAtt.splice(n, 1); var box = document.getElementById('bdu-att'); if (box) box.innerHTML = bduAttHtml();
}
function bduQnaSave() {                                // crud N — [등록|저장]: 필수 검사 → 저장 확인 팝업 (AS-IS "게시판서비스 Q&A 저장 — 저장하시겠습니까?")
  var g = function (k) { var el = document.getElementById('bdu-f-' + k); return el ? String(el.value).trim() : ''; };
  var type = g('type'), title = g('title'), body = bduQnaBodyVal();
  if (!type) { bduToast('문의 유형을 선택해 주세요.'); document.getElementById('bdu-f-type').focus(); return; }
  if (!title) { bduToast('제목을 입력해 주세요.'); document.getElementById('bdu-f-title').focus(); return; }
  if (!body || body.replace(/\s+/g, '') === BDU_Q_TEMPLATE.replace(/\s+/g, '')) { bduToast('내용을 입력해 주세요.'); bduQnaBodyFocus(); return; }   // 기본 문구만 있으면 빈 것으로
  if (document.getElementById('bdu-save-ov')) return;
  var ov = document.createElement('div'); ov.id = 'bdu-save-ov'; ov.className = 'bdu-ov';
  ov.innerHTML = '<div class="bdu-pop sm" role="dialog" aria-modal="true" aria-label="저장 확인"><div class="bdu-pop-h"><strong>게시판서비스 Q&A 저장</strong><button class="bdu-pop-x" onclick="bduSaveClose()" aria-label="닫기">닫기</button></div>'
    + '<div class="bdu-pop-b">저장하시겠습니까?</div>'
    + '<div class="bdu-pop-f"><span class="bdu-sp"></span><button class="bdu-btn" onclick="bduSaveClose()">취소</button><button class="bdu-btn pri" onclick="bduQnaSaveDo()">확인</button></div></div>';
  ov.onclick = function (e) { if (e.target === ov) bduSaveClose(); };
  document.body.appendChild(ov);
}
function bduSaveClose() { var ov = document.getElementById('bdu-save-ov'); if (ov) ov.remove(); }
function bduQnaSaveDo() {                              // crud C/U — 확인 → 등록 · 수정 저장 → 목록 (AS-IS QuestionStorage saveQuestion → onListMoveClick)
  bduSaveClose();
  var g = function (k) { var el = document.getElementById('bdu-f-' + k); return el ? String(el.value).trim() : ''; };
  var type = g('type'), title = g('title'), body = bduQnaBodyVal();
  if (!type || !title || !body) { bduToast('입력값을 확인해 주세요.'); return; }
  var open = !!document.getElementById('bdu-f-open').checked, me = bduMe();
  bduLoad();
  var id;
  if (bduEditId != null) {
    var r = bduFind('qna', bduEditId); if (!r) { bduToast('질문을 찾을 수 없습니다.'); bduQnaList(); return; }
    r.type = type; r.title = title; r.q = body; r.qOpen = open; r.files = bduAtt; r.modAt = bduNow(); id = r.id;
  } else {
    id = Math.max.apply(null, BDU.qna.map(function (x) { return x.id || 0; }).concat([500])) + 1;
    BDU.qna.unshift({ id: id, type: type, title: title, q: body, a: '', state: '답변예정', qOpen: open, open: true, files: bduAtt, org: me.org, writer: me.name, date: bduToday(), at: bduNow(), views: 0 });
  }
  var edited = bduEditId != null;
  bduPersist(); bduAtt = []; bduEditId = null;
  bduToast(edited ? '질문을 고쳤습니다.' : '질문을 등록했습니다. 운영자가 답변하면 상태가 답변완료로 바뀝니다.');
  BDU_ED = null; BDU_ED_HOST = null;
  bduView.qna = { mode: 'list', id: null }; bduPage.qna = 1; renderBoard();   // AS-IS 와 같이 목록으로
}
function bduQnaAskDel(id) {                            // crud N — 삭제 확인 팝업
  var r = bduFind('qna', id); if (!r || !bduIsMine(r) || r.state !== '답변예정') return;
  var ov = document.createElement('div'); ov.id = 'bdu-del-ov'; ov.className = 'bdu-ov';
  ov.innerHTML = '<div class="bdu-pop sm" role="dialog" aria-modal="true" aria-label="삭제 확인"><div class="bdu-pop-h"><strong>게시판서비스 Q&A 삭제</strong><button class="bdu-pop-x" onclick="bduDelClose()" aria-label="닫기">닫기</button></div>'
    + '<div class="bdu-pop-b"><b>' + bduEsc(r.title) + '</b><br>삭제하시겠습니까? 삭제 후에는 되돌릴 수 없습니다.</div>'
    + '<div class="bdu-pop-f"><span class="bdu-sp"></span><button class="bdu-btn" onclick="bduDelClose()">취소</button><button class="bdu-btn danger" onclick="bduQnaDel(' + id + ')">삭제</button></div></div>';
  ov.onclick = function (e) { if (e.target === ov) bduDelClose(); };
  document.body.appendChild(ov);
}
function bduDelClose() { var ov = document.getElementById('bdu-del-ov'); if (ov) ov.remove(); }
function bduQnaDel(id) {                               // crud D — 내 질문 삭제 (답변 전만)
  bduDelClose(); bduLoad();
  var i = BDU.qna.findIndex(function (r) { return r.id === id && bduIsMine(r) && r.state === '답변예정'; });
  if (i < 0) { bduToast('삭제할 수 없는 질문입니다.'); return; }
  BDU.qna.splice(i, 1); bduPersist(); bduToast('질문을 삭제했습니다.'); bduQnaList();
}

// 팝업 Esc
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (document.getElementById('bdu-save-ov')) bduSaveClose();
  else if (document.getElementById('bdu-del-ov')) bduDelClose();
  else if (document.getElementById('bdu-pop-ov')) bduPopClose();
});
// 첫 화면이 메인이면 팝업 (routeInitial 이 showMain 을 부르지만, 데코레이터 전에 돌았을 때를 대비)
window.addEventListener('load', function () { setTimeout(function () { bduMainPopup(true); }, 400); });
