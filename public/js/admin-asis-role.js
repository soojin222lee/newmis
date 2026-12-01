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
//   · [2026.12.01] 권한 관리 화면 UI/UX 개편(A~G + 메뉴 상위 · 하위 연동) — 아래 ① 권한 관리 머리 주석 참고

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
// [2026.12.01] UI/UX 개편
//   A. 설정 대상(메뉴 · 화면 · 프로그램) 드롭다운 → 탭. 탭마다 '허용 수 / 전체' · 바뀐 게 있으면 ● 표시 · 대상이 뜻하는 것 한 줄 안내
//   B. 체크는 바로 저장되지 않고 '고치는 중'으로 모음 → 바뀐 줄 표시 + 아래 '바뀐 것 N건 [되돌리기] [저장]' 줄.
//      저장 안 하고 다른 역할을 누르면 물어봄(버리고 이동 / 저장하고 이동). [저장]은 그 역할의 메뉴 · 화면 · 프로그램을 한 번에 저장
//   C. 메뉴 상위 · 하위 연동 — 상위를 켜면 하위 전부 켜짐 / 상위를 끄면 하위 전부 꺼짐 / 하위를 켜면 상위도 켜짐 /
//      하위를 전부 끄면 상위도 꺼짐(빈 메뉴 방지). 하위 일부만 켜진 상위는 '일부'(▣) + 'N개 중 M개'.
//      AS-IS 는 연동 없음(GridBase.ts TreeCheckSync: 0) — 하위만 켜고 상위를 끄면 메뉴에 들어갈 길이 없어 의미 없는 설정이 됨(제 해석, 현업 · 개발 확인 필요)
//   D. 조회 박스(서비스 구분 · 이름 검색, [조회]로 적용 — 조회 조건 통일 규칙). 프로그램은 한글 기능 이름을 앞에(AS-IS 는 '영문 (한글)')
//   E. 미사용 역할은 보기만 — AS-IS 와 같이 '사용 중인 역할만 권한 설정이 가능합니다.'
//   F. 엑셀: [추가]로 담기 → [다운로드] 3단계 → [⬇ 엑셀 다운로드] 하나 + 팝업에서 역할 · 대상 골라 받기
//   G. 대상 기준 보기 — 줄에 마우스를 올리면 [역할 보기] → 그 대상을 쓸 수 있는 역할 팝업(aarWhoOpen)
var aarPermRole = null, aarPermAttr = 'menus';
var aarPermQ = { svc: '', q: '' }, aarPermQD = { svc: '', q: '' };   // 적용된 조회 조건 / 입력 중
var aarPermDraft = null;                                              // 고른 역할의 고치는 중인 권한 { menus, pages, programs }
var AAR_ATTRS = [['menus', '메뉴'], ['pages', '화면'], ['programs', '프로그램']];
var AAR_ATTR_DESC = {
  menus: '메뉴 — 왼쪽 메뉴에 보이는지 정합니다. 상위 메뉴를 끄면 하위도 같이 꺼집니다.',
  pages: '화면 — 메뉴를 거치지 않고 화면 주소로 바로 들어갈 수 있는지 정합니다.',
  programs: '프로그램 — 저장 · 다운로드 · 기안 같은 기능을 쓸 수 있는지 정합니다.',
};
var AAR_QLABEL = { menus: '메뉴명', pages: '화면명 · 경로', programs: '기능 · 프로그램 ID' };
var AAR_PROG_KR = { P101: '원가 현황 조회', P102: '원가 조정 저장', P103: '실행예산 결재 기안', P104: '원가 엑셀 다운로드',
  P201: '프로젝트 개설 요청', P202: '프로젝트 강제 종료', P301: 'AI 레포트 질의', P901: '관리자 사용자 저장' };

