// ============================================================
//  업무함 · 대결 설정 (My Work > 업무함, 왼쪽 레일 사용자 칸 > 대결 설정)  — 담당: 남주
//
//  [2026.12.16] AS-IS base-front 를 옮김
//    · 업무함   /base/user/taskbox/TaskboxManagement  (+ TodoList.vue)
//    · 대결 설정 /base/user/approval/ApprovalDelegationManagement
//  공유 파일은 index.html 스크립트 1줄만 고친다. 화면 칸 · 라우트 · 메뉴 항목 · 레일 버튼은
//  이 파일이 실행될 때 스스로 끼워 넣는다(CLAUDE.md 우회 기법 1 · 4).
//    · 화면 칸   : .content 에 <div class="screen" id="s-taskbox|s-delegation"> 추가
//    · 라우트    : SCREEN_ROUTES / ROUTE_ACTIONS 에 'taskbox' · 'delegation' 키 추가
//    · 메뉴      : MENU_PANEL_GROUPS 'My Work' 묶음에 '업무함' 추가
//    · 레일      : v2MeHtml 데코레이터 — 사용자 칸 아래 [대결 설정] 버튼
//  데이터는 목업용 고정값. 오늘 = 2026-12-16 로 고정해 대결 기간 판단이 늘 같게 보이게 한다.
// ============================================================

var ATB_TODAY = '2026-12-16';

// ── 목업 데이터 ──
var ATB_MEMBERS = [
  { id: 'm1', name: '이봄',   emp: '1001', title: 'PM',       org: 'NOVA PMO팀' },
  { id: 'm2', name: '박정우', emp: '1002', title: '담당임원', org: 'AX사업담당' },
  { id: 'm3', name: '김여름', emp: '1003', title: '팀장',     org: 'NOVA PMO팀' },
  { id: 'm4', name: '최가을', emp: '1004', title: '매니저',   org: 'PMO팀' },
  { id: 'm5', name: '한겨울', emp: '1005', title: '매니저',   org: 'AX Solution서비스5팀' },
  { id: 'm6', name: '김민구', emp: '1006', title: 'PM',       org: 'AX Solution서비스5팀' },
  { id: 'm7', name: '안세원', emp: '1007', title: 'PM',       org: '스마트워크팀' },
  { id: 'm8', name: '김보경', emp: '1008', title: 'PM',       org: 'AI Product1팀' },
  { id: 'm9', name: '박용준', emp: '1009', title: 'PM',       org: 'AX ERP서비스3팀' },
  { id: 'm10', name: '정하늘', emp: '1010', title: '팀장',    org: '스마트워크팀' },
  { id: 'm11', name: '윤도준', emp: '1011', title: 'PM',      org: 'HR사업부' },   // 12/23 종료연기 예시(HR 시스템 개선 2차) 기안자
];
function atbMember(id) { return ATB_MEMBERS.find(function (m) { return m.id === id; }) || { name: '', org: '', title: '' }; }

// 보는 사람(목업 전환) — 업무함은 로그인한 사람 기준이라 PM · 직책자 둘 다 보여 준다
var ATB_VIEWERS = [
  { key: 'm1', label: '이봄 PM' },
  { key: 'm2', label: '박정우 직책자' },
];
var atbViewer = 'm2';

// 결재 건. box: todo(내 승인대기) · progress(진행중 결재) · done(완료된 결재)
//   owner = 결재 대상자(이 사람 업무함에 뜸). go = 줄을 누르면 갈 화면
var ATB_TASKS = [
  { id: 't1', owner: 'm2', box: 'todo', svc: '수행원가', kind: '실행예산 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-12-16', go: 'adjust' },
  { id: 't2', owner: 'm2', box: 'todo', svc: '수행원가', kind: '외주비 월별 계획 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-12-15', go: 'adjust' },
  { id: 't3', owner: 'm2', box: 'todo', svc: '프로젝트', kind: 'W/G 비용승인', proj: '26년 AX Solution서비스5팀 그룹웨어 사업개발 활동 관리', no: 'IV107786', drafter: 'm6', req: '2026-12-14', go: 'popen' },
  // t4: 12/23 수주형 'HR 시스템 개선 2차'의 종료연기 결재와 같은 건(project-close-inline.js pciEcSeed) — 승인 · 반려는 그 상세 종료 영역에서
  { id: 't4', owner: 'm3', box: 'todo', svc: '프로젝트', kind: '프로젝트 종료일 변경', proj: 'HR 시스템 개선 2차', no: '30142103-D001', drafter: 'm11', req: '2026-12-15', go: 'project', siKey: 'SI-003' },
  { id: 't5', owner: 'm2', box: 'todo', svc: '수행원가', kind: '실행예산 변경', proj: 'CSWIND WAIV 고도화 사업 선투입', no: 'IV107783', drafter: 'm8', req: '2026-12-12', go: 'adjust' },
  { id: 't6', owner: 'm2', box: 'progress', svc: '수행원가', kind: '실행예산 변경', proj: 'SKC_26년 HRIS 조직/인사 기능확대 프로젝트', no: 'IV107782', drafter: 'm9', req: '2026-12-10', next: '대표이사', go: 'adjust' },
  { id: 't7', owner: 'm2', box: 'done', svc: '수행원가', kind: '실행예산 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-11-28', result: '승인', go: 'adjust' },
  { id: 't8', owner: 'm2', box: 'done', svc: '프로젝트', kind: 'W/G 비용승인', proj: 'Talent AX 사업지원 및 Pre-sales 활동', no: 'IV107780', drafter: 'm5', req: '2026-12-02', result: '반려', go: 'popen' },
  { id: 't9', owner: 'm1', box: 'progress', svc: '수행원가', kind: '실행예산 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-12-16', next: '박정우', go: 'adjust' },
  { id: 't10', owner: 'm1', box: 'progress', svc: '수행원가', kind: '외주비 월별 계획 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-12-15', next: '박정우', go: 'adjust' },
  { id: 't11', owner: 'm1', box: 'done', svc: '수행원가', kind: '실행예산 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-11-28', result: '승인', go: 'adjust' },
  { id: 't12', owner: 'm1', box: 'done', svc: '수행원가', kind: '상품재료비 월별 검수 예정 금액 변경', proj: '예산관리시스템 목업용', no: '30131234-D001', drafter: 'm1', req: '2026-12-02', result: '반려', go: 'adjust' },
];

