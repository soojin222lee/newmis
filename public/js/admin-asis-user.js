// ════════════════════════════════════════
//  관리자 > 사용자 · 조직 관리 > [사용자] 탭 — HR 구성원 + 시스템 계정 한 목록        작성: 남주
// ════════════════════════════════════════
//
// [2026.11.27] '구성원 조회' 탭을 없애고 사용자 탭에 HR 데이터를 합침.
// AS-IS 사용자 관리(base-front src/views/admin/userManagement/UserManagement.vue)를 바탕으로 함:
//   · 조회: 사용자유형 · 이름 · 이메일 · 사번  /  목록: 사용자 유형 · 사번 · 이름 · 조직 · 이메일 · [상세조회]
//   · [상세조회] = 구성원 상세 정보(HR) 팝업 + 비밀번호 초기화
//   · [사용자 등록] = 시스템운영자 · 시스템관리자 · 임시사용자 계정만(일반사용자는 HR 연동으로 생김). Login ID 중복검사 · 비밀번호
// [2026.12.01] 목록 [수정] 모드 없앰 → 사용자 유형도 상세 [수정]에서(고치는 곳 하나) · 등록의 구성원 검색 뺌
// [2026.12.01] 다시 정리 — 사용자 유형 구분 뺌(HR / 임시사용자만) · 고치는 건 임시사용자만 · 상세 · 등록 팝업 없앰, 목록 [수정]에서 그 자리 입력(아래 ausHtml 머리 주석)
// 목업에서 더한 것: 왼쪽 조직 트리(구성원 조회에서 옮김) · 직위 · 직책 · 역할(사용자 역할) · 출처 · 상태 칸
// admin.js(수진)의 사용자 화면(admTable('user'))은 고치지 않고 'user' 키를 이 화면으로 덮는다. 계정 데이터(ADM.user)는 그대로 읽는다.

var AUS_TYPES = ['일반사용자', '시스템운영자', '시스템관리자', '임시사용자'];   // 계정 데이터의 유형(권한 그룹 탭 [＋ 사용자 추가] 시스템 계정 거르기에서 씀) — 사용자 탭 화면에는 안 보임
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
function ausFiltered() {
  var q = ausApplied;
  return ausAll().filter(function (r) {
    if (!ausInOrg(r, ausOrg)) return false;
    if (q.src && r.src !== q.src) return false;
    if (q.name && r.name.indexOf(q.name.trim()) < 0) return false;
    if (q.email && (r.email || '').indexOf(q.email.trim()) < 0) return false;
    if (q.emp && r.emp.indexOf(q.emp.trim()) < 0) return false;
    return true;
  });
}