function aarClone(o) { return JSON.parse(JSON.stringify(o)); }
function aarPermSaved(rid) { var p = AAR.perm[rid] || {}; return { menus: p.menus || {}, pages: p.pages || {}, programs: p.programs || {} }; }
function aarPermLoadDraft() { aarPermDraft = aarPermRole != null ? aarClone(aarPermSaved(aarPermRole)) : null; }
function aarPermEditable() { var r = aarRole(aarPermRole); return !!(r && r.used && aarPermDraft); }
function aarPermChanged(attr) {
  if (!aarPermDraft) return {};
  var s = aarPermSaved(aarPermRole)[attr], d = aarPermDraft[attr], out = {};
  Object.keys(s).concat(Object.keys(d)).forEach(function (k) { if (!!s[k] !== !!d[k]) out[k] = 1; });
  return out;
}
function aarPermDirtyN() { return AAR_ATTRS.reduce(function (n, a) { return n + Object.keys(aarPermChanged(a[0])).length; }, 0); }

// ── 메뉴 트리 · 상위 하위 연동(C) ──
function aarMenuKids(id) { return AAR.menus.filter(function (m) { return m.up === id; }); }
function aarMenuDesc(id) { var out = []; aarMenuKids(id).forEach(function (m) { out.push(m.id); out = out.concat(aarMenuDesc(m.id)); }); return out; }
function aarMenuUp(id) { var m = AAR.menus.find(function (x) { return x.id === id; }); return m && m.up ? m.up : ''; }
function aarMenuSet(id, on) {
  var d = aarPermDraft.menus;
  var set = function (k, v) { if (v) d[k] = 1; else delete d[k]; };
  set(id, on);
  aarMenuDesc(id).forEach(function (k) { set(k, on); });
  for (var up = aarMenuUp(id); up; up = aarMenuUp(up)) {
    if (on) set(up, true);
    else if (!aarMenuKids(up).some(function (m) { return d[m.id]; })) set(up, false);   // 하위가 다 꺼지면 상위도 끔
  }
}
function aarMenuState(id) {          // 'on' | 'part' | 'off'
  var d = aarPermDraft.menus;
  if (!d[id]) return 'off';
  var desc = aarMenuDesc(id);
  if (!desc.length) return 'on';
  return desc.every(function (k) { return d[k]; }) ? 'on' : 'part';
}
function aarPermState(id) { return aarPermAttr === 'menus' ? aarMenuState(id) : (aarPermDraft[aarPermAttr][id] ? 'on' : 'off'); }

// ── 대상 목록 ──
function aarPermList(attr) {
  if (attr === 'menus') {
    var list = [];
    (function w(up, lv) { aarMenuKids(up).forEach(function (m) { list.push({ id: m.id, svc: m.svc, name: m.name, lv: lv }); w(m.id, lv + 1); }); })('', 0);
    return list;
  }
  if (attr === 'pages') return ((typeof AAS !== 'undefined' && AAS.page) || []).map(function (p) { return { id: p.name, svc: p.svc, name: p.name, cols: [p.route, p.path] }; });
  return AAR.programs.map(function (p) { return { id: p.id, svc: p.svc, name: AAR_PROG_KR[p.id] || p.title, cols: [p.name, p.title] }; });
}
function aarPermTargets() {
  var all = aarPermList(aarPermAttr), q = aarPermQ.q.trim().toLowerCase(), svc = aarPermQ.svc;
  var hit = function (x) {
    return (!svc || x.svc === svc) && (!q || [x.name].concat(x.cols || []).some(function (c) { return String(c).toLowerCase().indexOf(q) >= 0; }));
  };
  if (aarPermAttr !== 'menus') return all.filter(hit);
  var keep = {};   // 메뉴는 맞는 메뉴 + 그 상위까지(어디 밑인지 보이게)
  all.forEach(function (x) { if (hit(x)) { keep[x.id] = 1; for (var up = aarMenuUp(x.id); up; up = aarMenuUp(up)) keep[up] = 1; } });
  return all.filter(function (x) { return keep[x.id]; });
}

