// ════════════════════════════════════════
//  관리자 > 권한 관리 > [권한 관리] · [사용자 역할] 탭        작성: 남주
// ════════════════════════════════════════
//
// AS-IS 는 화면 두 개다(base-front src/views/admin).
//   · permission/PermissionManagement.vue → 권한 관리(perm): 왼쪽 역할 트리 + 오른쪽 설정 대상(메뉴 · 화면 · 프로그램)별 '허용여부'
//   · roleManagement/RoleManagement.vue   → 사용자 역할(role): 왼쪽 역할 트리(역할명 · 식별값 · 사용) + 오른쪽 그 역할의 사용자 목록
// admin.js(수진)의 권한 화면(역할 × 메뉴 4개 C·R·U·D·A 칩)은 AS-IS 와 구조가 달라, 'perm' 키를 이 파일의 AS-IS 화면으로 덮는다.
// admin.js 는 고치지 않는다. 역할 이름은 admin.js 의 ADM_ROLES(사용자 관리의 역할 선택지)와 맞춘다.
//
// AS-IS 와 다르게 한 것
//   · 설정 대상 4종(메뉴 · 페이지 · 탭 · 프로그램) 중 '탭'은 뺌 — 탭 목록 원천인 '탭 관리'를 옮기지 않기로 해서 대상이 없음
//   · 그리드 바로 입력 → 등록/수정 팝업. AS-IS 처럼 역할 삭제는 없음(코드에서 막혀 있음), 사용 여부로 끔
//   · AS-IS 는 [저장] · 사용자 추가 버튼을 'IP접근제어에 등록된 IP' 에서만 보여 준다 → 목업은 안내 문구로만 표시

