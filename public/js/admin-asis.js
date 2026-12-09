// ════════════════════════════════════════
//  관리자 > AS-IS 관리자 메뉴 10종                       작성: 남주
// ════════════════════════════════════════
//
// AS-IS 관리자(base-front src/views/admin · shared)에 있고 목업 어드민에 없던 화면 10개를 옮깁니다.
// admin.js(수진)는 고치지 않고 그 뒤에 로드되어 메뉴와 화면을 끼워 넣습니다(apvline · closedate 패턴).
//   · ADMIN_SECTIONS 에 10개 메뉴 추가(부트 렌더 전 — admin.js 는 DOMContentLoaded 에 그림)
//   · admSectionBody 를 데코레이터로 감싸 이 파일의 메뉴만 여기서 그리고 나머지는 원래 함수로 넘깁니다
//   · 모달 · 토스트 · 표 · 버튼은 admin.js 공용(admModal · admToast · .adm-*)을 그대로 씁니다
//
//  메뉴(키)            AS-IS 원본
//  구성원 조회(member)     admin/member/MemberManagement.vue           — 조회 전용
//  SG&A 조직 관리(sgna)    admin/organization/SgnaOrganizationManagement.vue
//  계정과목 조회(acct)     admin/accountTitle/AccountTitleManagement.vue — 조회 전용
//  고객사 조회(client)     admin/client/ClientManagement.vue           — 조회 전용 + 상세
//  협력사 조회(partner)    admin/partner/PartnerManagement.vue         — 조회 전용 + 상세
//  사용자 그룹 관리(ugroup) shared/userGroup/UserGroupManagement.vue
//  화면 관리(page)         admin/page/PageManagement.vue
//  IP접근제어 관리(ip)     admin/ipAccessControl/IPAccessControlManagement.vue
//  게시판 관리(board)      admin/board/ (공지사항 · Q&A · 매뉴얼 탭)
//  첨부파일 관리(file)     admin/attachedFile/AttachedFileManagement.vue
//
// AS-IS 의 '행추가 → 그리드에서 바로 입력 → 저장' 방식은 목업 어드민 공통 방식(등록/수정 팝업 + 행별 삭제)으로 바꿨습니다.

// ── 목업 데이터 ──
var AAS_DEF = {
  memberOrg: [
    { name: '전체', lv: 0 },
    { name: 'AX사업본부', lv: 1 }, { name: 'AX ERP사업부 1팀', lv: 2, up: 'AX사업본부' }, { name: 'AX ERP사업부 2팀', lv: 2, up: 'AX사업본부' },
    { name: '데이터사업본부', lv: 1 }, { name: '데이터사업부', lv: 2, up: '데이터사업본부' }, { name: '데이터플랫폼팀', lv: 2, up: '데이터사업본부' },
    { name: '경영지원본부', lv: 1 }, { name: '재무팀', lv: 2, up: '경영지원본부' }, { name: '구매팀', lv: 2, up: '경영지원본부' },
  ],
  member: [
    { name: '이봄',   emp: '21043', pos: '책임', duty: 'PM',   dept: 'AX ERP사업부 1팀' },
    { name: '신성호', emp: '13016', pos: '수석', duty: '팀장', dept: 'AX ERP사업부 1팀' },
    { name: '윤가은', emp: '22071', pos: '선임', duty: '팀원', dept: 'AX ERP사업부 1팀' },
    { name: '장재호', emp: '15025', pos: '책임', duty: '팀원', dept: 'AX ERP사업부 2팀' },
    { name: '문태경', emp: '12008', pos: '수석', duty: '팀장', dept: 'AX ERP사업부 2팀' },
    { name: '한민석', emp: '21055', pos: '책임', duty: 'PM',   dept: '데이터사업부' },
    { name: '오세린', emp: '19032', pos: '수석', duty: '팀장', dept: '데이터사업부' },
    { name: '배준우', emp: '23014', pos: '선임', duty: '팀원', dept: '데이터플랫폼팀' },
    { name: '정다희', emp: '18047', pos: '책임', duty: '팀원', dept: '재무팀' },
    { name: '고현수', emp: '11003', pos: '수석', duty: '팀장', dept: '재무팀' },
    { name: '임채윤', emp: '20066', pos: '책임', duty: '팀원', dept: '구매팀' },
  ],
  sgna: [
    { id: 100, name: '경영지원부문',   cc: 'CC1000', real: 'O1000', abbr: '경영지원', eng: 'Management Support', start: '2020-01-01', end: '9999-12-31', parent: '',  phase: 1, sort: 1, type: '부문', code: 'CCC1000', used: true, img: false, exec: false },
    { id: 110, name: '재무실',         cc: 'CC1100', real: 'O1100', abbr: '재무',     eng: 'Finance Office',     start: '2020-01-01', end: '9999-12-31', parent: 100, phase: 2, sort: 1, type: '본부', code: 'CCC1100', used: true, img: false, exec: false },
    { id: 111, name: '회계팀',         cc: 'CC1110', real: 'O1110', abbr: '회계',     eng: 'Accounting Team',    start: '2020-01-01', end: '9999-12-31', parent: 110, phase: 3, sort: 1, type: '팀', code: 'CCC1110', used: true, img: false, exec: false },
    { id: 112, name: '자금팀',         cc: 'CC1120', real: 'O1120', abbr: '자금',     eng: 'Treasury Team',      start: '2021-07-01', end: '9999-12-31', parent: 110, phase: 3, sort: 2, type: '팀', code: 'CCC1120', used: true, img: false, exec: false },
    { id: 130, name: '임원실',         cc: 'CC1300', real: 'O1300', abbr: '임원',     eng: 'Executive Office',   start: '2020-01-01', end: '9999-12-31', parent: 100, phase: 2, sort: 3, type: '본부', code: 'CCC1300', used: true, img: true, exec: true },
    { id: 120, name: '인사실',         cc: 'CC1200', real: 'O1200', abbr: '인사',     eng: 'HR Office',          start: '2020-01-01', end: '9999-12-31', parent: 100, phase: 2, sort: 2, type: '본부', code: 'CCC1200', used: true, img: false, exec: false },
    { id: 121, name: '인사운영팀',     cc: 'CC1210', real: 'O1210', abbr: '인사운영', eng: 'HR Operation Team',  start: '2020-01-01', end: '9999-12-31', parent: 120, phase: 3, sort: 1, type: '팀', code: 'CCC1210', used: true, img: false, exec: false },
    { id: 200, name: '사업지원부문',   cc: 'CC2000', real: 'O2000', abbr: '사업지원', eng: 'Business Support',   start: '2020-01-01', end: '9999-12-31', parent: '',  phase: 1, sort: 2, type: '부문', code: 'CCC2000', used: true, img: false, exec: false },
    { id: 210, name: '구매실',         cc: 'CC2100', real: 'O2100', abbr: '구매',     eng: 'Procurement Office', start: '2020-01-01', end: '9999-12-31', parent: 200, phase: 2, sort: 1, type: '본부', code: 'CCC2100', used: true, img: false, exec: false },
    { id: 211, name: '외주관리팀',     cc: 'CC2110', real: 'O2110', abbr: '외주',     eng: 'Outsourcing Team',   start: '2022-01-01', end: '2025-12-31', parent: 210, phase: 3, sort: 1, type: '팀', code: 'CCC2110', used: true, img: false, exec: false },
  ],
  acct: [
    { code: '41110100', name: '용역매출',       mid: '매출액',     ci: '매출' },
    { code: '51110100', name: '급여',           mid: '인건비',     ci: '인건비' },
    { code: '51110300', name: '상여금',         mid: '인건비',     ci: '인건비' },
    { code: '51210100', name: '외주용역비',     mid: '외주비',     ci: '외주비' },
    { code: '51310100', name: '소프트웨어구입비', mid: '재료비',   ci: '재료비' },
    { code: '51310200', name: '하드웨어구입비', mid: '재료비',     ci: '재료비' },
    { code: '52110100', name: '여비교통비',     mid: '경비',       ci: '경비' },
    { code: '52110300', name: '회의비',         mid: '경비',       ci: '경비' },
    { code: '52120100', name: '지급수수료',     mid: '경비',       ci: '경비' },
    { code: '52130100', name: '하자보수비',     mid: 'A/S비',      ci: 'A/S비' },
  ],
  client: [
    { code: 'C10021', name: '한빛전자(주)',   erp: '100021', ceo: '김한빛', credit: 'AA',  brn: '214-81-10021', type: '전자부품 제조', cond: '제조업', rel: 'N', addr: '서울특별시 영등포구 국제금융로 10', zip: '07326', pub: '민간', limit: 5000000000 },
    { code: 'C10045', name: '대한물류(주)',   erp: '100045', ceo: '박대한', credit: 'A+',  brn: '120-86-10045', type: '화물 운송',     cond: '운수업', rel: 'N', addr: '인천광역시 중구 공항로 272',      zip: '22382', pub: '민간', limit: 2000000000 },
    { code: 'C10087', name: '미래에너지(주)', erp: '100087', ceo: '최미래', credit: 'A',   brn: '305-81-10087', type: '전력 공급',     cond: '전기업', rel: 'Y', addr: '울산광역시 남구 산업로 400',      zip: '44776', pub: '민간', limit: 8000000000 },
    { code: 'C20003', name: '한국공공데이터원', erp: '200003', ceo: '정공공', credit: '-', brn: '107-82-20003', type: '공공 행정',     cond: '서비스업', rel: 'N', addr: '세종특별자치시 도움6로 11',     zip: '30103', pub: '공공', limit: 0 },
    { code: 'C10112', name: '그린리테일(주)', erp: '100112', ceo: '윤그린', credit: 'BBB+', brn: '211-87-10112', type: '종합 소매',    cond: '도소매업', rel: 'N', addr: '서울특별시 송파구 올림픽로 300', zip: '05551', pub: '민간', limit: 1500000000 },
  ],
  partner: [
    { code: 'P30011', name: '코드웨이브(주)', abbr: '코드웨이브', ceo: '이코드', credit: 'A',   brn: '220-88-30011', l1: 'J', l2: 'J62', l3: 'J620', cond: '서비스업', type: '소프트웨어 개발', url: 'www.codewave.example', rel: 'N', addr: '경기도 성남시 분당구 판교로 235', zip: '13494' },
    { code: 'P30024', name: '데이터온(주)',   abbr: '데이터온',   ceo: '서데이', credit: 'BBB', brn: '135-86-30024', l1: 'J', l2: 'J63', l3: 'J631', cond: '서비스업', type: '데이터 처리',     url: 'www.dataon.example',   rel: 'N', addr: '서울특별시 강남구 테헤란로 427',  zip: '06159' },
    { code: 'P30037', name: '넥스트인프라(주)', abbr: '넥스트인프라', ceo: '한인프', credit: 'A-', brn: '214-87-30037', l1: 'F', l2: 'F42', l3: 'F423', cond: '건설업', type: '정보통신 공사', url: 'www.nextinfra.example', rel: 'N', addr: '서울특별시 구로구 디지털로 300', zip: '08378' },
    { code: 'P30052', name: '에이원솔루션(주)', abbr: '에이원', ceo: '김에이', credit: 'AA-', brn: '101-81-30052', l1: 'J', l2: 'J58', l3: 'J582', cond: '서비스업', type: '패키지 소프트웨어', url: 'www.a1sol.example', rel: 'Y', addr: '서울특별시 중구 을지로 65', zip: '04539' },
  ],
  ugroup: [
    { id: 1, type: '공용 그룹', name: '원가 마감 담당자', note: '월마감 알림 메일 수신 그룹', owner: '고현수', members: ['18047', '11003'] },
    { id: 2, type: '공용 그룹', name: 'AX사업본부 PM',    note: '실행예산 기안 안내 수신',     owner: '신성호', members: ['21043', '15025'] },
    { id: 3, type: '개인 그룹', name: '내 프로젝트 팀원', note: '',                            owner: '이봄',   members: ['22071', '15025'] },
  ],
  page: [
    { name: '실행예산 원가현황', route: '/budget/BudgetStatus',     file: 'views/budget/BudgetStatus.vue',     mode: 'OFF' },
    { name: '실행예산 원가조정', route: '/budget/BudgetAdjust',     file: 'views/budget/BudgetAdjust.vue',     mode: 'OFF' },
    { name: '변경 이력',         route: '/budget/BudgetHistory',    file: 'views/budget/BudgetHistory.vue',    mode: 'OFF' },
    { name: '프로젝트 현황',     route: '/project/ProjectStatus',   file: 'views/project/ProjectStatus.vue',   mode: 'ON'  },
    { name: '공지사항',          route: '/board/notice/NoticeList', file: 'views/board/notice/NoticeList.vue', mode: 'ON'  },
    { name: 'AI 레포트',         route: '/aiReport/AiReport',       file: 'views/aiReport/AiReport.vue',       mode: 'OFF' },
    { name: '투자 프로젝트',     route: '/project/InvestProject',   file: 'views/project/InvestProject.vue',   mode: 'OFF' },
  ],
  ip: [
    { reg: '2026-03-02 09:10', mod: '2026-03-02 09:10', ip: '10.20.31.15',  owner: '11003', by: '13016' },
    { reg: '2026-03-02 09:11', mod: '2026-06-18 14:22', ip: '10.20.31.16',  owner: '18047', by: '13016' },
    { reg: '2026-05-11 17:40', mod: '2026-05-11 17:40', ip: '10.20.44.102', owner: '21043', by: '13016' },
    { reg: '2026-09-01 10:05', mod: '2026-09-01 10:05', ip: '172.16.8.21',  owner: '23014', by: '19032' },
  ],
  notice: [
    { type: '긴급작업공지', title: '11/29(토) 02:00~06:00 시스템 정기 점검', pop: 'Y', org: '데이터플랫폼팀', writer: '배준우', date: '2026-11-25', views: 412, body: '점검 시간 동안 로그인이 제한됩니다.' },
    { type: '공지',         title: '2026년 12월 실행예산 마감 일정 안내',     pop: 'N', org: '재무팀',         writer: '고현수', date: '2026-11-20', views: 286, body: '12월 마감은 12/26(금) 18시입니다.' },
    { type: '안내',         title: '원가조정 화면 Agent 제안 기능 사용 안내', pop: 'N', org: 'AX ERP사업부 1팀', writer: '신성호', date: '2026-11-12', views: 198, body: '예산 조정안 카드의 출처 태그를 확인하세요.' },
    { type: '작업공지',     title: 'ERP 환율 연동 배치 시간 변경',            pop: 'N', org: '데이터플랫폼팀', writer: '배준우', date: '2026-10-30', views: 77,  body: '매일 07:00 → 06:30 으로 변경됩니다.' },
  ],
  qna: [
    { type: '수주',     title: '외주비 PO가 원가현황에 안 보입니다',        org: 'AX ERP사업부 2팀', writer: '장재호', date: '2026-11-26', views: 14, state: '답변예정', q: 'PO 발행 후 하루가 지났는데 실적에 반영되지 않습니다.', a: '' },
    { type: '수주',     title: 'P레벨 단가가 바뀌면 계획 MM 금액도 바뀌나요?', org: 'AX ERP사업부 1팀', writer: '윤가은', date: '2026-11-21', views: 31, state: '답변완료', q: '단가 변경 시점 이후 계획에도 적용되는지 궁금합니다.', a: '적용일 이후 월부터 새 단가로 다시 계산됩니다.' },
    { type: '플랫폼',   title: '데이터 다운로드 권한 요청',                  org: '데이터사업부',     writer: '한민석', date: '2026-11-18', views: 9,  state: '확인 중',  q: '원가현황 엑셀 다운로드가 안 됩니다.', a: '' },
    { type: '투자',     title: '투자 프로젝트 종료 후 실적 수정 가능 여부',   org: '재무팀',           writer: '정다희', date: '2026-11-04', views: 22, state: '조치 중',  q: '종료된 투자 프로젝트의 실적을 정정해야 합니다.', a: '' },
  ],
  manual: [
    { type: '메인',   title: '실행예산 원가조정',   remark: '예산 조정안 작성 · 기안 · 결재 흐름', org: 'AX ERP사업부 1팀', writer: '신성호', date: '2026-11-10', views: 532, body: '' },
    { type: '매뉴얼', title: '실행예산 원가현황',   remark: '계정별 계획 · 실적 조회',             org: 'AX ERP사업부 1팀', writer: '신성호', date: '2026-10-28', views: 301, body: '' },
    { type: '매뉴얼', title: '프로젝트 개설 관리',  remark: 'W/G · 사내 프로젝트 개설 신청',       org: '데이터사업부',     writer: '오세린', date: '2026-10-15', views: 144, body: '' },
  ],
  folder: [
    { id: 1, name: 'board',    up: 0 }, { id: 2, name: 'notice', up: 1 }, { id: 3, name: 'manual', up: 1 },
    { id: 4, name: 'budget',   up: 0 }, { id: 5, name: 'po',     up: 4 }, { id: 6, name: 'approval', up: 4 },
  ],
  file: [
    { folder: 2, name: '정기점검_안내.pdf',          real: 'f8a1c2e4.pdf',  size: 248320,  ext: 'pdf',  date: '2026-11-25 10:02' },
    { folder: 3, name: '원가조정_매뉴얼_v3.pptx',     real: '0b77de19.pptx', size: 5321984, ext: 'pptx', date: '2026-11-10 16:40' },
    { folder: 3, name: '원가현황_매뉴얼.pdf',         real: '91c0aa3e.pdf',  size: 1880064, ext: 'pdf',  date: '2026-10-28 09:15' },
    { folder: 5, name: 'PO_2026-1102_코드웨이브.xlsx', real: '5d2e8f01.xlsx', size: 64512,   ext: 'xlsx', date: '2026-11-02 13:21' },
    { folder: 6, name: '실행예산_기안_첨부.zip',      real: 'c4f3b8a2.zip',  size: 9437184, ext: 'zip',  date: '2026-11-19 18:05' },
  ],
};

