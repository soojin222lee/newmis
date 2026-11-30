// ════════════════════════════════════════
//  관리자 > 사용자 · 조직 관리 > [사용자] 탭 — HR 구성원 + 시스템 계정 한 목록        작성: 남주
// ════════════════════════════════════════
//
// [2026.11.27] '구성원 조회' 탭을 없애고 사용자 탭에 HR 데이터를 합침.
// AS-IS 사용자 관리(base-front src/views/admin/userManagement/UserManagement.vue)를 바탕으로 함:
//   · 조회: 사용자유형 · 이름 · 이메일 · 사번  /  목록: 사용자 유형 · 사번 · 이름 · 조직 · 이메일 · [상세조회]
//   · [상세조회] = 구성원 상세 정보(HR) 팝업 + 비밀번호 초기화
//   · [사용자 등록] = 시스템운영자 · 시스템관리자 · 임시사용자 계정만(일반사용자는 HR 연동으로 생김). Login ID 중복검사 · 비밀번호
// 목업에서 더한 것: 왼쪽 조직 트리(구성원 조회에서 옮김) · 직위 · 직책 · 역할(사용자 역할) · 출처 · 상태 칸
// admin.js(수진)의 사용자 화면(admTable('user'))은 고치지 않고 'user' 키를 이 화면으로 덮는다. 계정 데이터(ADM.user)는 그대로 읽는다.

var AUS_TYPES = ['일반사용자', '시스템운영자', '시스템관리자', '임시사용자'];
var AUS_TYPES_NEW = ['시스템운영자', '시스템관리자', '임시사용자'];   // AS-IS UserTypesForCreate
var AUS_DEF = {
  // 관리자가 직접 만든 계정(HR 에 없음)
  accts: [
    { emp: 'T0012', name: '김외부',   dept: '(외부) 협력사 파견', email: 'ext.kim@partner.co.kr', type: '임시사용자',   loginId: 'T0012@skcc.com',  status: '활성', lastLogin: '2026-10-18 10:20' },
    { emp: 'T0015', name: '박지원',   dept: '(외부) 감사 지원',   email: 'audit.park@audit.kr',   type: '임시사용자',   loginId: 'T0015@skcc.com', status: '활성', lastLogin: '2026-10-11 15:02' },
    { emp: 'M0003', name: '운영계정', dept: '(전사)IT운영팀',     email: 'mis-ops@sk.com',        type: '시스템운영자', loginId: 'M0003@skcc.com',  status: '활성', lastLogin: '2026-10-19 07:55' },
  ],
  over: {},   // HR 사용자의 상태 등 바꾼 값 { 사번: { status } }
};
var AUS_KEY = 'budgetai.admin.asisuser.v1';
var AUS = {};
(function ausLoad() {
  var s = {};
  try { s = JSON.parse(localStorage.getItem(AUS_KEY) || '{}') || {}; } catch (e) { s = {}; }
  Object.keys(AUS_DEF).forEach(function (k) { AUS[k] = s[k] != null ? s[k] : JSON.parse(JSON.stringify(AUS_DEF[k])); });
})();
function ausPersist() { try { localStorage.setItem(AUS_KEY, JSON.stringify(AUS)); } catch (e) {} }
function ausE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function ausTypeOf(role) { return role === '시스템관리자' ? '시스템관리자' : role === '운영자' ? '시스템운영자' : '일반사용자'; }

// 한 목록 = HR 구성원(AAS.member) + 사용자 계정(ADM.user, 사번으로 맞춤) + 직접 등록 계정(AUS.accts)
function ausAll() {
  var mem = (typeof AAS !== 'undefined' && AAS.member) || [], acc = (typeof ADM !== 'undefined' && ADM.user) || [];
  var out = [], seen = {};
  mem.forEach(function (m) {
    var u = acc.find(function (x) { return x.emp === m.emp; }) || {};
    out.push({ emp: m.emp, name: m.name, dept: m.dept, pos: m.pos, duty: m.duty, email: u.email || '', phone: u.phone || '',
      type: u.role ? ausTypeOf(u.role) : '일반사용자', status: u.status || '활성', lastLogin: u.lastLogin || '', src: 'HR', loginId: u.email ? u.email.split('@')[0] : '' });
    seen[m.emp] = 1;
  });
  acc.forEach(function (u) {
    if (seen[u.emp]) return;
    out.push({ emp: u.emp, name: u.name, dept: u.dept, pos: '', duty: '', email: u.email || '', phone: u.phone || '',
      type: ausTypeOf(u.role), status: u.status || '활성', lastLogin: u.lastLogin || '', src: 'HR', loginId: u.email ? u.email.split('@')[0] : '' });
    seen[u.emp] = 1;
  });
  AUS.accts.forEach(function (a) { if (!seen[a.emp]) out.push(Object.assign({ pos: '', duty: '', phone: '', src: '직접 등록' }, a)); });
  out.forEach(function (r) { var o = AUS.over[r.emp]; if (o) Object.assign(r, o); r.loginId = r.emp + '@skcc.com'; });   // AS-IS: Login ID = 사번@skcc.com
  return out;
}
// 그 사람이 든 역할(사용자 역할 탭)
function ausRolesOf(emp) {
  if (typeof AAR === 'undefined') return [];
  if (typeof aarSeedUsers === 'function') aarSeedUsers();
  return Object.keys(AAR.roleUsers || {}).filter(function (rid) { return (AAR.roleUsers[rid] || []).some(function (u) { return u.emp === emp; }); })
    .map(function (rid) { var r = aarRole(Number(rid)); return r ? r.name : ''; }).filter(Boolean);
}
function ausInOrg(r, org) {
  if (!org || org === '전체') return true;
  if (r.dept === org) return true;
  var d = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).find(function (o) { return o.name === r.dept; });
  return !!(d && d.up === org);
}

