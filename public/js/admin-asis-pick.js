// ════ 관리자 공통 — 사람 고르기 팝업(구성원 검색) [2026.12.23 남주] ════
// 사람을 고르는 팝업 5곳을 이 하나로 같이 씀 — 모양 · 동작이 화면마다 달랐던 것(결재자 지정 · IP 소유자 · 메일 수신자 ·
// 운영 알림 수신자 · 권한 그룹 사용자 추가)을 AS-IS 구성원 검색(BizBaseMemberSearchPopup) 모양 하나로 맞춤.
//   · 위: 조회 이름 / 사번 + 검색칸 [검색] · (권한 그룹 사용자 추가만) [직책자만 보기] — AS-IS [직책자 추가] 버튼 기능
//   · 왼쪽: 조직 트리(전체 · 본부 · 팀 · 맨 아래 '조직 없음' = 직접 등록 계정). 인원 수는 안 보여 줌(팝업은 단순하게)
//   · 가운데: 표 20명씩 — 칸은 AS-IS 팝업 열을 모두 담음(2026.12.23 칸 단위 대조)
//       기본: No · 이름 · 사번 · 직위 · 직책 · P레벨 · 부서            (AS-IS BizBaseMemberSearchPopup: 이름 · 사번 · 직책 · P레벨 · 부서, 직위는 카드)
//       group 주면 맨 앞 '권한 그룹'                                  (AS-IS BizBaseUserSearchByRolePopup · BizBaseRoleMultiSelectPopup '역할')
//       typeFilter 주면 '구분' · '이메일'                              (AS-IS BaseUserSearchPopup '사용자 유형' · '이메일', 유형은 12/08 구분 HR / 직접 등록으로)
//      + 쪽 번호(1쪽뿐이어도 늘 보임)
//   · 표 위 카드: 마지막으로 누른 사람의 이름 · 직위 · 부서 · 이메일 · 전화 — AS-IS 구성원 검색 팝업의 선택자 카드(12/23 되살림)
//   · (권한 그룹 사용자 추가만) 구분 전체 / HR / 직접 등록 — 12/08 정한 거르기(AS-IS 사용자 추가 팝업의 '사용자유형' 자리)
//   · (권한 그룹 안 사람만 고를 때) 표에 권한 그룹 열 — AS-IS BizBaseUserSearchByRolePopup '역할' 열
//   · 한 명 고르기: 줄을 누르면 고름 · 두 번 누르면 바로 선택 / 여러 명 고르기: 체크 칸 + 고른 사람 칩 + [선택 (N명)]
// API: GET /users (사용자 탭 2번) — koreanName · employeeNo · organizationId · sourceType(조직 없음 = DIRECT) · leaderOnly · size · page
//
// admPickOpen({
//   title,                 // 팝업 제목
//   multi,                 // true = 여러 명
//   sel,                   // 여러 명일 때 처음 고른 사번 [ ]
//   leader,                // true = [직책자만 보기] 체크 칸
//   typeFilter,            // true = 구분(전체 / HR / 직접 등록) 거르기
//   group,                 // 권한 그룹 이름 — 주면 표에 '권한 그룹' 열(people 와 함께)
//   people,                // 고를 사람을 정해 주면(권한 그룹 안 사람 · 그 조직 사람) 트리 없이 그 사람들만
//   block,                 // function(사람) → 못 고르는 이유 문자열(예: '이미 있음') 또는 ''
//   clear,                 // { label, fn } — 왼쪽 아래 버튼(예: 결재자 '지정 해제')
//   ok,                    // function(한 명: 사람 / 여러 명: [사람]) — 팝업을 닫은 뒤 부름
//   cancel                 // function() — 닫을 때
// })
var ADM_PICK = null, ADM_PICK_SIZE = 20;
var ADM_PICK_NO_ORG = '조직 없음';
// P레벨 — 목업 예시값(직위로 정함). 실제는 사람마다 HR 값(AS-IS priceCode)
var ADM_PICK_PLV = { '수석': 'P8', '책임': 'P6', '선임': 'P4', '사원': 'P2' };
function admPickPlv(pos) { return ADM_PICK_PLV[pos] || ''; }
function admPickE(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
// 사람 목록 = 사용자 탭 한 목록(HR 구성원 + 직접 등록 계정). 없으면 HR 구성원
function admPickAll() {
  if (typeof ausAll === 'function') return ausAll().filter(function (r) { return !(typeof ausIsOff === 'function' && ausIsOff(r)); })
    .map(function (r) { return { emp: r.emp, name: r.name, dept: r.dept || '', pos: r.pos || '', duty: r.duty || '', plv: admPickPlv(r.pos), type: r.src || 'HR', email: r.email || '', phone: r.phone || '' }; });
  return ((typeof AAS !== 'undefined' && AAS.member) || []).map(function (m) { return { emp: m.emp, name: m.name, dept: m.dept || '', pos: m.pos || '', duty: m.duty || '', plv: admPickPlv(m.pos), type: 'HR' }; });
}
function admPickPerson(emp) { return admPickAll().find(function (x) { return x.emp === emp; }) || null; }
function admPickOrgs() { return ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).filter(function (o) { return o.lv > 0; }); }
function admPickInOrg(p, org) {
  if (!org || org === '전체') return true;
  if (org === ADM_PICK_NO_ORG) return p.type === '직접 등록';
  if (p.dept === org) return true;
  var d = admPickOrgs().find(function (o) { return o.name === p.dept; });
  return !!(d && d.up === org);
}
function admPickOpen(o) {
  ADM_PICK = { o: o, by: 'name', q: '', qOn: '', org: '전체', leader: false, type: '', pg: 1, pick: null, last: null, sel: (o.sel || []).slice(), items: [] };
  admPickRender();
}
function admPickBy(v) { ADM_PICK.by = v; }
function admPickSearch() {
  var el = document.getElementById('adm-pick-q'); ADM_PICK.q = el ? el.value : ADM_PICK.q;
  ADM_PICK.qOn = (ADM_PICK.q || '').trim(); ADM_PICK.pick = null; ADM_PICK.pg = 1; admPickRender();
}
function admPickOrg(name) { var P = ADM_PICK; P.org = name; P.q = ''; P.qOn = ''; P.pick = null; P.pg = 1; admPickRender(); }
function admPickType(v) { ADM_PICK.type = v; ADM_PICK.pick = null; ADM_PICK.pg = 1; admPickRender(); }
function admPickLeader(on) { ADM_PICK.leader = on; ADM_PICK.pick = null; ADM_PICK.pg = 1; admPickRender(); }
function admPickGo(n) { ADM_PICK.pg = Number(n) || 1; admPickRender(); }
// 줄 누르기 — 한 명: 고름 / 여러 명: 넣고 빼기
function admPickRow(n) {
  var P = ADM_PICK, p = P.items[n]; if (!p) return;
  P.last = p.emp;   // 카드는 못 고르는 사람도 보여 줌
  if (P.o.block && P.o.block(p)) { admPickRender(); return; }
  if (P.o.multi) { var k = P.sel.indexOf(p.emp); if (k >= 0) P.sel.splice(k, 1); else P.sel.push(p.emp); }
  else P.pick = n;
  admPickRender();
}
function admPickDrop(emp) { var s = ADM_PICK.sel, k = s.indexOf(emp); if (k >= 0) s.splice(k, 1); admPickRender(); }
// 머리 체크 = 지금 쪽에 보이는 사람 모두
function admPickPage(on) {
  var P = ADM_PICK, from = (P.pg - 1) * ADM_PICK_SIZE;
  P.items.slice(from, from + ADM_PICK_SIZE).forEach(function (p) {
    if (P.o.block && P.o.block(p)) return;
    var k = P.sel.indexOf(p.emp); if (on && k < 0) P.sel.push(p.emp); if (!on && k >= 0) P.sel.splice(k, 1);
  });
  admPickRender();
}
function admPickOk() {
  var P = ADM_PICK, res;
  if (P.o.multi) res = P.sel.map(function (e) { return admPickFind(e) || { emp: e, name: e }; });
  else { res = P.pick != null ? P.items[P.pick] : null; if (!res) { admToast('선택된 항목이 없습니다.'); return; } }
  if (P.o.multi && !res.length) { admToast('선택된 항목이 없습니다.'); return; }
  // 먼저 닫고 부름 — 메일 · 운영처럼 팝업 위에서 연 경우 ok 가 원래 팝업을 다시 그림
  ADM_PICK = null; admCloseModal();
  if (P.o.ok) P.o.ok(res);
}
function admPickClose() { var P = ADM_PICK; ADM_PICK = null; admCloseModal(); if (P && P.o.cancel) P.o.cancel(); }
function admPickClear() { var P = ADM_PICK; ADM_PICK = null; admCloseModal(); if (P && P.o.clear) P.o.clear.fn(); }
function admPickFind(emp) { var P = ADM_PICK; return (P.o.people || []).find(function (x) { return x.emp === emp; }) || admPickPerson(emp); }
// 쪽 번호 — 1쪽뿐이어도 늘 보임
function admPickPager(page, last) {
  last = Math.max(1, last);
  if (typeof apbPager === 'function') return apbPager('admPickGo', page, last);
  var b = function (t, n, dis, on) { return '<button class="abd-pg' + (on ? ' on' : '') + '"' + (dis ? ' disabled' : ' onclick="admPickGo(' + n + ')"') + '>' + t + '</button>'; };
  var nums = ''; for (var n = Math.max(1, page - 2); n <= Math.min(last, page + 2); n++) nums += b(n, n, false, n === page);
  return '<div class="abd-pager">' + b('«', 1, page === 1) + b('‹', page - 1, page === 1) + nums + b('›', page + 1, page === last) + b('»', last, page === last) + '</div>';
}
function admPickRender() {
  var P = ADM_PICK, o = P.o, fixed = !!o.people, E = admPickE;
  var src = fixed ? o.people : admPickAll();
  var items = src.filter(function (p) {
    if (P.leader && (!p.duty || p.duty === '팀원')) return false;
    if (P.type && (p.type || 'HR') !== P.type) return false;
    if (P.qOn) return String(P.by === 'emp' ? p.emp : p.name).indexOf(P.qOn) >= 0;
    return fixed || admPickInOrg(p, P.org);
  });
  P.items = items;
  var last = Math.max(1, Math.ceil(items.length / ADM_PICK_SIZE)); if (P.pg > last) P.pg = last;
  var from = (P.pg - 1) * ADM_PICK_SIZE, part = items.slice(from, from + ADM_PICK_SIZE);
  var radio = '<span class="aav-pop-lbl">조회</span>' + [['name', '이름'], ['emp', '사번']].map(function (x) {
    return '<label class="aav-pop-radio"><input type="radio" name="adm-pick-by"' + (P.by === x[0] ? ' checked' : '') + ' onchange="admPickBy(\'' + x[0] + '\')"> ' + x[1] + '</label>';
  }).join('');
  var leader = o.leader ? '<label class="apk-leader"><input type="checkbox"' + (P.leader ? ' checked' : '') + ' onclick="admPickLeader(this.checked)"> 직책자만 보기 <span class="adm-muted">(팀원 빼고)</span></label>' : '';
  var type = o.typeFilter ? '<label class="apk-type">구분 <select class="adm-filter" onchange="admPickType(this.value)">' + [['', '전체'], ['HR', 'HR'], ['직접 등록', '직접 등록']].map(function (x) {
    return '<option value="' + x[0] + '"' + (P.type === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' : '';
  var grp = !!o.group;
  var cp = P.last ? admPickFind(P.last) : null;
  var card = '<div class="aav-pop-card apk-card">' + (cp
    ? '<div><b>' + E(cp.name) + '</b> ' + E(cp.pos || '') + '<div class="adm-muted">' + E(cp.dept || (cp.type === '직접 등록' ? '조직 없음 (직접 등록)' : '-')) + '</div></div><div class="aav-pop-card-r"><span>' + E(cp.email || '-') + '</span><span>' + E(cp.phone || '-') + '</span></div>'
    : '<span class="adm-muted">목록에서 사람을 누르면 이름 · 부서 · 이메일 · 전화가 여기 보입니다.</span>') + '</div>';
  var tree = fixed ? '' : '<div class="aav-pop-tree">' + [{ name: '전체', lv: 0 }].concat(admPickOrgs(), [{ name: ADM_PICK_NO_ORG, lv: 0, none: true }]).map(function (g) {
    var on = !P.qOn && P.org === g.name;
    return '<button class="aav-tree-i' + (g.lv ? ' lv' + g.lv : '') + (g.none ? ' apk-noorg' : '') + (on ? ' on' : '') + '" onclick="admPickOrg(\'' + E(g.name).replace(/'/g, "\\'") + '\')">' + (g.lv ? E(g.name) : '<b>' + E(g.name) + '</b>') + '</button>';
  }).join('') + '</div>';
  var tf = !!o.typeFilter;
  var cols = (o.multi ? 1 : 0) + 7 + (grp ? 1 : 0) + (tf ? 2 : 0);
  var pageOn = o.multi && part.length && part.every(function (p) { return (o.block && o.block(p)) || P.sel.indexOf(p.emp) >= 0; });
  var rows = part.length ? part.map(function (p, k) {
    var n = from + k, why = o.block ? o.block(p) : '', on = o.multi ? P.sel.indexOf(p.emp) >= 0 : n === P.pick;
    return '<tr class="aav-pr' + (on ? ' on' : '') + (why ? ' apk-off' : '') + '"' + (why ? '' : ' onclick="admPickRow(' + n + ')"' + (o.multi ? '' : ' ondblclick="admPickRow(' + n + ');admPickOk()"')) + '>'
      + (o.multi ? '<td class="apk-ck"><input type="checkbox"' + (on ? ' checked' : '') + (why ? ' disabled' : ' onclick="event.stopPropagation();admPickRow(' + n + ')"') + '></td>' : '')
      + '<td class="num adm-muted">' + (n + 1) + '</td>' + (grp ? '<td>' + E(o.group) + '</td>' : '') + (tf ? '<td>' + E(p.type || 'HR') + '</td>' : '') + '<td><b>' + E(p.name) + '</b>' + (why ? ' <span class="apk-why">' + E(why) + '</span>' : '') + '</td><td class="adm-code">' + E(p.emp) + '</td>'
      + '<td>' + E(p.pos || '') + '</td><td>' + E(p.duty || '') + '</td><td>' + E(p.plv || '') + '</td><td>' + E(p.dept || (p.type === '직접 등록' ? '조직 없음 (직접 등록)' : '')) + '</td>'
      + (tf ? '<td class="adm-muted">' + E(p.email || '') + '</td>' : '') + '</tr>';
  }).join('') : '<tr><td colspan="' + cols + '" class="aas-empty">' + (fixed && !src.length ? '고를 수 있는 사람이 없습니다.' : '조회된 데이터가 없습니다.') + '</td></tr>';
  var head = '<tr>' + (o.multi ? '<th class="apk-ck"><input type="checkbox"' + (pageOn ? ' checked' : '') + ' onclick="admPickPage(this.checked)" aria-label="이 쪽 모두"></th>' : '') + '<th class="num">No</th>' + (grp ? '<th>권한 그룹</th>' : '') + (tf ? '<th>구분</th>' : '') + '<th>이름</th><th>사번</th><th>직위</th><th>직책</th><th>P레벨</th><th>부서</th>' + (tf ? '<th>이메일</th>' : '') + '</tr>';
  var bottom;
  if (o.multi) {
    var chips = P.sel.map(function (e) { var p = admPickFind(e); return '<span class="apk-chip">' + E(p ? p.name : e) + '<button onclick="admPickDrop(\'' + E(e) + '\')" aria-label="빼기">✕</button></span>'; }).join('');
    bottom = '<div class="apk-picked"><b>고른 사람 ' + P.sel.length + '명</b>' + (chips || '<span class="adm-muted">목록에서 눌러 고르세요. 여러 쪽에서 여러 명 고를 수 있습니다.</span>') + '</div>';
  } else {
    var it = P.pick != null ? items[P.pick] : null;
    bottom = '<input class="aav-pop-picked" readonly value="' + E(it ? it.name + ' (' + it.emp + ')' : '') + '" placeholder="목록에서 고르세요 (두 번 누르면 바로 선택)">';
  }
  admModal('<div class="adm-modal aav-pop-wide apk-modal"><div class="adm-modal-head"><b>' + E(o.title || '구성원 검색') + '</b><button class="adm-modal-x" onclick="admPickClose()">✕</button></div>'
    + '<div class="aav-pop"><div class="aav-pop-top">' + radio + type + leader + '<div class="aav-pop-q"><input id="adm-pick-q" maxlength="50" value="' + E(P.q) + '" placeholder="' + (P.by === 'emp' ? '사번' : '이름') + ' 검색" onkeydown="if(event.key===\'Enter\')admPickSearch()"><button class="adm-btn" onclick="admPickSearch()">검색</button></div></div>'
    + '<div class="aav-pop-body">' + tree + '<div class="aav-pop-main">' + card + '<div class="aav-pop-grid"><table class="adm-table aas-table"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' + admPickPager(P.pg, last) + '</div></div>'
    + bottom + '</div>'
    + '<div class="adm-modal-foot">' + (o.clear ? '<button class="adm-btn" style="margin-right:auto" onclick="admPickClear()">' + E(o.clear.label) + '</button>' : '')
    + '<button class="adm-btn" onclick="admPickClose()">취소</button><button class="adm-btn pri" onclick="admPickOk()">선택' + (o.multi ? ' (' + P.sel.length + '명)' : '') + '</button></div></div>');
  var g = document.querySelector('.apk-modal .aav-pop-grid'); if (g) g.scrollTop = 0;
  setTimeout(function () { var q = document.getElementById('adm-pick-q'); if (q && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 20);
}
(function admPickStyle() {
  if (document.getElementById('adm-pick-style')) return;
  var st = document.createElement('style'); st.id = 'adm-pick-style';
  st.textContent = ''
    + '.apk-modal .aav-pop-main .abd-pager{margin:4px 0 0}'
    + '.apk-leader{display:inline-flex;gap:5px;align-items:center;font-size:13.5px;font-weight:700;color:#334155;cursor:pointer}'
    + '.apk-type{display:inline-flex;gap:6px;align-items:center;font-size:13.5px;font-weight:700;color:#334155}'
    + '.apk-card{display:flex;justify-content:space-between;gap:12px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:8px 12px;font-size:13.5px;margin-bottom:6px;min-height:46px;align-items:center}.apk-card .aav-pop-card-r{display:flex;flex-direction:column;align-items:flex-end;color:#475569;font-size:13px}'
    + '.apk-ck{width:34px;text-align:center}'
    + '.apk-off td{color:#94a3b8;cursor:not-allowed}.apk-off td b{color:#94a3b8}'
    + '.apk-why{font-size:12px;font-weight:700;color:#64748b;background:#f1f5f9;border-radius:999px;padding:1px 8px;margin-left:4px}'
    + '.apk-noorg{border-top:1px solid var(--sk-border,#e5e7eb) !important;margin-top:4px;border-radius:0 0 6px 6px}'
    + '.apk-picked{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;padding:8px 10px;border:1px solid var(--sk-border,#e5e7eb);border-radius:8px;max-height:84px;overflow:auto;font-size:13px}'
    + '.apk-chip{display:inline-flex;align-items:center;gap:4px;background:#fff;border:1px solid #cfe0fb;border-radius:999px;padding:3px 6px 3px 10px;font-size:13px}'
    + '.apk-chip button{border:0;background:none;color:#94a3b8;cursor:pointer;font-size:11px;padding:0 3px}.apk-chip button:hover{color:#c40025}';
  document.head.appendChild(st);
})();