// ── 목업 데이터 ──
var AAR_SVC = ['기반관리 서비스', '수주형 서비스', '플랫폼 서비스', '추정 서비스', '투자 서비스', '데이터 인사이트', 'UI 가이드'];
var AAR_DEF = {
  roles: [
    { id: 1,  name: '시스템관리자', identity: 'ADMIN',     used: true, parent: 0 },
    { id: 2,  name: '운영자',       identity: 'OPERATOR',  used: true, parent: 1 },
    { id: 3,  name: '개발자',       identity: 'DEVELOPER', used: true, parent: 1 },
    { id: 4,  name: 'BA',           identity: 'BA',        used: true, parent: 1 },
    { id: 10, name: '업무 사용자',   identity: 'BIZ_USER',  used: true, parent: 0 },
    { id: 11, name: 'PM',           identity: 'PM',        used: true, parent: 10 },
    { id: 12, name: '팀장',         identity: 'TEAM_LEAD', used: true, parent: 10 },
    { id: 13, name: '담당자',       identity: 'STAFF',     used: true, parent: 10 },
    { id: 14, name: '뷰어',         identity: 'VIEWER',    used: true, parent: 10 },
    { id: 15, name: 'PMO',          identity: 'PMO',       used: false, parent: 10 },
  ],
  // 권한 대상 — 메뉴(트리) · 프로그램. 화면은 '화면 관리'(AAS.page)를 그대로 씀
  menus: [
    { id: 'M10', svc: '기반관리 서비스', name: '프로젝트', up: '' },
    { id: 'M11', svc: '기반관리 서비스', name: '프로젝트 현황', up: 'M10' },
    { id: 'M12', svc: '기반관리 서비스', name: '프로젝트 개설 관리', up: 'M10' },
    { id: 'M20', svc: '수주형 서비스',   name: '수행원가', up: '' },
    { id: 'M21', svc: '수주형 서비스',   name: '원가 현황', up: 'M20' },
    { id: 'M22', svc: '수주형 서비스',   name: '원가 조정', up: 'M20' },
    { id: 'M23', svc: '수주형 서비스',   name: '변경 이력', up: 'M20' },
    { id: 'M30', svc: '데이터 인사이트', name: '인사이트', up: '' },
    { id: 'M31', svc: '데이터 인사이트', name: 'AI 레포트', up: 'M30' },
    { id: 'M32', svc: '데이터 인사이트', name: '맞춤 레포트', up: 'M30' },
    { id: 'M40', svc: '투자 서비스',     name: '투자 프로젝트', up: '' },
    { id: 'M90', svc: '기반관리 서비스', name: '관리자', up: '' },
  ],
  programs: [
    { id: 'P101', svc: '수주형 서비스',   name: 'budget.status.read',    title: 'Read budget status' },
    { id: 'P102', svc: '수주형 서비스',   name: 'budget.adjust.save',    title: 'Save budget adjustment' },
    { id: 'P103', svc: '수주형 서비스',   name: 'budget.approval.draft', title: 'Draft budget approval' },
    { id: 'P104', svc: '수주형 서비스',   name: 'budget.excel.download', title: 'Download budget excel' },
    { id: 'P201', svc: '기반관리 서비스', name: 'project.open.request',  title: 'Request project opening' },
    { id: 'P202', svc: '기반관리 서비스', name: 'project.close.force',   title: 'Force project close' },
    { id: 'P301', svc: '데이터 인사이트', name: 'report.ai.query',       title: 'Run AI report query' },
    { id: 'P901', svc: '기반관리 서비스', name: 'admin.user.save',       title: 'Save admin user' },
  ],
  // 역할별 허용 — { 역할id: { menus: {id:1}, pages: {화면이름:1}, programs: {id:1} } }
  perm: {
    1:  { menus: { M10: 1, M11: 1, M12: 1, M20: 1, M21: 1, M22: 1, M23: 1, M30: 1, M31: 1, M32: 1, M40: 1, M90: 1 }, pages: {}, programs: { P101: 1, P102: 1, P103: 1, P104: 1, P201: 1, P202: 1, P301: 1, P901: 1 } },
    11: { menus: { M10: 1, M11: 1, M12: 1, M20: 1, M21: 1, M22: 1, M23: 1, M30: 1, M31: 1 }, pages: {}, programs: { P101: 1, P102: 1, P103: 1, P104: 1, P201: 1, P301: 1 } },
    12: { menus: { M10: 1, M11: 1, M20: 1, M21: 1, M23: 1, M30: 1, M31: 1, M32: 1 }, pages: {}, programs: { P101: 1, P104: 1, P301: 1 } },
    14: { menus: { M10: 1, M11: 1, M20: 1, M21: 1 }, pages: {}, programs: { P101: 1 } },
  },
  // 역할별 사용자 — 처음엔 사용자 관리(ADM.user)의 역할에서 만듦(aarSeedUsers)
  roleUsers: null,
};
var AAR_KEY = 'budgetai.admin.asisrole.v1';
var AAR = {};
(function aarLoad() {
  var s = {};
  try { s = JSON.parse(localStorage.getItem(AAR_KEY) || '{}') || {}; } catch (e) { s = {}; }
  Object.keys(AAR_DEF).forEach(function (k) { AAR[k] = s[k] != null ? s[k] : JSON.parse(JSON.stringify(AAR_DEF[k])); });
})();
function aarPersist() { try { localStorage.setItem(AAR_KEY, JSON.stringify(AAR)); } catch (e) {} }
function aarE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function aarRole(id) { return AAR.roles.find(function (r) { return r.id === id; }); }
function aarKids(pid) { return AAR.roles.filter(function (r) { return r.parent === pid; }); }
function aarTree() { var out = []; (function w(pid, lv) { aarKids(pid).forEach(function (r) { out.push({ r: r, lv: lv }); w(r.id, lv + 1); }); })(0, 0); return out; }
function aarUserType(roleName) { return roleName === '시스템관리자' ? '시스템관리자' : roleName === '운영자' ? '시스템운영자' : '일반사용자'; }
// 사용자 관리(ADM.user)의 역할로 역할별 사용자 첫 목록을 만든다(한 번만, 이후 저장값 사용)
function aarSeedUsers() {
  if (AAR.roleUsers) return;
  AAR.roleUsers = {};
  ((typeof ADM !== 'undefined' && ADM.user) || []).forEach(function (u) {
    var r = AAR.roles.find(function (x) { return x.name === u.role; }); if (!r) return;
    (AAR.roleUsers[r.id] = AAR.roleUsers[r.id] || []).push({ emp: u.emp, name: u.name, type: aarUserType(u.role), dept: u.dept, orgs: u.role === '팀장' ? u.dept : '' });
  });
}
// 역할 이름을 사용자 관리의 역할 선택지(ADM_ROLES)에도 맞춰 둠
function aarSyncRoleNames() {
  if (typeof ADM_ROLES === 'undefined') return;
  AAR.roles.forEach(function (r) { if (r.used && r.identity !== 'BIZ_USER' && ADM_ROLES.indexOf(r.name) < 0) ADM_ROLES.push(r.name); });
}
aarSyncRoleNames();

