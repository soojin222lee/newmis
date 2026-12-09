// ════════════════════════════════════════
//  관리자 — 메뉴 25개 → 11개 묶음(탭으로 구분)                작성: 남주
// ════════════════════════════════════════
//
// [2026.11.27] 관리자 메뉴를 11개로 줄이고(2차 12개 → 3차 11개 → 4차 12개 → 6차 11개), 묶인 메뉴는 화면 안 탭으로 나눕니다.
// admin.js(수진) · admin-golden(석완) · closedate · mail · approval(수진) · admin-asis(남주)는 고치지 않습니다.
// 모든 관리자 스크립트 **맨 뒤**에 로드되어:
//   · ADMIN_SECTIONS 를 11개 묶음으로, ADMIN_GROUPS(레일 묶음)를 AMG_RAIL 로 바꿔 끼움(원래 메뉴 정의는 AMG_ORIG 에 보관 → 탭 이름 · 설명 · 데이터 출처에 씀)
//   · admSectionBody 를 감싸 묶음 키면 [탭 줄 + 지금 탭의 원래 화면]을 그림(원래 화면 함수는 그대로 호출)
//   · adminGo 를 감싸 옛 메뉴 키(#fx · #closedate …)로 와도 그 묶음의 그 탭으로 엶
// 탭이 1개인 묶음(결재라인 · 배치 · Golden)은 탭 줄 없이 원래 화면 그대로.