// ── 동작 ──
function aarPermPick(id) {
  if (id === aarPermRole) return;
  var n = aarPermDraft ? aarPermDirtyN() : 0;
  if (n) {
    admModal('<div class="adm-modal" style="width:460px"><div class="adm-modal-head"><b>저장하지 않은 변경</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
      + '<div class="aas-confirm">「' + aarE(aarRole(aarPermRole).name) + '」 권한에 저장하지 않은 변경이 <b>' + n + '건</b> 있습니다.<br><span class="adm-muted">저장하지 않고 넘어가면 사라집니다.</span></div>'
      + '<div class="adm-modal-foot"><button class="adm-btn" style="margin-right:auto" onclick="admCloseModal()">취소</button>'
      + '<button class="adm-btn" onclick="aarPermGo(' + id + ',false)">버리고 이동</button><button class="adm-btn pri" onclick="aarPermGo(' + id + ',true)">저장하고 이동</button></div></div>');
    return;
  }
  aarPermRole = id; aarPermLoadDraft(); asiteRender();
}
function aarPermGo(id, save) {
  if (save && aarPermEditable()) { aarPermSaveDo(); admToast('「' + aarRole(aarPermRole).name + '」 권한을 저장했습니다.'); }
  aarPermRole = id; aarPermLoadDraft(); admCloseModal(); asiteRender();
}
function aarPermSetAttr(v) { aarPermAttr = v; asiteRender(); }
function aarPermSetQ(k, v) { aarPermQD[k] = v; }
function aarPermSearch() { aarPermQ = aarClone(aarPermQD); asiteRender(); }
function aarPermReset() { aarPermQ = { svc: '', q: '' }; aarPermQD = { svc: '', q: '' }; asiteRender(); }
function aarPermFlip(id) {
  if (!aarPermEditable()) return;
  if (aarPermAttr === 'menus') aarMenuSet(id, aarMenuState(id) !== 'on');
  else { var d = aarPermDraft[aarPermAttr]; if (d[id]) delete d[id]; else d[id] = 1; }
  asiteRender();
}
function aarPermAllSet() {            // 머리줄 체크 — 지금 보이는 대상 전체
  if (!aarPermEditable()) return;
  var t = aarPermTargets(), on = !t.every(function (x) { return aarPermState(x.id) === 'on'; });
  t.forEach(function (x) {
    if (aarPermAttr === 'menus') aarMenuSet(x.id, on);
    else if (on) aarPermDraft[aarPermAttr][x.id] = 1; else delete aarPermDraft[aarPermAttr][x.id];
  });
  asiteRender();
}
function aarPermSaveDo() { AAR.perm[aarPermRole] = aarClone(aarPermDraft); aarPersist(); }
function aarPermSave() {
  var role = aarRole(aarPermRole);
  if (!role) { admToast('선택된 사용자 역할이 없습니다.'); return; }
  if (!role.used) { admToast('사용 중인 역할만 권한 설정이 가능합니다.'); return; }
  var n = aarPermDirtyN();
  if (!n) { admToast('바뀐 것이 없습니다.'); return; }
  aarPermSaveDo(); asiteRender(); admToast('「' + role.name + '」 권한 ' + n + '건을 저장했습니다.');
}
function aarPermRevert() { aarPermLoadDraft(); asiteRender(); admToast('저장 전 상태로 되돌렸습니다.'); }

