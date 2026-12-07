// ════════════════════════════════════════════════════════════════
//  관리자 > 코드 · 단가 관리 > [공통코드] 탭 — [2026.12.01 남주]
//  AS-IS: base-front src/views/admin/category/CategoryManagement.vue ("분류체계 관리")
//  수진 admin.js 의 admCodeHtml(대 · 중 · 소 3단계)을 admSectionBody 데코레이터로 덮는다(admin.js 는 고치지 않음).
//
//  바꾼 것
//   · 3단계 → 2단계: 왼쪽 = 목록(AS-IS 최상위, 다른 화면이 부르는 단위 · 예: 국가_코드) / 오른쪽 = 그 목록의 값
//     (AS-IS 는 단계 제한 없는 트리지만, 프론트 소스에서 부르는 곳은 '목록' 또는 '목록.값' 2단계뿐 — 제 해석)
//   · 서비스 구분 칸 없음(현업: 서비스가 하나로 통일됨). 목업의 2 · 4 · 6자리 숫자 코드도 없앰(AS-IS 에 없는 값)
//   · AS-IS 칸: ID · 항목명 · 식별자 · AS-IS 코드 · 정렬순서 · 사용 · 설명 (AS-IS '미사용' 체크 → '사용')
//   · 평소엔 보기 전용, [수정] → 표에서 바로 고치고 [저장] 한 번(사용자 · IP 탭과 같은 흐름). 바뀐 건수 · 고친 칸 표시
//   · 식별자: 새 항목은 항목명에서 자동(AS-IS 규칙: 특수문자 → _, 값 = 목록식별자.이름), 저장 뒤에는 고칠 수 없음
//   · 지우기: 저장된 항목은 지우지 않고 '사용'을 끔(다른 화면이 쓰는 코드라). 저장 전 새 항목만 [삭제]
//   · 조회: 검색칸 하나(항목명 · 식별자 · AS-IS 코드 · 설명) + 사용여부. [엑셀]
//  [2026.12.07] UX 점검 — 건수 · 목록 개수 · 안내 글자 진하게(대비 4.5:1 이상) · AS-IS 코드 13px · 수정 모드 식별자 한 줄(다른 입력칸 너비를 줄임) ·
//    선택 입력칸 안의 '선택' 글자 없앰(드롭다운처럼 읽힘 — 필수 칸은 칸 이름의 * 로 구분) · 사용 안 함 목록 · 값 글자도 대비 기준 이상
// ════════════════════════════════════════════════════════════════

var ACO_KEY = 'aco-v1';
var ACO = { groups: [], items: [] };
var ACO_SEL = null;            // 고른 목록 id
var ACO_ED = null;             // 수정 중: { groups, items, err: { 'g12' | 'i34': { 칸: 메시지 } } }
var acoDraft = { q: '', use: '' }, acoQ = { q: '', use: '' };