// [2026.11.27 2차] 피드백 반영 — 사용자 그룹 제외(쓰지 않음) · 매뉴얼 제외 · 권한 = 권한 + IP만 ·
//   히스토리성(로그 · 이력, 외부 연동, 메일 발송 이력)은 「이력」으로 · ERP 등에서 받는 조회 데이터(고객사 · 협력사 · 환율)는 한 메뉴로
// [2026.12.01 6차] 운영 알림 + 이력 조회(로그 · 이력 · 외부 연동)를 「운영 관리」 한 메뉴로(운영 묶음 끝) → 레일 '이력' 묶음 없앰 → 11개
var AMG_RAIL = [
  { id: 'master', label: '기준정보 (마스터)' },
  { id: 'access', label: '권한' },
  { id: 'ops',    label: '운영' },
  { id: 'agent',  label: 'Agent 평가' },
  { id: 'etc',    label: '기타' },
];
var AMG_GROUPS = [
  // [2026.11.27 3차] 사용자 + 조직을 한 메뉴로 · 구성원 조회는 사용자 탭에 합침(HR 데이터 포함, admin-asis-user.js) · 사용자 역할은 권한 관리로
  // [2026.12.02] 조직도 + SG&A 조직 → 「조직도」 한 탭(admin-asis-org.js). 옛 주소 #sgna 는 조직도로(AMG_ALIAS)
  { key: 'user',    icon: '👤', title: '사용자 · 조직 관리', group: 'master', tabs: ['user', 'org'],
    desc: '사용자(HR 구성원 + 시스템 계정)와 조직도(HR 조직 · SG&A 가상 조직 지정)를 탭으로 나눠 관리합니다.' },
  { key: 'base',    icon: '🔖', title: '코드 · 단가 관리', group: 'master', tabs: ['code', 'acct', 'price', 'closedate'],
    desc: '공통코드 · 계정과목 · P단가 · 회계결산일자 등 업무 기준값을 관리합니다.' },
  { key: 'bp',      icon: '🤝', title: '거래처 · 환율 조회', group: 'master', tabs: ['client', 'partner', 'fx'],
    desc: 'ERP · 구매 시스템에서 받는 고객사 · 협력사 · 환율을 조회합니다.' },
  { key: 'apvline', icon: '🧾', title: '결재라인 관리',   group: 'master', tabs: ['apvline'] },
  { key: 'perm',    icon: '🔑', title: '권한 관리',       group: 'access', tabs: ['role', 'perm', 'ip'],   // [2026.12.01] 권한 그룹(만들기 + 사람) → 허용 설정 → IP 순서
    desc: '권한 그룹을 만들어 사람을 넣고, 그룹마다 메뉴 · 화면 · 프로그램을 허용하며, 운영모드 접속 허용 IP를 관리합니다.' },
  { key: 'menu',    icon: '🗂', title: '메뉴 · 화면 관리', group: 'ops',    tabs: ['menu', 'page'],
    desc: '메뉴 노출 · 순서와 메뉴가 연결하는 화면(페이지)을 관리합니다.' },
  // [2026.11.30 4차] 메일 관련 3개(메일링리스트 · 메일 템플릿 · 발송 현황)를 「메일 관리」로 따로 뺌
  { key: 'mailing', icon: '✉️', title: '메일 관리',        group: 'ops',    tabs: ['mailing'],   // [2026.12.09] 발송 현황 탭 뺌 — 보낸 기록은 [메일] 오른쪽 [발송 이력]에서 메일별로 봄   // [2026.12.07] 메일링리스트 + 메일 템플릿 → [메일] 하나(왼쪽 목록 + 오른쪽 양식 · 발송 이력)
    desc: '메일별로 언제 · 누구에게 보내는지, 어떤 템플릿으로 보내는지와 보낸 기록(성공 · 실패 · 재발송)을 함께 봅니다.' },
  { key: 'board',   icon: '📋', title: '게시판 · 자료 관리', group: 'ops',  tabs: ['notice', 'qna', 'file'],
    desc: '공지사항 · Q&A 게시판과 첨부파일을 관리합니다.' },
  // [2026.11.30] 5차(배치 / 스케줄 → 이력 조회 탭)는 되돌림 — 배치는 이력이 아니라 운영 메뉴로 단독 유지 → 12개
  { key: 'batch',   icon: '⏱', title: '배치 / 스케줄',    group: 'ops',    tabs: ['batch'] },
  // [2026.12.01 6차] 운영 알림 + 로그 · 이력 + 외부 연동 → 한 메뉴(키는 예전 이력 조회 'hist' 그대로, 옛 주소 #notify 는 이 메뉴의 운영 알림 탭으로)
  // [2026.12.03] 운영 알림 탭 없앰(요청 — AS-IS 에도 없는 화면) → 탭: 로그 · 이력 · 외부 연동. 옛 주소 #notify 는 로그 · 이력 탭으로(AMG_ALIAS)
  { key: 'hist',    icon: '🔔', title: '운영 관리', group: 'ops',    tabs: ['log', 'integ'],
    desc: '사용자 활동 로그와 외부 시스템 연동 작업의 실행 기록을 탭으로 나눠 봅니다.' },   // [2026.12.08] 괄호 안내 뺌(UX 점검)
  // [2026.12.02] Golden 화면을 탭 3개로(admin-asis-golden.js — 석완 admin-golden.js 의 화면 안 탭을 덮음)
  { key: 'golden',  icon: '🏅', title: 'Golden Data set 관리 (수정중)', group: 'agent', tabs: ['goldqa', 'goldref', 'goldrun'],
    desc: '예산관리 Agent 평가용 질문 · 정답 셋과 답변 근거가 되는 기준 데이터를 관리하고, Agent 를 바꿀 때마다 평가해 회차별로 비교합니다.' },
];
// 예전 묶음 주소 → 지금 묶음 (2차 개편으로 없어진 묶음)
var AMG_ALIAS = { mail: 'mailing', mailtpl: 'mailing', sysops: 'batch', member: 'user', sgna: 'org', notify: 'log' };   // notify = 없앤 운영 알림 탭 → 로그 · 이력 [2026.12.03]   // sgna = 조직도에 합친 SG&A 조직 탭   // member = 없어진 구성원 조회 탭 → 사용자 탭