// 역할 트리 표(두 화면 공통) — sel: 선택 역할 id, pick: 클릭 핸들러 이름, edit: 사용자 역할 화면 수정 모드
function aarTreeTable(sel, pick, edit, hits) {
  var rows = aarTree().map(function (x) {
    var r = x.r, n = (AAR.roleUsers && AAR.roleUsers[r.id] || []).length;
    var hit = hits && hits[r.id];
    return '<tr class="' + (sel === r.id ? 'aas-on' : '') + (r.used ? '' : ' aas-ended') + (hit ? ' aar-hitrow' : '') + '" onclick="' + pick + '(' + r.id + ')" style="cursor:pointer">'
      + '<td><span style="padding-left:' + (x.lv * 18) + 'px">' + (aarKids(r.id).length ? '▾ ' : '') + '<b>' + aarE(r.name) + '</b></span>' + (n ? ' <span class="adm-muted">' + n + '명</span>' : '') + (hit ? ' <span class="aar-hit">● ' + aarE(hit.join(', ')) + '</span>' : '') + '</td>'
      + '<td class="adm-code">' + aarE(r.identity) + '</td>'
      + '<td style="text-align:center">' + (edit ? '<input type="checkbox"' + (r.used ? ' checked' : '') + ' onclick="event.stopPropagation();aarRoleUsed(' + r.id + ',this.checked)">' : (r.used ? '<span class="adm-pill green">사용</span>' : '<span class="adm-pill gray">미사용</span>')) + '</td>'
      + (edit ? '<td style="text-align:center"><button class="adm-btn sm" onclick="event.stopPropagation();aarRoleForm(\'edit\',' + r.id + ')">수정</button></td>' : '') + '</tr>';
  }).join('');
  return '<table class="adm-table aas-table"><thead><tr><th>역할명</th><th>식별값</th><th style="text-align:center">사용</th>' + (edit ? '<th style="text-align:center">관리</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table>';
}

// ════ ① 권한 관리 ════
var aarPermRole = null, aarPermAttr = 'menus', aarPermSvc = '', aarExcelList = [];
var AAR_ATTRS = [['menus', '메뉴'], ['pages', '화면'], ['programs', '프로그램']];
function aarPermPick(id) { aarPermRole = id; asiteRender(); }
function aarPermSetAttr(v) { aarPermAttr = v; asiteRender(); }
function aarPermSetSvc(v) { aarPermSvc = v; asiteRender(); }
function aarPermTargets() {
  var list;
  if (aarPermAttr === 'menus') {
    list = []; (function w(up, lv) { AAR.menus.filter(function (m) { return m.up === up; }).forEach(function (m) { list.push({ id: m.id, svc: m.svc, cols: [m.name], lv: lv }); w(m.id, lv + 1); }); })('', 0);
  } else if (aarPermAttr === 'pages') {
    list = ((typeof AAS !== 'undefined' && AAS.page) || []).map(function (p) { return { id: p.name, svc: p.svc, cols: [p.name, p.route, p.path] }; });
  } else {
    list = AAR.programs.map(function (p) { return { id: p.id, svc: p.svc, cols: [p.name, p.title] }; });
  }
  return aarPermSvc ? list.filter(function (x) { return x.svc === aarPermSvc; }) : list;
}
function aarPermHtml() {
  aarSeedUsers();
  var role = aarRole(aarPermRole);
  var head = { menus: ['메뉴 명'], pages: ['화면 명', '라우팅경로', '서비스경로'], programs: ['이름', '타이틀'] }[aarPermAttr];
  var right;
  if (!role) right = '<div class="aar-empty">왼쪽 역할 목록에서 역할을 고르세요.<br><span class="adm-muted">선택된 사용자 역할이 없습니다.</span></div>';
  else {
    var have = ((AAR.perm[role.id] || {})[aarPermAttr]) || {};
    var t = aarPermTargets();
    var allOn = t.length && t.every(function (x) { return have[x.id]; });
    var body = t.length ? t.map(function (x, n) {
      return '<tr><td class="num adm-muted">' + (n + 1) + '</td><td><span class="adm-tag">' + aarE(x.svc) + '</span></td>'
        + x.cols.map(function (c, ci) { return '<td' + (ci ? ' class="adm-code"' : '') + '>' + (ci === 0 && x.lv ? '<span style="padding-left:' + (x.lv * 18) + 'px">└ </span>' : '') + (ci === 0 ? '<b>' + aarE(c) + '</b>' : aarE(c)) + '</td>'; }).join('')
        + '<td style="text-align:center"><input type="checkbox" class="aar-allow"' + (have[x.id] ? ' checked' : '') + ' onclick="aarPermFlip(\'' + aarE(x.id) + '\',this.checked)"></td></tr>';
    }).join('') : '<tr><td colspan="9" class="aas-empty">이 서비스 구분에는 대상이 없습니다.</td></tr>';
    right = '<table class="adm-table aas-table"><thead><tr><th class="num">No</th><th>서비스 구분</th>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('')
      + '<th style="text-align:center;width:110px"><label class="aar-hchk"><input type="checkbox"' + (allOn ? ' checked' : '') + ' onclick="aarPermAll(this.checked)"> 허용여부</label></th></tr></thead><tbody>' + body + '</tbody></table>';
  }
  var tools = '<div class="aar-tools">'
    + '<div class="aas-sf"><label>설정 대상</label><select class="adm-filter" onchange="aarPermSetAttr(this.value)">' + AAR_ATTRS.map(function (a) { return '<option value="' + a[0] + '"' + (a[0] === aarPermAttr ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sf"><label>서비스 구분</label><select class="adm-filter" onchange="aarPermSetSvc(this.value)"><option value="">전체</option>' + AAR_SVC.map(function (s) { return '<option' + (s === aarPermSvc ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + (role ? '<button class="adm-btn pri" onclick="aarPermSave()">저장</button>' : '')
    + '<span class="aas-sp"></span>'
    + (role ? '<div class="aas-sf aar-xl"><label>엑셀 다운로드 리스트</label><div class="aar-xl-row"><input class="adm-search" readonly value="' + aarE(aarExcelList.join(', ')) + '" placeholder="[추가]로 담기" title="' + aarE(aarExcelList.join(', ')) + '">'
      + '<button class="adm-btn" onclick="aarExcelAdd()">추가</button><button class="adm-btn" onclick="aarExcelClear()">초기화</button><button class="adm-btn" onclick="aarExcelDown()">⬇ 다운로드</button></div></div>' : '')
    + '</div>';
  return '<div class="aas-split aar-split"><div class="aar-left"><div class="aar-h"><b>역할 목록</b>' + (role ? ' <span class="adm-muted">' + aarE(role.name) + '</span>' : '') + '</div>' + aarTreeTable(aarPermRole, 'aarPermPick', false) + '</div>'
    + '<div class="aas-main">' + tools + right + '</div></div>'
    + '<div class="adm-note">※ 역할을 고르고 설정 대상(메뉴 · 화면 · 프로그램)별로 허용여부를 체크한 뒤 [저장]합니다. 머리줄 체크로 보이는 대상 전체를 켜고 끕니다. 화면 목록은 [메뉴 · 화면 관리 > 화면]과 같습니다.<br>'
    + '※ AS-IS 는 [저장]을 IP접근제어에 등록된 IP에서만 보여 줍니다. AS-IS 의 \'탭\' 설정 대상은 탭 관리를 옮기지 않아 뺐습니다. 역할 자체(추가 · 사용 여부)와 역할별 사용자는 [사용자 역할] 탭에서 관리합니다.</div>';
}
function aarPermFlip(id, on) {
  var p = AAR.perm[aarPermRole] = AAR.perm[aarPermRole] || { menus: {}, pages: {}, programs: {} };
  p[aarPermAttr] = p[aarPermAttr] || {};
  if (on) p[aarPermAttr][id] = 1; else delete p[aarPermAttr][id];
}
function aarPermAll(on) { aarPermTargets().forEach(function (x) { aarPermFlip(x.id, on); }); asiteRender(); }
function aarPermSave() { aarPersist(); admToast('「' + aarRole(aarPermRole).name + '」 ' + AAR_ATTRS.find(function (a) { return a[0] === aarPermAttr; })[1] + ' 권한을 저장했습니다.'); }
function aarExcelAdd() {
  var label = aarRole(aarPermRole).name + '-' + AAR_ATTRS.find(function (a) { return a[0] === aarPermAttr; })[1];
  if (aarExcelList.indexOf(label) < 0) aarExcelList.push(label);
  asiteRender();
}
function aarExcelClear() {
  aasConfirmAar('엑셀리스트 초기화', '엑셀리스트를 초기화 하시겠습니까?', '초기화', 'aarExcelList=[];admCloseModal();asiteRender()');
}
function aarExcelDown() {
  if (!aarExcelList.length) { admToast('[추가]로 다운로드할 역할 · 대상을 먼저 담아 주세요.'); return; }
  aasConfirmAar('엑셀 다운로드 리스트', aarE(aarExcelList.join(', ')) + ' 를 엑셀 파일로 다운로드 하시겠습니까?', '다운로드', 'admCloseModal();admToast(\'목업: 엑셀 다운로드는 동작하지 않습니다.\')');
}
function aasConfirmAar(title, msg, ok, call) {
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>' + title + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">' + msg + '</div><div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="' + call + '">' + ok + '</button></div></div>');
}

// ════ ② 사용자 역할 ════
var aarRoleSel = null, aarRoleEdit = false, aarUserChk = {};
function aarRolePick(id) { aarRoleSel = id; aarUserChk = {}; asiteRender(); }
function aarRoleToggleEdit() { aarRoleEdit = !aarRoleEdit; asiteRender(); }
function aarRoleUsed(id, on) {
  var r = aarRole(id); if (!r) return;
  if (!on && (AAR.roleUsers[id] || []).length) { admToast('해당 역할의 사용자를 모두 삭제하세요.'); asiteRender(); return; }
  r.used = on; asiteRender();
}
function aarRoleHtml() {
  aarSeedUsers();
  var role = aarRole(aarRoleSel);
  var users = role ? (AAR.roleUsers[role.id] || []) : [];
  var hits = aarFindHits();
  var hitN = hits ? Object.keys(hits).length : 0;
  var find = '<div class="aar-find"><div class="aar-xl-row"><input class="adm-search" id="aar-find-q" placeholder="이름 또는 사번으로 역할 찾기" value="' + aarE(aarFindQ) + '" onkeydown="if(event.key===\'Enter\')aarFindUser(this.value)">'
    + '<button class="adm-btn" onclick="aarFindUser(document.getElementById(\'aar-find-q\').value)">🔍 사용자별 역할 조회</button>' + (aarFindQ ? '<button class="adm-btn ghost" onclick="aarFindUser(\'\')">지우기</button>' : '') + '</div>'
    + (aarFindQ ? '<div class="aar-find-res">' + (hitN ? '「' + aarE(aarFindQ) + '」 — <b>' + hitN + '개 역할</b>에 있음: ' + Object.keys(hits).map(function (rid) { return aarE(aarRole(Number(rid)).name) + '(' + aarE(hits[rid].join(', ')) + ')'; }).join(' · ') : '조회된 데이터가 없습니다.') + '</div>' : '') + '</div>';
  var left = '<div class="aar-left"><div class="adm-toolbar aas-bar"><b class="aar-h0">역할 목록</b><span class="aas-sp"></span>'
    + (aarRoleEdit ? '<button class="adm-btn sm" onclick="aarRoleForm(\'top\')">＋ 최상위 역할 등록</button><button class="adm-btn sm" onclick="aarRoleForm(\'child\')">＋ 하위 역할 등록</button>'
      + '<button class="adm-btn sm" onclick="aarRoleToggleEdit()">취소</button><button class="adm-btn sm pri" onclick="aarRoleSave()">저장</button>'
      : '<button class="adm-btn sm" onclick="aarRoleToggleEdit()">수정</button>') + '</div>'
    + find + aarTreeTable(aarRoleSel, 'aarRolePick', aarRoleEdit, hits) + '</div>';
  var rows = users.length ? users.map(function (u, n) {
    var hit = aarFindQ && aarFindMatch(u);
    return '<tr' + (hit ? ' class="aar-hitrow"' : '') + '><td style="text-align:center"><input type="checkbox"' + (aarUserChk[u.emp] ? ' checked' : '') + ' onclick="aarUserChk[\'' + u.emp + '\']=this.checked"></td><td class="num adm-muted">' + (n + 1) + '</td>'
      + '<td>' + aarE(role.name) + '</td><td>' + aarE(u.type) + '</td><td class="adm-code">' + aarE(u.emp) + '</td><td><b>' + aarE(u.name) + '</b></td><td>' + aarE(u.dept) + '</td>'
      + '<td><button class="aar-org-btn' + (u.orgs ? '' : ' empty') + '" onclick="aarOrgPick(\'' + u.emp + '\')" title="담당 조직 지정">' + (u.orgs ? aarE(u.orgs) : '＋ 지정') + '</button></td></tr>';
  }).join('') : '<tr><td colspan="8" class="aas-empty">' + (role ? '이 역할에 사용자가 없습니다. [＋ 구성원 추가] · [＋ 계정 추가]로 넣으세요.' : '') + '</td></tr>';
  var right = role ? '<div class="aas-main"><div class="adm-toolbar aas-bar"><b class="aar-h0">사용자목록</b> <span class="adm-muted">' + aarE(role.name) + ' · ' + users.length + '명</span><span class="aas-sp"></span>'
    + '<button class="adm-btn sm ghost" onclick="aarXlStub(\'목록 다운로드\')">⬇ 목록 다운로드</button><button class="adm-btn sm ghost" onclick="aarXlStub(\'엑셀 양식 다운로드\')">⬇ 엑셀 양식 다운로드</button><button class="adm-btn sm ghost" onclick="aarXlStub(\'엑셀 양식 업로드\')">⬆ 엑셀 양식 업로드</button></div>'
    + '<div class="adm-toolbar aas-bar"><span class="aas-sp"></span><button class="adm-btn sm" onclick="aarAddUsers(\'member\')">＋ 구성원 추가</button><button class="adm-btn sm" onclick="aarAddUsers(\'user\')">＋ 계정 추가</button>'
    + '<button class="adm-btn sm del" onclick="aarDelUsers()">삭제</button><button class="adm-btn sm pri" onclick="aarUsersSave()">사용자 목록 저장</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th style="width:34px"></th><th class="num">No.</th><th>역할</th><th>사용자 유형</th><th>사번</th><th>이름</th><th>조직</th><th>담당 조직</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    : '<div class="aas-main aar-empty">왼쪽에서 역할을 고르면 그 역할의 사용자목록이 보입니다.</div>';
  return '<div class="aas-split aar-split">' + left + right + '</div>'
    + '<div class="adm-note">※ 역할은 트리로 관리합니다. [수정]을 누르면 역할 등록 · 이름 · 식별값 · 사용 여부를 고칠 수 있습니다(식별값은 중복 불가). 역할 삭제는 없고, 사용자가 있는 역할은 끌 수 없습니다(AS-IS 와 같음).<br>'
    + '※ [＋ 구성원 추가] = HR 구성원에서(직책자만 보기 가능 — AS-IS 의 직책자 추가 · 구성원 추가를 합침), [＋ 계정 추가] = 시스템 계정에서(HR 에 없는 임시사용자 · 관리자 계정 포함 — AS-IS 의 사용자 추가). 담당 조직은 사용자목록의 담당 조직 칸을 눌러 여러 개 지정합니다.<br>'
    + '※ 역할 목록 위 칸에 이름 · 사번을 넣고 조회하면, 그 사람이 들어 있는 역할이 표시됩니다. 사용 중인 역할에만 사용자를 넣을 수 있습니다.</div>';
}
function aarRoleForm(mode, id) {
  var sel = aarRole(mode === 'edit' ? id : aarRoleSel);
  if (mode === 'child' && !sel) { admToast('상위 역할을 먼저 선택해 주세요.'); return; }
  var r = mode === 'edit' ? sel : { name: '', identity: '', used: true };
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>' + (mode === 'edit' ? '역할 수정' : '역할 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form"><div class="adm-field full"><label>상위 역할</label><input readonly value="' + aarE(mode === 'top' ? '최상위' : mode === 'child' ? sel.name : (aarRole(r.parent) || { name: '최상위' }).name) + '"></div>'
    + '<div class="adm-field"><label>역할명<span class="req">*</span></label><input id="aar-r-name" value="' + aarE(r.name) + '"></div>'
    + '<div class="adm-field"><label>식별값<span class="req">*</span></label><input id="aar-r-id" value="' + aarE(r.identity) + '" placeholder="영문 대문자 · _"></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aarRoleFormSave(\'' + mode + '\',' + (id || 'null') + ')">' + (mode === 'edit' ? '수정' : '등록') + '</button></div></div>');
}
function aarRoleFormSave(mode, id) {
  var name = document.getElementById('aar-r-name').value.trim(), ident = document.getElementById('aar-r-id').value.trim().toUpperCase();
  if (!name || !ident) { admToast('역할명과 식별값을 입력해 주세요.'); return; }
  var self = mode === 'edit' ? aarRole(id) : null;
  if (AAR.roles.some(function (r) { return r.identity === ident && r !== self; })) { admToast('중복된 식별자 값이 존재합니다.'); return; }
  if (self) { self.name = name; self.identity = ident; }
  else {
    var nid = Math.max.apply(null, AAR.roles.map(function (r) { return r.id; })) + 1;
    AAR.roles.push({ id: nid, name: name, identity: ident, used: true, parent: mode === 'child' ? aarRoleSel : 0 }); aarRoleSel = nid;
  }
  admCloseModal(); asiteRender(); admToast('역할을 ' + (self ? '수정' : '등록') + '했습니다. [저장]으로 확정하세요.');
}
function aarRoleSave() { aarPersist(); aarSyncRoleNames(); aarRoleEdit = false; asiteRender(); admToast('저장했습니다.'); }
function aarXlStub(what) { admToast('목업: ' + what + '는 동작하지 않습니다.'); }
// 사용자 넣기 — 버튼 2개
//   · member(＋ 구성원 추가): HR 구성원에서. '직책자만 보기'로 직책 있는 사람만 — AS-IS 의 직책자 추가 · 구성원 추가(같은 처리 bindMember, 목록 범위만 다름)를 합침
//   · user(＋ 계정 추가): 시스템 계정에서. 사용자 유형으로 거름 — AS-IS 의 사용자 추가(BaseUserSearchPopup → bindUser). HR 에 없는 임시 · 관리자 계정을 넣을 때 씀
var AAR_ACCT_TYPES = ['일반사용자', '시스템운영자', '시스템관리자', '임시사용자'];
var aarAddKind = 'member', aarAddQV = '', aarAddPick = {}, aarAddLeader = false, aarAddType = '';
// 시스템 계정 = 사용자 탭의 한 목록(admin-asis-user.js:ausAll — HR 구성원 + 사용자 계정 + 직접 등록 계정). 없으면 ADM.user
function aarAccts() {
  if (typeof ausAll === 'function') return ausAll().map(function (r) { return { emp: r.emp, name: r.name, dept: r.dept, type: r.type }; });
  return ((typeof ADM !== 'undefined' && ADM.user) || []).map(function (u) { return { emp: u.emp, name: u.name, dept: u.dept, type: aarUserType(u.role) }; });
}
// 넣는 사람의 사용자 유형 = 그 사람 계정의 유형(AS-IS 도 계정의 userType 을 씀). 계정이 없으면 일반사용자
function aarAcctType(emp) { var a = aarAccts().find(function (x) { return x.emp === emp; }); return a ? a.type : '일반사용자'; }
function aarAddSrc() {
  var q = aarAddQV, src;
  if (aarAddKind === 'user') {
    src = aarAccts().filter(function (a) { return !aarAddType || a.type === aarAddType; }).map(function (a) { return { emp: a.emp, name: a.name, dept: a.dept, sub: a.type }; });
  } else {
    src = ((typeof AAS !== 'undefined' && AAS.member) || []).filter(function (m) { return !aarAddLeader || m.duty !== '팀원'; })
      .map(function (m) { return { emp: m.emp, name: m.name, dept: m.dept, sub: m.pos + ' · ' + m.duty }; });
  }
  return src.filter(function (m) { return !q || m.name.indexOf(q) >= 0 || m.emp.indexOf(q) >= 0 || (m.dept || '').indexOf(q) >= 0; });
}
function aarAddUsers(kind) {
  var role = aarRole(aarRoleSel);
  if (!role) { admToast('선택된 사용자 역할이 없습니다.'); return; }
  if (!role.used) { admToast('사용 중인 역할에만 사용자 등록이 가능합니다.'); return; }
  aarAddKind = kind; aarAddQV = ''; aarAddPick = {}; aarAddLeader = false; aarAddType = '';
  var filter = kind === 'user'
    ? '<select class="adm-filter" onchange="aarAddSetType(this.value)"><option value="">사용자 유형 전체</option>' + AAR_ACCT_TYPES.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select>'
    : '<label class="aar-hchk aar-leader-chk"><input type="checkbox" onclick="aarAddSetLeader(this.checked)"> 직책자만 보기</label>';
  var guide = kind === 'user' ? '시스템 계정 목록입니다. HR 에 없는 임시사용자 · 관리자 계정도 여기서 넣습니다.' : 'HR 구성원 목록입니다. [직책자만 보기]를 켜면 팀원이 아닌 직책(팀장 · PM 등)만 보입니다.';
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>' + (kind === 'user' ? '계정 추가' : '구성원 추가') + ' — ' + aarE(role.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aar-add-top">' + filter + '<input class="adm-search" id="aar-add-q" placeholder="이름 · 사번 · 조직 검색" oninput="aarAddFilter(this.value)"></div>'
    + '<div class="aar-add-guide">' + guide + '</div>'
    + '<div class="aas-pick" id="aar-add-list"></div>'
    + '<div class="adm-modal-foot"><span class="adm-muted" id="aar-add-n" style="margin-right:auto"></span><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aarAddUsersSave()">추가</button></div></div>');
  aarAddDraw();
  setTimeout(function () { var el = document.getElementById('aar-add-q'); if (el) el.focus(); }, 30);
}
function aarAddSetLeader(on) { aarAddLeader = on; aarAddDraw(); }
function aarAddSetType(t) { aarAddType = t; aarAddDraw(); }
function aarAddFilter(q) { aarAddQV = q.trim(); aarAddDraw(); }
function aarAddToggle(emp, on) { if (on) aarAddPick[emp] = 1; else delete aarAddPick[emp]; aarAddCount(); }
function aarAddCount() { var el = document.getElementById('aar-add-n'); if (el) el.textContent = Object.keys(aarAddPick).length + '명 선택'; }
function aarAddDraw() {
  var role = aarRole(aarRoleSel); if (!role) return;
  var have = (AAR.roleUsers[role.id] || []).map(function (u) { return u.emp; });
  var src = aarAddSrc();
  document.getElementById('aar-add-list').innerHTML = src.length ? src.map(function (m) {
    var dup = have.indexOf(m.emp) >= 0;
    return '<label class="aas-pick-i' + (dup ? ' aar-dup' : '') + '"><input type="checkbox" value="' + m.emp + '"' + (dup ? ' disabled' : (aarAddPick[m.emp] ? ' checked' : '')) + ' onclick="aarAddToggle(\'' + m.emp + '\',this.checked)"> <b>' + aarE(m.name) + '</b> <span class="adm-code">' + m.emp + '</span> <span class="adm-muted">' + aarE(m.dept) + ' · ' + aarE(m.sub) + (dup ? ' · 이미 있음' : '') + '</span></label>';
  }).join('') : '<div class="aas-empty">조회된 데이터가 없습니다.</div>';
  aarAddCount();
}
function aarAddUsersSave() {
  var role = aarRole(aarRoleSel);
  var pick = Object.keys(aarAddPick);
  if (!pick.length) { admToast('추가할 사용자를 선택해 주세요.'); return; }
  var list = AAR.roleUsers[role.id] = AAR.roleUsers[role.id] || [];
  var n = 0;
  pick.forEach(function (emp) {
    if (list.some(function (u) { return u.emp === emp; })) return;
    var a = aarAccts().find(function (x) { return x.emp === emp; });
    var m = ((typeof AAS !== 'undefined' && AAS.member) || []).find(function (x) { return x.emp === emp; });
    var base = (aarAddKind === 'user' ? a || m : m || a) || { emp: emp, name: emp, dept: '' };
    list.push({ emp: emp, name: base.name, type: aarAcctType(emp), dept: base.dept, orgs: '' }); n++;
  });
  admCloseModal(); asiteRender(); admToast(n + '명을 넣었습니다. 담당 조직은 담당 조직 칸에서 지정하고 [사용자 목록 저장]으로 확정하세요.');
}
// 담당 조직 지정 — AS-IS 처럼 사용자 줄의 담당 조직 칸을 눌러 조직을 여러 개 고름(직책자가 아니어도 지정 가능)
function aarOrgPick(emp) {
  var u = (AAR.roleUsers[aarRoleSel] || []).find(function (x) { return x.emp === emp; }); if (!u) return;
  var cur = (u.orgs || '').split(', ').filter(Boolean);
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).filter(function (o) { return o.lv > 0; });
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>담당 조직 지정 — ' + aarE(u.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-pick">' + orgs.map(function (o) {
      return '<label class="aas-pick-i" style="padding-left:' + ((o.lv - 1) * 20) + 'px"><input type="checkbox" class="aar-org-cand" value="' + aarE(o.name) + '"' + (cur.indexOf(o.name) >= 0 ? ' checked' : '') + '> ' + (o.lv === 1 ? '<b>' + aarE(o.name) + '</b>' : aarE(o.name)) + '</label>';
    }).join('') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aarOrgSave(\'' + emp + '\')">적용</button></div></div>');
}
function aarOrgSave(emp) {
  var u = (AAR.roleUsers[aarRoleSel] || []).find(function (x) { return x.emp === emp; }); if (!u) return;
  u.orgs = Array.prototype.slice.call(document.querySelectorAll('.aar-org-cand:checked')).map(function (el) { return el.value; }).join(', ');
  admCloseModal(); asiteRender(); admToast('담당 조직을 바꿨습니다. [사용자 목록 저장]으로 확정하세요.');
}
function aarDelUsers() {
  var del = Object.keys(aarUserChk).filter(function (k) { return aarUserChk[k]; });
  if (!del.length) { admToast('삭제할 사용자를 선택해 주세요.'); return; }
  aasConfirmAar('사용자 삭제', '삭제 하시겠습니까?<br><span class="adm-muted">' + del.length + '명을 이 역할에서 뺍니다.</span>', '삭제', 'aarDelUsersDo()');
}
function aarDelUsersDo() {
  AAR.roleUsers[aarRoleSel] = (AAR.roleUsers[aarRoleSel] || []).filter(function (u) { return !aarUserChk[u.emp]; });
  aarUserChk = {}; admCloseModal(); asiteRender(); admToast('삭제했습니다.');
}
function aarUsersSave() { aarPersist(); admToast('저장했습니다.'); }
// 사용자별 역할 조회 — AS-IS 는 팝업, 목업은 역할 목록 위 칸에서 바로. 그 사람이 든 역할을 트리에 표시
var aarFindQ = '';
function aarFindMatch(u) { return u.name.indexOf(aarFindQ) >= 0 || u.emp.indexOf(aarFindQ) >= 0; }
function aarFindHits() {
  if (!aarFindQ) return null;
  aarSeedUsers();
  var hits = {};
  Object.keys(AAR.roleUsers).forEach(function (rid) {
    if (!aarRole(Number(rid))) return;
    AAR.roleUsers[rid].forEach(function (u) { if (aarFindMatch(u)) (hits[rid] = hits[rid] || []).push(u.name); });
  });
  return hits;
}
function aarFindUser(q) {
  aarFindQ = (q || '').trim();
  var hits = aarFindHits();
  if (hits && Object.keys(hits).length && !hits[aarRoleSel]) { aarRoleSel = Number(Object.keys(hits)[0]); aarUserChk = {}; }
  asiteRender();
}