// ── 저장소(localStorage) ──
var AAS_KEY = 'budgetai.admin.asis.v1';
var AAS = {};
function aasLoad() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(AAS_KEY) || '{}') || {}; } catch (e) { saved = {}; }
  Object.keys(AAS_DEF).forEach(function (k) { AAS[k] = saved[k] != null ? saved[k] : JSON.parse(JSON.stringify(AAS_DEF[k])); });
}
function aasPersist() { try { localStorage.setItem(AAS_KEY, JSON.stringify(AAS)); } catch (e) {} }
aasLoad();

// ── 유틸 ──
function aasE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function aasNow() { return (typeof admNowStr === 'function') ? admNowStr() : new Date().toISOString().slice(0, 16).replace('T', ' '); }
function aasToday() { return aasNow().slice(0, 10); }
function aasMoney(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
function aasSize(b) { b = Number(b) || 0; return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
// [2026.12.09 남주] 조회 기간 — 달력에서 아예 못 고르게(min / max). 시작은 끝보다 뒤 X · 끝은 시작보다 앞 X · 오늘 뒤 X · 최대 N일(시작 · 끝 포함)
//   쓰는 법: '<input type="date"' + aasRange('from', from, to, 7) + ' onchange="내핸들러(..);aasRangeSync(this)">' — 두 칸은 같은 부모 안에 둠
//   손으로 쳐서 넣는 경우를 위해 [조회] 때 검사(토스트)는 그대로 둠
function aasDay(d, n) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + (x.getMonth() < 9 ? '0' : '') + (x.getMonth() + 1) + '-' + (x.getDate() < 10 ? '0' : '') + x.getDate(); }
function aasToday() { var d = new Date(); return aasDay(d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), 0); }
function aasRangeMM(which, from, to, max) {
  var t = aasToday(), lo = '', hi = t;
  if (which === 'from') { if (to) { hi = to < t ? to : t; if (max) lo = aasDay(to, -(max - 1)); } }
  else { if (from) { lo = from; if (max) { var e = aasDay(from, max - 1); hi = e < t ? e : t; } } }
  return { min: lo, max: hi };
}
function aasRange(which, from, to, max) {
  var m = aasRangeMM(which, from, to, max);
  return ' data-range="' + which + '" data-rmax="' + (max || 0) + '"' + (m.min ? ' min="' + m.min + '"' : '') + ' max="' + m.max + '"';
}
function aasRangeSync(el) {
  var box = el.parentNode; while (box && box.querySelectorAll('input[data-range]').length < 2) box = box.parentNode;
  if (!box) return;
  var f = box.querySelector('input[data-range="from"]'), t = box.querySelector('input[data-range="to"]'), max = +el.getAttribute('data-rmax') || 0;
  [f, t].forEach(function (x) { var m = aasRangeMM(x.getAttribute('data-range'), f.value, t.value, max); if (m.min) x.min = m.min; else x.removeAttribute('min'); x.max = m.max; });
}
function aasEmpty(cols, msg) { return '<tr><td colspan="' + cols + '" class="aas-empty">' + (msg || '조회된 데이터가 없습니다.') + '</td></tr>'; }
function aasMemberName(emp) { var m = (AAS.member || []).find(function (x) { return x.emp === emp; }); return m ? m.name : ''; }

// ── 화면 정의 (조회 조건 · 컬럼 · 입력 항목 · 상세) ──
// search: { t:'radio', opts:[[라벨, 필드]] } = AS-IS 라디오 + 검색어 / { t:'text'|'select', k, label, opts }
var AAS_SC = {
  member: {
    noun: '구성원', ro: true,
    search: [{ t: 'radio', opts: [['이름', 'name'], ['사번', 'emp']] }],
    cols: [{ k: 'name', label: '이름', b: true }, { k: 'emp', label: '사번', code: true }, { k: 'pos', label: '직위' }, { k: 'duty', label: '직책' }, { k: 'dept', label: '부서' }],
    note: '※ HR 인사 마스터에서 받은 구성원을 조회만 합니다. 왼쪽 조직을 누르면 그 조직 구성원만 봅니다.',
  },
  acct: {
    noun: '계정과목', ro: true,
    search: [{ t: 'radio', opts: [['계정코드', 'code'], ['계정명', 'name']] }],
    cols: [{ k: 'code', label: '계정코드', code: true }, { k: 'name', label: '계정명', b: true }, { k: 'mid', label: '중계정명' }, { k: 'ci', label: 'CI명', tag: true }],
    note: '※ ERP 계정과목을 조회만 합니다. CI명은 수행원가 계정(인건비 · 외주비 · 재료비 · 경비 · A/S비) 묶음입니다.',
  },
  client: {
    noun: '고객사', ro: true,
    search: [{ t: 'radio', opts: [['회사명', 'name'], ['사업자 등록번호', 'brn'], ['업종', 'type']] }],
    cols: [{ k: 'code', label: '코드', code: true }, { k: 'name', label: '회사명', b: true }, { k: 'ceo', label: '대표자' }, { k: 'credit', label: '신용등급' },
      { k: 'brn', label: '사업자등록번호' }, { k: 'type', label: '업종' }, { k: 'cond', label: '업태' }, { k: 'rel', label: '관계사여부' }, { k: 'pub', label: '공공구분', tag: true }],
    detail: [['회사명', 'name'], ['ERP코드', 'erp'], ['고객사ID', 'code'], ['대표자', 'ceo'], ['신용등급', 'credit'], ['사업자등록번호', 'brn'], ['업태', 'cond'], ['업종', 'type'],
      ['관계사여부', 'rel'], ['주소', 'addr'], ['우편번호', 'zip'], ['공공구분', 'pub'], ['여신금액', 'limit', aasMoney]],
    note: '※ ERP 고객 마스터를 조회만 합니다. 줄을 누르면 오른쪽에 상세가 열립니다.',
  },
  partner: {
    noun: '협력사', ro: true,
    search: [{ t: 'radio', opts: [['회사명', 'name'], ['사업자 등록번호', 'brn'], ['업종', 'type']] }],
    cols: [{ k: 'code', label: '코드', code: true }, { k: 'name', label: '회사명', b: true }, { k: 'ceo', label: '대표자' }, { k: 'brn', label: '사업자등록번호' },
      { k: 'type', label: '업종' }, { k: 'cond', label: '업태' }, { k: 'rel', label: '관계사여부' }, { k: 'addr', label: '주소', muted: true }],
    detail: [['회사명', 'name'], ['협력사코드', 'code'], ['회사명약어', 'abbr'], ['대표자', 'ceo'], ['신용등급', 'credit'], ['사업자등록번호', 'brn'], ['업종대분류코드', 'l1'], ['업종중분류코드', 'l2'],
      ['업종소분류코드', 'l3'], ['업태', 'cond'], ['업종', 'type'], ['URL', 'url'], ['관계사여부', 'rel'], ['주소', 'addr'], ['우편번호', 'zip']],
    note: '※ 구매 협력사 마스터를 조회만 합니다. 줄을 누르면 오른쪽에 상세가 열립니다.',
  },
  // page: 화면 관리는 전용 화면(aasPageHtml)으로 옮김 [2026.12.01]
  ip: {
    noun: 'IP', add: '＋ IP 등록',
    search: [{ t: 'text', k: 'ip', label: 'IP주소' }, { t: 'text', k: 'owner', label: 'IP소유자사번' }, { t: 'text', k: 'by', label: '등록자사번' }],
    cols: [{ k: 'reg', label: '등록일', muted: true }, { k: 'mod', label: '수정일', muted: true }, { k: 'ip', label: 'IP 주소', code: true },
      { k: 'owner', label: 'IP 소유자 사번', fmt: function (v) { return aasE(v) + ' <span class="adm-muted">' + aasE(aasMemberName(v)) + '</span>'; } },
      { k: 'by', label: '등록자 사번', fmt: function (v) { return aasE(v) + ' <span class="adm-muted">' + aasE(aasMemberName(v)) + '</span>'; } }],
    fields: [
      { k: 'ip', label: 'IP 주소', req: 'IP 주소를 입력해 주세요.', valid: /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/, validMsg: 'IP 주소 형식이 올바르지 않습니다. (예: 10.20.31.15)' },
      { k: 'owner', label: 'IP 소유자 사번', req: 'IP 소유자 사번을 입력해 주세요.' },
      { k: 'by', label: '등록자 사번', def: '13016' },
    ],
    stamp: true,
    note: '※ 운영모드(긴급) 전환 시 여기 등록된 IP에서만 접속할 수 있습니다. [운영모드 전환]을 누르면 접속 중인 모든 사용자가 로그아웃됩니다.',
  },
  notice: {
    noun: '공지사항', add: '＋ 공지사항 등록',
    search: [{ t: 'select', k: 'type', label: '구분', opts: ['공지', '작업공지', '안내', '긴급작업공지'] }, { t: 'text', k: 'title', label: '제목' }],
    cols: [{ k: 'type', label: '구분', fmt: function (v) { return '<span class="adm-pill ' + (v === '긴급작업공지' ? 'red' : v === '작업공지' ? 'amber' : 'blue') + '">' + aasE(v) + '</span>'; } },
      { k: 'title', label: '제목', b: true }, { k: 'pop', label: '메인팝업' }, { k: 'org', label: '조직' }, { k: 'writer', label: '작성자' }, { k: 'date', label: '등록일', muted: true }, { k: 'views', label: '조회수', num: true }],
    fields: [
      { k: 'type', label: '구분', type: 'select', opts: ['', '공지', '작업공지', '안내', '긴급작업공지'], req: '구분을 선택해 주세요.' },
      { k: 'pop', label: '메인팝업', type: 'select', opts: ['N', 'Y'], def: 'N' },
      { k: 'title', label: '제목', req: '제목을 입력해 주세요.', full: true },
      { k: 'body', label: '내용', type: 'textarea', req: '내용을 입력해 주세요.', full: true },
    ],
    writer: true,
    note: '※ 메인팝업 Y 인 공지는 사용자가 로그인하면 메인 화면에 팝업으로 뜹니다.',
  },
  qna: {
    noun: 'Q&A', ro: true, del: true,
    search: [{ t: 'select', k: 'type', label: '구분', opts: ['수주', '플랫폼', '투자', '인력추정'] }, { t: 'select', k: 'state', label: 'Q&A상태', opts: ['답변예정', '답변완료', '확인 중', '조치 중'] },
      { t: 'text', k: 'title', label: '제목' }, { t: 'text', k: 'writer', label: '작성자' }],
    cols: [{ k: 'type', label: '구분', tag: true }, { k: 'title', label: '제목', b: true }, { k: 'org', label: '조직' }, { k: 'writer', label: '작성자' }, { k: 'date', label: '등록일', muted: true }, { k: 'views', label: '조회수', num: true },
      { k: 'state', label: 'Q&A상태', fmt: function (v, r, i) { return '<button class="adm-pill ' + (v === '답변완료' ? 'green' : v === '답변예정' ? 'red' : 'amber') + ' aas-pillbtn" onclick="event.stopPropagation();aasQnaAnswer(' + i + ')" title="답변 등록">' + aasE(v) + '</button>'; } }],
    note: '※ 질문은 사용자가 Q&A 화면에서 올립니다. 관리자는 상태 칸을 눌러 답변을 등록하고 상태를 바꿉니다.',
  },
  manual: {
    noun: '매뉴얼', add: '＋ 매뉴얼 등록',
    search: [{ t: 'text', k: 'title', label: '화면명' }],
    cols: [{ k: 'type', label: '구분', fmt: function (v) { return '<span class="adm-pill ' + (v === '메인' ? 'green' : 'blue') + '">' + aasE(v) + '</span>'; } },
      { k: 'title', label: '화면명', b: true }, { k: 'remark', label: '화면설명' }, { k: 'org', label: '조직' }, { k: 'writer', label: '작성자' }, { k: 'date', label: '등록일', muted: true }, { k: 'views', label: '조회수', num: true }],
    fields: [
      { k: 'title', label: '화면명', req: '화면명을 입력해 주세요.' },
      { k: 'type', label: '구분', type: 'select', opts: ['매뉴얼', '메인'], def: '매뉴얼' },
      { k: 'remark', label: '화면설명', req: '화면설명을 입력해 주세요.', full: true },
      { k: 'body', label: '내용', type: 'textarea', req: '내용을 입력해 주세요.', full: true },
    ],
    writer: true,
    rowBtns: function (r, i) { return r.type === '메인' ? '' : '<button class="adm-btn sm ghost" onclick="event.stopPropagation();aasManualMain(' + i + ')">메인 등록</button>'; },
    note: '※ [메인 등록]한 매뉴얼은 사용자 메인 화면의 매뉴얼 바로가기에 걸립니다(한 건).',
  },
};

// ── 조회 조건 상태: draft(입력 중) → [조회] 누르면 applied ──
var aasDraft = {}, aasApplied = {}, aasSel = {};
function aasDraftOf(key) { return aasDraft[key] || (aasDraft[key] = { _type: (AAS_SC[key].search || []).filter(function (s) { return s.t === 'radio'; }).map(function (s) { return s.opts[0][1]; })[0] || '' }); }
function aasSetDraft(key, k, v) { aasDraftOf(key)[k] = v; }
function aasSearch(key) {
  aasApplied[key] = JSON.parse(JSON.stringify(aasDraftOf(key)));
  aasSel[key] = null;
  asiteRender();
}
function aasReset(key) { aasDraft[key] = null; aasApplied[key] = null; aasSel[key] = null; asiteRender(); }

function aasMatch(key, r) {
  var sc = AAS_SC[key], q = aasApplied[key];
  if (!q) return true;
  return (sc.search || []).every(function (s) {
    if (s.t === 'radio') { var w = (q._q || '').trim().toLowerCase(); return !w || String(r[q._type] || '').toLowerCase().indexOf(w) >= 0; }
    var v = (q[s.k] || '').trim();
    if (!v) return true;
    if (s.t === 'select') return String(r[s.k]) === v;
    return String(r[s.k] || '').toLowerCase().indexOf(v.toLowerCase()) >= 0;
  });
}