// ── 대상 기준 보기(G) — 줄에 마우스를 올리면 [역할 보기] → 이 대상을 쓸 수 있는 역할 팝업(저장된 권한 기준, 보기 전용) ──
//   "원가 조정 메뉴를 누가 볼 수 있지?"를 역할마다 눌러 보지 않고 한 번에. 역할 줄을 누르면 그 역할로 이동(저장 안 한 변경이 있으면 확인)
function aarWhoOpen(id) {
  var x = aarPermList(aarPermAttr).find(function (t) { return String(t.id) === String(id); }); if (!x) return;
  var attrName = AAR_ATTRS.find(function (a) { return a[0] === aarPermAttr; })[1];
  var tree = aarTree(), n = 0;
  var rows = tree.map(function (t) {
    var on = !!(((AAR.perm[t.r.id] || {})[aarPermAttr] || {})[x.id]);
    if (on && t.r.used) n++;
    return '<tr class="aar-who-row' + (t.r.used ? '' : ' aas-ended') + (on ? '' : ' aar-off') + '" onclick="admCloseModal();aarPermPick(' + t.r.id + ')" title="이 역할 권한으로 이동">'
      + '<td><span style="padding-left:' + (t.lv * 18) + 'px">' + aarE(t.r.name) + '</span>' + (t.r.used ? '' : ' <span class="adm-pill gray">미사용</span>') + '</td>'
      + '<td class="adm-code">' + aarE(t.r.identity) + '</td>'
      + '<td style="text-align:center">' + (on ? '<span class="adm-pill green">허용</span>' : '<span class="adm-muted">-</span>') + '</td></tr>';
  }).join('');
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>「' + aarE(x.name) + '」 ' + attrName + ' — 쓸 수 있는 역할 ' + n + '개</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aar-who-pop"><table class="adm-table aas-table"><thead><tr><th>역할</th><th>식별값</th><th style="text-align:center;width:80px">허용</th></tr></thead><tbody>' + rows + '</tbody></table>'
    + '<div class="adm-muted aar-xl-note">저장된 권한 기준입니다. 역할 줄을 누르면 그 역할의 권한으로 이동해 바꿀 수 있습니다.</div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

// ── 엑셀 다운로드(F) — 팝업에서 역할 · 대상 골라 바로 받기 ──
function aarExcelOpen() {
  var roles = aarTree().filter(function (x) { return x.r.used; }).map(function (x) {
    return '<label class="aas-pick-i" style="padding-left:' + (10 + x.lv * 18) + 'px"><input type="checkbox" class="aar-xl-role" value="' + x.r.id + '"' + (x.r.id === aarPermRole ? ' checked' : '') + '> ' + aarE(x.r.name) + '</label>';
  }).join('');
  var attrs = AAR_ATTRS.map(function (a) { return '<label class="aar-hchk"><input type="checkbox" class="aar-xl-attr" value="' + a[0] + '" checked> ' + a[1] + '</label>'; }).join('');
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>권한 엑셀 다운로드</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aar-xl-pop"><div class="aar-xl-lbl">역할 <span class="adm-muted">(사용 중인 역할)</span></div><div class="aas-pick aar-xl-roles">' + roles + '</div>'
    + '<div class="aar-xl-lbl">대상</div><div class="aar-xl-attrs">' + attrs + '</div>'
    + '<div class="adm-muted aar-xl-note">대상마다 시트 하나(메뉴권한 · 화면권한 · 프로그램권한)로 받습니다. 저장된 권한 기준이라 저장하지 않은 변경은 빠집니다.</div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aarExcelDown()">다운로드</button></div></div>');
}
function aarExcelDown() {
  var pick = function (cls) { return Array.prototype.slice.call(document.querySelectorAll('.' + cls + ':checked')).map(function (el) { return el.value; }); };
  var roles = pick('aar-xl-role'), attrs = pick('aar-xl-attr');
  if (!roles.length) { admToast('다운로드할 역할을 골라 주세요.'); return; }
  if (!attrs.length) { admToast('다운로드할 대상을 골라 주세요.'); return; }
  admCloseModal();
  admToast('목업: MIS권한관리목록.xlsx — 역할 ' + roles.length + '개 · ' + attrs.map(function (a) { return AAR_ATTRS.find(function (x) { return x[0] === a; })[1]; }).join(' · ') + ' (다운로드는 동작하지 않습니다)');
}