// [2026.12.01] 구분 단순화 + 팝업 없앰
//   · 사용자 유형(일반 · 시스템운영자 · 시스템관리자 · 임시사용자) 구분을 화면에서 뺌 — 관리자 같은 권한은 [권한 관리 > 사용자 역할]에서 넣음.
//     화면의 구분은 'HR'(인사 마스터 연동) / '임시사용자'(여기서 직접 등록) 두 가지뿐. 조회 조건도 이것만.
//   · 고칠 수 있는 건 임시사용자뿐 — HR 사람은 HR 에서 바뀜.
//   · 상세 · 등록 · 확인 팝업을 모두 없앰. 목록 [수정]을 누르면 임시사용자 줄이 그 자리에서 입력칸으로 바뀌고 [저장]으로 한 번에 반영.
//     [＋ 임시사용자 등록] = 수정 모드 + 맨 위에 빈 줄. 연락처 · 직위 · 직책은 선택 입력(필수 아님), 이름 · 이메일 · 사번(새 줄)은 필수.
//   [2026.12.03 남주] 현업 요청: 화면 글자 '임시사용자' → 버튼은 [＋ 사용자 등록], 구분 값은 '직접 등록'(데이터 유형 type '임시사용자'는 권한 그룹 탭 거르기용으로 그대로)
//     새 줄의 비밀번호는 같은 줄에서 입력(AS-IS 규칙 그대로), 있던 사람은 [비밀번호 초기화]. 삭제는 줄에 '삭제 예정'으로 표시했다가 [저장] 때 반영.
var AUS_SRC_LABEL = { 'HR': 'HR', '직접 등록': '직접 등록' };
var AUS_LOGIN_SUFFIX = '@skcc.com';
var AUS_RULE_EMAIL = /.+@.+\..+/;
var AUS_RULE_PW = /^(?=.*[a-zA-Z])(?=.*[!@#$%^*+=-])(?=.*[0-9]).{8,}$/;   // AS-IS userPasswordRules 그대로
function ausFind(emp) { return ausAll().find(function (r) { return r.emp === emp; }); }
// 고칠 수 있는 사람 = 임시사용자(직접 등록). 예전에 구성원 검색으로 등록한 계정(hr)은 HR 값이라 제외
function ausCanEdit(r) { return r.src === '직접 등록' && !r.hr; }

// [2026.12.01 남주] 권한 그룹 칸 없앰(권한 그룹은 [권한 관리 > 권한 그룹]에서 봄) ·
//   [수정]은 임시사용자만 따로 보여 주지 않고 지금 목록(조회 조건 · 조직 그대로)에서 임시사용자 줄만 입력칸으로 바뀜. HR 줄은 그대로 글자
function ausHtml() {
  var all = ausAll(), d = ausDraft;
  var f = function (label, k) { return '<div class="aas-sf"><label>' + label + '</label><input class="adm-search" value="' + ausE(d[k] || '') + '" oninput="ausSet(\'' + k + '\',this.value)" onkeydown="if(event.key===\'Enter\')ausSearch()"></div>'; };
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>구분</label><select class="adm-filter" onchange="ausSet(\'src\',this.value)"><option value="">전체</option>'
    + [['HR', 'HR'], ['직접 등록', '직접 등록']].map(function (o) { return '<option value="' + o[0] + '"' + (d.src === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'
    + f('이름', 'name') + f('이메일', 'email') + f('사번', 'emp')
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="ausReset()">초기화</button><button class="adm-btn pri" onclick="ausSearch()">조회</button></div></div>';
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).map(function (o) {
    var cnt = all.filter(function (r) { return ausInOrg(r, o.name); }).length;
    return '<button class="aas-tree-i lv' + o.lv + (ausOrg === o.name ? ' on' : '') + '" onclick="ausOrgPick(\'' + ausE(o.name) + '\')">' + ausE(o.name) + ' <span class="adm-muted">' + cnt + '</span></button>';
  }).join('');
  var list = ausFiltered(), ed = !!AUS_ED;
  var src = function (temp) { return '<td><span class="aus-src ' + (temp ? 'own' : 'hr') + '">' + (temp ? '직접 등록' : 'HR') + '</span></td>'; };
  var view = function (r, n) {   // 글자로 보이는 줄(보기 모드 전부 · 수정 모드의 HR 줄)
    var temp = r.src !== 'HR', posDuty = ed ? '<td>' + ausE(r.pos || '-') + '</td><td>' + ausE(r.duty || '-') + '</td>' : '<td>' + ausE([r.pos, r.duty].filter(Boolean).join(' · ') || '-') + '</td>';
    return '<tr class="' + (r.status === '비활성' ? 'aas-ended' : '') + (ed ? ' aus-lock' : '') + '"><td class="num adm-muted">' + (n + 1) + '</td>'
      + '<td class="adm-code">' + ausE(r.emp) + '</td><td><b>' + ausE(r.name) + '</b>' + (r.status === '비활성' ? ' <span class="aus-off">비활성</span>' : '') + '</td><td>' + ausE(r.dept || '-') + '</td>'
      + posDuty + '<td class="adm-muted">' + ausE(r.email || '-') + '</td><td class="adm-muted">' + ausE(r.phone || '-') + '</td>'
      + src(temp) + (ed ? '<td class="adm-muted">' + ausE(r.status || '활성') + '</td><td></td><td class="aus-stick"></td>' : '') + '</tr>';
  };
  var rows = [];
  if (ed) AUS_ED.rows.forEach(function (x) { if (x._new) rows.push(ausEdRowHtml(x, null)); });   // 새 줄은 조회 조건과 상관없이 맨 위
  list.forEach(function (r, n) {
    var x = ed && ausCanEdit(r) ? ausEdRow(r.emp) : null;
    rows.push(x ? ausEdRowHtml(x, n) : view(r, n));
  });
  var nCol = ed ? 12 : 8;
  var body = rows.length ? rows.join('') : '<tr><td colspan="' + nCol + '" class="aas-empty">조회된 데이터가 없습니다.</td></tr>';
  var head = ed ? '<th class="num">No.</th><th>사번 <span class="req">*</span></th><th>이름 <span class="req">*</span></th><th>조직</th><th>직위</th><th>직책</th><th>이메일 <span class="req">*</span></th><th>연락처</th><th>구분</th><th>상태</th><th>비밀번호</th><th class="aus-stick"></th>'
    : '<th class="num">No.</th><th>사번</th><th>이름</th><th>조직</th><th>직위 · 직책</th><th>이메일</th><th>연락처</th><th>구분</th>';
  var bar = ed
    ? '<div class="adm-toolbar aas-bar aus-edbar"><b>수정 중</b> <span><b>직접 등록</b> 줄만 고칠 수 있습니다. HR 줄은 HR 에서 바뀝니다.</span><span class="aas-sp"></span>'
      + '<span class="adm-muted">바뀐 것 <b id="aus-ed-cnt">' + ausEdDirty() + '</b>건</span>'
      + '<button class="adm-btn" onclick="ausEdAdd()">＋ 행 추가</button><button class="adm-btn" onclick="ausEdCancel()">취소</button><button class="adm-btn pri" onclick="ausEdSave()">저장</button></div>'
    : '<div class="adm-toolbar aas-bar"><span class="adm-muted">' + list.length + '명</span><span class="aas-sp"></span>'
      + '<button class="adm-btn" onclick="ausEditStart(false)">수정</button><button class="adm-btn pri" onclick="ausEditStart(true)">＋ 사용자 등록</button></div>';
  var note = ed
    ? '<div class="adm-note">※ 사번이 그대로 Login ID(사번@skcc.com)가 되며, 등록 뒤에는 사번을 바꿀 수 없습니다. 이름 · 이메일은 필수, 조직 · 직위 · 직책 · 연락처는 선택입니다.<br>'
      + '※ 새 줄의 비밀번호는 영문 · 숫자 · 특수문자(! @ # $ % ^ * + = -)를 모두 넣어 8자 이상입니다(AS-IS 규칙). [삭제]는 \'삭제 예정\'으로 표시되고 [저장]할 때 지워지며, 들어 있던 권한 그룹에서도 빠집니다.</div>'
    : '<div class="adm-note">※ HR 구성원과 직접 등록한 사용자를 한 목록으로 봅니다. HR = 인사 마스터 연동(입 · 퇴사 · 소속 · 직위 · 직책 · 연락처는 HR 에서 반영, 여기서 고치지 않음), 직접 등록 = HR 에 없는 사람을 여기서 직접 등록한 계정.<br>'
      + '※ 관리자 같은 권한은 [권한 관리 > 권한 그룹]에서 그룹에 넣어 줍니다. [수정]을 누르면 이 목록에서 직접 등록 줄만 바로 고칠 수 있습니다. 조건은 [조회] 또는 Enter 로 적용됩니다.</div>';
  return search
    + '<div class="aas-split"><div class="aas-side"><div class="aas-side-h">조직</div>' + orgs + '</div>'
    + '<div class="aas-main">' + bar
    + '<div class="aas-scroll aus-scroll"><table class="adm-table aas-table ' + (ed ? 'aus-edtable' : 'aas-nowrap') + '"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div></div></div>'
    + note;
}

// ── 수정 모드 (임시사용자만, 목록에서 바로) ──
var AUS_ED = null;   // { rows: [{ _key, _new, _del, emp, name, dept, pos, duty, email, phone, status, pw }], err: { _key: { 칸: 메시지 } } }
var ausEdSeq = 0;
function ausEdBlank() { ausEdSeq++; return { _key: 'n' + ausEdSeq, _new: true, emp: '', name: '', dept: '', pos: '', duty: '', email: '', phone: '', status: '활성', pw: '' }; }
function ausEditStart(addNew) {
  AUS_ED = { rows: AUS.accts.filter(function (a) { return !a.hr; }).map(function (a) {
    return { _key: a.emp, emp: a.emp, name: a.name || '', dept: a.dept || '', pos: a.pos || '', duty: a.duty || '', email: a.email || '', phone: a.phone || '', status: a.status || '활성' };
  }), err: {} };
  if (addNew) AUS_ED.rows.unshift(ausEdBlank());
  asiteRender();
  if (addNew) setTimeout(function () { var el = document.querySelector('.aus-edrow input'); if (el) el.focus(); }, 30);
}
function ausEdAdd() { AUS_ED.rows.unshift(ausEdBlank()); asiteRender(); setTimeout(function () { var el = document.querySelector('.aus-edrow input'); if (el) el.focus(); }, 30); }
function ausEdRow(key) { return AUS_ED.rows.find(function (r) { return r._key === key; }); }
function ausEdSet(key, k, v, el) {
  var r = ausEdRow(key); if (r) r[k] = v;
  var e = AUS_ED.err[key]; if (e && e[k]) { delete e[k]; if (el) { el.classList.remove('aus-bad'); var m = el.nextElementSibling; if (m && m.classList.contains('aus-err')) m.remove(); } }
  var c = document.getElementById('aus-ed-cnt'); if (c) c.textContent = ausEdDirty();
}
function ausEdDel(key) {
  var r = ausEdRow(key); if (!r) return;
  if (r._new) AUS_ED.rows = AUS_ED.rows.filter(function (x) { return x !== r; }); else r._del = !r._del;
  asiteRender();
}
function ausEdPw(emp) { admToast('목업: ' + emp + ' 의 비밀번호 초기화 안내를 보냈습니다.'); }
function ausEdCancel() { AUS_ED = null; asiteRender(); }
function ausEdDirty() {
  if (!AUS_ED) return 0;
  var n = 0;
  AUS_ED.rows.forEach(function (r) {
    if (r._new || r._del) { n++; return; }
    var a = AUS.accts.find(function (x) { return x.emp === r.emp; }); if (!a) return;
    if (['name', 'dept', 'pos', 'duty', 'email', 'phone', 'status'].some(function (k) { return (a[k] || (k === 'status' ? '활성' : '')) !== r[k]; })) n++;
  });
  return n;
}
function ausEdSave() {
  var err = {}, all = ausAll(), REQ = '※ 필수 항목입니다.';
  var put = function (r, k, m) { (err[r._key] = err[r._key] || {})[k] = m; };
  AUS_ED.rows.forEach(function (r) {
    if (r._del) return;
    if (!r.name.trim()) put(r, 'name', REQ);
    if (!r.email.trim()) put(r, 'email', REQ); else if (!AUS_RULE_EMAIL.test(r.email.trim())) put(r, 'email', '※ 유효한 이메일 값을 입력하세요.');
    if (r._new) {
      var e = r.emp.trim();
      if (!e) put(r, 'emp', REQ);
      else if (all.some(function (x) { return x.emp === e; }) || AUS_ED.rows.some(function (x) { return x !== r && x._new && x.emp.trim() === e; })) put(r, 'emp', '※ 이미 사용 중인 사번(Login ID)입니다.');
      if (!r.pw) put(r, 'pw', REQ); else if (!AUS_RULE_PW.test(r.pw)) put(r, 'pw', '※ 영문/특수문자/숫자 3가지 조합으로 8자리 이상 입력하세요.');
    }
  });
  AUS_ED.err = err;
  if (Object.keys(err).length) { asiteRender(); admToast('입력 내용을 확인해 주세요.'); return; }
  var n = ausEdDirty();
  if (!n) { AUS_ED = null; asiteRender(); admToast('바뀐 내용이 없습니다.'); return; }
  var add = 0, del = 0;
  AUS_ED.rows.forEach(function (r) {
    var v = { name: r.name.trim(), dept: r.dept.trim(), pos: r.pos.trim(), duty: r.duty.trim(), email: r.email.trim(), phone: r.phone.trim(), status: r.status };
    if (r._new) { AUS.accts.unshift(Object.assign({ emp: r.emp.trim(), type: '임시사용자', loginId: r.emp.trim() + AUS_LOGIN_SUFFIX, lastLogin: '' }, v)); add++; return; }
    if (r._del) { ausDel(r.emp); del++; return; }
    var a = AUS.accts.find(function (x) { return x.emp === r.emp; }); if (a) Object.assign(a, v);
  });
  AUS_ED = null; ausPersist(); asiteRender();
  admToast('저장했습니다. (' + n + '건' + (add ? ' · 새 사용자 ' + add + '명' : '') + (del ? ' · 삭제 ' + del + '명' : '') + ')');
}
// 수정 모드에서 고칠 수 있는 줄(임시사용자 · 새 줄) — n: 목록 번호(새 줄은 null)
function ausEdRowHtml(r, n) {
  var E = (AUS_ED.err || {})[r._key] || {};
  var cell = function (k, ph, t) {
    var m = E[k];
    return '<td><input class="aus-in' + (m ? ' aus-bad' : '') + '"' + (t ? ' type="' + t + '"' : '') + ' value="' + ausE(r[k] || '') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + (r._del ? ' disabled' : '')
      + ' oninput="ausEdSet(' + "'" + r._key + "','" + k + "'" + ',this.value,this)">' + (m ? '<div class="aus-err">' + m + '</div>' : '') + '</td>';
  };
  var q = "'" + r._key + "'";
  return '<tr class="aus-edrow' + (r._new ? ' aus-new' : '') + (r._del ? ' aus-del' : '') + '">'
    + '<td class="num adm-muted">' + (n == null ? '-' : n + 1) + '</td>'
    + (r._new ? cell('emp', '예: T0020') : '<td class="adm-code">' + ausE(r.emp) + '</td>')
    + cell('name', '필수') + cell('dept', '예: (외부) 협력사 파견') + cell('pos', '선택') + cell('duty', '선택') + cell('email', '필수') + cell('phone', '선택')
    + '<td><span class="aus-src own">직접 등록</span></td>'
    + '<td><select class="aus-in" onchange="ausEdSet(' + q + ",'status'" + ',this.value)"' + (r._del ? ' disabled' : '') + '>' + ['활성', '비활성'].map(function (s) { return '<option' + (s === r.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td>'
    + (r._new ? cell('pw', '영문 · 숫자 · 특수문자 8자 이상', 'password')
      : '<td><button class="adm-btn sm" onclick="ausEdPw(' + "'" + r.emp + "'" + ')"' + (r._del ? ' disabled' : '') + ' title="비밀번호 초기화">초기화</button></td>')
    + '<td class="aus-stick">' + (r._del ? '<span class="aus-del-tag">삭제 예정</span> <button class="adm-btn sm" onclick="ausEdDel(' + q + ')">되살리기</button>'
      : '<button class="adm-btn sm del" onclick="ausEdDel(' + q + ')">삭제</button>') + '</td></tr>';
}
function ausDel(emp) {
  AUS.accts = AUS.accts.filter(function (x) { return x.emp !== emp; });
  if (typeof AAR !== 'undefined' && AAR.roleUsers) { Object.keys(AAR.roleUsers).forEach(function (rid) { AAR.roleUsers[rid] = AAR.roleUsers[rid].filter(function (u) { return u.emp !== emp; }); }); if (typeof AAR_SNAP !== 'undefined' && AAR_SNAP) Object.keys(AAR_SNAP.roleUsers || {}).forEach(function (rid) { AAR_SNAP.roleUsers[rid] = AAR_SNAP.roleUsers[rid].filter(function (u) { return u.emp !== emp; }); }); if (typeof aarPersist === 'function') aarPersist(); }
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
    // 등록 폼
    + '.adm-form input.aus-ro{background:#f3f5f9;color:#475569}'
    + '.aus-edbar{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:10px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;font-size:13.5px;color:#92400e}.aus-edbar b{color:#78350f}'
    + '.aus-edtable{table-layout:fixed;width:100%}.aus-edtable td,.aus-edtable th{padding-left:5px;padding-right:5px}.aus-edtable td{vertical-align:top;padding-top:8px;padding-bottom:8px}.aus-edtable .aus-in{width:100%;min-width:0;padding:5px 7px;font-size:13px}.aus-edtable{min-width:1180px}.aus-edtable th:nth-child(1){width:4%}.aus-edtable th:nth-child(2){width:8%}.aus-edtable th:nth-child(3){width:8%}.aus-edtable th:nth-child(4){width:11%}.aus-edtable th:nth-child(5){width:7%}.aus-edtable th:nth-child(6){width:7%}.aus-edtable th:nth-child(7){width:13%}.aus-edtable th:nth-child(8){width:10%}.aus-edtable th:nth-child(9){width:8%}.aus-edtable th:nth-child(10){width:8%}.aus-edtable th:nth-child(11){width:8%}.aus-edtable th:nth-child(12){width:8%}.aus-edtable tr.aus-lock td{color:#64748b;vertical-align:middle}.aus-edtable .aus-err{font-size:11.5px}.aus-edtable th .req{color:#dc2626}'
    + '.aus-edtable tr.aus-new td{background:#f0f9ff}.aus-edtable td.aus-stick{vertical-align:middle}.aus-edtable tr.aus-del td{background:#fef2f2;opacity:.75}.aus-edtable tr.aus-del .aus-in{text-decoration:line-through}.aus-del-tag{color:#b91c1c;font-size:12px;font-weight:700}'
    + '.aas-dt .req{color:#dc2626;margin-left:2px}.aus-new-guide{margin:14px 20px 0;padding:9px 12px;border-radius:8px;background:#f8fafc;color:#475569;font-size:13px;line-height:1.6}'
    + '.aus-editing{display:inline-block;margin-left:6px;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e;vertical-align:2px}'
    + '.aus-pop-edit{border-color:#93c5fd;background:#f8fbff}.aus-in{width:100%;padding:6px 9px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:14px;box-sizing:border-box}.aus-in.aus-bad{border-color:#dc2626}'
    + '.aus-err{color:#dc2626;font-size:12.5px;min-height:0;margin-top:3px}.aus-err:empty{display:none}.adm-form input.aus-bad{border-color:#dc2626!important}'
    + '.aus-login{align-items:center}.aus-login input{flex:1;min-width:0}.aus-suffix{color:#475569;font-size:13.5px;white-space:nowrap}.aus-login .adm-btn:disabled{opacity:.45;cursor:default}'
    + '.aus-off{display:inline-block;margin-left:4px;font-size:11.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#fee2e2;color:#b91c1c;vertical-align:1px}'
    + '.aus-srct{font-size:12px;color:var(--sk-muted,#64748b);margin-left:2px;white-space:nowrap}.aas-nowrap td.aus-gb{white-space:normal;min-width:96px;max-width:120px;line-height:1.7}'
    + '.aus-src{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}'
    + '.aus-src.hr{background:#e0f2fe;color:#0369a1}.aus-src.own{background:#fef3c7;color:#92400e}'
    + '.adm-pill.amber{background:#fef3c7;color:#92400e}.adm-pill.blue{background:#dbeafe;color:#1e40af}'
    + '.aus-pop{display:flex;gap:16px;padding:16px 20px;flex-wrap:wrap}.aus-pop-col{flex:1 1 280px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:12px 14px}'
    + '.aus-pop-h{font-weight:700;font-size:13.5px;margin-bottom:10px;display:flex;gap:6px;align-items:center}';
  document.head.appendChild(st);
})();