// ── 공통 렌더: 조회 조건 패널 ──
function aasSearchHtml(key) {
  var sc = AAS_SC[key], d = aasDraftOf(key);
  if (!sc.search) return '';
  var parts = sc.search.map(function (s) {
    if (s.t === 'radio') {
      return '<div class="aas-sf aas-sf-radio">' + s.opts.map(function (o) {
        return '<label class="aas-radio"><input type="radio" name="aas-r-' + key + '"' + (d._type === o[1] ? ' checked' : '') + ' onclick="aasSetDraft(\'' + key + '\',\'_type\',\'' + o[1] + '\')"> ' + o[0] + '</label>';
      }).join('') + '<input class="adm-search aas-q" placeholder="검색어" value="' + aasE(d._q || '') + '" oninput="aasSetDraft(\'' + key + '\',\'_q\',this.value)" onkeydown="if(event.key===\'Enter\')aasSearch(\'' + key + '\')"></div>';
    }
    if (s.t === 'select') {
      return '<div class="aas-sf"><label>' + s.label + '</label><select class="adm-filter" onchange="aasSetDraft(\'' + key + '\',\'' + s.k + '\',this.value)"><option value="">전체</option>'
        + s.opts.map(function (o) { return '<option' + (d[s.k] === o ? ' selected' : '') + '>' + aasE(o) + '</option>'; }).join('') + '</select></div>';
    }
    return '<div class="aas-sf"><label>' + s.label + '</label><input class="adm-search" value="' + aasE(d[s.k] || '') + '" oninput="aasSetDraft(\'' + key + '\',\'' + s.k + '\',this.value)" onkeydown="if(event.key===\'Enter\')aasSearch(\'' + key + '\')"></div>';
  }).join('');
  return '<div class="aas-searchbox">' + parts + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasReset(\'' + key + '\')">초기화</button>'
    + '<button class="adm-btn pri" onclick="aasSearch(\'' + key + '\')">조회</button></div></div>';
}

// ── 공통 렌더: 표 ──
function aasCell(c, r, i) {
  var v = r[c.k];
  if (c.fmt) return c.fmt(v, r, i);
  if (c.code) return '<span class="adm-code">' + aasE(v) + '</span>';
  if (c.tag) return v ? '<span class="adm-tag">' + aasE(v) + '</span>' : '';
  if (c.muted) return '<span class="adm-muted">' + aasE(v == null || v === '' ? '-' : v) + '</span>';
  if (c.num) return aasMoney(v);
  if (c.b) return '<b>' + aasE(v) + '</b>';
  return aasE(v == null || v === '' ? '-' : v);
}
// rows: [{r, i}] (i = 원본 인덱스) / opt: { extraBtns, filterFn }
function aasTableHtml(key, opt) {
  opt = opt || {};
  var sc = AAS_SC[key], all = AAS[key] || [];
  var rows = all.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return aasMatch(key, x.r) && (!opt.filterFn || opt.filterFn(x.r)); });
  var manage = !sc.ro || sc.del || sc.rowBtns;
  var heads = '<th class="num">No</th>' + sc.cols.map(function (c) { return '<th' + (c.num ? ' class="num"' : '') + '>' + c.label + '</th>'; }).join('') + (manage ? '<th style="text-align:center">관리</th>' : '');
  var ncol = sc.cols.length + 1 + (manage ? 1 : 0);
  var body = rows.length ? rows.map(function (x, n) {
    var on = aasSel[key] === x.i ? ' class="aas-on"' : '';
    var click = sc.detail ? ' onclick="aasPick(\'' + key + '\',' + x.i + ')" style="cursor:pointer"' : '';
    var btns = '';
    if (manage) {
      btns = '<td style="white-space:nowrap;text-align:center">' + (sc.rowBtns ? sc.rowBtns(x.r, x.i) + ' ' : '')
        + (!sc.ro ? '<button class="adm-btn sm" onclick="event.stopPropagation();aasForm(\'' + key + '\',' + x.i + ')">수정</button> ' : '')
        + '<button class="adm-btn sm del" onclick="event.stopPropagation();aasAskDel(\'' + key + '\',' + x.i + ')">삭제</button></td>';
    }
    return '<tr' + on + click + '><td class="num adm-muted">' + (n + 1) + '</td>'
      + sc.cols.map(function (c) { return '<td' + (c.num ? ' class="num"' : '') + '>' + aasCell(c, x.r, x.i) + '</td>'; }).join('') + btns + '</tr>';
  }).join('') : aasEmpty(ncol);
  var bar = '<div class="adm-toolbar aas-bar">'
    + '<span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + all.length + '건</span></span><span class="aas-sp"></span>'
    + (opt.extraBtns || '')
    + (!sc.ro ? '<button class="adm-btn" onclick="aasSaveAll(\'' + sc.noun + '\')">저장</button><button class="adm-btn pri" onclick="aasForm(\'' + key + '\',null)">' + (sc.add || '＋ 등록') + '</button>' : '')
    + '</div>';
  return bar + '<table class="adm-table aas-table"><thead><tr>' + heads + '</tr></thead><tbody>' + body + '</tbody></table>';
}
function aasDetailHtml(key) {
  var sc = AAS_SC[key], i = aasSel[key];
  if (!sc.detail || i == null || !AAS[key][i]) return '';
  var r = AAS[key][i];
  return '<div class="aas-detail"><div class="aas-detail-h"><b>' + aasE(r.name) + '</b><button class="adm-modal-x" onclick="aasPick(\'' + key + '\',null)" title="상세 닫기">✕</button></div>'
    + '<div class="aas-dl">' + sc.detail.map(function (d) {
      var v = r[d[1]]; v = d[2] ? d[2](v) : v;
      return '<div class="aas-dt">' + d[0] + '</div><div class="aas-dd">' + aasE(v == null || v === '' ? '-' : v) + '</div>';
    }).join('') + '</div></div>';
}
function aasPick(key, i) { aasSel[key] = (i == null || aasSel[key] === i) ? null : i; asiteRender(); }

// 기본 화면 = 조회 조건 + (표 | 표 + 상세)
function aasStdHtml(key, opt) {
  var sc = AAS_SC[key];
  var det = aasDetailHtml(key);
  var table = aasTableHtml(key, opt);
  return aasSearchHtml(key)
    + (det ? '<div class="aas-split aas-split-detail"><div class="aas-main aas-scroll">' + table.replace('aas-table"', 'aas-table aas-nowrap"') + '</div>' + det + '</div>' : table)
    + (sc.note ? '<div class="adm-note">' + sc.note + '</div>' : '');
}