// ── 화면 등록: 'perm' 은 AS-IS 화면으로 덮고, 'role' 을 새로 넣음(메뉴 묶음이 권한 관리 탭으로 씀) ──
(function aarRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  if (!ADMIN_SECTIONS.some(function (x) { return x.key === 'role'; }))
    ADMIN_SECTIONS.push({ key: 'role', icon: '🧩', title: '사용자 역할', group: 'access', desc: '역할 트리(역할명 · 식별값 · 사용 여부)와 역할마다 들어갈 사용자를 관리합니다.', src: '관리자 직접 관리 (AS-IS 사용자 역할 관리)' });
  var p = ADMIN_SECTIONS.find(function (x) { return x.key === 'perm'; });
  if (p) { p.desc = '역할을 고르고 메뉴 · 화면 · 프로그램마다 허용여부를 정합니다.'; p.src = '관리자 직접 설정 (AS-IS 권한 관리 — 역할 × 대상 허용여부)'; }
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'perm' ? aarPermHtml() : key === 'role' ? aarRoleHtml() : before(key); };
})();

(function aarStyle() {
  if (document.getElementById('aar-style')) return;
  var st = document.createElement('style'); st.id = 'aar-style';
  st.textContent = ''
    + '.aar-split{align-items:flex-start}.aar-left{flex:0 0 36%;min-width:300px}'
    + '.aar-h{font-size:14px;margin:4px 0 10px}.aar-h0{font-size:14px}'
    + '.aar-tools{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 12px;margin:0 0 12px}'
    + '.aar-xl .adm-search{width:260px;max-width:260px;flex:none}.aar-xl-row{display:flex;gap:6px;align-items:center}'
    + '.aar-hchk{display:inline-flex;gap:5px;align-items:center;cursor:pointer}'
    + '.aar-empty{border:1px dashed var(--sk-border,#e5e7eb);border-radius:12px;padding:40px 20px;text-align:center;color:#64748b;line-height:1.8}'
    + '.aar-dup{opacity:.5;cursor:not-allowed}'
    + '.aar-split .aas-main .aas-table td:not(:last-child){white-space:nowrap}'
    + '.aar-find{margin:0 0 10px}.aar-find .adm-search{flex:1;min-width:0;max-width:none}.aar-find-res{margin-top:8px;font-size:13px;color:#334155;background:#fffbea;border:1px solid #fde68a;border-radius:8px;padding:8px 12px;line-height:1.6}'
    + '.aas-table tr.aar-hitrow td{background:#fffbea!important}.aas-table tr.aas-on.aar-hitrow td{background:#fdf3c4!important}.aar-hit{color:#b45309;font-size:12px;font-weight:600;white-space:nowrap}'
    + '.aar-org-btn{border:1px solid transparent;background:none;padding:3px 6px;border-radius:6px;cursor:pointer;font:inherit;color:inherit;text-align:left}.aar-org-btn:hover{border-color:#cbd5e1;background:#f8fafc}.aar-org-btn.empty{color:#2563eb}'
    + '.aar-add-top{display:flex;gap:10px;align-items:center;padding:12px 18px 4px;flex-wrap:wrap}.aar-add-top .adm-search{flex:1;min-width:180px;max-width:none}'
    + '.aar-add-guide{padding:0 18px 4px;font-size:12.5px;color:#64748b}.aar-leader-chk{white-space:nowrap;font-size:13px}';
  document.head.appendChild(st);
})();