// 원래 메뉴에 없는 탭(게시판 3종은 admin-asis 의 board 화면 안 탭) · 탭 이름 · 설명 · 출처 보정
var AMG_SUB = {
  notice: { title: '공지사항', icon: '📢', desc: '공지 · 작업공지 · 안내 · 긴급작업공지를 등록하고 메인팝업 여부를 정합니다.', src: '운영자 작성', render: function () { return aasStdHtml('notice'); } },
  qna:    { title: 'Q&A',     icon: '💬', desc: '사용자 질문에 답변을 등록하고 상태를 바꿉니다.',                         src: '사용자 질문 · 운영자 답변', render: function () { return aasStdHtml('qna'); } },
  org:    { title: '조직도',  desc: 'HR 조직(SG&A 조직 포함)을 트리로 조회하고, 필요한 가상 조직을 직접 등록 · 수정 · 삭제합니다(HR 조직은 조회만). [한눈에 보기]로 조직 구조를 간단히 봅니다.', src: 'HR 조직 연동(조회 전용) + 관리자 직접 등록(가상 조직)' },
  user:   { title: '사용자', desc: 'HR 구성원과 직접 등록한 사용자를 한 목록으로 보고, HR 에 없는 사람을 직접 등록합니다.', src: 'HR 인사 마스터 연동 + 관리자 직접 등록' }, sgna: { title: 'SG&A 조직' },
  code:   { title: '공통코드' }, acct: { title: '계정과목' }, price: { title: 'P단가' }, fx: { title: '환율' }, closedate: { title: '회계결산일자' },
  client: { title: '고객사' }, partner: { title: '협력사' }, perm: { title: '허용 설정' }, role: { title: '권한 그룹' }, ip: { title: 'IP접근제어' },
  menu:   { title: '메뉴' }, page: { title: '화면' }, notify: { title: '운영 알림', desc: '운영 이벤트별 알림 채널 · 수신 대상 · 사용여부를 설정합니다.' }, mailing: { title: '메일' }, mailtpl: { title: '메일' }, mail: { title: '발송 현황' },
  goldqa:  { title: '질문 · 정답 셋', icon: '🏅', desc: '평가 질문과 판정 기준(기대 의도 · 꼭 들어갈 수치 · 문구 · 이어지는 대화)을 관리하고 평가를 실행합니다. 결과를 누르면 판정 상세.', src: '관리자 직접 등록 · 평가는 예산관리 Agent 호출', render: function () { return agdQaHtml(); } },
  goldref: { title: '기준 데이터 셋', icon: '🏅', desc: 'Agent 답변 · 제안의 근거가 되는 기준값을 출처 시스템 값과 비교해 관리합니다.', src: '관리자 직접 등록 · 출처 시스템(AI PMO · ERP 등) 값 비교', render: function () { return agdRefHtml(); } },
  goldrun: { title: '평가 이력', icon: '🏅', desc: '평가 회차별 Agent 버전 · 통과율 · 퇴행 건수를 비교하고 통과 기준을 정합니다.', src: '평가 실행 기록', render: function () { return agdRunsHtml(); } },
  log:    { title: '로그 · 이력', desc: '사용자가 어느 화면에 접속해 무엇을 했는지 시스템이 자동으로 남긴 기록입니다. 줄을 누르면 요청 · 오류 내용을 봅니다.' }, integ: { title: '외부 연동', desc: 'ERP · HR · 구매 등 외부 시스템과 주고받는 연동 작업이 언제 돌았고 성공했는지 봅니다. 줄을 누르면 실행 이력을 봅니다.', src: '연동 작업 실행 기록 (배치 Job · proxy, 보기 전용)' }, batch: { title: '배치 / 스케줄' }, file: { title: '첨부파일' },
};

var AMG_ORIG = {};          // 원래 메뉴 정의(key → section)
var AMG_TAB = {};           // 묶음별 지금 탭
var AMG_SUB2GRP = {};       // 탭 키 → 묶음 키
function amgIsGroup(k) { return AMG_GROUPS.some(function (g) { return g.key === k; }); }
function amgGroup(k) { return AMG_GROUPS.find(function (g) { return g.key === k; }); }
function amgSubMeta(k) {
  var o = AMG_ORIG[k] || {}, s = AMG_SUB[k] || {};
  var src = s.src || (typeof admSrcOf === 'function' ? admSrcOf(o) : o.src) || '';
  return { key: k, title: s.title || o.title || k, icon: s.icon || o.icon || '', desc: s.desc || o.desc || '', src: src };
}

// ── 탭 전환 ──
function amgTab(grp, sub) {
  AMG_TAB[grp] = sub;
  asiteRender();
  var m = document.getElementById('asite-main'); if (m) m.scrollTop = 0;
}

// ── 묶음 화면 = 탭 줄 + 탭 설명 줄 + 원래 화면 ──
function amgBody(grp, inner) {
  var g = amgGroup(grp);
  var cur = AMG_TAB[grp] || g.tabs[0];
  if (g.tabs.indexOf(cur) < 0) cur = g.tabs[0];
  var meta = amgSubMeta(cur);
  var body = AMG_SUB[cur] && AMG_SUB[cur].render ? AMG_SUB[cur].render() : inner(cur);
  if (g.tabs.length < 2) return body;
  var tabs = '<div class="amg-tabs">' + g.tabs.map(function (k) {
    var m = amgSubMeta(k);
    return '<button class="amg-tab' + (k === cur ? ' on' : '') + '" onclick="amgTab(\'' + grp + '\',\'' + k + '\')">' + m.title + '</button>';
  }).join('') + '</div>';
  var sub = '<div class="amg-sub"><span class="amg-sub-d">' + meta.desc + '</span>'
    + (meta.src ? '<span class="amg-sub-src">🔗 데이터 출처 · ' + (typeof admEsc === 'function' ? admEsc(meta.src) : meta.src) + '</span>' : '') + '</div>';
  return tabs + sub + body;
}