// 대결 지정. owner = 자리를 비우는 사람(원래 결재자), mandate = 대신 결재하는 사람
var ATB_DELEGATIONS = [
  { id: 'd1', owner: 'm3', mandate: 'm2', from: '2026-12-15', to: '2026-12-19' },
  { id: 'd2', owner: 'm1', mandate: 'm3', from: '2026-12-22', to: '2026-12-26' },
  { id: 'd3', owner: 'm2', mandate: 'm10', from: '2026-12-29', to: '2026-12-31' },
];

// ── 화면 상태 ──
var atbTab = 'todo';
var ATB_Q0 = { svc: '', kind: '', proj: '', drafter: '', from: '', to: '' };
var atbQ = Object.assign({}, ATB_Q0);     // 입력 중인 조건
var atbQApplied = Object.assign({}, ATB_Q0); // [조회]로 걸린 조건
var adlRows = [];          // 대결 설정 편집 중인 줄 (저장 전)
var adlBack = '';          // 들어온 곳 — 'taskbox' 면 [← 업무함]
var atbPop = null;         // 열린 팝업 { kind:'member', target:'drafter'|'mandate', row, q } | { kind:'save' }

function atbEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function atbToast(m) { if (typeof showToast === 'function') showToast(m); }
function atbMd(d) { return d ? d.slice(5).replace('-', '/') : ''; }

// 지금 내가 대결자로 지정된 원래 결재자들(오늘이 기간 안)
function atbActingFor(viewer) {
  return ATB_DELEGATIONS.filter(function (d) { return d.mandate === viewer && d.from <= ATB_TODAY && ATB_TODAY <= d.to; });
}
// 보는 사람의 업무함 건 — 대결 중이면 원래 결재자 건도 함께
function atbTasksFor(viewer, box) {
  var owners = [viewer].concat(atbActingFor(viewer).map(function (d) { return d.owner; }));
  return ATB_TASKS.filter(function (t) { return t.box === box && owners.indexOf(t.owner) >= 0; });
}
function atbFilter(list) {
  var q = atbQApplied;
  return list.filter(function (t) {
    if (q.svc && t.svc !== q.svc) return false;
    if (q.kind && t.kind !== q.kind) return false;
    if (q.proj && (t.proj + ' ' + t.no).indexOf(q.proj) < 0) return false;
    if (q.drafter && atbMember(t.drafter).name.indexOf(q.drafter) < 0) return false;
    if (q.from && t.req < q.from) return false;
    if (q.to && t.req > q.to) return false;
    return true;
  });
}