// AS-IS onGridAfterEdit: 항목명의 특수문자 · 띄어쓰기를 _ 로 바꿔 이름(name)을 만들고, 식별자 = 상위식별자.이름
function acoName(t) { return String(t || '').trim().replace(/[{}[\]/?.,;:|)*~`!^\-+<>@#$%&\\=('" ]/g, '_'); }
function acoE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }

(function acoLoad() {
  var s = null; try { s = JSON.parse(localStorage.getItem(ACO_KEY) || 'null'); } catch (e) {}
  if (s && s.groups) { ACO = s; return; }
  // 처음: 수진 목업 데이터(ADM_DEFAULTS.code — ADM 은 페이지 로드 뒤에 채워짐)의 중분류 → 목록, 소분류 → 값 으로 옮김
  var id = 0, byL2 = {};
  ((typeof ADM_DEFAULTS !== 'undefined' && ADM_DEFAULTS.code) || []).forEach(function (r) {
    var g = byL2[r.l2];
    if (!g) { g = byL2[r.l2] = { id: ++id, title: r.l2name, identity: acoName(r.l2name), note: '', sort: ACO.groups.length + 1, used: true }; ACO.groups.push(g); }
    var m = /업무코드\s*(\S+)/.exec(r.note || '');
    ACO.items.push({ id: ++id, gid: g.id, title: r.name, identity: g.identity + '.' + acoName(r.name), code: m ? m[1] : '',
      sort: ACO.items.filter(function (x) { return x.gid === g.id; }).length + 1, used: r.use !== '미사용', note: m ? '' : (r.note || '') });
  });
  // AS-IS 소스에서 확인된 목록 예시(값 · AS-IS 코드는 소스에 나온 것만)
  var org = { id: ++id, title: '조직 유형 코드', identity: '조직_유형_코드', note: 'SG&A 조직의 조직 유형', sort: ACO.groups.length + 1, used: true };
  ACO.groups.push(org);
  [['부문', 'CI0050.1796'], ['사업부', 'CI0050.4043'], ['담당', 'CI0050.6907'], ['본부', ''], ['팀', '']].forEach(function (x, n) {
    ACO.items.push({ id: ++id, gid: org.id, title: x[0], identity: org.identity + '.' + acoName(x[0]), code: x[1], sort: n + 1, used: true, note: '' });
  });
})();
function acoPersist() { try { localStorage.setItem(ACO_KEY, JSON.stringify(ACO)); } catch (e) {} }

function acoData() { return ACO_ED || ACO; }
function acoGroup(id) { return acoData().groups.find(function (g) { return g.id === id; }); }
function acoItemsOf(gid) { return acoData().items.filter(function (x) { return x.gid === gid; }).sort(function (a, b) { return (Number(a.sort) || 0) - (Number(b.sort) || 0) || a.id - b.id; }); }
function acoSortedGroups() { return acoData().groups.slice().sort(function (a, b) { return (Number(a.sort) || 0) - (Number(b.sort) || 0) || a.id - b.id; }); }
function acoNextId() { var d = acoData(); return Math.max.apply(null, d.groups.concat(d.items).map(function (x) { return x.id; }).concat([0])) + 1; }
function acoOrig(kind, id) { return (kind === 'g' ? ACO.groups : ACO.items).find(function (x) { return x.id === id; }); }
// 새 항목의 식별자는 항목명을 따라 바뀜(저장 전까지)
function acoIdent(kind, o) {
  if (!o._new) return o.identity;
  if (kind === 'g') return acoName(o.title);
  var g = acoGroup(o.gid); return (g ? acoIdent('g', g) : '') + '.' + acoName(o.title);
}

// ── 조회 ──
function acoHas(o, w) { return !w || [o.title, acoIdent(o.gid ? 'i' : 'g', o), o.code, o.note].some(function (v) { return String(v || '').toLowerCase().indexOf(w) >= 0; }); }
function acoUseOk(o) { return !acoQ.use || (acoQ.use === 'Y' ? o.used : !o.used); }
function acoView() {   // { groups: [{ g, items, hit }] } — 조건에 맞는 값이 있거나 목록 자체가 맞는 목록만
  var w = String(acoQ.q || '').trim().toLowerCase(), on = !!(w || acoQ.use);
  var out = [];
  acoSortedGroups().forEach(function (g) {
    var all = acoItemsOf(g.id);
    if (!on || g._new) { out.push({ g: g, items: all, hit: all.length }); return; }
    var gHit = w && acoHas(g, w);
    var items = all.filter(function (x) { return acoUseOk(x) && (gHit || acoHas(x, w)); });
    if (items.length || (gHit && acoUseOk(g))) out.push({ g: g, items: items, hit: items.length });
  });
  return { list: out, on: on };
}
function acoSet(k, v) { acoDraft[k] = v; }
function acoSearch() { acoQ = JSON.parse(JSON.stringify(acoDraft)); asiteRender(); }
function acoReset() { acoDraft = { q: '', use: '' }; acoQ = { q: '', use: '' }; asiteRender(); }
function acoPick(id) { ACO_SEL = id; asiteRender(); }
function acoExcel() { admToast('목업: 지금 조회 조건의 공통코드를 엑셀(category_excel.xlsx)로 내려받습니다.'); }

// ── 수정 모드 ──
function acoEditStart() { ACO_ED = { groups: JSON.parse(JSON.stringify(ACO.groups)), items: JSON.parse(JSON.stringify(ACO.items)), err: {} }; asiteRender(); }
function acoEdCancel() { ACO_ED = null; if (ACO_SEL != null && !acoGroup(ACO_SEL)) ACO_SEL = null; asiteRender(); }
function acoEdAddGroup() {
  var g = { id: acoNextId(), _new: true, title: '', identity: '', note: '', sort: acoSortedGroups().reduce(function (m, x) { return Math.max(m, Number(x.sort) || 0); }, 0) + 1, used: true };
  ACO_ED.groups.push(g); ACO_SEL = g.id; asiteRender();
  setTimeout(function () { var el = document.getElementById('aco-g-title'); if (el) el.focus(); }, 30);
}
function acoEdAddItem() {
  if (ACO_SEL == null) return;
  var x = { id: acoNextId(), _new: true, gid: ACO_SEL, title: '', identity: '', code: '', sort: acoItemsOf(ACO_SEL).reduce(function (m, y) { return Math.max(m, Number(y.sort) || 0); }, 0) + 1, used: true, note: '' };
  ACO_ED.items.push(x); asiteRender();
  setTimeout(function () { var el = document.getElementById('aco-i-' + x.id + '-title'); if (el) el.focus(); }, 30);
}
function acoEdObj(kind, id) { return (kind === 'g' ? ACO_ED.groups : ACO_ED.items).find(function (x) { return x.id === id; }); }
function acoEdSet(kind, id, k, v, el) {
  var o = acoEdObj(kind, id); if (!o) return;
  o[k] = k === 'used' ? !!v : v;
  var e = ACO_ED.err[kind + id]; if (e && e[k]) { delete e[k]; if (el) { el.classList.remove('aco-bad'); var m = el.nextElementSibling; if (m && m.classList.contains('aco-err')) m.remove(); } }
  if (el && !o._new) { var cell = el.closest('td,.aco-gf'); if (cell) cell.classList.toggle('aco-chg', acoFieldChg(kind, o, k)); }
  if (o._new && k === 'title') {   // 새 항목 식별자 미리 보기
    if (kind === 'g') acoItemsOf(id).concat([o]).forEach(function (y) { var t = document.getElementById('aco-id-' + (y === o ? 'g' : 'i') + y.id); if (t) t.textContent = acoIdent(y === o ? 'g' : 'i', y) || '항목명을 넣으면 자동'; });
    else { var t = document.getElementById('aco-id-i' + id); if (t) t.textContent = acoIdent('i', o); }
    if (kind === 'g') { var s = document.querySelector('.aco-side .aas-tree-i.on .aco-gname'); if (s) s.textContent = v || '(새 목록)'; }
  }
  var c = document.getElementById('aco-ed-cnt'); if (c) c.textContent = acoDirty();
}
function acoFieldChg(kind, o, k) { var a = acoOrig(kind, o.id); return !!a && String(a[k] == null ? '' : a[k]) !== String(o[k] == null ? '' : o[k]); }
var ACO_FIELDS = { g: ['title', 'note', 'sort', 'used'], i: ['title', 'code', 'sort', 'used', 'note'] };
function acoChanged(kind, o) { return o._new || ACO_FIELDS[kind].some(function (k) { return acoFieldChg(kind, o, k); }); }
function acoDirty() {
  if (!ACO_ED) return 0;
  return ACO_ED.groups.filter(function (g) { return acoChanged('g', g); }).length + ACO_ED.items.filter(function (x) { return acoChanged('i', x); }).length;
}
function acoEdDel(kind, id) {   // 저장 전 새 항목만
  if (kind === 'g') { ACO_ED.groups = ACO_ED.groups.filter(function (g) { return g.id !== id; }); ACO_ED.items = ACO_ED.items.filter(function (x) { return x.gid !== id; }); if (ACO_SEL === id) ACO_SEL = null; }
  else ACO_ED.items = ACO_ED.items.filter(function (x) { return x.id !== id; });
  asiteRender();
}
function acoEdSave() {
  var err = {}, firstG = null, REQ = '※ 필수 항목입니다.';
  var put = function (kind, o, k, m) { (err[kind + o.id] = err[kind + o.id] || {})[k] = m; if (firstG == null) firstG = kind === 'g' ? o.id : o.gid; };
  var seen = {};
  ACO_ED.groups.forEach(function (g) { if (!g._new) seen[g.identity] = 1; });
  ACO_ED.items.forEach(function (x) { if (!x._new) seen[x.identity] = 1; });
  acoSortedGroups().forEach(function (g) {
    if (!String(g.title).trim()) put('g', g, 'title', REQ);
    else if (g._new) { var gi = acoIdent('g', g); if (seen[gi]) put('g', g, 'title', '※ 같은 식별자(' + gi + ')가 이미 있습니다.'); seen[gi] = 1; }
    if (String(g.sort).trim() !== '' && !/^\d+$/.test(String(g.sort).trim())) put('g', g, 'sort', '※ 0 이상 숫자');
    acoItemsOf(g.id).forEach(function (x) {
      if (!String(x.title).trim()) put('i', x, 'title', REQ);
      else if (x._new && String(g.title).trim()) { var ii = acoIdent('i', x); if (seen[ii]) put('i', x, 'title', '※ 같은 식별자가 이미 있습니다.'); seen[ii] = 1; }
      if (String(x.sort).trim() !== '' && !/^\d+$/.test(String(x.sort).trim())) put('i', x, 'sort', '※ 0 이상 숫자');
    });
  });
  ACO_ED.err = err;
  if (firstG != null) { ACO_SEL = firstG; asiteRender(); admToast('입력 내용을 확인해 주세요.'); return; }
  var n = acoDirty();
  if (!n) { ACO_ED = null; asiteRender(); admToast('바뀐 내용이 없습니다.'); return; }
  var clean = function (kind, o) {
    var c = JSON.parse(JSON.stringify(o));
    c.title = String(c.title).trim(); c.note = String(c.note || '').trim(); c.sort = String(c.sort).trim() === '' ? 0 : Number(c.sort);
    if (kind === 'i') c.code = String(c.code || '').trim();
    if (c._new) { c.identity = acoIdent(kind, o); delete c._new; }
    return c;
  };
  var groups = ACO_ED.groups.map(function (g) { return clean('g', g); }), items = ACO_ED.items.map(function (x) { return clean('i', x); });
  ACO = { groups: groups, items: items }; ACO_ED = null; acoPersist(); asiteRender();
  admToast('공통코드를 저장했습니다. (' + n + '건)');
}

// ── 화면 ──
function acoHtml() {
  var ed = !!ACO_ED, v = acoView(), d = acoDraft;
  if (!v.list.some(function (x) { return x.g.id === ACO_SEL; })) ACO_SEL = v.list.length ? v.list[0].g.id : null;
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>검색</label><input class="adm-search aco-q" placeholder="항목명 · 식별자 · AS-IS 코드 · 설명" value="' + acoE(d.q) + '" oninput="acoSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')acoSearch()"></div>'
    + '<div class="aas-sf"><label>사용여부</label><select class="adm-filter" onchange="acoSet(\'use\',this.value)">'
    + [['', '전체'], ['Y', '사용'], ['N', '사용 안 함']].map(function (o) { return '<option value="' + o[0] + '"' + (d.use === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="acoReset()">초기화</button><button class="adm-btn pri" onclick="acoSearch()">조회</button></div></div>';

  var E = ed ? ACO_ED.err : {};
  var side = v.list.map(function (x) {
    var g = x.g, bad = ed && (E['g' + g.id] || acoItemsOf(g.id).some(function (y) { return E['i' + y.id]; }));
    var chg = ed && (acoChanged('g', g) || acoItemsOf(g.id).some(function (y) { return acoChanged('i', y); }));
    return '<button class="aas-tree-i' + (g.id === ACO_SEL ? ' on' : '') + (g.used ? '' : ' aco-off') + '" onclick="acoPick(' + g.id + ')">'
      + '<span class="aco-gname">' + acoE(g.title || '(새 목록)') + '</span>'
      + '<span class="aco-gside">' + (bad ? '<i class="aco-dot red" title="고칠 칸이 있음"></i>' : chg ? '<i class="aco-dot" title="바뀐 것 있음"></i>' : '') + (g.used ? '' : '<em>사용 안 함</em>') + '<span class="adm-muted">' + x.hit + '</span></span></button>';
  }).join('') || '<div class="aco-empty-s">조건에 맞는 목록이 없습니다.</div>';
  var sideHtml = '<div class="aas-side aco-side"><div class="aas-side-h">목록 <span class="adm-muted">' + v.list.length + '</span></div>' + side
    + (ed ? '<div class="aco-side-add"><button class="adm-btn sm" onclick="acoEdAddGroup()">＋ 목록 추가</button></div>' : '') + '</div>';

  var bar = ed
    ? '<div class="adm-toolbar aas-bar aco-edbar"><b>수정 중</b><span>왼쪽 목록을 바꿔 가며 고친 뒤 [저장]을 한 번 누르세요.</span><span class="aas-sp"></span>'
      + '<span class="adm-muted">바뀐 것 <b id="aco-ed-cnt">' + acoDirty() + '</b>건</span>'
      + '<button class="adm-btn" onclick="acoEdCancel()">취소</button><button class="adm-btn pri" onclick="acoEdSave()">저장</button></div>'
    : '<div class="adm-toolbar aas-bar"><span class="adm-muted">목록 ' + v.list.length + '개 · 값 ' + v.list.reduce(function (s, x) { return s + x.hit; }, 0) + '개' + (v.on ? ' (조회 조건 적용)' : '') + '</span><span class="aas-sp"></span>'
      + '<button class="adm-btn" onclick="acoExcel()">엑셀</button><button class="adm-btn pri" onclick="acoEditStart()">수정</button></div>';

  var cur = v.list.find(function (x) { return x.g.id === ACO_SEL; });
  var main = cur ? acoGroupHtml(cur, ed, E) : '<div class="aco-none">' + (v.on ? '조건에 맞는 목록이 없습니다.' : '목록이 없습니다.' + (ed ? ' 왼쪽 [＋ 목록 추가]로 만드세요.' : '')) + '</div>';
  return '<div class="aco-wrap">' + search + bar + '<div class="aas-split aco-split">' + sideHtml + '<div class="aas-main">' + main + '</div></div>'
    + '<div class="adm-note">※ 왼쪽 <b>목록</b>(예: 국가_코드)을 고르면 오른쪽에 그 목록의 <b>값</b>이 나옵니다. 다른 화면은 <b>식별자</b>로 목록을 불러 고르기 칸에 씁니다 — 그래서 식별자는 항목명에서 자동으로 만들고 저장 뒤에는 바꿀 수 없습니다.<br>'
    + '※ 다른 화면이 쓰는 코드라 저장된 목록 · 값은 지우지 않고 <b>사용</b>을 끕니다(사용 안 함이면 고르기 칸에 안 나옴 — 제 해석). [삭제]는 저장 전 새 항목만 있습니다.</div></div>';
}
function acoGroupHtml(cur, ed, E) {
  var g = cur.g, ge = E['g' + g.id] || {};
  var inp = function (kind, o, k, ph, cls, w) {
    var m = (E[kind + o.id] || {})[k], chg = !o._new && acoFieldChg(kind, o, k);
    return '<input id="aco-' + (kind === 'g' ? 'g' : 'i-' + o.id) + '-' + k + '" class="aco-in' + (cls ? ' ' + cls : '') + (m ? ' aco-bad' : '') + '"' + (w ? ' style="width:' + w + '"' : '') + ' value="' + acoE(o[k] == null ? '' : o[k]) + '"' + (ph ? ' placeholder="' + ph + '"' : '')
      + ' oninput="acoEdSet(\'' + kind + '\',' + o.id + ',\'' + k + '\',this.value,this)">' + (m ? '<div class="aco-err">' + m + '</div>' : '');
  };
  var chk = function (kind, o) { return '<label class="aco-use"><input type="checkbox"' + (o.used ? ' checked' : '') + ' onclick="acoEdSet(\'' + kind + '\',' + o.id + ',\'used\',this.checked,this)"> 사용</label>'; };
  var pill = function (o) { return o.used ? '<span class="adm-pill green">사용</span>' : '<span class="adm-pill gray">사용 안 함</span>'; };
  var idCell = function (kind, o) {
    return o._new ? '<code id="aco-id-' + kind + o.id + '" class="aco-ident new" title="항목명에서 자동으로 만듦">' + acoE(acoIdent(kind, o) || '항목명을 넣으면 자동') + '</code>'
      : '<code class="aco-ident" title="다른 화면이 이 이름으로 부릅니다 — 바꿀 수 없음">' + acoE(o.identity) + '</code>';
  };
  var gf = function (label, body, k) { return '<div class="aco-gf' + (ed && k && !g._new && acoFieldChg('g', g, k) ? ' aco-chg' : '') + '"><em>' + label + '</em>' + body + '</div>'; };
  var head = '<div class="aco-ghead' + (g.used ? '' : ' off') + '">'
    + (ed ? gf('항목명 <span class="req">*</span>', inp('g', g, 'title', '예: 국가 코드', 'aco-gtitle'), 'title')
      : '<div class="aco-gtitle-v">' + acoE(g.title) + ' ' + pill(g) + '</div>')
    + gf('식별자', idCell('g', g))
    + gf('설명', ed ? inp('g', g, 'note', '', '', '240px') : '<span>' + acoE(g.note || '-') + '</span>', 'note')
    + gf('정렬순서', ed ? inp('g', g, 'sort', '', 'num', '64px') : '<span>' + acoE(g.sort) + '</span>', 'sort')
    + (ed ? gf('사용', chk('g', g), 'used') : '')
    + gf('ID', '<span class="adm-muted">' + (g._new ? '저장하면 생김' : g.id) + '</span>')
    + (ed && g._new ? '<button class="adm-btn sm del aco-gdel" onclick="acoEdDel(\'g\',' + g.id + ')">목록 삭제</button>' : '')
    + '</div>'
    + (g.used ? '' : '<div class="aco-notice">사용 안 함 목록입니다 — 아래 값도 다른 화면 고르기 칸에 나오지 않습니다(제 해석).</div>');
  var items = cur.items, ec = ed ? 8 : 7;
  var rows = items.length ? items.map(function (x) {
    var td = function (k, body) { return '<td' + (ed && !x._new && acoFieldChg('i', x, k) ? ' class="aco-chg"' : '') + '>' + body + '</td>'; };
    if (!ed) return '<tr class="' + (x.used ? '' : 'aas-ended') + '"><td class="num adm-muted">' + x.id + '</td><td><b>' + acoE(x.title) + '</b></td><td>' + idCell('i', x) + '</td>'
      + '<td class="adm-code">' + acoE(x.code || '-') + '</td><td class="num">' + acoE(x.sort) + '</td><td>' + pill(x) + '</td><td class="adm-muted">' + acoE(x.note || '-') + '</td></tr>';
    return '<tr class="' + (x._new ? 'aco-new' : '') + (x.used ? '' : ' aco-offrow') + '"><td class="num adm-muted">' + (x._new ? '-' : x.id) + '</td>'
      + td('title', inp('i', x, 'title', '필수')) + '<td>' + idCell('i', x) + '</td>' + td('code', inp('i', x, 'code', '')) + td('sort', inp('i', x, 'sort', '', 'num'))
      + td('used', chk('i', x)) + td('note', inp('i', x, 'note', ''))
      + '<td class="aco-act">' + (x._new ? '<button class="adm-btn sm del" onclick="acoEdDel(\'i\',' + x.id + ')">삭제</button>' : '') + '</td></tr>';
  }).join('') : '<tr><td colspan="' + ec + '" class="aas-empty">' + (ed ? '값이 없습니다. [＋ 값 추가]로 넣으세요.' : '값이 없습니다.') + '</td></tr>';
  var tbar = '<div class="aco-tbar"><b>값</b> <span class="adm-muted">' + items.length + '개</span><span class="aas-sp"></span>'
    + (ed ? '<button class="adm-btn sm" onclick="acoEdAddItem()">＋ 값 추가</button>' : '') + '</div>';
  return head + tbar
    + '<div class="aas-scroll"><table class="adm-table aas-table aco-table' + (ed ? ' ed' : '') + '"><thead><tr><th class="num">ID</th><th>항목명' + (ed ? ' <span class="req">*</span>' : '') + '</th><th title="다른 화면이 부르는 이름 — 자동, 저장 뒤 고칠 수 없음">식별자</th><th>AS-IS 코드</th><th class="num">정렬순서</th><th>사용</th><th>설명</th>' + (ed ? '<th></th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
}

// ── 등록: 'code' 키를 이 화면으로 ──
(function acoRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'code' ? acoHtml() : before(key); };
  // 탭 위 설명(수진 admin.js 의 '대 · 중 · 소 3단계' 문구) — 정의 객체 값만 바꿈
  var sec = (typeof ADMIN_SECTIONS !== 'undefined' ? ADMIN_SECTIONS : []).find(function (s) { return s.key === 'code'; });
  if (sec) { sec.desc = '다른 화면의 고르기 칸에 쓰는 코드를 목록(예: 국가_코드)과 값 2단계로 관리합니다.'; sec.src = '관리자 직접 관리 (AS-IS 분류체계 관리)'; }
})();

(function acoStyle() {
  if (document.getElementById('aco-style')) return;
  var st = document.createElement('style'); st.id = 'aco-style';
  st.textContent = ''
    + '.aas-sf .adm-search.aco-q{width:320px;max-width:320px}'
    + '.aco-side{flex:0 0 230px;max-height:640px;overflow:auto}.aco-side .aas-tree-i{align-items:center;gap:6px;font-size:13px}'
    + '.aco-gname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.aco-gside{display:inline-flex;align-items:center;gap:6px;flex:none}'
    + '.aco-gside em{font-style:normal;font-size:11px;font-weight:700;color:#94a3b8}.aco-off .aco-gname{color:#94a3b8}'
    + '.aco-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#f59e0b}.aco-dot.red{background:#dc2626}'
    + '.aco-side-add{padding:8px 6px 4px;border-top:1px solid var(--sk-border,#e5e7eb);margin-top:6px}.aco-side-add .adm-btn{width:100%}.aco-empty-s{padding:10px 8px;color:#94a3b8;font-size:12.5px}'
    + '.aco-edbar{gap:10px;padding:10px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:13.5px;margin-bottom:10px}.aco-edbar b{color:#78350f}'
    + '.aco-ghead{display:flex;flex-wrap:wrap;align-items:flex-start;gap:10px 22px;padding:12px 16px;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;background:#f8fafc;margin-bottom:10px}'
    + '.aco-ghead.off{background:#f3f4f6}.aco-gtitle-v{flex:1 0 100%;font-size:16px;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:8px}'
    + '.aco-gf{display:flex;flex-direction:column;gap:4px;font-size:13.5px;color:#0f172a;padding:2px 4px;border-radius:6px}.aco-gf em{font-style:normal;font-size:11.5px;font-weight:700;color:#64748b}.aco-gf .req{color:#dc2626}'
    + '.aco-gtitle{width:220px;font-weight:700}.aco-gdel{align-self:center;margin-left:auto}'
    + '.aco-ident{font-size:12.5px;color:#334155;background:#eef2f7;padding:2px 6px;border-radius:5px}.aco-ident.new{background:#e0f2fe;color:#0369a1}'
    + '.aco-notice{margin:-2px 0 10px;padding:8px 12px;border-radius:8px;background:#f1f5f9;color:#475569;font-size:13px}'
    + '.aco-tbar{display:flex;align-items:center;gap:8px;margin:2px 0 8px;font-size:13.5px}.aco-none{padding:40px;text-align:center;color:#94a3b8;border:1px dashed var(--sk-border,#e5e7eb);border-radius:12px}'
    + '.aco-table td{vertical-align:middle}.aco-table.ed td{vertical-align:top;padding-top:7px;padding-bottom:7px}'
    + '.aco-in{width:100%;min-width:0;padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}.aco-in.num{text-align:right}.aco-in.aco-bad{border-color:#dc2626}'
    + '.aco-err{color:#dc2626;font-size:11.5px;font-weight:700;margin-top:3px}'
    + '.aco-table.ed th:nth-child(1){width:52px}.aco-table.ed th:nth-child(5){width:84px}.aco-table.ed th:nth-child(6){width:76px}.aco-table.ed th:nth-child(8){width:70px}'
    + '.aco-use{display:inline-flex;align-items:center;gap:5px;font-size:13px;white-space:nowrap;cursor:pointer;padding-top:5px}'
    + '.aco-chg,.aco-table td.aco-chg{background:#fef9c3!important}.aco-new td{background:#f0f9ff}.aco-offrow td{color:#94a3b8}'
    // [2026.12.07 UX 점검] 글자 대비 — 공유 .adm-muted · .adm-code · .adm-note 는 고치지 않고 .aco-wrap 안에서만
    + '.aco-wrap .adm-muted{color:#475569;font-size:12.5px}.aco-wrap .adm-code{font-size:13px;color:#334155}.aco-wrap .adm-note{color:#475569}'
    + '.aco-wrap .aas-ended td,.aco-wrap .aco-offrow td,.aco-wrap .aco-off .aco-gname{color:#64748b}.aco-wrap .aco-gside em{color:#64748b;font-size:11.5px}.aco-wrap .aco-empty-s,.aco-wrap .aco-none{color:#475569}'
    // 수정 모드: 식별자는 한 줄(고칠 수 없는 값이라 잘리면 안 됨) — 항목명 · AS-IS 코드 · 정렬순서 · 사용 · 설명 칸을 줄임
    + '.aco-table.ed .aco-ident{white-space:nowrap}.aco-table.ed th:nth-child(2){width:120px}.aco-table.ed th:nth-child(4){width:96px}.aco-table.ed th:nth-child(5){width:72px}.aco-table.ed th:nth-child(6){width:68px}.aco-table.ed th:nth-child(7){width:130px}.aco-table.ed th:nth-child(8){width:60px}';
  document.head.appendChild(st);
})();