(function amgInstall() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  ADMIN_SECTIONS.forEach(function (s) { AMG_ORIG[s.key] = s; });
  AMG_GROUPS.forEach(function (g) {
    g.tabs.forEach(function (k) { AMG_SUB2GRP[k] = g.key; });
    if (g.tabs.length === 1) {                          // 탭 1개 묶음은 원래 설명 · 출처를 그대로
      var o = AMG_ORIG[g.tabs[0]] || {};
      g.desc = g.desc || o.desc; g.src = o.src;
    } else {
      g.src = '';                                       // 출처는 탭마다 달라 탭 설명 줄에서 보여 줌
      if (typeof ADMIN_SECTION_FALLBACK !== 'undefined' && ADMIN_SECTION_FALLBACK[g.key]) ADMIN_SECTION_FALLBACK[g.key].src = '';   // [2026.12.08] 묶음 키가 옛 메뉴 키와 같으면(golden) 옛 출처가 머리에 한 번 더 나오던 것 막음
    }
  });
  if (typeof ADMIN_GROUPS !== 'undefined') { ADMIN_GROUPS.length = 0; AMG_RAIL.forEach(function (r) { ADMIN_GROUPS.push(r); }); }
  ADMIN_SECTIONS.length = 0;
  AMG_GROUPS.forEach(function (g) { ADMIN_SECTIONS.push(g); });

  var inner = admSectionBody;
  admSectionBody = function (key) { return amgIsGroup(key) ? amgBody(key, inner) : inner(key); };

  var goBefore = adminGo;
  adminGo = function (key) {
    if (AMG_ALIAS[key]) key = AMG_ALIAS[key];
    if (!amgIsGroup(key) && AMG_SUB2GRP[key]) { AMG_TAB[AMG_SUB2GRP[key]] = key; key = AMG_SUB2GRP[key]; }
    return goBefore(key);
  };

  // 옛 주소(#fx 등)로 처음 들어온 경우 — initAdminSite 가 읽기 전에 묶음 주소로 바꿔 둠
  var h = (location.hash || '').replace('#', '');
  if (AMG_ALIAS[h]) { h = AMG_ALIAS[h]; try { history.replaceState(null, '', '#' + h); } catch (e) {} }
  if (h && !amgIsGroup(h) && AMG_SUB2GRP[h]) {
    AMG_TAB[AMG_SUB2GRP[h]] = h;
    try { history.replaceState(null, '', '#' + AMG_SUB2GRP[h]); } catch (e) {}
  }
  window.addEventListener('hashchange', function () {
    var k = (location.hash || '').replace('#', '');
    if (k && !amgIsGroup(k) && (AMG_SUB2GRP[k] || AMG_ALIAS[k])) adminGo(k);
  });
})();

