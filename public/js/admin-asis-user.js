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
    { emp: 'T0012', name: '김외부',   dept: '(외부) 협력사 파견', email: 'ext.kim@partner.co.kr', type: '임시사용자',   loginId: 'ext_kim',  status: '활성', lastLogin: '2026-10-18 10:20' },
    { emp: 'T0015', name: '박지원',   dept: '(외부) 감사 지원',   email: 'audit.park@audit.kr',   type: '임시사용자',   loginId: 'audit_park', status: '활성', lastLogin: '2026-10-11 15:02' },
    { emp: 'M0003', name: '운영계정', dept: '(전사)IT운영팀',     email: 'mis-ops@sk.com',        type: '시스템운영자', loginId: 'mis_ops',  status: '활성', lastLogin: '2026-10-19 07:55' },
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
  out.forEach(function (r) { var o = AUS.over[r.emp]; if (o) Object.assign(r, o); });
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
  var sel = function (label, k, opts) { return '<div class="aas-sf"><label>' + label + '</label><select class="adm-filter" onchange="ausSet(\'' + k + '\',this.value)"><option value="">전체</option>' + opts.map(function (o) { return '<option' + (d[k] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>'; };
  var search = '<div class="aas-searchbox">' + sel('사용자유형', 'type', AUS_TYPES) + f('이름', 'name') + f('이메일', 'email') + f('사번', 'emp') + sel('출처', 'src', ['HR', '직접 등록'])
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="ausReset()">초기화</button><button class="adm-btn pri" onclick="ausSearch()">조회</button></div></div>';
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).map(function (o) {
    var cnt = all.filter(function (r) { return ausInOrg(r, o.name); }).length;
    return '<button class="aas-tree-i lv' + o.lv + (ausOrg === o.name ? ' on' : '') + '" onclick="ausOrgPick(\'' + ausE(o.name) + '\')">' + ausE(o.name) + ' <span class="adm-muted">' + cnt + '</span></button>';
  }).join('');
  var list = ausFiltered();
  var body = list.length ? list.map(function (r, n) {
    var roles = ausRolesOf(r.emp);
    return '<tr' + (r.status === '비활성' ? ' class="aas-ended"' : '') + '><td class="num adm-muted">' + (n + 1) + '</td>'
      + '<td><span class="adm-pill ' + (r.type === '일반사용자' ? 'gray' : r.type === '임시사용자' ? 'amber' : 'blue') + '">' + r.type + '</span></td>'
      + '<td class="adm-code">' + ausE(r.emp) + '</td><td><b>' + ausE(r.name) + '</b></td><td>' + ausE(r.dept) + '</td>'
      + '<td>' + ausE(r.pos || '-') + '</td><td>' + ausE(r.duty || '-') + '</td><td class="adm-muted">' + ausE(r.email || '-') + '</td>'
      + '<td>' + (roles.length ? roles.map(function (x) { return '<span class="adm-tag">' + ausE(x) + '</span>'; }).join(' ') : '<span class="adm-muted">-</span>') + '</td>'
      + '<td>' + (r.src === 'HR' ? '<span class="aus-src hr">HR</span>' : '<span class="aus-src own">직접 등록</span>') + '</td>'
      + '<td>' + (r.status === '비활성' ? '<span class="adm-pill gray">비활성</span>' : '<span class="adm-pill green">활성</span>') + '</td>'
      + '<td class="aus-stick"><button class="adm-btn sm" onclick="ausDetail(\'' + r.emp + '\')">상세조회</button></td></tr>';
  }).join('') : '<tr><td colspan="12" class="aas-empty">조회된 데이터가 없습니다.</td></tr>';
  return search
    + '<div class="aas-split"><div class="aas-side"><div class="aas-side-h">조직</div>' + orgs + '</div>'
    + '<div class="aas-main"><div class="adm-toolbar aas-bar"><span class="adm-muted">' + list.length + '명</span><span class="aas-sp"></span><button class="adm-btn pri" onclick="ausForm(null)">＋ 사용자 등록</button></div>'
    + '<div class="aas-scroll aus-scroll"><table class="adm-table aas-table aas-nowrap"><thead><tr><th class="num">No.</th><th>사용자 유형</th><th>사번</th><th>이름</th><th>조직</th><th>직위</th><th>직책</th><th>이메일</th><th>역할</th><th>출처</th><th>상태</th><th class="aus-stick">상세</th></tr></thead><tbody>' + body + '</tbody></table></div></div></div>'
    + '<div class="adm-note">※ HR 구성원과 시스템 계정을 한 목록으로 봅니다. 출처 HR = 인사 마스터 연동(입 · 퇴사 · 소속 · 직위 · 직책은 HR 에서 반영, 여기서 고치지 않음), 직접 등록 = 관리자가 만든 시스템운영자 · 시스템관리자 · 임시사용자 계정.<br>'
    + '※ 역할은 [권한 관리 > 사용자 역할]에서 넣고 뺍니다. 비활성 사용자는 로그인이 막힙니다. 왼쪽 조직을 누르면 그 조직(하위 포함) 사람만 봅니다.</div>';
}

// ── 상세조회 = 구성원 상세 정보 + 계정 정보 ──
function ausFind(emp) { return ausAll().find(function (r) { return r.emp === emp; }); }
function ausDetail(emp) {
  var r = ausFind(emp); if (!r) return;
  var kv = function (k, v) { return '<div class="aas-dt">' + k + '</div><div class="aas-dd">' + (v ? ausE(v) : '<span class="adm-muted">-</span>') + '</div>'; };
  var roles = ausRolesOf(emp);
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>사용자 상세 정보 — ' + ausE(r.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aus-pop"><div class="aus-pop-col"><div class="aus-pop-h">' + (r.src === 'HR' ? '구성원 정보 <span class="aus-src hr">HR</span>' : '등록 정보 <span class="aus-src own">직접 등록</span>') + '</div><div class="aas-dl">'
    + kv('이름', r.name) + kv('사번', r.emp) + kv('조직', r.dept) + kv('직위', r.pos) + kv('직책', r.duty) + kv('이메일', r.email) + kv('연락처', r.phone) + '</div></div>'
    + '<div class="aus-pop-col"><div class="aus-pop-h">계정 정보</div><div class="aas-dl">'
    + kv('사용자 유형', r.type) + kv('Login ID', r.loginId) + kv('역할', roles.join(', ')) + kv('상태', r.status) + kv('최근 접속', r.lastLogin) + '</div></div></div>'
    + '<div class="adm-modal-foot">'
    + (r.src === '직접 등록' ? '<button class="adm-btn del" onclick="ausAskDel(\'' + emp + '\')" style="margin-right:auto">삭제</button><button class="adm-btn" onclick="ausForm(\'' + emp + '\')">수정</button>' : '<span class="adm-muted" style="margin-right:auto">HR 연동 정보는 HR 에서 바뀝니다.</span>')
    + '<button class="adm-btn" onclick="ausPwReset(\'' + emp + '\')">비밀번호 초기화</button>'
    + '<button class="adm-btn" onclick="ausToggleStatus(\'' + emp + '\')">' + (r.status === '비활성' ? '사용 재개' : '사용 중지') + '</button>'
    + '<button class="adm-btn pri" onclick="admCloseModal()">닫기</button></div></div>');
}
function ausPwReset(emp) {
  var r = ausFind(emp);
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>비밀번호 초기화</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">' + ausE(r.name) + '(' + ausE(emp) + ')의 비밀번호를 초기화 하시겠습니까?</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="ausDetail(\'' + emp + '\')">취소</button><button class="adm-btn pri" onclick="admCloseModal();admToast(\'목업: 비밀번호 초기화는 동작하지 않습니다.\')">초기화</button></div></div>');
}
function ausToggleStatus(emp) {
  var r = ausFind(emp); if (!r) return;
  var next = r.status === '비활성' ? '활성' : '비활성';
  var a = AUS.accts.find(function (x) { return x.emp === emp; });
  if (a) a.status = next; else { AUS.over[emp] = AUS.over[emp] || {}; AUS.over[emp].status = next; }
  ausPersist(); asiteRender(); ausDetail(emp); admToast(next === '비활성' ? '사용을 중지했습니다. 로그인이 막힙니다.' : '사용을 다시 시작했습니다.');
}

// ── 사용자 등록 · 수정 (직접 등록 계정만) ──
var ausIdChecked = '';
function ausForm(emp) {
  var a = emp ? AUS.accts.find(function (x) { return x.emp === emp; }) : null;
  var r = a || { type: '임시사용자', name: '', emp: '', email: '', loginId: '', dept: '' };
  ausIdChecked = a ? a.loginId : '';
  var mem = (typeof AAS !== 'undefined' && AAS.member) || [];
  var inp = function (id, v, ph, ro, t) { return '<input id="' + id + '"' + (t ? ' type="' + t + '"' : '') + ' value="' + ausE(v || '') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + (ro ? ' readonly' : '') + '>'; };
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>' + (a ? '사용자 수정' : '사용자 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form">'
    + '<div class="adm-field"><label>사용자유형<span class="req">*</span></label><select id="aus-f-type">' + AUS_TYPES_NEW.map(function (t) { return '<option' + (t === r.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + (a ? '<div class="adm-field"></div>' : '<div class="adm-field"><label>구성원 검색 (선택)</label><select onchange="ausFillMember(this.value)"><option value="">HR 구성원에서 채우기…</option>' + mem.map(function (m) { return '<option value="' + m.emp + '">' + ausE(m.name) + ' · ' + m.emp + ' · ' + ausE(m.dept) + '</option>'; }).join('') + '</select></div>')
    + '<div class="adm-field"><label>이름<span class="req">*</span></label>' + inp('aus-f-name', r.name) + '</div>'
    + '<div class="adm-field"><label>사번<span class="req">*</span></label>' + inp('aus-f-emp', r.emp, '예: T0020', !!a) + '</div>'
    + '<div class="adm-field"><label>이메일</label>' + inp('aus-f-email', r.email) + '</div>'
    + '<div class="adm-field"><label>조직</label>' + inp('aus-f-dept', r.dept, '예: (외부) 협력사 파견') + '</div>'
    + '<div class="adm-field"><label>Login ID<span class="req">*</span></label><div class="aar-xl-row">' + inp('aus-f-login', r.loginId, '', !!a) + (a ? '' : '<button class="adm-btn" onclick="ausIdCheck()">중복검사</button>') + '</div></div>'
    + (a ? '' : '<div class="adm-field"></div><div class="adm-field"><label>비밀번호<span class="req">*</span></label>' + inp('aus-f-pw', '', '', false, 'password') + '</div>'
      + '<div class="adm-field"><label>비밀번호 확인<span class="req">*</span></label>' + inp('aus-f-pw2', '', '', false, 'password') + '</div>')
    + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="ausFormSave(' + (a ? '\'' + emp + '\'' : 'null') + ')">' + (a ? '수정' : '등록') + '</button></div></div>');
}
function ausFillMember(emp) {
  var m = ((typeof AAS !== 'undefined' && AAS.member) || []).find(function (x) { return x.emp === emp; }); if (!m) return;
  document.getElementById('aus-f-name').value = m.name; document.getElementById('aus-f-emp').value = m.emp; document.getElementById('aus-f-dept').value = m.dept;
}
function ausIdCheck() {
  var id = document.getElementById('aus-f-login').value.trim();
  if (!id) { admToast('Login ID 를 입력해 주세요.'); return; }
  if (ausAll().some(function (r) { return r.loginId === id; })) { ausIdChecked = ''; admToast('이미 사용 중인 Login ID 입니다.'); return; }
  ausIdChecked = id; admToast('사용할 수 있는 Login ID 입니다.');
}
function ausFormSave(emp) {
  var g = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
  var o = { type: g('aus-f-type'), name: g('aus-f-name'), emp: g('aus-f-emp'), email: g('aus-f-email'), dept: g('aus-f-dept'), loginId: g('aus-f-login') };
  if (!o.name || !o.emp || !o.loginId) { admToast('이름 · 사번 · Login ID 는 필수입니다.'); return; }
  if (emp) {
    var a = AUS.accts.find(function (x) { return x.emp === emp; });
    a.type = o.type; a.name = o.name; a.email = o.email; a.dept = o.dept;
  } else {
    if (ausAll().some(function (r) { return r.emp === o.emp; })) { admToast('이미 등록된 사번입니다.'); return; }
    if (ausIdChecked !== o.loginId) { admToast('Login ID 중복검사를 해 주세요.'); return; }
    if (!g('aus-f-pw')) { admToast('비밀번호를 입력해 주세요.'); return; }
    if (g('aus-f-pw') !== g('aus-f-pw2')) { admToast('비밀번호가 일치하지 않습니다.'); return; }
    o.status = '활성'; o.lastLogin = ''; AUS.accts.push(o);
  }
  ausPersist(); admCloseModal(); asiteRender(); admToast('사용자를 ' + (emp ? '수정' : '등록') + '했습니다.');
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
    + '.aus-src{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}'
    + '.aus-src.hr{background:#e0f2fe;color:#0369a1}.aus-src.own{background:#fef3c7;color:#92400e}'
    + '.adm-pill.amber{background:#fef3c7;color:#92400e}.adm-pill.blue{background:#dbeafe;color:#1e40af}'
    + '.aus-pop{display:flex;gap:16px;padding:16px 20px;flex-wrap:wrap}.aus-pop-col{flex:1 1 280px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:12px 14px}'
    + '.aus-pop-h{font-weight:700;font-size:13.5px;margin-bottom:10px;display:flex;gap:6px;align-items:center}';
  document.head.appendChild(st);
})();