// ── 스타일 (전용 접두사 atb- · adl-) ──
(function atbInjectStyle() {
  if (document.getElementById('atb-style')) return;
  var st = document.createElement('style'); st.id = 'atb-style';
  st.textContent = `
   .atb-wrap{max-width:1280px;margin:0 auto;padding:22px 28px 40px;font-family:'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;color:#0f172a}
   .atb-head{display:flex;align-items:flex-end;gap:16px;margin-bottom:16px}
   .atb-head h2{margin:0;font-size:22px;font-weight:800}
   .atb-head p{margin:4px 0 0;font-size:14px;color:#475569}
   .atb-head .atb-sp{flex:1}
   .atb-viewer{display:flex;align-items:center;gap:6px;font-size:13px;color:#475569}
   .atb-viewer button{border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:6px 12px;font:inherit;font-size:13px;font-weight:600;color:#334155;cursor:pointer}
   .atb-viewer button.on{background:#1e3a8a;border-color:#1e3a8a;color:#fff}
   .atb-btn{border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:8px 14px;font:inherit;font-size:14px;font-weight:600;color:#1e293b;cursor:pointer;white-space:nowrap}
   .atb-btn:hover{border-color:#1e3a8a;color:#1e3a8a}
   .atb-btn.pri{background:#1e3a8a;border-color:#1e3a8a;color:#fff}
   .atb-btn.pri:hover{background:#1e40af;color:#fff}
   .atb-btn.danger{color:#b91c1c}
   .atb-btn:disabled{opacity:.45;cursor:not-allowed}
   .atb-note{display:flex;align-items:center;gap:10px;border:1px solid #fcd34d;background:#fffbeb;border-radius:8px;padding:10px 14px;font-size:14px;color:#78350f;margin-bottom:14px}
   .atb-note b{font-weight:800}
   .atb-tabs{display:flex;gap:4px;border-bottom:2px solid #e2e8f0;margin-bottom:14px}
   .atb-tabs button{border:0;background:none;padding:10px 18px;font:inherit;font-size:15px;font-weight:700;color:#64748b;cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-2px}
   .atb-tabs button.on{color:#1e3a8a;border-bottom-color:#1e3a8a}
   .atb-tabs em{font-style:normal;font-weight:800;margin-left:4px}
   .atb-search{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 18px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;padding:14px 16px;margin-bottom:14px}
   .atb-f{display:flex;align-items:center;gap:10px}
   .atb-f>label{flex:none;width:92px;font-size:13px;font-weight:700;color:#334155}
   .atb-f select,.atb-f input{flex:1;min-width:0;height:34px;border:1px solid #cbd5e1;border-radius:6px;padding:0 10px;font:inherit;font-size:14px;background:#fff;color:#0f172a}
   .atb-f .atb-range{flex:1;display:flex;align-items:center;gap:6px;min-width:0}
   .atb-f .atb-range input{flex:1}
   .atb-search-act{grid-column:1/-1;display:flex;justify-content:flex-end;gap:8px}
   .atb-tbl{width:100%;border-collapse:collapse;font-size:14px;background:#fff;border:1px solid #e2e8f0}
   .atb-tbl th{background:#f1f5f9;color:#334155;font-size:13px;font-weight:700;padding:10px;border-bottom:1px solid #e2e8f0;text-align:left;white-space:nowrap}
   .atb-tbl td{padding:11px 10px;border-bottom:1px solid #eef2f7;vertical-align:middle}
   .atb-tbl tr.atb-row{cursor:pointer}
   .atb-tbl tr.atb-row:hover td{background:#f0f6ff}
   .atb-tbl td.num{text-align:center;color:#64748b;width:56px}
   .atb-proj b{display:block;font-weight:700;color:#1e3a8a}
   .atb-proj span{font-size:12.5px;color:#64748b}
   .atb-sub{display:block;font-size:12.5px;color:#64748b}
   .atb-tag{display:inline-block;border-radius:4px;padding:2px 7px;font-size:12.5px;font-weight:700}
   .atb-tag.dl{background:#fef3c7;color:#92400e;margin-right:6px}
   .atb-tag.ok{background:#dcfce7;color:#166534}
   .atb-tag.no{background:#fee2e2;color:#991b1b}
   .atb-empty{text-align:center;color:#64748b;padding:36px 0!important}
   .atb-foot{font-size:13px;color:#64748b;margin-top:10px}
   .adl-info{border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;padding:12px 16px;font-size:14px;color:#334155;margin-bottom:14px;line-height:1.6}
   .adl-bar{display:flex;align-items:center;gap:8px;margin-bottom:10px}
   .adl-bar .atb-sp{flex:1}
   .adl-bar strong{font-size:16px;font-weight:800}
   .atb-tbl td input[type=date]{height:34px;border:1px solid #cbd5e1;border-radius:6px;padding:0 8px;font:inherit;font-size:14px}
   .adl-who{display:flex;align-items:center;gap:8px}
   .adl-who span{min-width:120px}
   .adl-who span.empty{color:#94a3b8}
   .atb-tbl tr.adl-del td{background:#f8fafc;color:#94a3b8;text-decoration:line-through}
   .atb-tbl tr.adl-del td.adl-keep{text-decoration:none}
   .atb-tbl tr.adl-bad td{background:#fef2f2}
   .adl-state{font-size:13px;font-weight:700}
   .adl-state.now{color:#b45309}.adl-state.soon{color:#1e3a8a}.adl-state.past{color:#94a3b8}
   .atb-ov{position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:24px}
   .atb-pop{background:#fff;border-radius:10px;width:560px;max-width:100%;max-height:86vh;display:flex;flex-direction:column;box-shadow:0 24px 60px -20px rgba(15,23,42,.5);font-family:'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;color:#0f172a}
   .atb-pop.sm{width:420px}
   .atb-pop-h{display:flex;align-items:center;padding:16px 20px;border-bottom:1px solid #e2e8f0}
   .atb-pop-h strong{flex:1;font-size:17px;font-weight:800}
   .atb-pop-x{border:0;background:none;font-size:18px;color:#475569;cursor:pointer;width:32px;height:32px}
   .atb-pop-b{padding:16px 20px;overflow:auto;font-size:14px;line-height:1.6}
   .atb-pop-f{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid #e2e8f0}
   .atb-pop-q{display:flex;gap:8px;margin-bottom:12px}
   .atb-pop-q input{flex:1;height:36px;border:1px solid #cbd5e1;border-radius:6px;padding:0 10px;font:inherit;font-size:14px}
   .atb-me-dl{display:block;width:100%;margin:0 0 6px;border:1px solid var(--sk-border,#e3e7ec);background:#fff;border-radius:8px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:700;color:#334155;cursor:pointer;text-align:left}
   .atb-me-dl:hover{border-color:#1e3a8a;color:#1e3a8a}
   body.v2-rail-min .atb-me-dl{display:none}
   .atb-rail-box{position:relative;display:flex;align-items:center;gap:10px;width:100%;margin:4px 0 10px;border:1px solid #c7d2fe;background:#eef2ff;border-radius:10px;padding:9px 12px;font:inherit;font-size:14px;font-weight:800;color:#1e3a8a;cursor:pointer;text-align:left}
   .atb-rail-box:hover{background:#e0e7ff;border-color:#1e3a8a}
   .atb-rail-box .ic{width:20px;height:20px;flex:none;display:inline-flex}
   .atb-rail-box .ic svg{width:20px;height:20px}
   .atb-rail-box .t{flex:1;line-height:1.25}
   .atb-rail-box .s{display:block;font-size:12px;font-weight:600;color:#475569}
   .atb-rail-box .n{min-width:24px;height:24px;padding:0 7px;border-radius:12px;background:#dc2626;color:#fff;font-size:13px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
   .atb-rail-box .n.zero{background:#e2e8f0;color:#475569}
   body.v2-rail-min .atb-rail-box{width:40px;height:40px;margin:2px auto 10px;padding:0;justify-content:center;border-radius:10px}
   body.v2-rail-min .atb-rail-box .t{display:none}
   body.v2-rail-min .atb-rail-box .n{position:absolute;top:-6px;right:-8px;min-width:20px;height:20px;padding:0 5px;font-size:11.5px;border:2px solid #fff;box-sizing:content-box}
   body.v2-rail-min .atb-rail-box .n.zero{display:none}
  `;
  document.head.appendChild(st);
})();