// ── 전용 스타일 (.amg-*) ──
(function amgStyle() {
  if (document.getElementById('amg-style')) return;
  var st = document.createElement('style'); st.id = 'amg-style';
  st.textContent = ''
    + '.amg-tabs{display:flex;gap:2px;border-bottom:1px solid var(--sk-border,#e5e7eb);margin:-4px 0 0;flex-wrap:wrap}'
    + '.amg-tab{border:0;background:none;font-family:inherit;font-size:13.5px;font-weight:700;color:#64748b;padding:10px 16px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}'
    + '.amg-tab:hover{color:#334155}.amg-tab.on{color:var(--sk-blue,#2563eb);border-bottom-color:var(--sk-blue,#2563eb)}'
    + '.amg-sub{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;font-size:12.5px;color:#64748b;padding:10px 2px 14px}'
    + '.amg-sub-src{color:var(--sk-blue-deep,#1d4ed8);font-weight:700;font-size:12px}'
    // [2026.11.27] 화면이 작고 옆 · 아래가 비어 답답함 → 본문 폭 제한(1040px) 해제 + 흰 판이 화면 아래까지 + 글자 · 줄 간격 키움
    //   (admin.html 공용 CSS 는 고치지 않고 뒤에 주입한 이 규칙이 덮음)
    + '.asite-page{padding:20px 28px 24px;display:flex;flex-direction:column;min-height:calc(100vh - 47px);box-sizing:border-box}'
    + '.asite-content{max-width:none;min-width:0;flex:1 1 auto;margin-top:14px;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:14px;padding:6px 24px 24px;box-shadow:0 1px 2px rgba(16,24,40,.04)}'
    + '.asite-h-t{font-size:22px}.asite-h-d{font-size:13.5px}.asite-h-src{font-size:12.5px}'
    + '.asite-content>:first-child:not(.amg-tabs){margin-top:18px}'
    + '.amg-tabs{margin:0 -24px;padding:0 16px}.amg-tab{font-size:14.5px;padding:13px 18px}'
    + '.amg-sub{font-size:13.5px}.amg-sub-src{font-size:13px}'
    + '.asite-content .adm-table{font-size:13.5px}.asite-content .adm-table th{padding:12px 14px;font-size:13px}.asite-content .adm-table td{padding:12px 14px}'
    + '.asite-content .adm-btn{font-size:13px}.asite-content .adm-btn.sm{font-size:12.5px}'
    + '.asite-content .adm-search,.asite-content .adm-filter{font-size:13.5px}.asite-content .adm-note{font-size:12.5px;line-height:1.7}'
    + '.asite-content .aas-cnt{font-size:13.5px}.asite-content .aas-sf label{font-size:12.5px}.asite-content .aas-radio{font-size:13.5px}'
    + '.asite-content .aas-tree-i{font-size:13.5px}.asite-content .aas-dl{font-size:13.5px}'
    + '.asite-content .aas-side{flex-basis:230px}.asite-content .aas-detail{flex-basis:340px}'
    + '.asite-content .adm-pill,.asite-content .adm-tag,.asite-content .adm-code,.asite-content .adm-btn{white-space:nowrap}'
    + '@media (max-width:1500px){.asite-content .adm-table{font-size:13px}.asite-content .adm-table th{padding:11px 10px;font-size:12.5px}.asite-content .adm-table td{padding:11px 10px}.asite-page{padding:18px 20px 20px}.asite-content{padding:4px 18px 20px}.amg-tabs{margin:0 -18px;padding:0 10px}}'
    + '@media (max-width:900px){.asite-page{padding:16px 12px}.asite-content{padding:4px 12px 16px}.amg-tabs{margin:0 -12px;padding:0 6px}}';
  document.head.appendChild(st);
})();