// ── 그리기 ──
function aarCb(state, call, ro) {
  return '<button type="button" class="aar-cb ' + state + '" role="checkbox" aria-checked="' + (state === 'on' ? 'true' : state === 'part' ? 'mixed' : 'false') + '"'
    + (ro ? ' disabled' : '') + ' onclick="' + call + '"></button>';
}
function aarPermHtml() {
  aarSeedUsers();
  var role = aarRole(aarPermRole);
  if (role && !aarPermDraft) aarPermLoadDraft();
  var left = '<div class="aar-left"><div class="aar-h"><b>역할 목록</b> <span class="adm-muted">권한을 정할 역할을 고르세요</span></div>' + aarTreeTable(aarPermRole, 'aarPermPick', false) + '</div>';
  if (!role) {
    return '<div class="aas-split aar-split">' + left + '<div class="aas-main aar-empty">왼쪽 역할 목록에서 역할을 고르세요.<br><span class="adm-muted">선택된 사용자 역할이 없습니다.</span></div></div>' + aarPermNote();
  }
  var ro = !role.used;
  var head = '<div class="aar-phead"><b>「' + aarE(role.name) + '」 의 권한</b> <span class="adm-code">' + aarE(role.identity) + '</span>'
    + (ro ? ' <span class="adm-pill gray">미사용</span>' : '') + '<span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="aarExcelOpen()">⬇ 엑셀 다운로드</button></div>';
  var tabs = '<div class="aar-ptabs">' + AAR_ATTRS.map(function (a) {
    var all = aarPermList(a[0]), on = all.filter(function (x) { return aarPermDraft[a[0]][x.id]; }).length, ch = Object.keys(aarPermChanged(a[0])).length;
    return '<button class="aar-ptab' + (a[0] === aarPermAttr ? ' on' : '') + '" onclick="aarPermSetAttr(\'' + a[0] + '\')">' + a[1]
      + ' <span class="aar-ptab-n">' + on + '/' + all.length + '</span>' + (ch ? ' <span class="aar-ptab-dot" title="저장하지 않은 변경 ' + ch + '건">●</span>' : '') + '</button>';
  }).join('') + '</div>';
  var desc = '<div class="aar-pdesc">' + AAR_ATTR_DESC[aarPermAttr] + '</div>';
  var box = '<div class="aas-searchbox"><div class="aas-sf"><label>서비스 구분</label><select class="adm-filter" onchange="aarPermSetQ(\'svc\',this.value)"><option value="">전체</option>'
    + AAR_SVC.map(function (s) { return '<option' + (s === aarPermQD.svc ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sf"><label>' + AAR_QLABEL[aarPermAttr] + '</label><input class="adm-search" value="' + aarE(aarPermQD.q) + '" oninput="aarPermSetQ(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')aarPermSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aarPermReset()">초기화</button><button class="adm-btn pri" onclick="aarPermSearch()">조회</button></div></div>';
  var t = aarPermTargets(), chg = aarPermChanged(aarPermAttr);
  var hs = { menus: ['메뉴명'], pages: ['화면명', '라우팅경로', '서비스경로'], programs: ['기능', '프로그램 ID', '영문 타이틀'] }[aarPermAttr];
  var allSt = !t.length ? 'off' : t.every(function (x) { return aarPermState(x.id) === 'on'; }) ? 'on' : t.some(function (x) { return aarPermState(x.id) !== 'off'; }) ? 'part' : 'off';
  var body = t.length ? t.map(function (x) {
    var st = aarPermState(x.id), id = aarE(String(x.id).replace(/'/g, "\\'"));
    var cnt = '';
    if (aarPermAttr === 'menus') {
      var desc2 = aarMenuDesc(x.id);
      if (desc2.length && st === 'part') cnt = ' <span class="aar-pcnt">' + desc2.length + '개 중 ' + desc2.filter(function (k) { return aarPermDraft.menus[k]; }).length + '개</span>';
    }
    var name = (x.lv ? '<span style="padding-left:' + (x.lv * 22) + 'px" class="adm-muted">└ </span>' : '') + (aarPermAttr === 'menus' && !x.lv ? '<b>' + aarE(x.name) + '</b>' : aarE(x.name)) + cnt
      + (chg[x.id] ? ' <span class="aar-chg-tag">● 바뀜</span>' : '')
      + ' <button class="aar-who" onclick="aarWhoOpen(\'' + id + '\')" title="이 대상을 쓸 수 있는 역할 보기">역할 보기</button>';
    return '<tr class="' + (chg[x.id] ? 'aar-chg' : '') + (st === 'off' ? ' aar-off' : '') + '"><td class="aar-cbcol">' + aarCb(st, 'aarPermFlip(\'' + id + '\')', ro) + '</td>'
      + '<td><span class="adm-tag">' + aarE(x.svc) + '</span></td><td>' + name + '</td>'
      + (x.cols || []).map(function (c) { return '<td class="adm-code">' + aarE(c) + '</td>'; }).join('') + '</tr>';
  }).join('') : '<tr><td colspan="9" class="aas-empty">조건에 맞는 대상이 없습니다.</td></tr>';
  var table = '<table class="adm-table aas-table aar-ptable"><thead><tr><th class="aar-cbcol" title="보이는 대상 모두 허용 / 모두 해제">' + aarCb(allSt, 'aarPermAllSet()', ro || !t.length) + '</th><th>서비스 구분</th>'
    + hs.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table>';
  var n = aarPermDirtyN();
  var bar = ro
    ? '<div class="aar-ro">미사용 역할이라 보기만 됩니다. 사용 중인 역할만 권한 설정이 가능합니다. — [사용자 역할] 탭에서 사용으로 바꾸면 설정할 수 있습니다.</div>'
    : '<div class="aar-pbar' + (n ? ' dirty' : '') + '"><span>' + (n ? '저장하지 않은 변경 <b>' + n + '건</b> <span class="adm-muted">(메뉴 · 화면 · 프로그램 합계)</span>' : '<span class="adm-muted">바뀐 것 없음</span>') + '</span><span class="aas-sp"></span>'
      + '<button class="adm-btn"' + (n ? '' : ' disabled') + ' onclick="aarPermRevert()">되돌리기</button><button class="adm-btn pri"' + (n ? '' : ' disabled') + ' onclick="aarPermSave()">저장</button></div>';
  return '<div class="aas-split aar-split">' + left + '<div class="aas-main">' + head + tabs + desc + box + table + bar + '</div></div>' + aarPermNote();
}
function aarPermNote() {
  return '<div class="adm-note">※ 체크는 바로 저장되지 않습니다. 바뀐 줄에 ● 표시가 붙고, 아래 [저장]을 눌러야 반영됩니다. 저장하지 않고 다른 역할을 고르면 저장할지 물어봅니다.<br>'
    + '※ 메뉴는 상위 · 하위가 함께 움직입니다(상위를 끄면 하위도 꺼지고, 하위를 켜면 상위도 켜짐). 하위 일부만 켜진 상위는 ▣ 로 표시합니다. 줄에 마우스를 올리면 나오는 [역할 보기]로 그 대상을 쓸 수 있는 역할을 한 번에 봅니다. 화면 목록은 [메뉴 · 화면 관리 > 화면]과 같습니다.<br>'
    + '※ AS-IS 는 [저장]을 IP접근제어에 등록된 IP에서만 보여 줍니다. AS-IS 의 \'탭\' 설정 대상은 탭 관리를 옮기지 않아 뺐습니다. 역할 자체(추가 · 사용 여부)와 역할별 사용자는 [사용자 역할] 탭에서 관리합니다.</div>';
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
    + '.aar-phead{display:flex;align-items:center;gap:8px;margin:2px 0 10px;font-size:15px}'
    + '.aar-ptabs{display:flex;gap:4px;border-bottom:1px solid var(--sk-border,#e5e7eb);margin:0 0 8px}.aar-ptab{border:0;background:none;padding:9px 14px;font:inherit;font-size:14px;font-weight:700;color:#64748b;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}.aar-ptab.on{color:#1d4ed8;border-bottom-color:#2563eb}.aar-ptab-n{font-size:12.5px;font-weight:600;color:#94a3b8;margin-left:2px}.aar-ptab.on .aar-ptab-n{color:#3b82f6}.aar-ptab-dot{color:#d97706;font-size:11px}'
    + '.aar-pdesc{font-size:13px;color:#475569;margin:0 0 10px}'
    + '.aar-cbcol{width:44px;text-align:center}.aar-ptable th:nth-child(2){width:150px}.aar-cb{width:18px;height:18px;border:1.5px solid #94a3b8;border-radius:4px;background:#fff;cursor:pointer;position:relative;padding:0;vertical-align:middle}.aar-cb.on,.aar-cb.part{background:#2563eb;border-color:#2563eb}'
    + '.aar-cb.on::after{content:"";position:absolute;left:5px;top:1px;width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}.aar-cb.part::after{content:"";position:absolute;left:3px;top:7px;width:9px;height:2px;background:#fff}.aar-cb:disabled{opacity:.45;cursor:not-allowed}'
    + '.aar-ptable tr.aar-off td:not(.aar-cbcol){color:#94a3b8}.aar-ptable tr.aar-chg td,.aar-rtable tr.aar-chg td,.aar-utable tr.aar-chg td{background:#fffbeb!important}.aar-utable tr.aar-off td:not(.aar-cbcol):not(:first-child){color:#94a3b8}.aar-chg-tag{color:#b45309;font-size:12px;font-weight:700;white-space:nowrap}.aar-pcnt{font-size:12px;color:#64748b;font-weight:600;margin-left:4px}'
    + '.aar-pbar{position:sticky;bottom:0;display:flex;align-items:center;gap:8px;margin-top:12px;padding:10px 14px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;background:#fff;font-size:13.5px}.aar-pbar.dirty{background:#fffbeb;border-color:#fde68a}.aar-pbar .adm-btn:disabled{opacity:.45;cursor:not-allowed}'
    + '.aar-ro{margin-top:12px;padding:10px 14px;border-radius:10px;background:#f1f5f9;color:#475569;font-size:13px}'
    + '.aar-who{margin-left:8px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:1px 8px;font:inherit;font-size:12px;font-weight:600;color:#1d4ed8;cursor:pointer;opacity:0;transition:opacity .12s}.aar-ptable tr:hover .aar-who,.aar-rtable tr:hover .aar-who,.aar-who:focus{opacity:1}.aar-who:hover{background:#eff6ff;border-color:#93c5fd}'
    + '.aar-who-pop{padding:12px 20px 4px;max-height:60vh;overflow:auto}.aar-who-row{cursor:pointer}.aar-who-row:hover td{background:#f8fafc}.aar-who-row.aar-off td:first-child{color:#94a3b8}.aar-who-row:not(.aar-off) td:first-child{font-weight:700;color:#0f172a}'
    + '.aar-xl-pop{padding:12px 20px 4px}.aar-xl-lbl{font-size:12.5px;font-weight:800;color:#475569;margin:8px 0 6px}.aar-xl-roles{max-height:240px}.aar-xl-attrs{display:flex;gap:16px;font-size:13.5px}.aar-xl-note{font-size:12.5px;margin:12px 0 4px}'
    + '.aar-add-guide{padding:0 18px 4px;font-size:12.5px;color:#64748b}.aar-leader-chk{white-space:nowrap;font-size:13px}';
  document.head.appendChild(st);
})();