// ── 조회 조건(입력값 → [조회]/Enter 때 적용, AS-IS 와 같음) ──
var ausDraft = {}, ausApplied = {}, ausOrg = '전체';
function ausSet(k, v) { ausDraft[k] = v; }
function ausSearch() { ausApplied = JSON.parse(JSON.stringify(ausDraft)); asiteRender(); }
function ausReset() { ausDraft = {}; ausApplied = {}; ausOrg = '전체'; asiteRender(); }
function ausOrgPick(name) { ausOrg = name; asiteRender(); }
// [UX 2026.11.30] 적용된 조건 칩 — 지금 걸려 있는 조직 · 조회 조건을 목록 위에 보여주고 ✕로 하나씩 푼다
var AUS_COND = { type: '사용자유형', name: '이름', email: '이메일', emp: '사번', src: '출처' };
function ausClearCond(k) {
  if (k === 'org') ausOrg = '전체'; else { delete ausApplied[k]; delete ausDraft[k]; }
  asiteRender();
}
function ausChips() {
  var c = [];
  if (ausOrg && ausOrg !== '전체') c.push(['org', '조직', ausOrg]);
  Object.keys(AUS_COND).forEach(function (k) { var v = (ausApplied[k] || '').trim(); if (v) c.push([k, AUS_COND[k], v]); });
  if (!c.length) return '';
  return '<div class="aus-chips"><span class="adm-muted">적용된 조건</span>'
    + c.map(function (x) { return '<span class="aus-chip">' + x[1] + ': <b>' + ausE(x[2]) + '</b><button onclick="ausClearCond(\'' + x[0] + '\')" title="이 조건 풀기">✕</button></span>'; }).join('')
    + '<button class="aus-chip-all" onclick="ausReset()">모두 풀기</button></div>';
}
function ausFiltered() {
  var q = ausApplied;
  return ausAll().filter(function (r) {
    if (!ausInOrg(r, ausOrg)) return false;
    if (q.type && r.type !== q.type) return false;
    if (q.src && r.src !== q.src) return false;
    if (q.name && r.name.indexOf(q.name.trim()) < 0) return false;
    if (q.email && (r.email || '').indexOf(q.email.trim()) < 0) return false;
    if (q.emp && r.emp.indexOf(q.emp.trim()) < 0) return false;
    return true;
  });
}