// ════ 메뉴 전체 보기 — [2026.12.01 남주] 팝업 → 페이지 ════
// 레일의 [메뉴 보기] 팝업(admin.js adminOpenMenu)을 덮어 「메뉴 전체 보기」 페이지(키 allmenu)로 엶.
//   · 조직도(aasOrgHtml)와 같은 트리: 레일 묶음 → 메뉴 → 묶음 안 탭. 꺾쇠로 접고 펴기(aorg-* 스타일 재사용)
//   · 검색하면 맞는 메뉴 · 탭과 그 상위가 함께 보이고(상위는 흐리게) 맞는 글자는 노란 표시 — 조직도와 같은 방식
//   · 이름을 누르면 그 메뉴(탭이면 그 탭)로 이동. 이 페이지 탭은 고른 화면으로 바뀜(탭이 쌓이지 않게)
//   · 이 페이지는 왼쪽 메뉴 목록에는 넣지 않음(레일 묶음이 없는 group '_all')
var AMG_ALL = { q: '', qOn: '', open: {} };
function amgAllRows() {
  var rows = [];
  AMG_RAIL.forEach(function (rl) {
    var gs = AMG_GROUPS.filter(function (g) { return g.group === rl.id; });
    if (!gs.length) return;
    rows.push({ id: 'r:' + rl.id, lv: 0, name: rl.label, up: [] });
    gs.forEach(function (g) {
      var multi = g.tabs.length > 1;
      rows.push({ id: 'g:' + g.key, lv: 1, name: g.title, icon: g.icon, desc: g.desc || '', up: ['r:' + rl.id], go: g.key, kids: multi });
      if (multi) g.tabs.forEach(function (k) {
        var m = amgSubMeta(k);
        rows.push({ id: 't:' + k, lv: 2, name: m.title, desc: m.desc || '', up: ['r:' + rl.id, 'g:' + g.key], go: g.key, tab: k });
      });
    });
  });
  return rows;
}
function amgAllIsOpen(id) { return id in AMG_ALL.open ? AMG_ALL.open[id] : true; }   // 처음엔 모두 펼침
function amgAllToggle(id) { AMG_ALL.open[id] = !amgAllIsOpen(id); asiteRender(); }
function amgAllSetAll(on) { AMG_ALL.open = {}; amgAllRows().forEach(function (r) { AMG_ALL.open[r.id] = on; }); asiteRender(); }
function amgAllSet(v) { AMG_ALL.q = v; }
function amgAllSearch() { AMG_ALL.qOn = (AMG_ALL.q || '').trim(); asiteRender(); }
function amgAllReset() { AMG_ALL.q = ''; AMG_ALL.qOn = ''; asiteRender(); }
function amgAllGo(key, tab) {
  if (tab) AMG_TAB[key] = tab;
  var cur = adminTabs.find(function (t) { return t.id === adminActiveId; });
  if (!cur || cur.key !== 'allmenu') { adminGo(key); return; }
  var ex = adminTabs.find(function (t) { return t.key === key; });
  if (ex) { adminTabs = adminTabs.filter(function (t) { return t !== cur; }); adminActiveId = ex.id; }
  else cur.key = key;
  adminCur = key;
  try { history.replaceState(null, '', '#' + key); } catch (e) {}
  asiteRender();
  var m = document.getElementById('asite-main'); if (m) m.scrollTop = 0;
}
function amgAllHtml() {
  var E = typeof admEsc === 'function' ? admEsc : function (v) { return String(v == null ? '' : v); };
  var all = amgAllRows(), w = AMG_ALL.qOn.toLowerCase();
  var mark = function (v) {
    var t = String(v == null ? '' : v), k = w ? t.toLowerCase().indexOf(w) : -1;
    return k < 0 ? E(t) : E(t.slice(0, k)) + '<mark class="aorg-hit">' + E(t.slice(k, k + w.length)) + '</mark>' + E(t.slice(k + w.length));
  };
  var hit = {}, keep = {};
  if (w) all.forEach(function (r) {
    if (r.lv > 0 && [r.name, r.desc].some(function (v) { return String(v || '').toLowerCase().indexOf(w) >= 0; })) { hit[r.id] = 1; keep[r.id] = 1; r.up.forEach(function (u) { keep[u] = 1; }); }
  });
  var rows = all.filter(function (r) { return w ? keep[r.id] : r.up.every(amgAllIsOpen); });
  var nHit = Object.keys(hit).length;
  var body = rows.length ? rows.map(function (r) {
    var guides = ''; for (var d = 0; d < r.lv; d++) guides += '<span class="aorg-g"></span>';
    var kid = r.lv === 0 || r.kids, open = w ? true : amgAllIsOpen(r.id);
    var tog = kid && !w ? '<button class="aorg-tog" onclick="amgAllToggle(\'' + r.id + '\')" title="' + (open ? '접기' : '펼치기') + '"><span class="aorg-chev' + (open ? ' on' : '') + '"></span></button>' : '<span class="aorg-tog aorg-tog-x"></span>';
    var nm = r.lv === 0 ? '<span class="amg-all-rail">' + mark(r.name) + '</span>'
      : '<a class="amg-all-link' + (r.lv === 1 ? ' lv1' : '') + '" onclick="amgAllGo(\'' + r.go + '\'' + (r.tab ? ',\'' + r.tab + '\'' : '') + ')" title="눌러서 열기">'
        + (r.lv === 1 ? '<span class="amg-all-ic">' + r.icon + '</span>' : '') + '<span>' + mark(r.name) + '</span></a>';
    var where = r.lv === 2 ? '<span class="adm-muted">탭</span>' : r.lv === 1 ? '메뉴' + (r.kids ? ' <span class="adm-muted">(탭 ' + amgGroup(r.go).tabs.length + '개)</span>' : '') : '';
    return '<tr class="' + (r.lv === 0 ? 'amg-all-r0' : '') + (w && !hit[r.id] ? ' aorg-dim' : '') + '"><td class="aorg-td"><div class="aorg-name">' + guides + tog + nm + '</div></td>'
      + '<td class="amg-all-desc">' + (r.lv ? mark(r.desc) : '') + '</td><td>' + where + '</td></tr>';
  }).join('') : '<tr><td colspan="3" class="aas-empty">조건에 맞는 메뉴가 없습니다.</td></tr>';
  var nMenu = all.filter(function (r) { return r.lv > 0; }).length;
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>메뉴</label>'
    + '<input class="adm-search aorg-q" placeholder="메뉴명 · 탭 이름 · 설명" value="' + E(AMG_ALL.q) + '" oninput="amgAllSet(this.value)" onkeydown="if(event.key===\'Enter\')amgAllSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="amgAllReset()">초기화</button><button class="adm-btn pri" onclick="amgAllSearch()">조회</button></div></div>';
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">' + (w ? '검색결과 <b>' + nHit + '</b>건 <span class="adm-muted">/ 메뉴 · 탭 ' + nMenu + '개 · 상위는 흐리게</span>' : '메뉴 <b>' + AMG_GROUPS.length + '</b>개 · 탭 포함 <b>' + nMenu + '</b>개') + '</span>'
    + (w ? '' : '<span class="aas-sp"></span><button class="adm-btn sm" onclick="amgAllSetAll(true)">모두 펼치기</button><button class="adm-btn sm" onclick="amgAllSetAll(false)">모두 접기</button>') + '</div>';
  return search + bar
    + '<table class="adm-table aas-table aorg-table amg-all-table"><colgroup><col style="width:34%"><col><col style="width:130px"></colgroup>'
    + '<thead><tr><th>메뉴</th><th>설명</th><th>구분</th></tr></thead><tbody>' + body + '</tbody></table>'
    + '<div class="adm-note">※ 메뉴나 탭 이름을 누르면 그 화면으로 이동합니다. 검색하면 맞는 메뉴 · 탭과 그 상위가 함께 보입니다.</div>';
}
(function amgAllInstall() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  ADMIN_SECTIONS.push({ key: 'allmenu', icon: '☰', title: '메뉴 전체 보기', group: '_all', desc: '관리자 메뉴와 메뉴 안 탭을 한눈에 보고, 찾아서 바로 이동합니다.' });
  var before = admSectionBody;
  admSectionBody = function (key) {
    setTimeout(function () { var b = document.querySelector('.asite-menuview'); if (b) b.classList.toggle('on', adminCur === 'allmenu'); }, 0);
    return key === 'allmenu' ? amgAllHtml() : before(key);
  };
  adminOpenMenu = function () { adminGo('allmenu'); };   // 레일 버튼 · 탭 줄 [＋] 모두 이 페이지로
  var b = document.querySelector('.asite-menuview');
  if (b) { b.title = '메뉴 전체 보기'; var t = b.querySelector('.mv-t'); if (t) t.textContent = '메뉴 전체 보기'; }
  if (!document.getElementById('amg-all-style')) {
    var st = document.createElement('style'); st.id = 'amg-all-style';
    st.textContent = '.amg-all-table td{vertical-align:middle}.amg-all-r0 td{background:#f8fafc}.amg-all-rail{font-weight:900;color:#334155;font-size:13.5px}'
      + '.amg-all-link{cursor:pointer;color:#0f172a;display:inline-flex;align-items:center;gap:8px}.amg-all-link.lv1{font-weight:800}.amg-all-link:hover{color:var(--sk-blue,#2563eb);text-decoration:underline}'
      + '.amg-all-ic{font-size:15px;width:20px;text-align:center}.amg-all-desc{color:#475569;white-space:normal!important}'
      + '.asite-menuview.on{border-color:var(--sk-blue,#2563eb);color:var(--sk-blue,#2563eb);background:var(--sk-blue-soft,#eaf2fe)}';
    document.head.appendChild(st);
  }
})();