// ── 공통 등록/수정/삭제 ──
function aasForm(key, i) {
  var sc = AAS_SC[key];
  i = (i == null || i === 'null') ? null : Number(i);
  var r = i != null ? AAS[key][i] : {};
  var body = sc.fields.map(function (f) {
    var v = r[f.k] != null ? r[f.k] : (f.def != null ? f.def : '');
    var inp;
    if (f.type === 'select') inp = '<select id="aas-f-' + f.k + '">' + f.opts.map(function (o) { return '<option value="' + aasE(o) + '"' + (String(o) === String(v) ? ' selected' : '') + '>' + (o === '' ? '선택' : aasE(o)) + '</option>'; }).join('') + '</select>';
    else if (f.type === 'textarea') inp = '<textarea id="aas-f-' + f.k + '" rows="5">' + aasE(v) + '</textarea>';
    else inp = '<input id="aas-f-' + f.k + '" value="' + aasE(v) + '">';
    return '<div class="adm-field' + (f.full ? ' full' : '') + '"><label>' + f.label + (f.req ? '<span class="req">*</span>' : '') + '</label>' + inp + '</div>';
  }).join('');
  admModal('<div class="adm-modal wide">'
    + '<div class="adm-modal-head"><b>' + sc.noun + (i != null ? ' 수정' : ' 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form">' + body + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button>'
    + '<button class="adm-btn pri" onclick="aasFormSave(\'' + key + '\',' + (i != null ? i : 'null') + ')">' + (i != null ? '수정' : '등록') + '</button></div></div>');
}
function aasFormSave(key, i) {
  var sc = AAS_SC[key];
  i = (i == null || i === 'null') ? null : Number(i);
  var o = i != null ? JSON.parse(JSON.stringify(AAS[key][i])) : {};
  for (var n = 0; n < sc.fields.length; n++) {
    var f = sc.fields[n], el = document.getElementById('aas-f-' + f.k);
    if (!el) continue;
    var v = String(el.value).trim();
    if (f.req && !v) { admToast(f.req); el.focus(); return; }
    if (f.valid && v && !f.valid.test(v)) { admToast(f.validMsg); el.focus(); return; }
    o[f.k] = v;
  }
  if (sc.stamp) { o.mod = aasNow(); if (i == null) o.reg = o.mod; }
  if (sc.writer && i == null) { o.org = '데이터플랫폼팀'; o.writer = '관리자'; o.date = aasToday(); o.views = 0; }
  if (i != null) AAS[key][i] = o; else AAS[key].unshift(o);
  aasPersist(); admCloseModal(); asiteRender();
  admToast(sc.noun + (i != null ? '을(를) 수정했습니다.' : '을(를) 등록했습니다.'));
}
function aasConfirm(title, msg, okLabel, okCall) {
  admModal('<div class="adm-modal" style="width:420px">'
    + '<div class="adm-modal-head"><b>' + title + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">' + msg + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button>'
    + '<button class="adm-btn pri aas-danger" onclick="' + okCall + '">' + okLabel + '</button></div></div>');
}
function aasAskDel(key, i) {
  var r = AAS[key][i]; if (!r) return;
  aasConfirm('삭제 확인', '<b>' + aasE(r.title || r.name || r.ip || ('항목 ' + (i + 1))) + '</b> 을(를) 삭제하시겠습니까?<br><span class="adm-muted">삭제 후에는 되돌릴 수 없습니다.</span>', '삭제', 'aasDel(\'' + key + '\',' + i + ')');
}
function aasDel(key, i) {
  AAS[key].splice(i, 1);
  if (aasSel[key] === i) aasSel[key] = null;
  aasPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.');
}
function aasSaveAll(noun) { aasPersist(); admToast((noun || '') + ' 변경 내용을 저장했습니다.'); }

// ════ ① 구성원 조회 — 왼쪽 조직 + 오른쪽 구성원 ════
var aasMemberOrg = '전체';
function aasMemberOrgPick(name) { aasMemberOrg = name; asiteRender(); }
function aasMemberHtml() {
  var orgs = AAS.memberOrg.map(function (o) {
    var cnt = AAS.member.filter(function (m) { return aasMemberInOrg(m, o.name); }).length;
    return '<button class="aas-tree-i lv' + o.lv + (aasMemberOrg === o.name ? ' on' : '') + '" onclick="aasMemberOrgPick(\'' + aasE(o.name) + '\')">'
      + aasE(o.name) + ' <span class="adm-muted">' + cnt + '</span></button>';
  }).join('');
  return aasSearchHtml('member')
    + '<div class="aas-split"><div class="aas-side"><div class="aas-side-h">조직</div>' + orgs + '</div>'
    + '<div class="aas-main">' + aasTableHtml('member', { filterFn: function (m) { return aasMemberInOrg(m, aasMemberOrg); } }) + '</div></div>'
    + '<div class="adm-note">' + AAS_SC.member.note + '</div>';
}
function aasMemberInOrg(m, org) {
  if (org === '전체') return true;
  if (m.dept === org) return true;
  var d = AAS.memberOrg.find(function (o) { return o.name === m.dept; });
  return !!(d && d.up === org);
}

// ════ ② SG&A 조직 관리 — 트리 표(접기/펼치기) ════
// [2026.11.30 남주] UI/UX 개선 — 검색해도 상위 조직 유지 · 검색 한 칸 · 접기 꺾쇠(조직도와 같은 모양)
//   · AS-IS 빠진 칸(조직 유형 · 가상 조직 · 임원 · 조직 코드) · 삭제 = 사용 안 함(AS-IS isUsed=false)
//   · [저장] 버튼 제거(등록 · 수정 · 삭제가 바로 저장됨) · 입력 검사 · 종료일 "계속" 표시 · [종료 · 삭제된 조직 보기]
// [2026.11.30 2차] "줄을 골라야 수정된다"를 알기 어려움 → 고르기 단계 없앰
//   · 조직명을 누르면 수정 팝업 · 줄마다 [＋ 하위] · 삭제/되살리기는 팝업 안 · 사용/종료 → "상태" 한 칸 · 팝업은 3칸 배치로 한 화면에
var aasSgnaFold = {}, aasSgnaShowOff = false;
var AAS_SGNA_TYPE = ['부문', '사업부', '본부', '담당', '팀'];   // 임시값 — AS-IS 소스에서 확인된 5개(부문 CI0050.1796 · 사업부 4043 · 담당 6907 · 본부 · 팀). 전체 목록은 공통코드 '조직_유형_코드'(DB)
var AAS_SGNA_FOREVER = '9999-12-31';
function aasSgnaUsed(o) { return o.used !== false; }
// [2026.12.01 남주] HR 에서 받은 조직은 일단 모두 수정 · 삭제 불가(가상 조직 여부 포함 — HR 가상 조직의 수정 범위는 확인 뒤 정함).
//   이 화면에서 만든 조직(own=true)만 수정 · 삭제. 새로 만드는 조직은 가상 조직.
//   HR 조직인지 가리는 실제 값은 확인 필요 — 지금은 목업 값 own 으로 가림(이 함수만 바꾸면 됨)
function aasSgnaIsHr(o) { return !!o && !o.own; }
function aasSgnaEnded(o) { return !!o.end && o.end < aasToday(); }
function aasSgnaOff(o) { return !aasSgnaUsed(o) || aasSgnaEnded(o); }
// 상태 한 칸: 삭제됨(사용 안 함) > 종료(종료 일자 지남) > 사용 중
function aasSgnaState(o) { return !aasSgnaUsed(o) ? 'del' : aasSgnaEnded(o) ? 'end' : 'on'; }
function aasSgnaStatePill(o) {
  var s = aasSgnaState(o);
  return s === 'del' ? '<span class="adm-pill red">삭제됨</span>' : s === 'end' ? '<span class="adm-pill gray">종료</span>' : '<span class="adm-pill green">사용 중</span>';
}
function aasSgnaById(id) { return AAS.sgna.find(function (o) { return String(o.id) === String(id); }); }
function aasSgnaKids(pid) { return AAS.sgna.filter(function (o) { return String(o.parent) === String(pid); }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); }); }
function aasSgnaDesc(id) { var ids = []; (function c(p) { aasSgnaKids(p).forEach(function (k) { ids.push(k.id); c(k.id); }); })(id); return ids; }
// 트리 순서대로 { o, lv, up(상위 id 목록) }
function aasSgnaRows() {
  var out = [];
  (function walk(pid, lv, up) {
    aasSgnaKids(pid).forEach(function (o) { out.push({ o: o, lv: lv, up: up }); walk(o.id, lv + 1, up.concat([o.id])); });
  })('', 0, []);
  return out;
}
function aasSgnaHtml() {
  var all = aasSgnaRows();
  // 종료 · 삭제된 조직은 기본으로 숨김(상위가 숨으면 하위도)
  var offIds = {}; all.forEach(function (r) { if (aasSgnaOff(r.o) || r.up.some(function (u) { return offIds[u]; })) offIds[r.o.id] = true; });
  var nOff = Object.keys(offIds).length;
  var base = aasSgnaShowOff ? all : all.filter(function (r) { return !offIds[r.o.id]; });
  var hasKid = {}; base.forEach(function (r) { if (r.up.length) hasKid[r.up[r.up.length - 1]] = true; });
  var q = aasApplied.sgna, w = q && (q._q || '').trim().toLowerCase();
  var hit = {}, keep = {};
  if (w) {
    base.forEach(function (r) {
      var o = r.o;
      if ([o.name, o.eng, o.abbr, o.cc, o.real].some(function (v) { return String(v || '').toLowerCase().indexOf(w) >= 0; })) {
        hit[o.id] = true; keep[o.id] = true; r.up.forEach(function (u) { keep[u] = true; });
      }
    });
  }
  var rows = base.filter(function (r) { return w ? keep[r.o.id] : !r.up.some(function (u) { return aasSgnaFold[u]; }); });
  // [2026.12.01 남주] 표는 조직 종료 일자까지만 — 가상 조직은 조직명 옆 '가상' 태그로 보이고, 임원 · 정렬 ID · 조직단계 · 상위 조직 ID · ID 는 팝업(상세)에서
  var cols = ['조직명', '하위 조직', '상태', 'CC조직 코드', '실제 조직 코드', '조직 약어 명', '조직 영문 명', '조직 유형', '조직 시작 일자', '조직 종료 일자'];
  var body = rows.length ? rows.map(function (r) {
    var o = r.o, kid = hasKid[o.id], open = w ? true : !aasSgnaFold[o.id];
    var guides = ''; for (var d = 0; d < r.lv; d++) guides += '<span class="aorg-g"></span>';
    var tog = kid && !w ? '<button class="aorg-tog" onclick="aasSgnaToggle(' + o.id + ')" title="' + (open ? '접기' : '펼치기') + '"><span class="aorg-chev' + (open ? ' on' : '') + '"></span></button>'
      : '<span class="aorg-tog aorg-tog-x"></span>';
    var cls = (aasSgnaOff(o) ? 'aas-ended' : '') + (w && !hit[o.id] ? ' aorg-dim' : '');
    var forever = !o.end || o.end === AAS_SGNA_FOREVER;
    var addKid = aasSgnaState(o) === 'on' ? '<button class="adm-btn sm asg-kid" onclick="aasSgnaForm(\'child\',' + o.id + ')" title="' + aasE(o.name) + ' 아래에 하위 조직 등록">＋ 하위</button>' : '';
    return '<tr class="' + cls + '">'
      + '<td class="aorg-td"><div class="aorg-name">' + guides + tog
      + '<a class="asg-link' + (kid ? ' aorg-nm-p' : '') + '" onclick="aasSgnaForm(\'edit\',' + o.id + ')" title="' + (aasSgnaIsHr(o) ? 'HR 조직 — 눌러서 상세 보기(수정 불가)' : '눌러서 수정') + '">' + aasOrgMark(o.name, w) + '</a>'
      + (o.img ? ' <span class="adm-pill amber">가상</span>' : '') + '</div></td>'
      + '<td class="asg-c">' + addKid + '</td>'
      + '<td class="asg-c">' + aasSgnaStatePill(o) + '</td>'
      + '<td class="adm-code">' + aasOrgMark(o.cc, w) + '</td><td class="adm-code">' + aasOrgMark(o.real, w) + '</td>'
      + '<td>' + aasOrgMark(o.abbr, w) + '</td><td class="adm-muted">' + aasOrgMark(o.eng, w) + '</td>'
      + '<td>' + (o.type ? aasE(o.type) : '<span class="adm-muted">-</span>') + '</td>'
      + '<td class="adm-muted">' + aasE(o.start) + '</td><td class="adm-muted">' + (forever ? '계속' : aasE(o.end)) + '</td></tr>';
  }).join('') : aasEmpty(cols.length, '조건에 맞는 조직이 없습니다.');
  var d = aasDraftOf('sgna');
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>조직</label>'
    + '<input class="adm-search aorg-q" placeholder="조직명 · 영문명 · 약어명 · CC조직 코드" value="' + aasE(d._q || '') + '" oninput="aasSetDraft(\'sgna\',\'_q\',this.value)" onkeydown="if(event.key===\'Enter\')aasSearch(\'sgna\')"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasReset(\'sgna\')">초기화</button><button class="adm-btn pri" onclick="aasSearch(\'sgna\')">조회</button></div></div>';
  var cnt = w ? '검색결과 <b>' + Object.keys(hit).length + '</b>건 <span class="adm-muted">/ 총 ' + base.length + '건 · 상위 조직은 흐리게</span>'
    : '총 <b>' + base.length + '</b>건' + (!aasSgnaShowOff && nOff ? ' <span class="adm-muted">(종료 · 삭제 ' + nOff + '건 숨김)</span>' : '');
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">' + cnt + '</span>'
    + '<label class="asg-chk"><input type="checkbox"' + (aasSgnaShowOff ? ' checked' : '') + ' onclick="aasSgnaToggleOff()"> 종료 · 삭제된 조직 보기</label>'
    + (w ? '' : '<button class="adm-btn sm asg-fold" onclick="aasSgnaFoldAll(false)">모두 펼치기</button><button class="adm-btn sm" onclick="aasSgnaFoldAll(true)">모두 접기</button>')
    + '<span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="aasSgnaForm(\'top\')">＋ 최상위 조직 등록</button></div>';
  return search + bar
    + '<div class="aas-scroll"><table class="adm-table aas-table aas-nowrap asg-table"><thead><tr>' + cols.map(function (c, n) { return '<th' + (n >= 1 && n <= 2 ? ' class="asg-c"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note">※ HR 에서 받은 조직은 조회만 됩니다(가상 조직이어도 같음). 수정 · 삭제는 이 화면에서 만든 조직만 되고, 새로 등록하는 조직은 모두 가상 조직(노란 [가상] 표시)이 됩니다.<br>'
    + '※ 조직명을 누르면 팝업이 열립니다(수정 · 삭제도 팝업 안에서). [＋ 하위]는 그 조직 아래에 새 가상 조직을 등록합니다. 등록 · 수정 · 삭제는 누르는 즉시 저장됩니다.<br>'
    + '※ 삭제한 조직은 지난 집계와 연결을 지키려고 실제로 지우지 않고 <b>삭제됨</b>으로 남깁니다. [종료 · 삭제된 조직 보기]를 켜고 조직명을 누르면 되살릴 수 있습니다.</div>';
}
AAS_SC.sgna = { noun: 'SG&A 조직', search: [], cols: [] };
function aasSgnaToggle(id) { aasSgnaFold[id] = !aasSgnaFold[id]; asiteRender(); }
function aasSgnaFoldAll(fold) { aasSgnaFold = {}; if (fold) AAS.sgna.forEach(function (o) { if (aasSgnaKids(o.id).length) aasSgnaFold[o.id] = true; }); asiteRender(); }
function aasSgnaToggleOff() { aasSgnaShowOff = !aasSgnaShowOff; asiteRender(); }
// mode: top(최상위 등록) · child(id 아래 등록) · edit(id 수정)
function aasSgnaForm(mode, id) {
  var tgt = id != null ? aasSgnaById(id) : null;
  if ((mode === 'child' || mode === 'edit') && !tgt) return;
  if (mode === 'child' && aasSgnaState(tgt) !== 'on') { admToast('종료되었거나 삭제된 조직 아래에는 등록할 수 없습니다.'); return; }
  var r = mode === 'edit' ? tgt : { start: aasToday(), end: AAS_SGNA_FOREVER, type: mode === 'child' ? '' : AAS_SGNA_TYPE[0] };
  var st = mode === 'edit' ? aasSgnaState(r) : 'on', hr = mode === 'edit' && aasSgnaIsHr(r), ro = st === 'del' || hr;   // 삭제된 조직은 보기만 + [되살리기] · HR 조직은 보기만
  var up = mode === 'top' ? '최상위' : mode === 'child' ? tgt.name : (r.parent ? (aasSgnaById(r.parent) || {}).name : '최상위');
  var inp = function (k, label, req, type, ph) {
    return '<div class="adm-field"><label>' + label + (req ? '<span class="req">*</span>' : '') + '</label><input id="aas-sg-' + k + '"' + (type ? ' type="' + type + '"' : '')
      + (ph ? ' placeholder="' + ph + '"' : '') + (ro ? ' readonly' : '') + ' value="' + aasE(r[k] == null ? '' : r[k]) + '" oninput="aasSgnaClrErr()"></div>';
  };
  var chk = function (k, label, on) { return '<label class="asg-chk"><input type="checkbox" id="aas-sg-' + k + '"' + (on ? ' checked' : '') + (ro ? ' disabled' : '') + '> ' + label + '</label>'; };
  var info = '<div class="asg-info"><span><em>상위 조직</em>' + aasE(up) + '</span>'
    + '<span><em>조직 코드</em>' + (r.code ? '<code>' + aasE(r.code) + '</code>' : '<span class="adm-muted">저장하면 C + CC조직 코드</span>') + '</span>'
    + (mode === 'edit' ? '<span><em>상태</em>' + aasSgnaStatePill(r) + '</span><span><em>조직단계</em>' + aasE(r.phase) + '</span><span><em>상위 조직 ID</em>' + aasE(r.parent || '-') + '</span><span><em>ID</em>' + aasE(r.id) + '</span>' : '') + '</div>';
  var notice = hr ? '<div class="asg-notice">HR 에서 받은 조직이라 수정 · 삭제할 수 없습니다(가상 조직 여부 포함). 이 화면에서 만든 조직만 고칠 수 있습니다.</div>'
    : st === 'end' ? '<div class="asg-notice">종료된 조직입니다. 종료 일자를 오늘 이후로 바꾸면 다시 <b>사용 중</b>이 됩니다.</div>'
    : st === 'del' ? '<div class="asg-notice red">삭제된 조직입니다. 고치려면 먼저 [되살리기]를 눌러 주세요.</div>' : '';
  var left = mode !== 'edit' || hr ? '' : st === 'del' ? '<button class="adm-btn pri" onclick="aasSgnaRestore(' + r.id + ')">되살리기</button>'
    : '<button class="adm-btn del" onclick="aasSgnaAskDel(' + r.id + ')">삭제</button>';
  var right = '<button class="adm-btn" onclick="admCloseModal()">' + (ro ? '닫기' : '취소') + '</button>'
    + (ro ? '' : '<button class="adm-btn pri" onclick="aasSgnaSave(\'' + mode + '\',' + (id != null ? id : 'null') + ')">' + (mode === 'edit' ? '수정' : '등록') + '</button>');
  admModal('<div class="adm-modal asg-modal"><div class="adm-modal-head"><b>' + (hr ? 'SG&A 조직 상세 (HR)' : ro ? '삭제된 SG&A 조직' : mode === 'edit' ? 'SG&A 가상 조직 수정' : mode === 'child' ? 'SG&A 하위 가상 조직 등록' : 'SG&A 최상위 가상 조직 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + info + notice
    + '<div class="adm-form asg-form">'
    + inp('name', '조직명', 1) + inp('cc', 'CC조직 코드', 1, '', '다른 조직과 겹치면 안 됨') + inp('real', '실제 조직 코드')
    + inp('abbr', '조직 약어 명') + inp('eng', '조직 영문 명')
    + '<div class="adm-field"><label>조직 유형</label><select id="aas-sg-type"' + (ro ? ' disabled' : '') + '><option value="">선택 안 함</option>'
    + AAS_SGNA_TYPE.map(function (t) { return '<option' + (r.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + inp('start', '조직 시작 일자', 1, 'date') + inp('end', '조직 종료 일자 <span class="asg-lh">(없으면 9999-12-31)</span>', 1, 'date')
    + inp('sort', '조직 정렬 ID <span class="asg-lh">(비우면 맨 아래)</span>', 0, 'number')
    + '<div class="adm-field full"><div class="asg-chks">' + '<label class="asg-chk"><input type="checkbox" id="aas-sg-img"' + (mode !== 'edit' || r.img ? ' checked' : '') + ' disabled> 가상 조직' + (hr ? '' : ' <span class="asg-lh">(여기서 만든 조직은 모두 가상)</span>') + '</label>' + chk('exec', '임원 조직', r.exec) + '</div></div>'
    + '</div><div class="adm-modal-foot asg-foot">' + left + '<span class="aas-sp"></span>' + right + '</div></div>');
}
// 오류는 틀린 칸 바로 아래에 띄우고 그 칸으로 스크롤(팝업 맨 아래에 두면 스크롤에 가려 안 보였음)
function aasSgnaClrErr() {
  Array.prototype.forEach.call(document.querySelectorAll('.asg-bad'), function (el) { el.classList.remove('asg-bad'); });
  Array.prototype.forEach.call(document.querySelectorAll('.asg-ferr'), function (el) { el.remove(); });
}
function aasSgnaErr(k, msg) {
  aasSgnaClrErr();
  var el = document.getElementById('aas-sg-' + k);
  if (!el) { admToast(msg); return false; }
  el.classList.add('asg-bad');
  var m = document.createElement('div'); m.className = 'asg-ferr'; m.textContent = msg;
  el.insertAdjacentElement('afterend', m);
  el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true });
  return false;
}
function aasSgnaSave(mode, id) {
  var g = function (k) { var el = document.getElementById('aas-sg-' + k); return el ? el.value.trim() : ''; };
  var c = function (k) { var el = document.getElementById('aas-sg-' + k); return !!(el && el.checked); };
  var tgt = id != null ? aasSgnaById(id) : null;
  var self = mode === 'edit' ? tgt : null;
  if (self && aasSgnaIsHr(self)) { admToast('HR 에서 받은 조직은 수정할 수 없습니다.'); return false; }
  if (!g('name')) return aasSgnaErr('name', '조직명을 입력해 주세요.');
  if (!g('cc')) return aasSgnaErr('cc', 'CC조직 코드를 입력해 주세요.');
  var dup = AAS.sgna.find(function (o) { return o !== self && String(o.cc).toLowerCase() === g('cc').toLowerCase(); });
  if (dup) return aasSgnaErr('cc', '이미 쓰고 있는 CC조직 코드입니다 (' + dup.name + (aasSgnaUsed(dup) ? '' : ', 삭제됨') + ').');
  if (!g('start')) return aasSgnaErr('start', '조직 시작 일자를 입력해 주세요.');
  if (!g('end')) return aasSgnaErr('end', '조직 종료 일자를 입력해 주세요. 끝나는 날이 없으면 9999-12-31 입니다.');
  if (g('start') > g('end')) return aasSgnaErr('end', '조직 종료 일자가 시작 일자보다 빠릅니다.');
  if (g('sort') !== '' && !/^\d+$/.test(g('sort'))) return aasSgnaErr('sort', '0 이상의 숫자로 입력해 주세요.');
  var o = self || { id: Math.max.apply(null, AAS.sgna.map(function (x) { return x.id; }).concat([0])) + 1, parent: mode === 'child' ? tgt.id : '', phase: mode === 'child' ? tgt.phase + 1 : 1, used: true };
  ['name', 'cc', 'real', 'abbr', 'eng', 'type', 'start', 'end'].forEach(function (k) { o[k] = g(k); });
  o.img = true; o.own = true; o.exec = c('exec');   // 여기서 등록 · 수정하는 조직은 이 화면에서 만든 가상 조직뿐
  if (!o.code) o.code = 'C' + o.cc;   // AS-IS: 추가할 때 organizationCode = 'C' + ccOrganizationCode
  o.sort = g('sort') !== '' ? Number(g('sort')) : (mode === 'edit' ? o.sort : aasSgnaKids(o.parent).reduce(function (m, k) { return Math.max(m, k.sort || 0); }, 0) + 1);
  if (!self) { AAS.sgna.push(o); if (mode === 'child') aasSgnaFold[tgt.id] = false; }
  aasPersist(); admCloseModal(); asiteRender();
  admToast('SG&A 조직을 ' + (self ? '수정' : '등록') + '했습니다.');
}
function aasSgnaAskDel(id) {
  var o = aasSgnaById(id); if (!o) return;
  if (aasSgnaIsHr(o)) { admToast('HR 에서 받은 조직은 삭제할 수 없습니다.'); return; }
  var hrKid = aasSgnaDesc(o.id).map(aasSgnaById).find(function (k) { return aasSgnaUsed(k) && aasSgnaIsHr(k); });
  if (hrKid) { admToast('아래에 HR 조직(' + hrKid.name + ')이 있어 삭제할 수 없습니다.'); return; }
  var n = aasSgnaDesc(o.id).filter(function (k) { return aasSgnaUsed(aasSgnaById(k)); }).length;
  aasConfirm('삭제 확인', '<b>' + aasE(o.name) + '</b> 을(를) 삭제하시겠습니까?'
    + (n ? '<br><span style="color:#c40025">하위 조직 ' + n + '개도 함께 삭제됩니다.</span>' : '')
    + '<br><span class="adm-muted">지난 SG&A 집계와 연결을 지키려고 실제로 지우지 않고 삭제됨으로 남깁니다. [종료 · 삭제된 조직 보기]에서 되살릴 수 있습니다.</span>', '삭제', 'aasSgnaDel(' + o.id + ')');
}
function aasSgnaDel(id) {
  if (aasSgnaIsHr(aasSgnaById(id))) return;
  [id].concat(aasSgnaDesc(id)).forEach(function (k) { var o = aasSgnaById(k); if (o) o.used = false; });
  aasPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.');
}
function aasSgnaRestore(id) {
  var o = aasSgnaById(id); if (!o) return;
  var p = o.parent ? aasSgnaById(o.parent) : null;
  if (p && !aasSgnaUsed(p)) { admToast('상위 조직(' + p.name + ')이 삭제된 상태입니다. 상위 조직을 먼저 되살려 주세요.'); return; }
  o.used = true; aasPersist(); admCloseModal(); asiteRender();
  var n = aasSgnaDesc(id).filter(function (k) { return !aasSgnaUsed(aasSgnaById(k)); }).length;
  admToast('되살렸습니다.' + (n ? ' 하위 조직 ' + n + '개는 삭제된 그대로입니다 — 필요하면 하나씩 되살려 주세요.' : ''));
}
(function asgStyle() {
  if (document.getElementById('asg-style')) return;
  var st = document.createElement('style'); st.id = 'asg-style';
  st.textContent = ''
    + '.asg-table td.aorg-td{padding-top:0!important;padding-bottom:0!important}.asg-table .aorg-name{min-height:44px}'
    + '.asg-table .aorg-name .adm-pill{margin-left:6px}.asg-c{text-align:center!important}'
    + '.asg-link{color:#1d4ed8;cursor:pointer;text-decoration:none;overflow:hidden;text-overflow:ellipsis}.asg-link:hover{text-decoration:underline}'
    + '.aas-ended .asg-link{color:#94a3b8}'
    + '.asg-table .adm-btn.asg-kid{padding:3px 10px;font-size:12px;min-height:0}'
    + '.asg-chk{display:inline-flex;align-items:center;gap:6px;font-size:13px!important;font-weight:600!important;color:#475569;cursor:pointer;margin-left:14px;white-space:nowrap}'
    + '.asg-fold{margin-left:14px}'
    + '.asg-chks{display:flex;gap:4px;flex-wrap:wrap}.asg-chks .asg-chk{margin-left:0;margin-right:22px}'
    + '.adm-modal.asg-modal{width:960px}'
    + '.adm-form.asg-form{grid-template-columns:repeat(3,1fr);gap:10px 16px;padding-top:12px}'
    + '.asg-lh{font-weight:500;color:#94a3b8}'
    + '.asg-info{display:flex;gap:28px;flex-wrap:wrap;align-items:center;padding:12px 20px;background:#f7f9fc;border-bottom:1px solid var(--sk-border,#e5e9f0);font-size:13.5px;font-weight:700;color:#0f172a}'
    + '.asg-info em{font-style:normal;font-weight:700;color:#64748b;margin-right:8px;font-size:12.5px}'
    + '.asg-notice{margin:12px 20px 0;padding:9px 12px;border-radius:8px;background:#fff7ed;color:#9a5b06;font-size:13px;font-weight:600}.asg-notice.red{background:#fdecec;color:#b80022}'
    + '.asg-foot{justify-content:flex-start}'
    + '.asg-ferr{color:#c40025;font-size:12.5px;font-weight:700;margin-top:5px}'
    // 드롭다운: 브라우저 기본 모양 대신 입력칸과 같은 높이 · 테두리 + 꺾쇠(접기 버튼과 같은 모양)
    + '.adm-form.asg-form select{-webkit-appearance:none;-moz-appearance:none;appearance:none;height:37px;line-height:1.2;padding-right:34px;cursor:pointer;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 12 12%22%3E%3Cpath d=%22M2.5 4.5 6 8l3.5-3.5%22 fill=%22none%22 stroke=%22%23475569%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E") no-repeat right 12px center/12px 12px}'
    + '.adm-form.asg-form select:hover{border-color:#94a3b8}'
    + '.adm-form.asg-form select:disabled{background-color:#f7f9fc;color:#94a3b8;cursor:default;opacity:1}'
    + '.adm-form input.asg-bad{border-color:#c40025!important;box-shadow:0 0 0 2px #fdecec}'
    + '@media (max-width:900px){.adm-form.asg-form{grid-template-columns:1fr 1fr}}';
  document.head.appendChild(st);
})();

// ════ ③ 사용자 그룹 관리 — 왼쪽 그룹 + 오른쪽 그룹 멤버 ════
var aasUgSel = null, aasUgChk = {};
function aasUgHtml() {
  if (aasUgSel == null && AAS.ugroup.length) aasUgSel = AAS.ugroup[0].id;
  var g = AAS.ugroup.find(function (x) { return x.id === aasUgSel; });
  var left = AAS.ugroup.length ? AAS.ugroup.map(function (x, n) {
    return '<tr class="' + (x.id === aasUgSel ? 'aas-on' : '') + '" onclick="aasUgPick(' + x.id + ')" style="cursor:pointer"><td class="num adm-muted">' + (n + 1) + '</td>'
      + '<td><span class="adm-pill ' + (x.type === '공용 그룹' ? 'blue' : 'gray') + '">' + aasE(x.type) + '</span></td><td><b>' + aasE(x.name) + '</b></td>'
      + '<td class="adm-muted">' + aasE(x.note || '-') + '</td><td>' + aasE(x.owner) + '</td></tr>';
  }).join('') : aasEmpty(5, '사용자 그룹이 없습니다.');
  var mem = g ? g.members.map(function (emp, n) {
    var m = AAS.member.find(function (x) { return x.emp === emp; }) || { emp: emp, name: '-', dept: '-' };
    return '<tr><td style="text-align:center"><input type="checkbox"' + (aasUgChk[emp] ? ' checked' : '') + ' onclick="aasUgCheck(\'' + emp + '\',this.checked)"></td><td class="num adm-muted">' + (n + 1) + '</td>'
      + '<td class="adm-code">' + aasE(m.emp) + '</td><td><b>' + aasE(m.name) + '</b></td><td>' + aasE(m.dept) + '</td></tr>';
  }).join('') : '';
  return '<div class="aas-split aas-split-half">'
    + '<div class="aas-main"><div class="adm-toolbar aas-bar"><span class="aas-cnt"><b>사용자 그룹</b> <span class="adm-muted">' + AAS.ugroup.length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn sm" onclick="aasUgForm(null)">＋ 그룹 등록</button><button class="adm-btn sm" onclick="aasUgForm(aasUgSel)">수정</button>'
    + '<button class="adm-btn sm del" onclick="aasUgAskDel()">그룹 삭제</button><button class="adm-btn sm pri" onclick="aasSaveAll(\'사용자 그룹\')">그룹 저장</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th class="num">No.</th><th>그룹 유형</th><th>그룹 명</th><th>그룹 설명</th><th>생성자</th></tr></thead><tbody>' + left + '</tbody></table></div>'
    + '<div class="aas-main"><div class="adm-toolbar aas-bar"><span class="aas-cnt"><b>' + (g ? aasE(g.name) : '그룹 멤버') + '</b> <span class="adm-muted">' + (g ? g.members.length + '명' : '') + '</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn sm" onclick="aasUgAddMember()">＋ 사용자 추가</button><button class="adm-btn sm del" onclick="aasUgDelMember()">사용자 삭제</button>'
    + '<button class="adm-btn sm pri" onclick="aasSaveAll(\'사용자 목록\')">사용자 목록 저장</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th style="width:34px"></th><th class="num">No.</th><th>사번</th><th>이름</th><th>조직</th></tr></thead><tbody>'
    + (g ? (mem || aasEmpty(5, '멤버가 없습니다. [＋ 사용자 추가]로 넣으세요.')) : aasEmpty(5, '사용자그룹을 선택해 주세요.')) + '</tbody></table></div></div>'
    + '<div class="adm-note">※ 공용 그룹은 메일 수신자 · 결재 협조 대상 등에서 한 번에 고를 때 씁니다. 개인 그룹은 만든 사람만 씁니다.</div>';
}
function aasUgPick(id) { aasUgSel = id; aasUgChk = {}; asiteRender(); }
function aasUgCheck(emp, on) { aasUgChk[emp] = on; }
function aasUgForm(id) {
  var g = id != null ? AAS.ugroup.find(function (x) { return x.id === id; }) : null;
  if (id != null && !g) { admToast('사용자그룹을 선택해 주세요.'); return; }
  g = g || { type: '공용 그룹', name: '', note: '' };
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>' + (id != null ? '사용자 그룹 수정' : '사용자 그룹 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form"><div class="adm-field"><label>그룹 유형</label><select id="aas-ug-type">' + ['공용 그룹', '개인 그룹'].map(function (t) { return '<option' + (t === g.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + '<div class="adm-field"><label>그룹 명<span class="req">*</span></label><input id="aas-ug-name" value="' + aasE(g.name) + '"></div>'
    + '<div class="adm-field full"><label>그룹 설명</label><input id="aas-ug-note" value="' + aasE(g.note) + '"></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aasUgSave(' + (id != null ? id : 'null') + ')">' + (id != null ? '수정' : '등록') + '</button></div></div>');
}
function aasUgSave(id) {
  var name = document.getElementById('aas-ug-name').value.trim();
  if (!name) { admToast('그룹 명을 입력해 주세요.'); return; }
  var g = id != null ? AAS.ugroup.find(function (x) { return x.id === id; }) : { id: Math.max.apply(null, AAS.ugroup.map(function (x) { return x.id; }).concat([0])) + 1, owner: '관리자', members: [] };
  g.type = document.getElementById('aas-ug-type').value; g.name = name; g.note = document.getElementById('aas-ug-note').value.trim();
  if (id == null) { AAS.ugroup.push(g); aasUgSel = g.id; }
  aasPersist(); admCloseModal(); asiteRender(); admToast('사용자 그룹을 ' + (id != null ? '수정' : '등록') + '했습니다.');
}
function aasUgAskDel() {
  var g = AAS.ugroup.find(function (x) { return x.id === aasUgSel; });
  if (!g) { admToast('사용자그룹을 선택해 주세요.'); return; }
  aasConfirm('사용자 그룹 삭제', '<b>' + aasE(g.name) + '</b> 그룹을 삭제하시겠습니까?<br><span class="adm-muted">멤버 ' + g.members.length + '명의 그룹 연결도 함께 지워집니다.</span>', '삭제', 'aasUgDel()');
}
function aasUgDel() { AAS.ugroup = AAS.ugroup.filter(function (x) { return x.id !== aasUgSel; }); aasUgSel = null; aasPersist(); admCloseModal(); asiteRender(); admToast('사용자 그룹을 삭제했습니다.'); }
function aasUgAddMember() {
  var g = AAS.ugroup.find(function (x) { return x.id === aasUgSel; });
  if (!g) { admToast('사용자그룹을 선택해 주세요.'); return; }
  var cand = AAS.member.filter(function (m) { return g.members.indexOf(m.emp) < 0; });
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>사용자 추가 — ' + aasE(g.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-pick">' + (cand.length ? cand.map(function (m) {
      return '<label class="aas-pick-i"><input type="checkbox" value="' + m.emp + '" class="aas-ug-cand"> <b>' + aasE(m.name) + '</b> <span class="adm-code">' + m.emp + '</span> <span class="adm-muted">' + aasE(m.dept) + '</span></label>';
    }).join('') : '<div class="aas-empty">추가할 구성원이 없습니다.</div>') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aasUgAddMemberSave()">추가</button></div></div>');
}
function aasUgAddMemberSave() {
  var g = AAS.ugroup.find(function (x) { return x.id === aasUgSel; });
  var pick = Array.prototype.slice.call(document.querySelectorAll('.aas-ug-cand:checked')).map(function (el) { return el.value; });
  if (!pick.length) { admToast('추가할 사용자를 선택해 주세요.'); return; }
  g.members = g.members.concat(pick);
  aasPersist(); admCloseModal(); asiteRender(); admToast(pick.length + '명을 추가했습니다. [사용자 목록 저장]으로 확정하세요.');
}
function aasUgDelMember() {
  var g = AAS.ugroup.find(function (x) { return x.id === aasUgSel; });
  var del = Object.keys(aasUgChk).filter(function (k) { return aasUgChk[k]; });
  if (!g || !del.length) { admToast('삭제할 사용자를 선택해 주세요.'); return; }
  g.members = g.members.filter(function (e) { return del.indexOf(e) < 0; });
  aasUgChk = {}; aasPersist(); asiteRender(); admToast(del.length + '명을 그룹에서 뺐습니다.');
}

// ════ ④ IP접근제어 — 운영모드 전환 · 엑셀 업로드 ════
function aasIpHtml() {
  return aasStdHtml('ip', { extraBtns: '<button class="adm-btn" onclick="aasIpUpload()">⬆ 엑셀 업로드</button>' })
    .replace('<div class="aas-searchbox">', '<div class="aas-modebar"><span>운영모드(긴급)</span><span class="adm-muted">장애 · 보안 사고 때 등록 IP 외 접속을 막습니다.</span><span class="aas-sp"></span>'
      + '<button class="adm-btn aas-danger-o" onclick="aasIpMode()">운영모드 전환</button></div><div class="aas-searchbox">');
}
function aasIpUpload() {
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>IP 엑셀 업로드</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">엑셀 칸 순서: <b>IP 주소 · IP 소유자 사번 · 등록자 사번</b><br><input type="file" accept=".xlsx,.xls,.csv" style="margin-top:12px"><br>'
    + '<span class="adm-muted">업로드하면 IP 형식 · 사번을 검사(데이터 검사)한 뒤 목록에 더합니다. (목업: 실제 파일은 읽지 않음)</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="admCloseModal();admToast(\'목업: 엑셀 업로드는 동작하지 않습니다.\')">업로드</button></div></div>');
}
function aasIpMode() {
  aasConfirm('운영모드 전환', '운영모드 전환 하시겠습니까?<br><b style="color:#c40025">접속된 모든 사용자가 로그아웃 됩니다.</b>', '전환', 'aasIpMode2()');
}
function aasIpMode2() {
  aasConfirm('한 번 더 확인', '한번 더 체크 합니다.<br>정말로 운영모드 전환 하시겠습니까?<br><b style="color:#c40025">접속된 모든 사용자가 로그아웃 됩니다.</b>', '운영모드 전환', 'admCloseModal();admToast(\'운영모드로 전환했습니다. (목업: 실제 로그아웃 없음)\')');
}

// ════ ⑤ 게시판 관리 — 공지사항 · Q&A · 매뉴얼 탭 ════
var aasBoardTab = 'notice';
var AAS_BOARD_TABS = [['notice', '공지사항'], ['qna', 'Q&A'], ['manual', '매뉴얼']];
function aasBoardGo(t) { aasBoardTab = t; asiteRender(); }
function aasBoardHtml() {
  return '<div class="aas-tabs">' + AAS_BOARD_TABS.map(function (t) {
    return '<button class="aas-tab' + (aasBoardTab === t[0] ? ' on' : '') + '" onclick="aasBoardGo(\'' + t[0] + '\')">' + t[1] + ' <span class="adm-muted">' + AAS[t[0]].length + '</span></button>';
  }).join('') + '</div>' + aasStdHtml(aasBoardTab);
}
function aasQnaAnswer(i) {
  var r = AAS.qna[i]; if (!r) return;
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>답변 등록</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-qa"><div class="aas-qa-t"><span class="adm-tag">' + aasE(r.type) + '</span> <b>' + aasE(r.title) + '</b></div>'
    + '<div class="adm-muted">' + aasE(r.org) + ' · ' + aasE(r.writer) + ' · ' + aasE(r.date) + '</div><div class="aas-qa-q">' + aasE(r.q) + '</div></div>'
    + '<div class="adm-form"><div class="adm-field"><label>Q&A상태</label><select id="aas-qa-st">' + ['답변완료', '확인 중', '조치 중'].map(function (s) { return '<option' + (s === (r.state === '답변예정' ? '답변완료' : r.state) ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + '<div class="adm-field full"><label>답변<span class="req">*</span></label><textarea id="aas-qa-a" rows="5">' + aasE(r.a) + '</textarea></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aasQnaSave(' + i + ')">답변 등록</button></div></div>');
}
function aasQnaSave(i) {
  var a = document.getElementById('aas-qa-a').value.trim();
  if (!a) { admToast('내용을 입력해 주세요.'); return; }
  AAS.qna[i].a = a; AAS.qna[i].state = document.getElementById('aas-qa-st').value;
  aasPersist(); admCloseModal(); asiteRender(); admToast('답변을 등록했습니다.');
}
function aasManualMain(i) {
  AAS.manual.forEach(function (r, n) { r.type = n === i ? '메인' : '매뉴얼'; });
  aasPersist(); asiteRender(); admToast('「' + AAS.manual[i].title + '」을(를) 메인 매뉴얼로 등록했습니다.');
}

// ════ ⑥ 첨부파일 관리 — 왼쪽 폴더 + 오른쪽 파일 ════
var aasFolderSel = null;
function aasFolderPath(id) {
  var p = [], f = AAS.folder.find(function (x) { return x.id === id; });
  while (f) { p.unshift(f.name); var up = f.up; f = AAS.folder.find(function (x) { return x.id === up; }); }
  return '/' + p.join('/');
}
function aasFolderUnder(fid, root) { var f = AAS.folder.find(function (x) { return x.id === fid; }); while (f) { if (f.id === root) return true; var up = f.up; f = AAS.folder.find(function (x) { return x.id === up; }); } return false; }
function aasFileHtml() {
  var tree = [];
  (function walk(up, lv) { AAS.folder.filter(function (f) { return f.up === up; }).forEach(function (f) { tree.push({ f: f, lv: lv }); walk(f.id, lv + 1); }); })(0, 0);
  var side = '<button class="aas-tree-i lv0' + (aasFolderSel == null ? ' on' : '') + '" onclick="aasFolderPick(null)">전체 <span class="adm-muted">' + AAS.file.length + '</span></button>'
    + tree.map(function (t) {
      var cnt = AAS.file.filter(function (x) { return aasFolderUnder(x.folder, t.f.id); }).length;
      return '<button class="aas-tree-i lv' + (t.lv + 1) + (aasFolderSel === t.f.id ? ' on' : '') + '" onclick="aasFolderPick(' + t.f.id + ')">📁 ' + aasE(t.f.name) + ' <span class="adm-muted">' + cnt + '</span></button>';
    }).join('');
  var q = aasApplied.file, w = q && (q.name || '').trim().toLowerCase();
  var rows = AAS.file.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) {
    return (aasFolderSel == null || aasFolderUnder(x.r.folder, aasFolderSel)) && (!w || x.r.name.toLowerCase().indexOf(w) >= 0);
  });
  var body = rows.length ? rows.map(function (x, n) {
    return '<tr><td class="num adm-muted">' + (n + 1) + '</td><td class="adm-code">' + aasE(aasFolderPath(x.r.folder)) + '</td><td><b>' + aasE(x.r.name) + '</b></td>'
      + '<td class="adm-muted">' + aasE(x.r.date) + '</td><td style="white-space:nowrap;text-align:center"><button class="adm-btn sm" onclick="aasFileDetail(' + x.i + ')">상세 조회</button> '
      + '<button class="adm-btn sm ghost" onclick="aasFileDown(' + x.i + ')">⬇ 다운로드</button> <button class="adm-btn sm del" onclick="aasAskDel(\'file\',' + x.i + ')">삭제</button></td></tr>';
  }).join('') : aasEmpty(5);
  return aasSearchHtml('file')
    + '<div class="aas-split"><div class="aas-side"><div class="aas-side-h">폴더</div>' + side
    + '<div class="aas-side-btns"><button class="adm-btn sm" onclick="aasFolderForm(0)">＋ 상위 폴더</button><button class="adm-btn sm" onclick="aasFolderForm(aasFolderSel)">＋ 하위 폴더</button></div></div>'
    + '<div class="aas-main"><div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + AAS.file.length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="aasSaveAll(\'첨부파일\')">저장</button><button class="adm-btn pri" onclick="aasFileUpload()">⬆ 파일 업로드</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th class="num">No.</th><th>폴더경로</th><th>파일명</th><th>등록일</th><th style="text-align:center">관리</th></tr></thead><tbody>' + body + '</tbody></table></div></div>'
    + '<div class="adm-note">※ 공지 · 매뉴얼 · 결재 첨부 등 시스템에 올라온 파일을 폴더별로 봅니다. 폴더 이름의 공백은 지우고 저장됩니다.</div>';
}
AAS_SC.file = { noun: '첨부파일', search: [{ t: 'text', k: 'name', label: '파일명' }], cols: [] };
function aasFolderPick(id) { aasFolderSel = id; asiteRender(); }
function aasFolderForm(up) {
  if (up == null) { admToast('하위 폴더를 만들 폴더를 먼저 선택해 주세요.'); return; }
  admModal('<div class="adm-modal" style="width:420px"><div class="adm-modal-head"><b>' + (up ? '하위 폴더 등록 — ' + aasE(aasFolderPath(up)) : '상위 폴더 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form"><div class="adm-field full"><label>폴더명<span class="req">*</span></label><input id="aas-fd-name" placeholder="영문 · 숫자 권장"></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aasFolderSave(' + up + ')">등록</button></div></div>');
}
function aasFolderSave(up) {
  var n = document.getElementById('aas-fd-name').value.replace(/\s+/g, '');
  if (!n) { admToast('폴더명을 입력해 주세요.'); return; }
  var id = Math.max.apply(null, AAS.folder.map(function (f) { return f.id; }).concat([0])) + 1;
  AAS.folder.push({ id: id, name: n, up: up || 0 }); aasFolderSel = id;
  aasPersist(); admCloseModal(); asiteRender(); admToast('폴더를 등록했습니다.');
}
function aasFileDetail(i) {
  var r = AAS.file[i]; if (!r) return;
  var D = [['파일명', r.name], ['실제파일명', r.real], ['파일크기', aasSize(r.size)], ['확장자', r.ext], ['폴더경로', aasFolderPath(r.folder)], ['업로드일자', r.date], ['다운로드URL', '/files/download/' + r.real]];
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>첨부파일 상세</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-dl aas-dl-pop">' + D.map(function (d) { return '<div class="aas-dt">' + d[0] + '</div><div class="aas-dd">' + aasE(d[1]) + '</div>'; }).join('') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="aasFileDown(' + i + ')">⬇ 다운로드</button><button class="adm-btn pri" onclick="admCloseModal()">닫기</button></div></div>');
}
function aasFileDown(i) { var r = AAS.file[i]; if (r) admToast('목업: 「' + r.name + '」 다운로드는 동작하지 않습니다.'); }
function aasFileUpload() {
  var fid = aasFolderSel || (AAS.folder[0] && AAS.folder[0].id);
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>첨부파일 업로드</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">파일 선택 후, [업로드]를 클릭하세요.<br>올릴 폴더: <b>' + aasE(aasFolderPath(fid)) + '</b><br><input type="file" id="aas-up-file" style="margin-top:12px"></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aasFileUploadSave(' + fid + ')">업로드</button></div></div>');
}
function aasFileUploadSave(fid) {
  var el = document.getElementById('aas-up-file'), f = el && el.files && el.files[0];
  if (!f) { admToast('업로드할 파일을 선택해 주세요.'); return; }
  var ext = (f.name.split('.').pop() || '').toLowerCase();
  AAS.file.unshift({ folder: fid, name: f.name, real: Math.random().toString(16).slice(2, 10) + '.' + ext, size: f.size, ext: ext, date: aasNow() });
  aasPersist(); admCloseModal(); asiteRender(); admToast('「' + f.name + '」을(를) 업로드했습니다. (목업: 이름 · 크기만 기록)');
}

// ════ ⑦ 조직도 — AS-IS(OrganizationManagement.vue)처럼 조회 전용 ════
// 수진 admin.js 의 admOrgHtml(등록/수정/삭제)을 AAS_RENDER.org 로 덮는다. 데이터(ADM.org)는 그대로 쓰고
// AS-IS 칸(조직영문명 · 조직별칭)은 이름으로 붙인다(AAS_ORG_EXTRA).
// [2026.12.01 남주] 표 칸을 조직명 · 조직코드 · 조직장으로 바꿈(영문명 · 별칭은 안 보임). 조직코드 · 조직장은 ADM.org 의 code · head
var AAS_ORG_EXTRA = {
  'AX 사업본부':      { eng: 'AX Business Division',  alias: 'AX본부' },
  'AX ERP사업부':     { eng: 'AX ERP Business Unit',  alias: 'ERP사업부' },
  'AX ERP사업부 1팀': { eng: 'AX ERP Team 1',         alias: 'ERP1팀' },
  'AX ERP사업부 2팀': { eng: 'AX ERP Team 2',         alias: 'ERP2팀' },
  '데이터사업부':      { eng: 'Data Business Unit',    alias: '데이터BU' },
  '데이터플랫폼팀':    { eng: 'Data Platform Team',    alias: '데이터PF팀' },
  '(전사)IT운영팀':    { eng: 'IT Operation Team',     alias: 'IT운영' },
};
// [2026.11.30] 조직도 UI 개선 — ① 검색해도 상위 조직을 함께 보여 계층 유지(맞는 글자 강조)
//   ② 본부 · 사업부 앞 ▸/▾ 접기 · 펼치기(처음엔 사업부까지) + 계층 안내선 ③ 검색은 입력칸 하나로 세 칸(조직명 · 영문명 · 별칭)을 함께
//   ④ 칸 넓이 고정(조직명이 반을 차지하던 것) ⑤ 단계별 이모지 아이콘 제거(팀인데 폴더 아이콘이 붙던 것)
AAS_SC.org = { noun: '조직', search: [], cols: [] };
var aasOrgOpen = null;   // 조직 이름 → 펼침 여부 (null = 처음: 최상위만 펼침 → 사업부까지 보임)
function aasOrgRows() {
  var stack = [];
  return ((typeof ADM !== 'undefined' && ADM.org) || []).map(function (o, i) {
    var x = AAS_ORG_EXTRA[o.name] || {}, lv = o.lv || 0;
    stack.length = lv;
    var r = { i: i, name: o.name, lv: lv, eng: x.eng || '-', alias: x.alias || '-', code: o.code || '-', head: o.head || '-', up: stack.slice() };
    stack[lv] = o.name;
    return r;
  });
}
function aasOrgIsOpen(name, lv) {
  if (!aasOrgOpen) aasOrgOpen = {};
  return name in aasOrgOpen ? aasOrgOpen[name] : lv === 0;
}
function aasOrgToggle(i) {
  var r = aasOrgRows()[i]; if (!r) return;
  aasOrgOpen[r.name] = !aasOrgIsOpen(r.name, r.lv); asiteRender();
}
function aasOrgAll(open) {
  aasOrgOpen = {}; aasOrgRows().forEach(function (r) { aasOrgOpen[r.name] = open; }); asiteRender();
}
function aasOrgMark(v, w) {
  var t = String(v == null ? '' : v), k = w ? t.toLowerCase().indexOf(w) : -1;
  if (k < 0) return aasE(t);
  return aasE(t.slice(0, k)) + '<mark class="aorg-hit">' + aasE(t.slice(k, k + w.length)) + '</mark>' + aasE(t.slice(k + w.length));
}
function aasOrgHtml() {
  var all = aasOrgRows();
  var hasKid = {}; all.forEach(function (r) { if (r.up.length) hasKid[r.up[r.up.length - 1]] = true; });
  var q = aasApplied.org, w = q && (q._q || '').trim().toLowerCase();
  var hit = {}, keep = {};
  if (w) {
    all.forEach(function (r) {
      if ([r.name, r.code, r.head].some(function (v) { return String(v).toLowerCase().indexOf(w) >= 0; })) {
        hit[r.name] = true; keep[r.name] = true; r.up.forEach(function (u) { keep[u] = true; });
      }
    });
  }
  var rows = all.filter(function (r) {
    if (w) return keep[r.name];
    return r.up.every(function (u, d) { return aasOrgIsOpen(u, d); });
  });
  var nHit = w ? Object.keys(hit).length : all.length;
  var body = rows.length ? rows.map(function (r) {
    var guides = ''; for (var d = 0; d < r.lv; d++) guides += '<span class="aorg-g"></span>';
    var kid = hasKid[r.name], open = w ? true : aasOrgIsOpen(r.name, r.lv);
    var tog = kid && !w ? '<button class="aorg-tog" onclick="aasOrgToggle(' + r.i + ')" title="' + (open ? '접기' : '펼치기') + '"><span class="aorg-chev' + (open ? ' on' : '') + '"></span></button>'
      : '<span class="aorg-tog aorg-tog-x"></span>';
    var dim = w && !hit[r.name] ? ' aorg-dim' : '';
    return '<tr class="' + dim + '"><td class="aorg-td"><div class="aorg-name">' + guides + tog
      + '<span class="aorg-nm' + (kid ? ' aorg-nm-p' : '') + '">' + aasOrgMark(r.name, w) + '</span></div></td>'
      + '<td class="adm-code">' + aasOrgMark(r.code, w) + '</td><td>' + aasOrgMark(r.head, w) + '</td></tr>';
  }).join('') : aasEmpty(3, '조건에 맞는 조직이 없습니다.');
  var d = aasDraftOf('org');
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>조직</label>'
    + '<input class="adm-search aorg-q" placeholder="조직명 · 조직코드 · 조직장" value="' + aasE(d._q || '') + '" oninput="aasSetDraft(\'org\',\'_q\',this.value)" onkeydown="if(event.key===\'Enter\')aasSearch(\'org\')"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasReset(\'org\')">초기화</button><button class="adm-btn pri" onclick="aasSearch(\'org\')">조회</button></div></div>';
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">' + (w ? '검색결과 <b>' + nHit + '</b>건 <span class="adm-muted">/ 총 ' + all.length + '건 · 상위 조직은 흐리게</span>' : '총 <b>' + all.length + '</b>건') + '</span>'
    + (w ? '' : '<span class="aas-sp"></span><button class="adm-btn sm" onclick="aasOrgAll(true)">모두 펼치기</button><button class="adm-btn sm" onclick="aasOrgAll(false)">모두 접기</button>') + '</div>';
  return search + bar
    + '<table class="adm-table aas-table aorg-table"><colgroup><col style="width:50%"><col style="width:20%"><col style="width:30%"></colgroup>'
    + '<thead><tr><th>조직명</th><th>조직코드</th><th>조직장</th></tr></thead><tbody>' + body + '</tbody></table>'
    + '<div class="adm-note">※ HR 조직 마스터에서 받은 조직을 조회만 합니다. 검색하면 맞는 조직과 그 상위 조직이 함께 보입니다.</div>';
}
(function aorgStyle() {
  if (document.getElementById('aorg-style')) return;
  var st = document.createElement('style'); st.id = 'aorg-style';
  st.textContent = ''
    + '.aorg-table{table-layout:fixed}.aorg-table td,.aorg-table th{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.aorg-table td.aorg-td{padding-top:0!important;padding-bottom:0!important}'
    + '.aorg-name{display:flex;align-items:center;min-height:46px}'
    + '.aorg-g{flex:none;width:22px;align-self:stretch;position:relative}'
    + '.aorg-g::before{content:"";position:absolute;left:10px;top:0;bottom:0;border-left:1px solid #d6dbe4}'
    + '.aorg-tog{flex:none;width:22px;height:22px;margin-right:6px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:5px;cursor:pointer;padding:0;display:inline-flex;align-items:center;justify-content:center}'
    + '.aorg-chev{width:6px;height:6px;border-right:2px solid #475569;border-bottom:2px solid #475569;transform:translateX(-1px) rotate(-45deg)}'
    + '.aorg-chev.on{transform:translateY(-2px) rotate(45deg)}'
    + '.aorg-tog:hover{background:#eef2f7}.aorg-tog-x{border:0;background:none;cursor:default}'
    + '.aorg-nm{overflow:hidden;text-overflow:ellipsis}.aorg-nm-p{font-weight:800}'
    + '.aorg-dim td{color:#94a3b8}.aorg-hit{background:#fde68a;color:inherit;padding:0 1px;border-radius:2px}'
    + '.aas-sf .adm-search.aorg-q{width:300px;max-width:300px}';
  document.head.appendChild(st);
})();

// ════ 화면 관리(page) — [2026.12.01 남주] UI/UX 개선 ════
// AS-IS: base-front src/views/admin/page/PageManagement.vue · Page.ts
//   · AS-IS 칸: 서비스구분 · 화면이름 · 라우팅경로(서비스 구분에서 자동) · 서비스경로 · 운영 모드
// [2026.12.01 오후] 현업: 서비스가 하나로 통일됨 → 서비스구분 · 서비스경로 칸 뺌, 라우팅경로 하나(주소)로. 파일 경로 칸 더함
//   (현업 설명: 여기서 등록하면 백엔드가 그 파일과 이어 바로 띄우는 것 같음 — 확정 아님)
//   · 필수: 화면이름 · 라우팅경로 · 파일 경로 · 운영 모드 / 새 줄 기본값: ON
// 바꾼 것: AS-IS 처럼 [수정] → 표에서 바로 고침(메뉴 탭과 같은 흐름). [저장]은 바뀐 게 있을 때만 켜짐 · 고친 칸 노란색 · 변경 건수 · 줄 끝 [삭제](저장 전엔 되살리기) · 틀린 칸 아래 안내.
//          AS-IS 는 화면을 id 로 잇지만 목업의 메뉴 · 메일링리스트 · 권한은 화면 '이름'으로 이어져 있어,
//          이름을 바꾸거나 지우면 그 연결도 함께 바꾸거나 비움(aasPgRelink). 화면이름 · 라우팅경로는 겹칠 수 없음.
(function aasPageFix() {   // 예전 저장값 { svc, route: 'its', path: '/budget/X' } → { route: '/budget/X', file: 'views/budget/X.vue' }
  (AAS.page || []).forEach(function (p) {
    if (p.file == null) {
      var path = String(p.path || '').trim();
      if (p.route && path.indexOf('/' + p.route + '/') === 0) path = path.slice(p.route.length + 1);
      p.route = path || (p.route && p.route.charAt(0) === '/' ? p.route : '');
      p.file = path ? 'views' + path.replace(/\/:id$/, '') + '.vue' : '';
    }
    delete p.svc; delete p.path;
  });
})();

var aasPgDraft = { mode: '', name: '', route: '', file: '' };
var aasPgQ = null;
function aasPgHas(v, w) { w = String(w || '').trim().toLowerCase(); return !w || String(v || '').toLowerCase().indexOf(w) >= 0; }
function aasPgHit(p) {
  var q = aasPgQ; if (!q) return true;
  return (!q.mode || p.mode === q.mode) && aasPgHas(p.name, q.name) && aasPgHas(p.route, q.route) && aasPgHas(p.file, q.file);
}

// 이 화면을 쓰는 곳 — 메뉴(페이지) · 메일링리스트(연결화면) · 권한 관리(화면 권한)
function aasPgUses(name) {
  var menus = [], mails = [], roles = [];
  if (!String(name || '').trim()) return { menus: menus, mails: mails, roles: roles };   // 이름 없는 새 줄
  [(typeof AMN !== 'undefined' && AMN.menus) || [], (typeof amnEdit !== 'undefined' && amnEdit) || []].forEach(function (list, n) {
    list.forEach(function (m) { if (m.page === name && (n === 0 || !menus.some(function (x) { return x.id === m.id; }))) menus.push(m); });
  });
  if (typeof AMS !== 'undefined') Object.keys(AMS).forEach(function (k) { if (Array.isArray(AMS[k])) AMS[k].forEach(function (r) { if (r && r.page === name) mails.push(r); }); });
  if (typeof AAR !== 'undefined' && AAR.perm) Object.keys(AAR.perm).forEach(function (rid) { var p = AAR.perm[rid]; if (p && p.pages && Object.prototype.hasOwnProperty.call(p.pages, name)) roles.push(rid); });
  return { menus: menus, mails: mails, roles: roles };
}
function aasPgUseText(u) {
  var t = [];
  if (u.menus.length) t.push('메뉴 ' + u.menus.length + '개(' + u.menus.slice(0, 3).map(function (m) { return m.name || '이름 없음'; }).join(', ') + (u.menus.length > 3 ? ' 외' : '') + ')');
  if (u.mails.length) t.push('메일링리스트 ' + u.mails.length + '건');
  if (u.roles.length) t.push('허용 설정 ' + u.roles.length + '개 권한 그룹');
  return t.join(' · ');
}
// 이름이 바뀌면 새 이름으로, 지우면(newN='') 연결을 비움
function aasPgRelink(oldN, newN) {
  if (!oldN) return;
  var lists = [(typeof AMN !== 'undefined' && AMN.menus) || [], (typeof amnEdit !== 'undefined' && amnEdit) || []];
  var nm = 0; lists.forEach(function (l) { l.forEach(function (m) { if (m.page === oldN) { m.page = newN; nm++; } }); });
  if (nm && typeof amnPersist === 'function') amnPersist();
  var na = 0; if (typeof AMS !== 'undefined') Object.keys(AMS).forEach(function (k) { if (Array.isArray(AMS[k])) AMS[k].forEach(function (r) { if (r && r.page === oldN) { r.page = newN; na++; } }); });
  if (na && typeof amsPersist === 'function') amsPersist();
  var nr = 0; if (typeof AAR !== 'undefined' && AAR.perm) Object.keys(AAR.perm).forEach(function (rid) {
    var pg = AAR.perm[rid] && AAR.perm[rid].pages; if (!pg || !Object.prototype.hasOwnProperty.call(pg, oldN)) return;
    if (newN) pg[newN] = pg[oldN]; delete pg[oldN]; nr++;
  });
  if (nr && typeof aarPersist === 'function') aarPersist();
}

// ── 수정 모드 상태 ── [수정] → 표에서 바로 고침(AS-IS · 메뉴 탭과 같은 흐름). [저장]은 바뀐 게 있을 때만 켜짐
var aasPgEdit = null;   // 작업본: [{ k, o(원래 번호, 새 줄 -1), del, name, route, file, mode }]
var aasPgErrs = {};     // 'k:칸' → 안내 문구
var aasPgSeq = 0;
function aasPgOrig(r) { return r.o >= 0 ? AAS.page[r.o] : null; }
function aasPgRowDirty(r) {
  var p = aasPgOrig(r);
  if (!p) return !r.del;                     // 새 줄(지운 새 줄은 변경 아님)
  return r.del || ['name', 'route', 'file', 'mode'].some(function (f) { return String(r[f]) !== String(p[f]); });
}
function aasPgDirtyN() { return aasPgEdit ? aasPgEdit.filter(aasPgRowDirty).length : 0; }
function aasPgCellDirty(r, f) { var p = aasPgOrig(r); return !p ? !r.del : String(r[f]) !== String(p[f]); }

// [2026.12.07 UX 점검] 연결된 메뉴 칸 — 메뉴 이름을 누르면 [메뉴] 탭에서 그 메뉴를 엶 · 메뉴가 없으면 '메뉴 없음'(상세 화면 /:id 는 원래 메뉴 없이 목록에서 열어 '-')
var AAS_PG_FOCUS = '';   // [메뉴] 탭에서 넘어온 화면이름 — 그 줄을 강조
function aasPgUsedHtml(r, u, ed) {
  if (u.menus.length) return u.menus.map(function (m) {
    var nm = aasE(m.name || '이름 없음');
    return ed || !m.id ? nm : '<button class="apg-mlink" onclick="aasPgGoMenu(\'' + aasE(m.id) + '\')" title="[메뉴] 탭에서 이 메뉴 열기">' + nm + '</button>';
  }).join(ed ? ', ' : ' ');
  if (/\/:id$/.test(String(r.route || '').trim())) return '<span class="adm-muted" title="상세 화면 — 메뉴 없이 목록 화면에서 엽니다">- (상세 화면)</span>';
  return '<span class="apg-nomenu" title="이 화면을 페이지로 고른 메뉴가 없어 사용자가 들어갈 길이 없습니다">메뉴 없음</span>';
}
function aasPgGoMenu(id) {
  if (typeof AMN_SEL === 'undefined' || typeof amgTab !== 'function') return;
  var m = amnFind(id); if (!m) return;
  AMN_SEL = id;
  for (var up = m.up, g = 0; up && g < 50; g++) { amnFold[up] = false; up = (amnFind(up) || {}).up; }   // 접힌 상위는 펼침
  if (!amnHit(m)) { amnQ = { type: '', mode: '', q: '' }; amnDraft = { type: '', mode: '', q: '' }; }  // 조회 조건에 걸리면 풀어 줌
  amgTab('menu', 'menu');
}
function aasPgFocus(name) {
  if (typeof amgTab !== 'function') return;
  AAS_PG_FOCUS = name || '';
  if (aasPgQ && !aasPgHit((AAS.page || []).find(function (p) { return p.name === name; }) || {})) { aasPgQ = null; aasPgDraft = { mode: '', name: '', route: '', file: '' }; }
  amgTab('menu', 'page');
  setTimeout(function () { var el = document.querySelector('.apg-focus'); if (el) el.scrollIntoView({ block: 'center' }); }, 30);
}
function aasPageHtml() {
  var d = aasPgDraft, ed = !!aasPgEdit;
  var src = ed ? aasPgEdit : AAS.page.map(function (p, i) { return Object.assign({ k: 'v' + i, o: i }, p); });
  var rows = src.filter(function (r) { return r.o < 0 || aasPgHit(aasPgOrig(r) || r); })   // 새 줄은 조건과 상관없이 보임
    .map(function (r, n) { return { r: r, n: n }; })
    .sort(function (a, b) { return (a.r.o < 0 ? -1 : 0) - (b.r.o < 0 ? -1 : 0) || a.n - b.n; });
  var txt = function (k, label) {
    return '<div class="aas-sf"><label>' + label + '</label><input class="adm-search" value="' + aasE(d[k]) + '" oninput="aasPgSet(\'' + k + '\',this.value)" onkeydown="if(event.key===\'Enter\')aasPgSearch()"></div>';
  };
  var search = '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>운영 모드</label><select class="adm-filter" onchange="aasPgSet(\'mode\',this.value)"><option value="">전체</option>'
    + ['ON', 'OFF'].map(function (o) { return '<option' + (d.mode === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>'
    + txt('name', '화면이름') + txt('route', '라우팅경로') + txt('file', '파일 경로')
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasPgReset()">초기화</button><button class="adm-btn pri" onclick="aasPgSearch()">조회</button></div></div>';

  var n = aasPgDirtyN();
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.filter(function (x) { return x.r.o >= 0; }).length + '</b>건 <span class="adm-muted">/ 총 ' + AAS.page.length + '건</span></span><span class="aas-sp"></span>'
    + (ed ? '<span id="apg-dirty" class="' + (n ? 'aav-dirty-pill' : 'adm-muted aav-saved') + '">' + (n ? '저장 안 한 변경 ' + n + '건' : '변경 없음') + '</span>'
      + '<button class="adm-btn" onclick="aasPgAdd()">＋ 화면 추가</button><button class="adm-btn" onclick="aasPgCancel()">취소</button>'
      + '<button id="apg-save" class="adm-btn pri" onclick="aasPgSave()"' + (n ? '' : ' disabled') + '>저장</button>'
      : '<button class="adm-btn pri" onclick="aasPgStart()">수정</button>')
    + '</div>';

  var cell = function (r, f, html) {
    var e = aasPgErrs[r.k + ':' + f];
    return '<td class="' + (aasPgCellDirty(r, f) && r.o >= 0 && !r.del ? 'apg-chg' : '') + '">' + html + (e ? '<div class="asg-ferr">' + aasE(e) + '</div>' : '') + '</td>';
  };
  var inp = function (r, f, ph) {
    return '<input id="apg-' + r.k + '-' + f + '" class="apg-in' + (aasPgErrs[r.k + ':' + f] ? ' asg-bad' : '') + (f === 'route' ? ' apg-in-w' : f === 'file' ? ' apg-in-f' : '') + '" value="' + aasE(r[f]) + '" placeholder="' + ph + '" oninput="aasPgCell(\'' + r.k + '\',\'' + f + '\',this.value)">';
  };
  var body = rows.length ? rows.map(function (x, i) {
    var r = x.r, u = aasPgUses((aasPgOrig(r) || r).name);
    var used = aasPgUsedHtml(r, u, ed);
    if (!ed) return '<tr' + (AAS_PG_FOCUS && r.name === AAS_PG_FOCUS ? ' class="apg-focus"' : '') + '><td class="num adm-muted">' + (i + 1) + '</td><td><b>' + aasE(r.name) + '</b></td>'
      + '<td><span class="adm-code">' + aasE(r.route) + '</span></td><td><span class="adm-code">' + aasE(r.file) + '</span></td>'
      + '<td class="asg-c"><span class="adm-pill ' + (r.mode === 'ON' ? 'blue' : 'gray') + '">' + aasE(r.mode) + '</span></td><td class="apg-used">' + used + '</td><td></td></tr>';
    if (r.del) return '<tr class="apg-del"><td class="num adm-muted">' + (i + 1) + '</td><td>' + aasE(r.name) + '</td><td>' + aasE(r.route) + '</td><td>' + aasE(r.file) + '</td><td class="asg-c">' + aasE(r.mode) + '</td>'
      + '<td class="apg-used"><span class="apg-del-tag">삭제 예정</span></td><td class="asg-c"><button class="adm-btn sm" onclick="aasPgDel(\'' + r.k + '\',false)">되살리기</button></td></tr>';
    return '<tr class="' + (r.o < 0 ? 'apg-new' : '') + '"><td class="num adm-muted">' + (r.o < 0 ? '' : i + 1) + '</td>'
      + cell(r, 'name', inp(r, 'name', '화면이름'))
      + cell(r, 'route', inp(r, 'route', '/budget/BudgetStatus'))
      + cell(r, 'file', inp(r, 'file', 'views/budget/BudgetStatus.vue'))
      + cell(r, 'mode', '<select class="apg-in apg-in-s" onchange="aasPgCell(\'' + r.k + '\',\'mode\',this.value)">' + ['ON', 'OFF'].map(function (o) { return '<option' + (r.mode === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>')
      + '<td class="apg-used">' + used + '</td>'
      + '<td class="asg-c"><button class="adm-btn sm del" onclick="aasPgDel(\'' + r.k + '\',true)">삭제</button></td></tr>';
  }).join('') : aasEmpty(7);
  return search + bar
    + (ed ? '<div class="amn-editing">수정 중입니다. 표에서 바로 고치고 [저장]하세요. 고친 칸은 노란색으로 보입니다. [취소]하면 고친 내용이 사라집니다.</div>' : '')
    + '<table class="adm-table aas-table apg-table' + (ed ? ' apg-editing' : '') + '"><thead><tr><th class="num">No</th><th>화면이름</th><th>라우팅경로</th><th>파일 경로 <span class="apg-th-h" title="이 화면을 띄울 화면 파일(프론트 소스) 경로">?</span></th><th class="asg-c">운영 모드</th><th>연결된 메뉴</th><th class="asg-c" style="width:84px">' + (ed ? '삭제' : '') + '</th></tr></thead><tbody>' + body + '</tbody></table>'
    + '<div class="adm-note">※ [수정]을 누르면 표에서 바로 고칩니다. 바뀐 게 있을 때만 [저장]이 켜집니다.<br>'
    + '※ 라우팅경로 = 화면 주소(예: /budget/BudgetStatus, 상세 화면은 끝에 /:id). 파일 경로 = 그 주소에서 띄울 화면 파일(예: views/budget/BudgetStatus.vue). 서비스가 하나로 통일되어 서비스 구분은 없습니다.<br>'
    + '※ 화면이름을 바꾸거나 지우면 그 화면을 쓰는 메뉴 [페이지] · 메일링리스트 [연결화면] · 화면 권한도 함께 바뀌거나 비워집니다.<br>'
    + '※ <b>메뉴 없음</b> = 이 화면을 페이지로 고른 메뉴가 없어 사용자가 들어갈 길이 없습니다. 메뉴 이름을 누르면 [메뉴] 탭에서 그 메뉴가 열립니다. 새 화면은 라우팅경로를 넣으면 파일 경로가 미리 채워집니다.</div>';
}

// ── 조회 ──
function aasPgSet(k, v) { aasPgDraft[k] = v; }
function aasPgSearch() { AAS_PG_FOCUS = ''; aasPgQ = JSON.parse(JSON.stringify(aasPgDraft)); asiteRender(); }
function aasPgReset() { AAS_PG_FOCUS = ''; aasPgDraft = { mode: '', name: '', route: '', file: '' }; aasPgQ = null; asiteRender(); }

// ── 수정 모드 ──
function aasPgStart() { AAS_PG_FOCUS = ''; aasPgErrs = {}; aasPgEdit = AAS.page.map(function (p, i) { return Object.assign({ k: 'r' + i, o: i, del: false }, p); }); asiteRender(); }
function aasPgFind(k) { return aasPgEdit && aasPgEdit.find(function (r) { return r.k === k; }); }
function aasPgDirtyDom() {   // 글자 입력은 다시 그리지 않고 [저장] · 변경 건수만 바꿈(입력 직후 [저장] 클릭이 사라지지 않게)
  var n = aasPgDirtyN(), b = document.getElementById('apg-save'), t = document.getElementById('apg-dirty');
  if (b) b.disabled = !n;
  if (t) { t.className = n ? 'aav-dirty-pill' : 'adm-muted aav-saved'; t.textContent = n ? '저장 안 한 변경 ' + n + '건' : '변경 없음'; }
}
function aasPgCell(k, f, v) {
  var r = aasPgFind(k); if (!r) return;
  r[f] = v;
  if (aasPgErrs[k + ':' + f]) delete aasPgErrs[k + ':' + f];
  var input = document.getElementById('apg-' + k + '-' + f), td = input ? input.closest('td') : null;
  if (td && r.o >= 0) td.classList.toggle('apg-chg', aasPgCellDirty(r, f));
  if (f === 'mode') { asiteRender(); return; }
  if (input) { input.classList.remove('asg-bad'); var m = td && td.querySelector('.asg-ferr'); if (m) m.remove(); }
  // [2026.12.07] 새 화면: 라우팅경로를 넣으면 파일 경로를 규칙(views + 주소 + .vue, 끝의 /:id 는 뺌)으로 미리 채움 — 비어 있거나 자동으로 채운 값 그대로일 때만
  if (f === 'route' && r.o < 0 && (!r.file || r.file === r._autoFile)) {
    var rt = String(v || '').trim(), auto = rt.charAt(0) === '/' && rt.length > 1 ? 'views' + rt.replace(/\/:id$/, '') + '.vue' : '';
    r.file = auto; r._autoFile = auto;
    var fi = document.getElementById('apg-' + k + '-file');
    if (fi) { fi.value = auto; fi.classList.remove('asg-bad'); var fe = fi.closest('td') && fi.closest('td').querySelector('.asg-ferr'); if (fe) fe.remove(); }
    delete aasPgErrs[k + ':file'];
  }
  aasPgDirtyDom();
}
function aasPgAdd() {   // 새 줄 기본값: ON(AS-IS 와 같음)
  aasPgSeq++;
  var k = 'n' + aasPgSeq;
  aasPgEdit.unshift({ k: k, o: -1, del: false, name: '', route: '', file: '', mode: 'ON' });
  asiteRender();
  var el = document.getElementById('apg-' + k + '-name'); if (el) el.focus();
}
function aasPgDel(k, on) {
  var r = aasPgFind(k); if (!r) return;
  if (on && r.o < 0) aasPgEdit = aasPgEdit.filter(function (x) { return x.k !== k; });   // 새 줄은 바로 빠짐
  else r.del = on;
  Object.keys(aasPgErrs).forEach(function (e) { if (e.indexOf(k + ':') === 0) delete aasPgErrs[e]; });
  asiteRender();
}
function aasPgCancel() {
  if (!aasPgDirtyN()) { aasPgEdit = null; aasPgErrs = {}; asiteRender(); return; }
  aasConfirm('수정 취소', '저장하지 않은 변경 <b>' + aasPgDirtyN() + '건</b>이 사라집니다. 취소할까요?', '변경 버리기', 'aasPgCancelGo()');
}
function aasPgCancelGo() { aasPgEdit = null; aasPgErrs = {}; admCloseModal(); asiteRender(); }
function aasPgCheck() {
  var errs = {}, live = aasPgEdit.filter(function (r) { return !r.del; });
  live.forEach(function (r) {
    var name = String(r.name).trim(), route = String(r.route).trim(), file = String(r.file).trim();
    if (!name) errs[r.k + ':name'] = '화면이름을 입력해 주세요.';
    else if (live.some(function (x) { return x !== r && String(x.name).trim().toLowerCase() === name.toLowerCase(); })) errs[r.k + ':name'] = '화면이름이 겹칩니다.';
    if (!route) errs[r.k + ':route'] = '라우팅경로를 입력해 주세요.';
    else if (route.charAt(0) !== '/') errs[r.k + ':route'] = '/ 로 시작해야 합니다.';
    else if (live.some(function (x) { return x !== r && String(x.route).trim().toLowerCase() === route.toLowerCase(); })) errs[r.k + ':route'] = '라우팅경로가 겹칩니다.';
    if (!file) errs[r.k + ':file'] = '파일 경로를 입력해 주세요.';
    else if (!/\.vue$/i.test(file)) errs[r.k + ':file'] = '.vue 파일 경로로 적어 주세요.';
  });
  return errs;
}
function aasPgSave() {
  if (!aasPgDirtyN()) return;
  aasPgErrs = aasPgCheck();
  var ne = Object.keys(aasPgErrs).length;
  if (ne) {
    asiteRender(); admToast('빨간 칸 ' + ne + '곳을 확인해 주세요.');
    var first = document.querySelector('.apg-table .asg-bad'); if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); first.focus({ preventScroll: true }); }
    return;
  }
  // 지우는 화면 중 쓰는 곳이 있으면 한 번 더 확인
  var warn = aasPgEdit.filter(function (r) { return r.del && r.o >= 0; }).map(function (r) { var t = aasPgUseText(aasPgUses(aasPgOrig(r).name)); return t ? '<li><b>' + aasE(aasPgOrig(r).name) + '</b> — ' + aasE(t) + '</li>' : ''; }).join('');
  if (warn) {
    aasConfirm('화면 삭제 확인', '지우는 화면을 쓰는 곳이 있습니다.<ul class="apg-warn">' + warn + '</ul><span class="adm-muted">저장하면 그 메뉴의 페이지 · 메일링리스트의 연결화면이 비워지고 화면 권한에서도 빠집니다. 되돌릴 수 없습니다.</span>', '저장', 'aasPgSaveGo()');
    return;
  }
  aasPgSaveGo();
}
function aasPgSaveGo() {
  var ed = aasPgEdit, n = aasPgDirtyN();
  ed.forEach(function (r) { if (r.del && r.o >= 0) aasPgRelink(aasPgOrig(r).name, ''); });   // 지운 화면: 연결 비움
  ed.forEach(function (r) {                                                                     // 이름 바꾼 화면: 연결도 새 이름
    var p = aasPgOrig(r); if (!r.del && p && p.name !== String(r.name).trim()) aasPgRelink(p.name, String(r.name).trim());
  });
  AAS.page = ed.filter(function (r) { return !r.del; }).sort(function (a, b) { return (a.o < 0 ? 1 : 0) - (b.o < 0 ? 1 : 0); })
    .map(function (r) { return { name: String(r.name).trim(), route: String(r.route).trim(), file: String(r.file).trim(), mode: r.mode }; });
  aasPgEdit = null; aasPgErrs = {};
  aasPersist(); admCloseModal(); asiteRender(); admToast('저장했습니다. (변경 ' + n + '건)');
}

(function apgStyle() {
  if (document.getElementById('apg-style')) return;
  var st = document.createElement('style'); st.id = 'apg-style';
  st.textContent = ''
    + '.apg-table .adm-pill.gray{color:#475569;background:#eef2f7}.apg-mlink{border:0;background:none;padding:0 2px;margin-right:6px;font:inherit;color:#1d4ed8;text-decoration:underline;text-underline-offset:2px;cursor:pointer}.apg-mlink:hover{color:#1e3a8a}.apg-nomenu{display:inline-block;font-size:12.5px;font-weight:700;color:#b45309;background:#fff7ed;border:1px solid #fed7aa;border-radius:5px;padding:1px 7px}.apg-table tr.apg-focus td{background:#eff6ff}.apg-table tr.apg-focus td:first-child{box-shadow:inset 3px 0 0 #2563eb}.apg-editing td{vertical-align:top}.apg-editing td>.adm-code,.apg-editing td>.apg-used{display:inline-block;padding-top:8px}'
    + '.apg-in{font:inherit;font-size:13px;height:32px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:6px;background:#fff;width:136px;box-sizing:border-box}.apg-in-w{width:200px}.apg-in-f{width:260px}.apg-in-s{width:70px}select.apg-in{-webkit-appearance:none;appearance:none;padding-right:26px;cursor:pointer;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 12 12%22%3E%3Cpath d=%22M2.5 4.5 6 8l3.5-3.5%22 fill=%22none%22 stroke=%22%23475569%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E") no-repeat right 8px center}select.apg-in:hover{border-color:#94a3b8}'
    + '.apg-in.asg-bad{border-color:#c40025!important;box-shadow:0 0 0 2px #fdecec}'
    + '.apg-table td.apg-chg{background:#fffbea!important}.apg-new td{background:#f3f8ff}'
    + '.apg-del td{color:#94a3b8;text-decoration:line-through;background:#fafafa}.apg-del td:last-child,.apg-del td:nth-last-child(2){text-decoration:none}.apg-del-tag{font-size:12px;font-weight:800;color:#c40025}'
    + '.apg-th-h{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#e2e8f0;color:#475569;font-size:10.5px;font-weight:800;cursor:help;vertical-align:1px}'
    + '.apg-warn{margin:8px 0 10px 18px;padding:0;font-size:13.5px;line-height:1.7}'
    + '#apg-dirty.aav-dirty-pill{display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:999px;background:#fff4e5;color:#b45309;font-size:12.5px;font-weight:800}#apg-dirty.aav-saved{font-size:12.5px}'
    + '.apg-used{color:#475569;font-size:13px;max-width:170px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    
    
    
    // 서비스 구분 여러 개 고르기: 다른 조회 드롭다운과 같은 높이 · 테두리 · 꺾쇠
    + '.apg-ms{position:relative}'
    + '.apg-ms-btn{height:36px;min-width:140px;max-width:190px;padding:0 34px 0 12px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font:inherit;font-size:13.5px;color:#0f172a;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
    + 'background:#fff url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 12 12%22%3E%3Cpath d=%22M2.5 4.5 6 8l3.5-3.5%22 fill=%22none%22 stroke=%22%23475569%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E") no-repeat right 12px center}'
    + '.apg-ms-btn:hover{border-color:#94a3b8}.apg-ms-btn.on{border-color:#2563eb;color:#1d4ed8;font-weight:700}'
    + '.apg-ms-pop{position:absolute;top:40px;left:0;z-index:30;background:#fff;border:1px solid var(--sk-border,#d6dbe4);border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,.14);padding:6px;min-width:220px}'
    + '.apg-ms-i{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:6px;font-size:13.5px;font-weight:600;color:#1e293b;cursor:pointer}.apg-ms-i:hover{background:#f1f5f9}'
    + '.apg-ms-i input{width:16px;height:16px;accent-color:#2563eb}'
    + '.apg-ms-foot{display:flex;justify-content:space-between;gap:6px;border-top:1px solid #eef1f5;margin-top:4px;padding:6px 4px 2px}';
  document.head.appendChild(st);
})();

// ── 메뉴 등록 ──
var AAS_MENUS = [
  { key: 'member',  icon: '🧑‍🤝‍🧑', title: '구성원 조회',     group: 'master', desc: '조직별 구성원(이름 · 사번 · 직위 · 직책 · 부서)을 조회합니다.', src: 'HR 인사 마스터 연동 (조회 전용)' },
  { key: 'sgna',    icon: '🏛', title: 'SG&A 조직 관리',  group: 'master', desc: 'SG&A(판관비) 집계용 조직 트리와 CC조직 · 실제 조직 코드 · 사용 기간을 관리합니다.', src: 'HR 조직 연동(조회만) + 관리자 직접 등록(가상 조직)' },
  { key: 'acct',    icon: '📒', title: '계정과목 조회',   group: 'master', desc: '계정코드 · 계정명 · 중계정 · CI(수행원가 계정 묶음)를 조회합니다.', src: 'ERP 계정과목 연동 (조회 전용)' },
  { key: 'client',  icon: '🏬', title: '고객사 조회',     group: 'master', desc: '고객사 기본정보 · 신용등급 · 여신금액을 조회합니다.', src: 'ERP 고객 마스터 연동 (조회 전용)' },
  { key: 'partner', icon: '🤝', title: '협력사 조회',     group: 'master', desc: '협력사 기본정보 · 업종 분류 · 신용등급을 조회합니다.', src: '구매 협력사 마스터 연동 (조회 전용)' },
  { key: 'ugroup',  icon: '👥', title: '사용자 그룹 관리', group: 'access', desc: '메일 수신 · 결재 협조 등에 쓰는 사용자 묶음(공용 · 개인 그룹)과 멤버를 관리합니다.', src: '관리자 · 사용자 직접 등록' },
  { key: 'page',    icon: '🖥', title: '화면 관리',       group: 'access', desc: '화면과 라우팅경로 · 파일 경로 · 운영 모드를 관리합니다. 메뉴의 [페이지]가 여기서 고릅니다.', src: '관리자 직접 등록 (메뉴 관리가 연결)' },
  { key: 'ip',      icon: '🛡', title: 'IP접근제어 관리', group: 'access', desc: '운영모드(긴급) 때 접속을 허용할 IP를 등록하고, 운영모드로 전환합니다.', src: '관리자 직접 등록 · 엑셀 업로드' },
  { key: 'board',   icon: '📋', title: '게시판 관리',     group: 'ops',    desc: '공지사항 · Q&A · 매뉴얼 게시판을 관리합니다. Q&A 는 답변을 등록합니다.', src: '운영자 작성 · 사용자 질문' },
  { key: 'file',    icon: '📎', title: '첨부파일 관리',   group: 'ops',    desc: '시스템에 올라온 첨부파일을 폴더별로 조회 · 업로드 · 다운로드합니다.', src: '시스템 파일 저장소' },
];
var AAS_RENDER = {
  org: aasOrgHtml, member: aasMemberHtml, sgna: aasSgnaHtml, ugroup: aasUgHtml, ip: aasIpHtml, board: aasBoardHtml, file: aasFileHtml,
  acct: function () { return aasStdHtml('acct'); }, client: function () { return aasStdHtml('client'); },
  partner: function () { return aasStdHtml('partner'); }, page: aasPageHtml,
};
(function aasRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  AAS_MENUS.forEach(function (m) { if (!ADMIN_SECTIONS.some(function (s) { return s.key === m.key; })) ADMIN_SECTIONS.push(m); });
  var before = admSectionBody;
  admSectionBody = function (key) { return AAS_RENDER[key] ? AAS_RENDER[key]() : before(key); };
})();

// ── 전용 스타일 (.aas-*) ──
(function aasStyle() {
  if (document.getElementById('aas-style')) return;
  var st = document.createElement('style'); st.id = 'aas-style';
  st.textContent = ''
    + '.aas-searchbox{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 14px;background:#f5f7fb;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:12px 14px;margin:0 0 14px}'
    + '.aas-sf{display:flex;flex-direction:column;gap:5px}.aas-sf label{font-size:12px;font-weight:800;color:#475569}'
    + '.aas-sf .adm-search{flex:none;width:190px;max-width:190px;min-width:150px;height:36px;box-sizing:border-box;background:#fff}'
    + '.aas-sf .adm-filter{height:36px}.aas-sf-radio .aas-q{width:260px;max-width:260px}.aas-sf-radio{flex-direction:row;align-items:center;gap:12px}'
    + '.aas-radio{font-size:12.5px;font-weight:700;color:#334155;display:inline-flex;align-items:center;gap:4px;cursor:pointer}'
    + '.aas-sf-radio .aas-q{min-width:240px}.aas-sbtns{margin-left:auto;display:flex;gap:6px}'
    + '.aas-bar{margin-bottom:10px}.aas-sp{flex:1}.aas-cnt{font-size:12.5px;color:#334155}.aas-cnt b{color:var(--sk-blue,#2563eb)}'
    + '.aas-table tr.aas-on td{background:#eef4ff!important}.aas-table tr.aas-ended td{color:#94a3b8}'
    + '.aas-empty{text-align:center;color:#94a3b8;padding:26px!important}'
    + '.aas-split{display:flex;gap:14px;align-items:flex-start}.aas-main{flex:1 1 auto;min-width:0}'
    + '.aas-split-half>.aas-main{flex:1 1 50%}'
    + '.aas-side{flex:0 0 210px;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:8px}'
    + '.aas-side-h{font-size:11.5px;font-weight:800;color:#64748b;padding:4px 8px 6px}'
    + '.aas-tree-i{display:flex;justify-content:space-between;width:100%;border:0;background:none;text-align:left;font-family:inherit;font-size:12.5px;color:#334155;padding:7px 8px;border-radius:7px;cursor:pointer}'
    + '.aas-tree-i:hover{background:#f5f7fb}.aas-tree-i.on{background:var(--sk-blue-soft,#e8f0fe);color:var(--sk-blue-deep,#1d4ed8);font-weight:800}'
    + '.aas-tree-i.lv0{font-weight:800}.aas-tree-i.lv2{padding-left:22px}.aas-tree-i.lv3{padding-left:36px}'
    + '.aas-side-btns{display:flex;gap:6px;padding:8px 4px 2px;border-top:1px solid #f1f3f6;margin-top:6px}'
    + '.aas-detail{flex:0 0 300px;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:12px 14px}'
    + '.aas-detail-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:14px}'
    + '.aas-dl{display:grid;grid-template-columns:96px 1fr;gap:7px 10px;font-size:12.5px}.aas-dt{color:#64748b;font-weight:700}.aas-dd{color:#1f2937;word-break:break-all}'
    + '.aas-dl-pop{padding:16px 20px}'
    + '.aas-scroll{overflow-x:auto}.aas-nowrap td{white-space:nowrap}'
    + '.aas-fold{border:0;background:none;cursor:pointer;color:#64748b;width:18px;padding:0;font-size:12px}.aas-fold-sp{display:inline-block;width:18px}'
    + '.aas-tabs{display:flex;gap:4px;border-bottom:1px solid var(--sk-border,#e5e7eb);margin:0 0 14px}'
    + '.aas-tab{border:0;background:none;font-family:inherit;font-size:13px;font-weight:700;color:#64748b;padding:9px 14px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}'
    + '.aas-tab.on{color:var(--sk-blue,#2563eb);border-bottom-color:var(--sk-blue,#2563eb)}'
    + '.aas-pillbtn{cursor:pointer;font-family:inherit}'
    + '.aas-confirm{padding:18px 20px;font-size:13.5px;color:#334155;line-height:1.65}'
    + '.aas-danger{background:#dc2626!important;border-color:#dc2626!important;color:#fff!important}'
    + '.aas-danger-o{color:#c40025;border-color:#f3c2cc}.aas-danger-o:hover{background:#fef2f2;border-color:#dc2626;color:#dc2626}'
    + '.aas-modebar{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:800;color:#334155;border:1px dashed #f3c2cc;background:#fffafa;border-radius:10px;padding:9px 12px;margin:0 0 12px}'
    + '.aas-modebar .adm-muted{font-weight:500}'
    + '.aas-pick{max-height:340px;overflow:auto;padding:10px 18px}.aas-pick-i{display:flex;gap:8px;align-items:center;font-size:12.5px;padding:6px 0;border-bottom:1px solid #f1f3f6;cursor:pointer}'
    + '.aas-qa{padding:14px 20px 4px}.aas-qa-t{font-size:14px;margin-bottom:4px}.aas-qa-q{margin-top:10px;background:#f5f7fb;border-radius:8px;padding:10px 12px;font-size:13px;color:#334155}';
  document.head.appendChild(st);
})();