function ausHtml() {
  var all = ausAll(), d = ausDraft;
  var f = function (label, k) { return '<div class="aas-sf"><label>' + label + '</label><input class="adm-search" value="' + ausE(d[k] || '') + '" oninput="ausSet(\'' + k + '\',this.value)" onkeydown="if(event.key===\'Enter\')ausSearch()"></div>'; };
  var sel = function (label, k, opts) { return '<div class="aas-sf"><label>' + label + '</label><select class="adm-filter" onchange="ausSet(\'' + k + '\',this.value);ausSearch()"><option value="">전체</option>' + opts.map(function (o) { return '<option' + (d[k] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>'; };
  var search = '<div class="aas-searchbox">' + sel('사용자유형', 'type', AUS_TYPES) + f('이름', 'name') + f('이메일', 'email') + f('사번', 'emp') + sel('출처', 'src', ['HR', '직접 등록'])
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="ausReset()">초기화</button><button class="adm-btn pri" onclick="ausSearch()">조회</button></div></div>';
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).map(function (o) {
    var cnt = all.filter(function (r) { return ausInOrg(r, o.name); }).length;
    return '<button class="aas-tree-i lv' + o.lv + (ausOrg === o.name ? ' on' : '') + '" onclick="ausOrgPick(\'' + ausE(o.name) + '\')">' + ausE(o.name) + ' <span class="adm-muted">' + cnt + '</span></button>';
  }).join('');
  var list = ausFiltered();
  var body = list.length ? list.map(function (r, n) {
    var roles = ausRolesOf(r.emp);
    // [UX] 줄을 누르면 상세(상세조회 버튼 칸 없앰) · 비활성은 이름 옆 표시 · 사용자 유형 + 출처는 '구분' 한 칸
    // [수정 모드] 줄을 눌러도 상세가 열리지 않고, 구분 칸의 사용자 유형만 드롭다운(AS-IS setEditFlag — userType CanEdit)
    var ed = !!ausEditTypes, tv = ed && ausEditTypes[r.emp] ? ausEditTypes[r.emp] : r.type, changed = ed && tv !== r.type;
    var gb = ed
      ? '<td class="aus-gb' + (changed ? ' aus-chg' : '') + '"><select class="adm-filter aus-tsel" onclick="event.stopPropagation()" onchange="ausEditType(\'' + r.emp + '\',this.value)">' + AUS_TYPES.map(function (t) { return '<option' + (t === tv ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></td></tr>'
      : '<td class="aus-gb"><span class="adm-pill ' + (r.type === '일반사용자' ? 'gray' : r.type === '임시사용자' ? 'amber' : 'blue') + '">' + r.type + '</span> <span class="aus-srct">' + (r.src === 'HR' ? 'HR' : '직접 등록') + '</span></td></tr>';
    return '<tr class="' + (ed ? 'aus-erow' : 'aus-row') + (r.status === '비활성' ? ' aas-ended' : '') + '"' + (ed ? '' : ' onclick="ausDetail(\'' + r.emp + '\')" title="눌러서 상세 보기"') + '><td class="num adm-muted">' + (n + 1) + '</td>'
      + '<td class="adm-code">' + ausE(r.emp) + '</td><td><span class="aus-name">' + ausE(r.name) + '</span>' + (r.status === '비활성' ? ' <span class="aus-off">비활성</span>' : '') + '</td><td>' + ausE(r.dept) + '</td>'
      + '<td>' + ausE(r.pos || '-') + '</td><td>' + ausE(r.duty || '-') + '</td><td class="adm-muted">' + ausE(r.email || '-') + '</td>'
      + '<td>' + (roles.length ? roles.map(function (x) { return '<span class="adm-tag">' + ausE(x) + '</span>'; }).join(' ') : '<span class="adm-muted">-</span>') + '</td>'
      + gb;
  }).join('') : '<tr><td colspan="9" class="aas-empty">조회된 데이터가 없습니다.</td></tr>';
  return search
    + '<div class="aas-split"><div class="aas-side"><div class="aas-side-h">조직</div>' + orgs + '</div>'
    + '<div class="aas-main"><div class="adm-toolbar aas-bar"><span class="adm-muted">' + list.length + '명</span><span class="aas-sp"></span>'
    + (ausEditTypes
      ? '<span class="aus-ehint">✎ 사용자 유형만 바꿀 수 있습니다</span><button class="adm-btn" onclick="ausEditCancel()">취소</button><button class="adm-btn pri" onclick="ausEditAskSave()">저장</button>'
      : '<button class="adm-btn" onclick="ausEditStart()">수정</button><button class="adm-btn pri" onclick="ausForm()">＋ 사용자 등록</button>')
    + '</div>'
    + ausChips()
    + '<div class="aas-scroll aus-scroll"><table class="adm-table aas-table aas-nowrap"><thead><tr><th class="num">No.</th><th>사번</th><th>이름</th><th>조직</th><th>직위</th><th>직책</th><th>이메일</th><th>역할</th><th title="사용자 유형 · 출처">구분</th></tr></thead><tbody>' + body + '</tbody></table></div></div></div>'
    + '<div class="adm-note">※ HR 구성원과 시스템 계정을 한 목록으로 봅니다. 출처 HR = 인사 마스터 연동(입 · 퇴사 · 소속 · 직위 · 직책은 HR 에서 반영, 여기서 고치지 않음), 직접 등록 = 관리자가 만든 시스템운영자 · 시스템관리자 · 임시사용자 계정.<br>'
    + '※ 역할은 [권한 관리 > 사용자 역할]에서 넣고 뺍니다. 비활성 사용자는 이름 옆에 \'비활성\'으로 표시되고 로그인이 막힙니다. 줄을 누르면 상세 정보가 열립니다.<br>※ 사용자유형 · 출처 · 왼쪽 조직은 고르면 바로, 이름 · 이메일 · 사번은 [조회] 또는 Enter 로 적용됩니다. 적용된 조건은 목록 위에 표시됩니다.</div>';
}

// ── 상세조회 = 구성원 상세 정보 + 계정 정보 ──
function ausFind(emp) { return ausAll().find(function (r) { return r.emp === emp; }); }
// HR 에 정보가 없는 계정만 이름 · 이메일 · 조직을 고칠 수 있음(직접 입력으로 등록한 계정). 구성원 검색으로 등록한 계정(hr)은 HR 값이라 못 고침
function ausCanEdit(r) { return r.src === '직접 등록' && !r.hr; }
function ausDetail(emp, editing) {
  var r = ausFind(emp); if (!r) return;
  editing = !!editing && ausCanEdit(r);
  var kv = function (k, v) { return '<div class="aas-dt">' + k + '</div><div class="aas-dd">' + (v ? ausE(v) : '<span class="adm-muted">-</span>') + '</div>'; };
  // 수정 중에는 이름 · 이메일 · 조직만 그 자리에서 입력칸으로
  var ki = function (k, id, v, req, ph) { return '<div class="aas-dt">' + k + (req ? '<span class="req">*</span>' : '') + '</div><div class="aas-dd"><input class="aus-in" id="aus-f-' + id + '" value="' + ausE(v || '') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '><div class="aus-err" id="aus-e-' + id + '"></div></div>'; };
  var roles = ausRolesOf(emp);
  var foot;
  if (editing) foot = '<span class="adm-muted" style="margin-right:auto">사번 · Login ID 는 바꿀 수 없습니다. 사용자 유형은 목록의 [수정]에서 바꿉니다.</span>'
    + '<button class="adm-btn" onclick="ausDetail(\'' + emp + '\')">취소</button><button class="adm-btn pri" onclick="ausDetailSave(\'' + emp + '\')">저장</button>';
  else foot = (r.src === '직접 등록' ? '<button class="adm-btn del" onclick="ausAskDel(\'' + emp + '\')" style="margin-right:auto">삭제</button>' : '')
    + (ausCanEdit(r) ? '<button class="adm-btn" onclick="ausDetail(\'' + emp + '\',true)">수정</button>' : '<span class="adm-muted" style="' + (r.src === '직접 등록' ? '' : 'margin-right:auto') + '">HR 연동 정보는 HR 에서 바뀝니다.</span>')
    + ausDetailFootRest(r);
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>사용자 상세 정보 — ' + ausE(r.name) + (editing ? ' <span class="aus-editing">수정 중</span>' : '') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aus-pop"><div class="aus-pop-col' + (editing ? ' aus-pop-edit' : '') + '"><div class="aus-pop-h">' + (r.src === 'HR' ? '구성원 정보 <span class="aus-src hr">HR</span>' : '등록 정보 <span class="aus-src own">직접 등록</span>') + '</div><div class="aas-dl">'
    + (editing ? ki('이름', 'name', r.name, true) : kv('이름', r.name)) + kv('사번', r.emp)
    + (editing ? ki('조직', 'dept', r.dept, false, '예: (외부) 협력사 파견') : kv('조직', r.dept)) + kv('직위', r.pos) + kv('직책', r.duty)
    + (editing ? ki('이메일', 'email', r.email, true) : kv('이메일', r.email)) + kv('연락처', r.phone) + '</div></div>'
    + '<div class="aus-pop-col"><div class="aus-pop-h">계정 정보</div><div class="aas-dl">'
    + kv('사용자 유형', r.type) + kv('Login ID', r.loginId) + kv('역할', roles.join(', ')) + kv('상태', r.status) + kv('최근 접속', r.lastLogin) + '</div></div></div>'
    + '<div class="adm-modal-foot">' + foot + '</div></div>');
  if (editing) { var f = document.getElementById('aus-f-name'); if (f) f.focus(); }
}
function ausDetailSave(emp) {
  var g = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
  var o = { name: g('aus-f-name'), email: g('aus-f-email'), dept: g('aus-f-dept') };
  if (!ausCheckRules({ name: o.name, email: o.email }, false)) { admToast('입력 내용을 확인해 주세요.'); return; }
  var a = AUS.accts.find(function (x) { return x.emp === emp; }); if (!a) return;
  a.name = o.name; a.email = o.email; a.dept = o.dept;
  ausPersist(); asiteRender(); ausDetail(emp); admToast('저장했습니다.');
}
// 상세 팝업 아래 나머지 버튼(비밀번호 초기화 · 활성/비활성 · 닫기)
function ausDetailFootRest(r) {
  var emp = r.emp;
  return ''
    + '<button class="adm-btn" onclick="ausPwReset(\'' + emp + '\')">비밀번호 초기화</button>'
    // [UX] 상태 말 통일(활성/비활성) · 비활성으로 바꿀 때만 확인창 · 강조색은 [닫기]에서 뺌
    + (r.status === '비활성' ? '<button class="adm-btn" onclick="ausToggleStatus(\'' + emp + '\')">활성으로 변경</button>'
      : '<button class="adm-btn del" onclick="ausAskOff(\'' + emp + '\')">비활성으로 변경</button>')
    + '<button class="adm-btn" onclick="admCloseModal()">닫기</button>';
}

// ── 목록 [수정] 모드 = 사용자 유형만 바꿈 (AS-IS setEditFlag · saveUser) ──
var ausEditTypes = null;   // 수정 중이면 { 사번: 바꾼 유형 }
function ausEditStart() { ausEditTypes = {}; asiteRender(); }
function ausEditType(emp, v) { ausEditTypes[emp] = v; asiteRender(); }
function ausEditCancel() { ausEditTypes = null; asiteRender(); }
function ausEditChanges() {
  var all = ausAll();
  return Object.keys(ausEditTypes || {}).filter(function (emp) { var r = all.find(function (x) { return x.emp === emp; }); return r && r.type !== ausEditTypes[emp]; });
}
function ausEditAskSave() {
  var ch = ausEditChanges();
  if (!ch.length) { admToast('바뀐 내용이 없습니다.'); return; }
  admModal('<div class="adm-modal" style="width:400px"><div class="adm-modal-head"><b>사용자 관리 저장</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">저장하시겠습니까?<br><span class="adm-muted">사용자 유형 ' + ch.length + '건이 바뀝니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="ausEditSave()">저장</button></div></div>');
}
function ausEditSave() {
  ausEditChanges().forEach(function (emp) {
    var t = ausEditTypes[emp], a = AUS.accts.find(function (x) { return x.emp === emp; });
    if (a) a.type = t; else { AUS.over[emp] = AUS.over[emp] || {}; AUS.over[emp].type = t; }
  });
  ausEditTypes = null; ausPersist(); admCloseModal(); asiteRender(); admToast('저장했습니다.');
}
function ausPwReset(emp) {
  var r = ausFind(emp);
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>비밀번호 초기화</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">' + ausE(r.name) + '(' + ausE(emp) + ')의 비밀번호를 초기화 하시겠습니까?</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="ausDetail(\'' + emp + '\')">취소</button><button class="adm-btn pri" onclick="admCloseModal();admToast(\'목업: 비밀번호 초기화는 동작하지 않습니다.\')">초기화</button></div></div>');
}
function ausAskOff(emp) {
  var r = ausFind(emp); if (!r) return;
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>비활성으로 변경</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">' + ausE(r.name) + '(' + ausE(emp) + ')을(를) 비활성으로 바꾸시겠습니까?<br><span class="adm-muted">비활성 사용자는 로그인할 수 없습니다. 언제든 다시 활성으로 바꿀 수 있습니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="ausDetail(\'' + emp + '\')">취소</button><button class="adm-btn del" onclick="ausToggleStatus(\'' + emp + '\')">비활성으로 변경</button></div></div>');
}
function ausToggleStatus(emp) {
  var r = ausFind(emp); if (!r) return;
  var next = r.status === '비활성' ? '활성' : '비활성';
  var a = AUS.accts.find(function (x) { return x.emp === emp; });
  if (a) a.status = next; else { AUS.over[emp] = AUS.over[emp] || {}; AUS.over[emp].status = next; }
  ausPersist(); asiteRender(); ausDetail(emp); admToast(next === '비활성' ? '비활성으로 바꿨습니다. 이 사용자는 로그인할 수 없습니다.' : '활성으로 바꿨습니다.');
}

// ── 사용자 등록 · 수정 (직접 등록 계정만) ──
// [2026.11.30] AS-IS UserManagement.vue 등록 폼대로:
//   · Login ID = 사번 (직접 입력 칸 아님, 읽기 전용 + '@skcc.com'). 사번이 바뀌면 중복검사를 다시 해야 함(watchEmployeeNo).
//   · [중복검사] — 통과하면 버튼이 꺼짐(:disabled="loginIdCheck"). 안 하고 등록하면 'Login ID 중복검사를 클릭하세요.'
//   · 구성원 검색 — 시스템운영자 · 시스템관리자일 때만 보임(임시사용자는 칸 없음). 🔍/Enter → 구성원 검색 팝업(BizBaseMemberSearchPopup).
//     고르면 이름 · 사번 · 이메일을 채우고 잠그며, Login ID = 사번 · 중복검사 통과로 둠(setTempMember).
var AUS_LOGIN_SUFFIX = '@skcc.com';
var ausNew = null;   // 등록 폼 입력값 { type, name, emp, email, dept, pw, pw2, mem(고른 구성원 사번), checked }
function ausForm() {
  ausNew = { type: '임시사용자', name: '', emp: '', email: '', dept: '', pw: '', pw2: '', mem: '', checked: false };
  ausFormRender();
}
function ausNv(k, v) { ausNew[k] = v; }
function ausNewEmp(v) {
  ausNew.emp = v.trim(); ausNew.checked = false;
  var el = document.getElementById('aus-f-login'); if (el) el.value = ausNew.emp;
  var b = document.getElementById('aus-f-dup'); if (b) b.disabled = false;
}
function ausNewType(v) {
  ausNew.type = v;
  if (v === '임시사용자' && ausNew.mem) { ausNew.mem = ''; ausNew.name = ''; ausNew.emp = ''; ausNew.email = ''; ausNew.dept = ''; ausNew.checked = false; }
  ausFormRender();
}
function ausFormRender() {
  var r = ausNew, lock = !!r.mem, temp = r.type === '임시사용자';
  var inp = function (id, k, ph, ro, t, h) { return '<input id="' + id + '"' + (t ? ' type="' + t + '"' : '') + ' value="' + ausE(r[k] || '') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + (ro ? ' readonly class="aus-ro"' : '') + ' oninput="' + (h || 'ausNv(\'' + k + '\',this.value)') + '">'; };
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>사용자 등록</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form">'
    + '<div class="adm-field"><label>사용자유형<span class="req">*</span></label><select id="aus-f-type" onchange="ausNewType(this.value)">' + AUS_TYPES_NEW.map(function (t) { return '<option' + (t === r.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + (temp ? '<div class="adm-field"></div>'
      : '<div class="adm-field"><label>구성원 검색</label><div class="aus-memsearch"><input readonly class="aus-ro" value="' + ausE(lock ? r.name + ' (' + r.emp + ')' : '') + '" placeholder="🔍 를 눌러 구성원을 고르세요" onclick="ausMemPop()" onkeydown="if(event.key===\'Enter\')ausMemPop()"><button class="aus-mag" onclick="ausMemPop()" title="구성원 검색">🔍</button></div></div>')
    + '<div class="adm-field"><label>이름<span class="req">*</span></label>' + inp('aus-f-name', 'name', '', lock) + '<div class="aus-err" id="aus-e-name"></div></div>'
    + '<div class="adm-field"><label>사번<span class="req">*</span></label>' + inp('aus-f-emp', 'emp', temp ? '예: T0020' : '', lock, '', 'ausNewEmp(this.value)') + '<div class="aus-err" id="aus-e-emp"></div></div>'
    + '<div class="adm-field"><label>이메일<span class="req">*</span></label>' + inp('aus-f-email', 'email', '', lock && !!r.email) + '<div class="aus-err" id="aus-e-email"></div></div>'
    + '<div class="adm-field"><label>조직</label>' + inp('aus-f-dept', 'dept', '예: (외부) 협력사 파견', lock) + '</div>'
    + '<div class="adm-field"><label>Login ID<span class="req">*</span> <span class="adm-muted" style="font-weight:400">= 사번</span></label><div class="aar-xl-row aus-login"><input id="aus-f-login" readonly class="aus-ro" value="' + ausE(r.emp) + '" placeholder="사번을 넣으면 채워집니다"><span class="aus-suffix">' + AUS_LOGIN_SUFFIX + '</span><button class="adm-btn" id="aus-f-dup" onclick="ausIdCheck()"' + (r.checked ? ' disabled' : '') + '>중복검사</button></div></div>'
    + '<div class="adm-field"></div>'
    + '<div class="adm-field"><label>비밀번호<span class="req">*</span></label>' + inp('aus-f-pw', 'pw', '영문 · 특수문자 · 숫자 섞어 8자 이상', false, 'password') + '<div class="aus-err" id="aus-e-pw"></div></div>'
    + '<div class="adm-field"><label>비밀번호 확인<span class="req">*</span></label>' + inp('aus-f-pw2', 'pw2', '', false, 'password') + '<div class="aus-err" id="aus-e-pw2"></div></div>'
    + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="ausFormSave()">등록</button></div></div>');
}
function ausIdCheck() {
  var id = (ausNew && ausNew.emp) || '';
  if (!id) { admToast('사번을 먼저 입력해 주세요. Login ID 는 사번입니다.'); return; }
  if (ausAll().some(function (r) { return r.emp === id || r.loginId === id + AUS_LOGIN_SUFFIX; })) { ausNew.checked = false; admToast('이미 사용 중인 Login ID 입니다.'); return; }
  ausNew.checked = true;
  var b = document.getElementById('aus-f-dup'); if (b) b.disabled = true;
  admToast('사용 가능한 Login ID 입니다.');
}
// AS-IS 입력 규칙(UserManagement.vue userNameRules · userEmailRules · userPasswordRules · confirmPasswordRules) — 메시지도 AS-IS 그대로
var AUS_RULE_EMAIL = /.+@.+\..+/;
var AUS_RULE_PW = /^(?=.*[a-zA-Z])(?=.*[!@#$%^*+=-])(?=.*[0-9]).{8,}$/;
function ausCheckRules(v, withPw) {
  var e = {}, REQ = '※ 필수 항목입니다.';
  if (!v.name) e.name = REQ;
  if (v.emp != null && !v.emp) e.emp = REQ;
  if (!v.email) e.email = REQ; else if (!AUS_RULE_EMAIL.test(v.email)) e.email = '※ 유효한 이메일 값을 입력하세요.';
  if (withPw) {
    if (!v.pw) e.pw = REQ; else if (!AUS_RULE_PW.test(v.pw)) e.pw = '※ 영문/특수문자/숫자 3가지 조합으로 8자리 이상 입력하세요.';
    if (!v.pw2 || v.pw2 !== v.pw) e.pw2 = '※ 동일한 비밀번호를 입력하세요.';
  }
  ['name', 'emp', 'email', 'pw', 'pw2'].forEach(function (k) {
    var el = document.getElementById('aus-e-' + k); if (el) el.textContent = e[k] || '';
    var f = document.getElementById('aus-f-' + k); if (f) f.classList.toggle('aus-bad', !!e[k]);
  });
  return Object.keys(e).length === 0;
}
function ausFormSave() {
  var r = ausNew;
  // AS-IS validate(): 칸 규칙 검사 + 중복검사 안 했으면 'Login ID 중복검사를 클릭하세요.' — 둘 다 통과해야 등록
  var ok = ausCheckRules({ name: r.name.trim(), emp: r.emp, email: (r.email || '').trim(), pw: r.pw, pw2: r.pw2 }, true);
  if (!r.checked) { admToast('Login ID 중복검사를 클릭하세요.'); return; }
  if (!ok) { admToast('입력 내용을 확인해 주세요.'); return; }
  if (ausAll().some(function (x) { return x.emp === r.emp; })) { admToast('이미 등록된 사번입니다.'); return; }
  // hr: 구성원 검색으로 고른 계정 — 이름 · 이메일 · 조직이 HR 값이라 상세에서 고칠 수 없음(ausCanEdit)
  AUS.accts.push({ type: r.type, name: r.name.trim(), emp: r.emp, email: r.email.trim(), dept: r.dept.trim(), loginId: r.emp + AUS_LOGIN_SUFFIX, status: '활성', lastLogin: '', hr: !!r.mem });
  ausPersist(); admCloseModal(); asiteRender(); admToast('사용자를 등록했습니다.');
}

// ── 구성원 검색 팝업 (AS-IS BizBaseMemberSearchPopup) ──
//   위: 조회 [이름 / 사번] 라디오 + 검색어(🔍/Enter, 비면 '검색어를 입력하세요.')  왼쪽: 조직 트리(누르면 그 조직 구성원, 검색어 비움)
//   오른쪽: 고른 사람 상세정보 · 구성원 목록(No · 이름 · 사번 · 직위 · 직책 · 부서) · 고른 이름  아래: [선택]. 목록 두 번 누르면 바로 선택.
var ausMp = { by: 'name', q: '', org: '전체', pick: '' };
function ausMemData() {
  var acc = (typeof ADM !== 'undefined' && ADM.user) || [];
  return ((typeof AAS !== 'undefined' && AAS.member) || []).map(function (m) {
    var u = acc.find(function (x) { return x.emp === m.emp; }) || {};
    return { emp: m.emp, name: m.name, pos: m.pos, duty: m.duty, dept: m.dept, email: u.email || '', phone: u.phone || '' };
  });
}
function ausMemPop() { ausMp = { by: 'name', q: '', org: '전체', pick: '', qOn: '' }; ausMemRender(); }
function ausMemRender() {
  var all = ausMemData();
  var list = ausMp.qOn ? all.filter(function (m) { return (ausMp.by === 'emp' ? m.emp : m.name).indexOf(ausMp.qOn) >= 0; })
    : all.filter(function (m) { return ausInOrg(m, ausMp.org); });
  var sel = all.find(function (m) { return m.emp === ausMp.pick; });
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).map(function (o) {
    return '<button class="aas-tree-i lv' + o.lv + (!ausMp.qOn && ausMp.org === o.name ? ' on' : '') + '" onclick="ausMemOrg(\'' + ausE(o.name) + '\')">' + ausE(o.name) + '</button>';
  }).join('');
  var rows = list.length ? list.map(function (m, n) {
    return '<tr class="aus-mrow' + (m.emp === ausMp.pick ? ' on' : '') + '" onclick="ausMemPick(\'' + m.emp + '\')" ondblclick="ausMemPick(\'' + m.emp + '\');ausMemConfirm()"><td class="num adm-muted">' + (n + 1) + '</td><td><b>' + ausE(m.name) + '</b></td><td class="adm-code">' + m.emp + '</td><td>' + ausE(m.pos) + '</td><td>' + ausE(m.duty) + '</td><td>' + ausE(m.dept) + '</td></tr>';
  }).join('') : '<tr><td colspan="6" class="aas-empty">조회된 데이터가 없습니다.</td></tr>';
  var radio = function (v, t) { return '<label class="aus-radio"><input type="radio" name="aus-mp-by"' + (ausMp.by === v ? ' checked' : '') + ' onchange="ausMp.by=\'' + v + '\'">' + t + '</label>'; };
  admModal('<div class="adm-modal wide aus-mp"><div class="adm-modal-head"><b>구성원 검색</b><button class="adm-modal-x" onclick="ausFormRender()" title="닫고 등록으로 돌아가기">✕</button></div>'
    + '<div class="aus-mp-top"><span class="aus-mp-lbl">조회</span>' + radio('name', '이름') + radio('emp', '사번')
    + '<div class="aus-memsearch"><input id="aus-mp-q" maxlength="20" value="' + ausE(ausMp.q) + '" oninput="ausMp.q=this.value" onkeydown="if(event.key===\'Enter\')ausMemSearch()"><button class="aus-mag" onclick="ausMemSearch()" title="검색">🔍</button></div></div>'
    + '<div class="aus-mp-body"><div class="aus-mp-tree">' + orgs + '</div><div class="aus-mp-main">'
    + (sel ? '<div class="aus-mp-card"><div><b style="font-size:15px">' + ausE(sel.name) + '</b> ' + ausE(sel.pos) + '<div class="adm-muted">' + ausE(sel.dept) + '</div></div><div class="aus-mp-card-r"><span>' + ausE(sel.email || '-') + '</span><span>' + ausE(sel.phone || '-') + '</span></div></div>' : '')
    + '<div class="aus-mp-grid"><table class="adm-table aas-table aas-nowrap"><thead><tr><th class="num">No</th><th>이름</th><th>사번</th><th>직위</th><th>직책</th><th>부서</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<input class="aus-ro aus-mp-picked" readonly value="' + ausE(sel ? sel.name : '') + '" placeholder="목록에서 구성원을 고르세요">'
    + '</div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="ausFormRender()">취소</button><button class="adm-btn pri" onclick="ausMemConfirm()">선택</button></div></div>');
  var q = document.getElementById('aus-mp-q'); if (q) q.focus();
}
function ausMemSearch() {
  var q = (ausMp.q || '').trim();
  if (!q) { admToast('검색어를 입력하세요.'); return; }
  ausMp.qOn = q; ausMp.pick = ''; ausMemRender();
}
function ausMemOrg(name) { ausMp.org = name; ausMp.q = ''; ausMp.qOn = ''; ausMp.pick = ''; ausMemRender(); }
function ausMemPick(emp) { ausMp.pick = emp; ausMemRender(); }
function ausMemConfirm() {
  var m = ausMemData().find(function (x) { return x.emp === ausMp.pick; });
  if (!m) { admToast('구성원을 고르세요.'); return; }
  ausNew.mem = m.emp; ausNew.name = m.name; ausNew.emp = m.emp; ausNew.email = m.email; ausNew.dept = m.dept; ausNew.checked = true;
  ausFormRender();
}
function ausAskDel(emp) {
  var r = ausFind(emp);
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>사용자 삭제</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">삭제 하시겠습니까?<br><span class="adm-muted">' + ausE(r.name) + '(' + ausE(emp) + ') 계정을 지우고, 들어 있던 역할에서도 뺍니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="ausDetail(\'' + emp + '\')">취소</button><button class="adm-btn del" onclick="ausDel(\'' + emp + '\')">삭제</button></div></div>');
}
function ausDel(emp) {
  AUS.accts = AUS.accts.filter(function (x) { return x.emp !== emp; });
  if (typeof AAR !== 'undefined' && AAR.roleUsers) { Object.keys(AAR.roleUsers).forEach(function (rid) { AAR.roleUsers[rid] = AAR.roleUsers[rid].filter(function (u) { return u.emp !== emp; }); }); if (typeof aarPersist === 'function') aarPersist(); }
  ausPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.');
}

// ── 화면 등록: 'user' 키를 이 화면으로 덮음 ──
(function ausRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'user' ? ausHtml() : before(key); };
})();

(function ausStyle() {
  if (document.getElementById('aus-style')) return;
  var st = document.createElement('style'); st.id = 'aus-style';
  st.textContent = ''
    + '.aus-scroll>.adm-table{overflow:visible}.aas-main{min-width:0}'
    + '.aus-stick{position:sticky;right:0;text-align:center;white-space:nowrap;background:#fff;box-shadow:-8px 0 8px -8px rgba(15,23,42,.18);z-index:1}th.aus-stick{background:var(--sk-head,#f7f9fc)}.adm-table tr:hover td.aus-stick{background:#fafbfc}'
    + '.aus-row{cursor:pointer}.aus-row:hover td{background:#f1f5fd}'
    // 이름 = 링크처럼(파란 글씨 · 마우스 올리면 밑줄 + ›) — 눌러서 상세를 볼 수 있다는 표시
    + '.aus-name{color:#1d4ed8;font-weight:700;text-decoration:underline;text-decoration-color:rgba(29,78,216,.35);text-underline-offset:3px}'
    + '.aus-row:hover .aus-name{text-decoration-color:#1d4ed8}.aus-row:hover .aus-name::after{content:" ›";font-weight:700}'
    + '.aas-ended .aus-name{color:#64748b;text-decoration-color:rgba(100,116,139,.35)}'
    // 등록 폼 · 구성원 검색 팝업
    + '.adm-form input.aus-ro{background:#f3f5f9;color:#475569}'
    + '.aus-ehint{color:#b45309;font-size:13px;font-weight:700;margin-right:4px}.aus-erow td{background:#fffdf5}.aus-tsel{min-width:0;width:108px;padding:4px 6px;font-size:13px}td.aus-chg{background:#fef3c7!important}'
    + '.aas-dt .req{color:#dc2626;margin-left:2px}.aus-erow .aus-name{color:inherit;text-decoration:none}'
    + '.aus-editing{display:inline-block;margin-left:6px;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e;vertical-align:2px}'
    + '.aus-pop-edit{border-color:#93c5fd;background:#f8fbff}.aus-in{width:100%;padding:6px 9px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:14px;box-sizing:border-box}.aus-in.aus-bad{border-color:#dc2626}'
    + '.aus-err{color:#dc2626;font-size:12.5px;min-height:0;margin-top:3px}.aus-err:empty{display:none}.adm-form input.aus-bad{border-color:#dc2626!important}'
    + '.aus-memsearch{display:flex;gap:0;align-items:stretch;flex:1}.aus-memsearch input{flex:1;min-width:0;border-top-right-radius:0!important;border-bottom-right-radius:0!important;cursor:pointer}'
    + '.aus-mag{border:1px solid var(--sk-border,#d6dbe4);border-left:0;background:#fff;border-radius:0 8px 8px 0;padding:0 12px;cursor:pointer;font-size:14px}.aus-mag:hover{background:#eef4ff}'
    + '.aus-login{align-items:center}.aus-login input{flex:1;min-width:0}.aus-suffix{color:#475569;font-size:13.5px;white-space:nowrap}.aus-login .adm-btn:disabled{opacity:.45;cursor:default}'
    + '.aus-mp{width:900px;max-width:96vw}.aus-mp-top{display:flex;align-items:center;gap:14px;padding:14px 20px 0;justify-content:flex-end}'
    + '.aus-mp-top .aus-memsearch{flex:0 0 280px}.aus-mp-top .aus-memsearch input{cursor:text;padding:8px 10px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px 0 0 8px;font-size:14px}'
    + '.aus-mp-lbl{font-weight:700;font-size:13px;color:#475569}.aus-radio{display:inline-flex;gap:5px;align-items:center;font-size:14px;cursor:pointer}'
    + '.aus-mp-body{display:flex;gap:14px;padding:12px 20px 16px}.aus-mp-tree{flex:0 0 210px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:8px;max-height:400px;overflow:auto}'
    + '.aus-mp-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px}.aus-mp-grid{max-height:300px;overflow:auto;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px}'
    + '.aus-mrow{cursor:pointer}.aus-mrow:hover td{background:#f1f5fd}.aus-mrow.on td{background:#dbeafe}'
    + '.aus-mp-card{display:flex;justify-content:space-between;gap:12px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:10px 14px}.aus-mp-card-r{display:flex;flex-direction:column;align-items:flex-end;font-size:13px;color:#475569}'
    + '.aus-mp-picked{padding:8px 10px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-weight:700;color:#1d4ed8!important;font-size:14px}'
    + '.aus-off{display:inline-block;margin-left:4px;font-size:11.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#fee2e2;color:#b91c1c;vertical-align:1px}'
    + '.aus-srct{font-size:12px;color:var(--sk-muted,#64748b);margin-left:2px;white-space:nowrap}.aas-nowrap td.aus-gb{white-space:normal;min-width:96px;max-width:120px;line-height:1.7}'
    + '.aus-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font-size:13px}'
    + '.aus-chip{display:inline-flex;align-items:center;gap:4px;background:#eef4ff;border:1px solid #c7d7fe;color:#1e3a8a;border-radius:999px;padding:3px 4px 3px 10px}'
    + '.aus-chip button{border:0;background:transparent;color:#1e3a8a;cursor:pointer;font-size:12px;width:20px;height:20px;border-radius:50%}.aus-chip button:hover{background:#c7d7fe}'
    + '.aus-chip-all{border:0;background:transparent;color:var(--sk-muted,#64748b);text-decoration:underline;cursor:pointer;font-size:12.5px}'
    + '.aus-src{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}'
    + '.aus-src.hr{background:#e0f2fe;color:#0369a1}.aus-src.own{background:#fef3c7;color:#92400e}'
    + '.adm-pill.amber{background:#fef3c7;color:#92400e}.adm-pill.blue{background:#dbeafe;color:#1e40af}'
    + '.aus-pop{display:flex;gap:16px;padding:16px 20px;flex-wrap:wrap}.aus-pop-col{flex:1 1 280px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:12px 14px}'
    + '.aus-pop-h{font-weight:700;font-size:13.5px;margin-bottom:10px;display:flex;gap:6px;align-items:center}';
  document.head.appendChild(st);
})();