// ════ 왼쪽 메뉴 아코디언 — [2026.12.01 남주] AS-IS 처럼 ════
// AS-IS base-front layout/Left.vue → DrawerListItem.vue: v-list-group(대분류를 누르면 하위가 펼쳐짐)을 expand 없는 v-list 로 감싸
// 한 번에 하나만 펼쳐짐. → 목업도 레일 묶음(대분류)을 누르면 그 메뉴(중분류)가 펼쳐지고 다른 묶음은 접힘.
//   · 처음 · 다른 묶음의 메뉴로 이동하면 그 메뉴가 있는 묶음이 펼쳐짐. 펼친 묶음을 다시 누르면 접힘
//   · 레일을 아이콘으로 접은 상태(asite-min)에서는 묶음 이름이 안 보이므로 모든 메뉴 아이콘을 그대로 보여 줌
//   · admin.js asiteRender 는 고치지 않고, 그린 뒤 왼쪽 메뉴(#asite-nav)만 다시 그림
var AMG_NAV_OPEN = null;      // 펼친 레일 묶음 id ('' = 모두 접음)
var AMG_NAV_CUR = null;       // 마지막으로 그린 화면 — 화면이 바뀌면 그 묶음을 펼침
function amgNavToggle(id) { AMG_NAV_OPEN = AMG_NAV_OPEN === id ? '' : id; amgNavRender(); }
function amgNavRender() {
  var nav = document.getElementById('asite-nav'); if (!nav || typeof ADMIN_GROUPS === 'undefined') return;
  var E = typeof admEsc === 'function' ? admEsc : function (v) { return String(v == null ? '' : v); };
  var curSec = ADMIN_SECTIONS.find(function (s) { return s.key === adminCur; });
  var curGrp = curSec ? admGroupOf(curSec) : '';
  if (AMG_NAV_OPEN === null || AMG_NAV_CUR !== adminCur) {
    if (ADMIN_GROUPS.some(function (g) { return g.id === curGrp; })) AMG_NAV_OPEN = curGrp;
    else if (AMG_NAV_OPEN === null) AMG_NAV_OPEN = '';
    AMG_NAV_CUR = adminCur;
  }
  nav.innerHTML = ADMIN_GROUPS.map(function (g) {
    var items = ADMIN_SECTIONS.filter(function (s) { return admGroupOf(s) === g.id; });
    if (!items.length) return '';
    var open = AMG_NAV_OPEN === g.id, has = g.id === curGrp;
    return '<div class="amg-nav-g' + (open ? ' open' : '') + '">'
      + '<button class="amg-nav-h' + (has ? ' has' : '') + '" onclick="amgNavToggle(\'' + g.id + '\')" aria-expanded="' + open + '">'
      + '<span class="amg-nav-ht">' + E(g.label) + '</span><span class="amg-nav-n">' + items.length + '</span><span class="amg-nav-chev"></span></button>'
      + '<div class="amg-nav-items">' + items.map(function (s) {
        return '<button class="asite-navi' + (s.key === adminCur ? ' on' : '') + '" onclick="adminGo(\'' + s.key + '\')" title="' + E(s.desc || '') + '">'
          + '<span class="asite-navi-ic">' + s.icon + '</span><span class="asite-navi-t">' + s.title + '</span></button>';
      }).join('') + '</div></div>';
  }).join('');
}
(function amgNavInstall() {
  if (typeof asiteRender !== 'function') return;
  var before = asiteRender;
  asiteRender = function () { before.apply(this, arguments); amgNavRender(); };
  if (!document.getElementById('amg-nav-style')) {
    var st = document.createElement('style'); st.id = 'amg-nav-style';
    st.textContent = '.amg-nav-g{margin-bottom:2px}'
      + '.amg-nav-h{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;border-radius:9px;padding:10px 11px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:900;color:#475569;text-align:left}'
      + '.amg-nav-h:hover{background:#e4e9f2;color:#0f172a}.amg-nav-h.has .amg-nav-ht{color:var(--sk-blue-deep,#1d4ed8)}'
      + '.amg-nav-ht{flex:1}.amg-nav-n{font-size:11.5px;font-weight:800;color:#94a3b8;background:#eef2f7;border-radius:999px;padding:1px 8px}'
      + '.amg-nav-chev{width:7px;height:7px;border-right:2px solid #64748b;border-bottom:2px solid #64748b;transform:rotate(45deg) translateY(-2px);transition:transform .15s}'
      + '.amg-nav-g.open .amg-nav-chev{transform:rotate(-135deg) translateY(-1px)}'
      + '.amg-nav-items{display:none;padding:2px 0 6px 8px}.amg-nav-g.open .amg-nav-items{display:flex;flex-direction:column;gap:2px}'
      + 'body.asite-min .amg-nav-h{display:none}body.asite-min .amg-nav-items{display:flex!important;flex-direction:column;gap:2px;padding:0}';
    document.head.appendChild(st);
  }
})();