// ── 화면 칸 · 라우트 · 메뉴 끼워 넣기 ──
(function atbMount() {
  function addScreens() {
    var box = document.querySelector('.main .content') || (document.getElementById('s-main') || {}).parentNode;
    if (!box) return;
    ['s-taskbox', 's-delegation'].forEach(function (id) {
      if (document.getElementById(id)) return;
      var d = document.createElement('div'); d.className = 'screen'; d.id = id; box.appendChild(d);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addScreens); else addScreens();

  if (typeof SCREEN_ROUTES !== 'undefined') { SCREEN_ROUTES['s-taskbox'] = 'taskbox'; SCREEN_ROUTES['s-delegation'] = 'delegation'; }
  if (typeof ROUTE_ACTIONS !== 'undefined') {
    ROUTE_ACTIONS['taskbox'] = function () { showTaskbox(); };
    ROUTE_ACTIONS['delegation'] = function () { showDelegation(); };
  }
  if (typeof MENU_PANEL_GROUPS !== 'undefined') {
    var g = MENU_PANEL_GROUPS.find(function (x) { return x.title === 'My Work'; });
    if (g && !g.items.some(function (it) { return it.nav === 'showTaskbox'; })) g.items.push({ label: '업무함', nav: 'showTaskbox' });
  }
  // 레일 맨 위(로고 아래) [업무함 · 결재 대기 N] — v2BrandHtml(dashboard.js) 데코레이터
  //   결재할 건을 놓치지 않게 메뉴 안이 아니라 늘 보이는 곳에 둔다. 레일을 접어도 건수는 보인다.
  if (typeof v2BrandHtml === 'function' && !window.__atbBrand) {
    window.__atbBrand = true;
    var brandBefore = v2BrandHtml;
    v2BrandHtml = function () { return brandBefore() + atbRailBoxHtml(); };
  }
  // 레일 사용자 칸 아래 [대결 설정] — v2MeHtml(dashboard.js) 데코레이터
  if (typeof v2MeHtml === 'function' && !window.__atbMe) {
    window.__atbMe = true;
    var meBefore = v2MeHtml;
    v2MeHtml = function () {
      // 사용자 칸 바로 위에 둔다 — 아래쪽은 화면 왼쪽 아래 [요구사항] 버튼에 가려진다
      return '<button class="atb-me-dl" onclick="showDelegation()">대결 설정</button>' + meBefore();
    };
  }
})();

function atbRailBoxHtml() {
  var n = atbTasksFor(atbViewer, 'todo').length;
  var ic = '<span class="ic" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5l2.2-6.3A1.6 1.6 0 0 1 6.7 4h6.6a1.6 1.6 0 0 1 1.5 1.2l2.2 6.3"/><path d="M3 11.5V15a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 17 15v-3.5h-3.8l-1 2h-4.4l-1-2z"/></svg></span>';
  return '<button class="atb-rail-box" onclick="showTaskbox()" title="업무함 — 결재 대기 ' + n + '건" aria-label="업무함 결재 대기 ' + n + '건">'
    + ic + '<span class="t">업무함<span class="s">결재 대기</span></span>'
    + '<span class="n' + (n ? '' : ' zero') + '">' + n + '</span></button>';
}
function atbRefreshRail() { if (typeof v2MountRail === 'function' && document.getElementById('v2-app-rail')) v2MountRail(); if (typeof v2ApplyRail === 'function') v2ApplyRail(); }

// ============================================================
//  업무함
// ============================================================
function showTaskbox() {                               // crud R — 업무함 열기
  if (typeof setScreen === 'function') setScreen('s-taskbox');
  if (typeof tabTagProject === 'function') tabTagProject(null, '업무함', { kind: 'screen', screenId: 's-taskbox' });
  renderTaskbox();
}

function renderTaskbox() {
  var el = document.getElementById('s-taskbox');
  if (!el) return;
  var counts = { todo: atbTasksFor(atbViewer, 'todo').length, progress: atbTasksFor(atbViewer, 'progress').length, done: atbTasksFor(atbViewer, 'done').length };
  var acting = atbActingFor(atbViewer);
  var note = acting.map(function (d) {
    var o = atbMember(d.owner);
    return '<div class="atb-note">대결 중: <b>' + atbEsc(o.name + ' ' + o.title) + '</b>의 결재를 대신하고 있습니다 (' + atbMd(d.from) + ' ~ ' + atbMd(d.to) + '). 그분 건도 이 목록에 함께 보입니다.</div>';
  }).join('');
  var viewers = ATB_VIEWERS.map(function (v) {
    return '<button class="' + (v.key === atbViewer ? 'on' : '') + '" onclick="atbSetViewer(\'' + v.key + '\')">' + v.label + '</button>';
  }).join('');
  var TABS = [['todo', 'TO-DO (내 승인대기)'], ['progress', '진행중 결재'], ['done', '완료된 결재']];
  var tabs = TABS.map(function (t) {
    return '<button class="' + (atbTab === t[0] ? 'on' : '') + '" onclick="atbSwitchTab(\'' + t[0] + '\')">' + t[1] + '<em>' + counts[t[0]] + '건</em></button>';
  }).join('');

  el.innerHTML = '<div class="atb-wrap">'
    + '<div class="atb-head"><div><h2>업무함</h2><p>내가 결재할 건과 결재가 진행 중인 건을 한곳에서 봅니다. 줄을 누르면 그 업무 화면으로 가서 결재합니다.</p></div>'
    + '<span class="atb-sp"></span>'
    + '<div class="atb-viewer">목업 보기:' + viewers + '</div>'
    + '<button class="atb-btn" onclick="showDelegation(\'taskbox\')">대결 설정</button></div>'
    + note
    + '<div class="atb-tabs">' + tabs + '</div>'
    + atbSearchHtml()
    + atbTableHtml()
    + '</div>' + atbPopHtml();
}

function atbSearchHtml() {
  var q = atbQ;
  var kinds = ['실행예산 변경', '외주비 월별 계획 변경', '상품재료비 월별 검수 예정 금액 변경', 'W/G 비용승인', '프로젝트 종료일 변경'];
  function opt(v, cur, label) { return '<option value="' + atbEsc(v) + '"' + (v === cur ? ' selected' : '') + '>' + atbEsc(label || v) + '</option>'; }
  return '<div class="atb-search">'
    + '<div class="atb-f"><label>서비스 구분</label><select onchange="atbSetQ(\'svc\',this.value)">' + opt('', q.svc, '전체') + opt('수행원가', q.svc) + opt('프로젝트', q.svc) + '</select></div>'
    + '<div class="atb-f"><label>업무 분류</label><select onchange="atbSetQ(\'kind\',this.value)">' + opt('', q.kind, '전체') + kinds.map(function (k) { return opt(k, q.kind); }).join('') + '</select></div>'
    + '<div class="atb-f"><label>사업/PJT/상품명</label><input value="' + atbEsc(q.proj) + '" placeholder="이름 또는 번호" oninput="atbSetQ(\'proj\',this.value)" onkeydown="if(event.key===\'Enter\')atbSearch()"></div>'
    + '<div class="atb-f"><label>기안자</label><input value="' + atbEsc(q.drafter) + '" placeholder="이름" oninput="atbSetQ(\'drafter\',this.value)" onkeydown="if(event.key===\'Enter\')atbSearch()">'
    + '<button class="atb-btn" onclick="atbOpenMember(\'drafter\')">찾기</button></div>'
    + '<div class="atb-f"><label>요청일</label><div class="atb-range">'
    + '<input type="date" value="' + q.from + '"' + (q.to ? ' max="' + q.to + '"' : '') + ' onchange="atbSetQ(\'from\',this.value);renderTaskbox()">'
    + '<span>~</span>'
    + '<input type="date" value="' + q.to + '"' + (q.from ? ' min="' + q.from + '"' : '') + ' onchange="atbSetQ(\'to\',this.value);renderTaskbox()"></div></div>'
    + '<div></div>'
    + '<div class="atb-search-act"><button class="atb-btn" onclick="atbResetQ()">초기화</button><button class="atb-btn pri" onclick="atbSearch()">조회</button></div>'
    + '</div>';
}

function atbTableHtml() {
  var list = atbFilter(atbTasksFor(atbViewer, atbTab));
  var done = atbTab === 'done', prog = atbTab === 'progress';
  var head = '<tr><th>순번</th><th>서비스 구분</th><th>업무 분류</th><th>사업/PJT/상품명</th><th>기안자 (부서)</th><th>요청일</th><th>결재 대상자</th>'
    + (prog ? '<th>다음 결재자</th>' : '') + (done ? '<th>결재 상태</th>' : '') + '</tr>';
  var cols = 7 + (prog || done ? 1 : 0);
  var EMPTY = { todo: '결재할 건이 없습니다.', progress: '진행 중인 결재가 없습니다.', done: '완료된 결재가 없습니다.' };
  var rows = list.length ? list.map(function (t, i) {
    var dr = atbMember(t.drafter), ow = atbMember(t.owner);
    var dl = t.owner !== atbViewer ? '<span class="atb-tag dl">대결 | ' + atbEsc(ow.name) + '</span>' : '';
    return '<tr class="atb-row" onclick="atbOpenTask(\'' + t.id + '\')">'
      + '<td class="num">' + (i + 1) + '</td>'
      + '<td>' + atbEsc(t.svc) + '</td>'
      + '<td>' + atbEsc(t.kind) + '</td>'
      + '<td class="atb-proj"><b>' + atbEsc(t.proj) + '</b><span>' + atbEsc(t.no) + '</span></td>'
      + '<td>' + atbEsc(dr.name) + '<span class="atb-sub">' + atbEsc(dr.org) + '</span></td>'
      + '<td>' + t.req + '</td>'
      + '<td>' + dl + atbEsc(ow.name) + '</td>'
      + (prog ? '<td>' + atbEsc(t.next || '') + '</td>' : '')
      + (done ? '<td><span class="atb-tag ' + (t.result === '승인' ? 'ok' : 'no') + '">' + atbEsc(t.result) + '</span></td>' : '')
      + '</tr>';
  }).join('') : '<tr><td colspan="' + cols + '" class="atb-empty">' + EMPTY[atbTab] + '</td></tr>';
  return '<table class="atb-tbl"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>'
    + '<div class="atb-foot">' + (list.length ? '모두 ' + list.length + '건' : '') + ' · AS-IS는 목록을 끝까지 내리면 다음 건을 이어서 불러옵니다.</div>';
}

function atbSetViewer(k) { atbViewer = k; atbRefreshRail(); renderTaskbox(); }   // crud N — 목업 보기 전환
function atbSwitchTab(k) { atbTab = k; renderTaskbox(); }                       // crud N — 탭 전환
function atbSetQ(k, v) { atbQ[k] = v; }                                          // crud N — 조건 입력
function atbSearch() { atbQApplied = Object.assign({}, atbQ); renderTaskbox(); }  // crud R — 조회
function atbResetQ() { atbQ = Object.assign({}, ATB_Q0); atbQApplied = Object.assign({}, ATB_Q0); renderTaskbox(); }   // crud N — 초기화

// 업무함의 '이봄 상신 · 결재 대기' 건(실행예산 변경 · 외주비 월별 계획 변경)과 원가조정 화면을 맞춘다 —
// 목업용 예산 조정안 중 아직 대기(pending)인 것 2건을 결재 대기(submitted)로 올린다. 업무함에서 들어올 때 한 번만.
var atbSeeded = false;
function atbSeedSubmitted() {
  if (atbSeeded || typeof AGENT_PROPOSALS_FINAL === 'undefined') return;
  atbSeeded = true;
  var mine = AGENT_PROPOSALS_FINAL.filter(function (p) { return (!p.pjt || p.pjt === 'budgetMock') && p.status === 'pending'; });
  var pick = [mine.find(function (p) { return p.acct === '외주비'; }), mine.find(function (p) { return p.acct !== '외주비'; })];
  var apv = (typeof AGENT_APPROVERS_FINAL !== 'undefined' && AGENT_APPROVERS_FINAL[0]) || { name: '박정우', title: '담당임원' };
  pick.forEach(function (p, i) {
    if (!p) return;
    // 원가조정 결재 목록은 기안 묶음(draftId)으로 센다 — 상신 함수(agentSubmitFinal)와 같은 칸을 채운다
    if (typeof agentDraftSeqFinal !== 'undefined') agentDraftSeqFinal += 1;
    var n = (typeof agentDraftSeqFinal !== 'undefined') ? agentDraftSeqFinal : (i + 1);
    p.status = 'submitted';
    p.draftId = 'dr-' + n;
    p.draftNo = 'D' + String(n).padStart(3, '0');
    p.approver = apv;
    p.submittedAt = i === 0 ? '2026-12-15 17:40' : '2026-12-16 09:10';
    p.draftNote = 'PM 이봄 상신 · 직책자 결재 대기';
  });
}

// 줄을 누르면 그 업무 화면으로 — 결재(승인 · 반려)는 그 화면에서 한다
function atbOpenTask(id) {                             // crud N — 업무 화면 이동
  var t = ATB_TASKS.find(function (x) { return x.id === id; });
  if (!t) return;
  if (t.go === 'adjust') {
    if (t.box !== 'done') atbSeedSubmitted();
    if (typeof agentPersonaFinal !== 'undefined') agentPersonaFinal = (atbViewer === 'm2' && t.box === 'todo') ? 'exec' : 'pm';
    if (typeof openCostAdjust === 'function') openCostAdjust('budgetMock');
    atbToast(t.box === 'todo' ? '원가조정 직책자 화면에서 승인 · 반려합니다.' : '원가조정에서 결재 이력을 볼 수 있습니다.');
  } else if (t.go === 'popen') {
    if (typeof showProjectOpen === 'function') showProjectOpen();
    atbToast('W/G 상세의 [비용승인] 탭에서 결재합니다.');
  } else if (t.siKey && typeof psvOpenDetail === 'function') {
    // 종료일 변경(종료연기) — 수주형 상세를 열고 맨 아래 [프로젝트 종료] 영역으로 내려감
    psvOpenDetail('수주형', t.siKey);
    setTimeout(function () { if (typeof pciGoto === 'function') pciGoto(); }, 60);
    atbToast(t.box === 'todo' ? '[프로젝트 종료] 영역의 [결재 내용 보기]에서 승인 · 반려합니다.' : '[프로젝트 종료] 영역의 종료일 변경 이력에서 결재 내용을 볼 수 있습니다.');
  } else {
    if (typeof showProjectStatus === 'function') showProjectStatus();
    atbToast('프로젝트 상세의 종료일 변경 결재에서 승인 · 반려합니다.');
  }
}

// ============================================================
//  대결 설정
// ============================================================
function showDelegation(from) {                        // crud R — 대결 설정 열기
  adlBack = from === 'taskbox' ? 'taskbox' : '';
  adlRows = ATB_DELEGATIONS.filter(function (d) { return d.owner === atbViewer; }).map(function (d) { return Object.assign({}, d, { del: false, chk: false }); });
  if (typeof setScreen === 'function') setScreen('s-delegation');
  if (typeof tabTagProject === 'function') tabTagProject(null, '대결 설정', { kind: 'screen', screenId: 's-delegation' });
  renderDelegation();
}

function adlState(d) {
  if (!d.from || !d.to) return '';
  if (d.to < ATB_TODAY) return '<span class="adl-state past">지남</span>';
  if (d.from <= ATB_TODAY) return '<span class="adl-state now">대결 중</span>';
  return '<span class="adl-state soon">예정</span>';
}

// 같은 기간에 대결자는 1명만 — 겹치는 줄 번호 쌍
function adlOverlaps() {
  var live = adlRows.filter(function (r) { return !r.del && r.from && r.to; });
  var bad = {};
  for (var i = 0; i < live.length; i++) for (var j = i + 1; j < live.length; j++) {
    if (live[i].from <= live[j].to && live[j].from <= live[i].to) { bad[live[i].id] = 1; bad[live[j].id] = 1; }
  }
  return bad;
}

function renderDelegation() {
  var el = document.getElementById('s-delegation');
  if (!el) return;
  var me = atbMember(atbViewer);
  var acting = atbActingFor(atbViewer).map(function (d) { var o = atbMember(d.owner); return '<b>' + atbEsc(o.name + ' ' + o.title) + '</b> (' + atbMd(d.from) + ' ~ ' + atbMd(d.to) + ')'; }).join(', ');
  var bad = adlOverlaps();
  var rows = adlRows.length ? adlRows.map(function (r, i) {
    var m = r.mandate ? atbMember(r.mandate) : null;
    var cls = r.del ? 'adl-del' : (bad[r.id] ? 'adl-bad' : '');
    return '<tr class="' + cls + '">'
      + '<td class="num adl-keep"><input type="checkbox"' + (r.chk ? ' checked' : '') + ' onchange="adlCheck(\'' + r.id + '\',this.checked)" aria-label="' + (i + 1) + '번째 줄 선택"></td>'
      + '<td><div class="adl-who"><span class="' + (m ? '' : 'empty') + '">' + (m ? atbEsc(m.name + ' ' + m.title) + '<span class="atb-sub">' + atbEsc(m.org) + '</span>' : '대결자를 고르세요') + '</span>'
      + (r.del ? '' : '<button class="atb-btn" onclick="atbOpenMember(\'mandate\',\'' + r.id + '\')">찾기</button>') + '</div></td>'
      + '<td><input type="date" value="' + r.from + '"' + (r.to ? ' max="' + r.to + '"' : '') + (r.del ? ' disabled' : '') + ' onchange="adlSet(\'' + r.id + '\',\'from\',this.value)"></td>'
      + '<td><input type="date" value="' + r.to + '"' + (r.from ? ' min="' + r.from + '"' : '') + (r.del ? ' disabled' : '') + ' onchange="adlSet(\'' + r.id + '\',\'to\',this.value)"></td>'
      + '<td class="adl-keep">' + (r.del ? '<span class="adl-state past">삭제 예정</span>' : adlState(r)) + '</td>'
      + '</tr>';
  }).join('') : '<tr><td colspan="5" class="atb-empty">지정한 대결자가 없습니다. [대결 추가]로 줄을 추가하세요.</td></tr>';

  el.innerHTML = '<div class="atb-wrap">'
    + '<div class="atb-head"><div>'
    + (adlBack === 'taskbox' ? '<button class="atb-btn" onclick="showTaskbox()" style="margin-bottom:10px">← 업무함</button>' : '')
    + '<h2>대결 설정</h2><p>자리를 비우는 기간에 내 결재를 대신할 사람을 정합니다. 같은 기간에는 1명만 지정할 수 있습니다.</p></div></div>'
    + '<div class="adl-info">지금 보는 사람: <b>' + atbEsc(me.name + ' ' + me.title) + '</b> (' + atbEsc(me.org) + ')'
    + (acting ? '<br>내가 대신 결재하는 중: ' + acting : '') + '</div>'
    + '<div class="adl-bar"><strong>내 대결자</strong><span class="atb-sp"></span>'
    + '<button class="atb-btn" onclick="adlAdd()">대결 추가</button>'
    + '<button class="atb-btn danger" onclick="adlDelete()">대결 삭제</button>'
    + '<button class="atb-btn" onclick="adlCancel()">취소</button>'
    + '<button class="atb-btn pri" onclick="adlSave()">저장</button></div>'
    + '<table class="atb-tbl"><thead><tr><th style="width:56px">선택</th><th>대결자</th><th>대결 시작일</th><th>대결 종료일</th><th>상태</th></tr></thead><tbody>' + rows + '</tbody></table>'
    + '<div class="atb-foot">대결자가 결재하면 결재선과 업무함에 \'대결 | 원래 결재자\'로 표시됩니다.</div>'
    + '</div>' + atbPopHtml();
}

var adlSeq = 100;
function adlAdd() {                                    // crud C — 대결 추가(줄)
  adlRows.push({ id: 'n' + (++adlSeq), owner: atbViewer, mandate: '', from: ATB_TODAY, to: '', del: false, chk: false });
  renderDelegation();
}
function adlCheck(id, v) { var r = adlRows.find(function (x) { return x.id === id; }); if (r) r.chk = v; }   // crud N — 줄 선택
function adlSet(id, k, v) {                            // crud U — 대결 기간 수정
  var r = adlRows.find(function (x) { return x.id === id; });
  if (r) r[k] = v;
  renderDelegation();
}
function adlDelete() {                                 // crud D — 대결 삭제(고른 줄, 저장 때 반영)
  var sel = adlRows.filter(function (r) { return r.chk; });
  if (!sel.length) { atbToast('삭제할 줄을 선택해 주세요.'); return; }
  // 아직 저장 안 한 새 줄은 바로 빼고, 저장된 줄은 '삭제 예정'으로
  adlRows = adlRows.filter(function (r) { return !(r.chk && r.id.charAt(0) === 'n'); });
  adlRows.forEach(function (r) { if (r.chk) { r.del = true; r.chk = false; } });
  renderDelegation();
}
function adlCancel() {                                 // crud N — 고치던 내용 버리기
  showDelegation(adlBack);
  atbToast('저장하지 않은 변경을 버렸습니다.');
}
function adlSave() {                                   // crud U — 저장(확인 팝업 열기)
  var live = adlRows.filter(function (r) { return !r.del; });
  if (live.some(function (r) { return !r.mandate; })) { atbToast('대결자를 고르지 않은 줄이 있습니다.'); return; }
  if (live.some(function (r) { return !r.from || !r.to; })) { atbToast('대결 시작일과 종료일을 모두 넣어 주세요.'); return; }
  if (live.some(function (r) { return r.from > r.to; })) { atbToast('시작일이 종료일보다 늦을 수 없습니다.'); return; }
  if (Object.keys(adlOverlaps()).length) { atbToast('같은 기간에 대결자는 1명만 지정할 수 있습니다. 빨간 줄의 기간을 고쳐 주세요.'); return; }
  atbPop = { kind: 'save' };
  renderDelegation();
}
function adlSaveConfirm() {                            // crud U — 대결 설정 저장
  ATB_DELEGATIONS = ATB_DELEGATIONS.filter(function (d) { return d.owner !== atbViewer; })
    .concat(adlRows.filter(function (r) { return !r.del; }).map(function (r) { return { id: r.id, owner: r.owner, mandate: r.mandate, from: r.from, to: r.to }; }));
  atbPop = null;
  showDelegation(adlBack);
  if (typeof v2ApplyRail === 'function') v2ApplyRail();
  atbToast('대결 설정을 저장했습니다.');
}

// ============================================================
//  팝업 — 구성원 검색(기안자 · 대결자 공용) · 저장 확인
// ============================================================
function atbOpenMember(target, rowId) {               // crud N — 구성원 검색 팝업 열기
  atbPop = { kind: 'member', target: target, row: rowId || '', q: '' };
  atbRerender();
}
function atbClosePop() { atbPop = null; atbRerender(); }   // crud N — 팝업 닫기
function atbRerender() {
  var onDl = document.getElementById('s-delegation');
  if (onDl && onDl.classList.contains('active')) renderDelegation(); else renderTaskbox();
}
function atbMemberQ(v) {                               // crud R — 구성원 검색
  if (!atbPop) return;
  atbPop.q = v;
  var box = document.getElementById('atb-member-list');
  if (box) box.innerHTML = atbMemberRows();
}
function atbMemberRows() {
  var q = (atbPop && atbPop.q) || '';
  var list = ATB_MEMBERS.filter(function (m) {
    if (atbPop.target === 'mandate' && m.id === atbViewer) return false;   // 나 자신은 대결자로 못 고름
    return !q || (m.name + m.emp + m.org).indexOf(q) >= 0;
  });
  if (!list.length) return '<tr><td colspan="4" class="atb-empty">검색 결과가 없습니다.</td></tr>';
  return list.map(function (m) {
    return '<tr class="atb-row" onclick="atbPickMember(\'' + m.id + '\')"><td>' + atbEsc(m.name) + '</td><td>' + m.emp + '</td><td>' + atbEsc(m.title) + '</td><td>' + atbEsc(m.org) + '</td></tr>';
  }).join('');
}
function atbPickMember(id) {                           // crud N — 구성원 고르기
  var m = atbMember(id);
  if (atbPop.target === 'drafter') { atbQ.drafter = m.name; atbPop = null; renderTaskbox(); return; }
  var r = adlRows.find(function (x) { return x.id === atbPop.row; });
  if (r) r.mandate = id;
  atbPop = null;
  renderDelegation();
}

function atbPopHtml() {
  if (!atbPop) return '';
  if (atbPop.kind === 'member') {
    var title = atbPop.target === 'drafter' ? '기안자 찾기' : '대결자 지정';
    return '<div class="atb-ov" onclick="if(event.target===this)atbClosePop()"><div class="atb-pop" role="dialog" aria-modal="true" aria-label="' + title + '">'
      + '<div class="atb-pop-h"><strong>' + title + '</strong><button class="atb-pop-x" onclick="atbClosePop()" aria-label="닫기">✕</button></div>'
      + '<div class="atb-pop-b"><div class="atb-pop-q"><input placeholder="이름 · 사번 · 부서" value="' + atbEsc(atbPop.q) + '" oninput="atbMemberQ(this.value)"></div>'
      + '<table class="atb-tbl"><thead><tr><th>이름</th><th>사번</th><th>직책</th><th>부서</th></tr></thead><tbody id="atb-member-list">' + atbMemberRows() + '</tbody></table></div>'
      + '</div></div>';
  }
  var dels = adlRows.filter(function (r) { return r.del; }).length;
  return '<div class="atb-ov" onclick="if(event.target===this)atbClosePop()"><div class="atb-pop sm" role="dialog" aria-modal="true" aria-label="대결 설정 저장">'
    + '<div class="atb-pop-h"><strong>대결 설정 저장</strong><button class="atb-pop-x" onclick="atbClosePop()" aria-label="닫기">✕</button></div>'
    + '<div class="atb-pop-b">저장하시겠습니까?' + (dels ? '<br>삭제 예정인 줄 <b>' + dels + '건</b>도 함께 지워집니다.' : '') + '</div>'
    + '<div class="atb-pop-f"><button class="atb-btn" onclick="atbClosePop()">취소</button><button class="atb-btn pri" onclick="adlSaveConfirm()">저장</button></div>'
    + '</div></div>';
}
