// ════════════════════════════════════════
//  관리자 > 사용자 · 조직 관리 > [조직도] 탭 — 조직도 + SG&A 조직 합침        작성: 남주
// ════════════════════════════════════════
//
// [2026.12.02 남주] 현업 요청: 조직도 탭과 SG&A 조직 탭을 「조직도」 하나로
//   · 데이터: 조직도(admin.js ADM.org, HR 조직 7개)와 SG&A(admin-asis.js AAS.sgna)를 한 목록으로 — 둘 다 HR 에서 받는 조직이라 합침(현업 확인).
//     ADM.org 조직은 SG&A 칸(CC조직 코드 · 영문명 등)을 붙여 AAS.sgna 에 넣고, 모든 조직에 조직장(head) 칸
//   · 표는 SG&A 표(트리 · CC조직 코드 · 실제 조직 코드 · 약어 · 영문 · 유형 · 기간). 등록 · 하위 등록 · 삭제 · 되살리기 없앰
//   · 조직명을 누르면 상세 팝업 — 모든 정보는 보기만, **가상 조직 여부만** 바꿀 수 있음. 가상 조직은 조직명 옆 [가상] 태그
//   · [한눈에 보기] 팝업: 지금까지의 조직도 모양(트리 · 조직명 · 조직장) + CC조직 코드 · 조직 영문 명 (조직 코드 칸은 현업 요청으로 뺌 — CC조직 코드만)
//   · AS-IS 조직도의 [조직 팝업] · [조직 멀티 팝업] · [조직 코드 팝업]은 코드 주석상 '테스트용'(다른 화면에서 쓰는 조직 검색 팝업 부품 시험) → 옮기지 않음
// admin-asis.js 는 고치지 않고 AAS_RENDER.org · sgna 를 덮음. 메뉴 묶음(admin-menu-group.js)에서 SG&A 탭은 뺌(옛 주소 #sgna → 조직도)

// ── 데이터 합치기(한 번) ──
var AOG_HEAD = { 100: '윤지원(임원)', 110: '고현수', 111: '정다희', 112: '서민재', 120: '문인사', 121: '유가영', 130: '강대표(임원)', 200: '배상훈(임원)', 210: '임채윤', 211: '노승우' };
var AOG_HR = {   // ADM.org 조직 → SG&A 칸(목업 값)
  'AX 사업본부':      { cc: 'CC3000', abbr: 'AX본부',    eng: 'AX Business Division', type: '본부' },
  'AX ERP사업부':     { cc: 'CC3100', abbr: 'ERP사업부', eng: 'AX ERP Business Unit', type: '사업부' },
  'AX ERP사업부 1팀': { cc: 'CC3110', abbr: 'ERP1팀',    eng: 'AX ERP Team 1',        type: '팀' },
  'AX ERP사업부 2팀': { cc: 'CC3120', abbr: 'ERP2팀',    eng: 'AX ERP Team 2',        type: '팀' },
  '데이터사업부':      { cc: 'CC3200', abbr: '데이터BU',  eng: 'Data Business Unit',   type: '사업부' },
  '데이터플랫폼팀':    { cc: 'CC3210', abbr: '데이터PF팀', eng: 'Data Platform Team',  type: '팀' },
  '(전사)IT운영팀':    { cc: 'CC3300', abbr: 'IT운영',    eng: 'IT Operation Team',    type: '팀' },
};
// admin.js 는 ADM 을 DOMContentLoaded 에 채움 → 스크립트 로드 때가 아니라 처음 그릴 때 합침
var AOG_MERGED = false;
function aogMerge() {
  if (AOG_MERGED || typeof AAS === 'undefined' || !Array.isArray(AAS.sgna)) return;
  var src = (typeof ADM !== 'undefined' && ADM.org) || (typeof ADM_DEFAULTS !== 'undefined' && ADM_DEFAULTS.org) || [];
  if (!src.length) return;
  AOG_MERGED = true;
  var ch = false;
  AAS.sgna.forEach(function (o) { if (o.head == null) { o.head = AOG_HEAD[o.id] || ''; ch = true; } });
  if (!AAS.sgna.some(function (o) { return o.hrOrg; })) {
    var stack = [], id = 300, sortAt = {};
    var top = AAS.sgna.filter(function (o) { return !o.parent; }).reduce(function (m, o) { return Math.max(m, o.sort || 0); }, 0);
    src.forEach(function (h) {
      var lv = h.lv || 0, x = AOG_HR[h.name] || {}, parent = lv ? stack[lv - 1] : '';
      var k = String(parent); sortAt[k] = (sortAt[k] || (lv ? 0 : top)) + 1;
      var cc = x.cc || ('CC' + (3000 + id));
      var o = { id: id, name: h.name, cc: cc, real: h.code || '', abbr: x.abbr || '', eng: x.eng || '', start: '2020-01-01', end: '9999-12-31',
        parent: parent, phase: lv + 1, sort: sortAt[k], type: x.type || '', code: 'C' + cc, used: true, img: false, exec: /임원/.test(h.head || ''), head: h.head || '', hrOrg: true };
      AAS.sgna.push(o); stack[lv] = id; stack.length = lv + 1; id += 10;
    });
    ch = true;
  }
  if (ch && typeof aasPersist === 'function') aasPersist();
}

// ── 공통 ──
function aogE(v) { return typeof aasE === 'function' ? aasE(v) : String(v == null ? '' : v); }
function aogMark(v, w) { return typeof aasOrgMark === 'function' ? aasOrgMark(v, w) : aogE(v); }
function aogVirtualTag(o) { return o.img ? ' <span class="aog-tag">가상</span>' : ''; }
function aogHit(o, w) { return [o.name, o.eng, o.abbr, o.cc, o.real, o.head].some(function (v) { return String(v || '').toLowerCase().indexOf(w) >= 0; }); }
// 트리 + 검색(맞는 조직과 그 상위) + 접힘 → 보일 줄
function aogVisible(all, w, fold) {
  var hit = {}, keep = {};
  if (w) all.forEach(function (r) { if (aogHit(r.o, w)) { hit[r.o.id] = keep[r.o.id] = true; r.up.forEach(function (u) { keep[u] = true; }); } });
  var rows = all.filter(function (r) { return w ? keep[r.o.id] : !r.up.some(function (u) { return fold[u]; }); });
  return { rows: rows, hit: hit };
}
function aogTreeCell(r, kid, open, w, togFn, nameHtml) {
  var g = ''; for (var d = 0; d < r.lv; d++) g += '<span class="aorg-g"></span>';
  var tog = kid && !w ? '<button class="aorg-tog" onclick="' + togFn + '(' + r.o.id + ')" title="' + (open ? '접기' : '펼치기') + '"><span class="aorg-chev' + (open ? ' on' : '') + '"></span></button>'
    : '<span class="aorg-tog aorg-tog-x"></span>';
  return '<td class="aorg-td"><div class="aorg-name">' + g + tog + nameHtml + '</div></td>';
}

// [2026.12.02] 삭제 기능이 없어져 '삭제됨' 상태도 없음 — 사용 안 함(used=false) 조직은 아예 안 보임(AS-IS 조직도도 사용 중만 받음).
//   상태는 사용 중 / 종료 두 가지, 표 위 체크는 '종료된 조직 보기'
function aogRows() {
  var gone = {};
  return aasSgnaRows().filter(function (r) {
    if (!aasSgnaUsed(r.o) || r.up.some(function (u) { return gone[u]; })) { gone[r.o.id] = true; return false; }
    return true;
  });
}
function aogEnded(o) { return aasSgnaEnded(o); }
function aogPill(o) { return aogEnded(o) ? '<span class="adm-pill gray">종료</span>' : '<span class="adm-pill green">사용 중</span>'; }

// ════ 조직도 탭(표 = SG&A 표) ════
var aogOnlyV = false;   // 가상 조직만 보기
function aogHtml() {
  aogMerge();
  var all = aogRows();
  var offIds = {}; all.forEach(function (r) { if (aogEnded(r.o) || r.up.some(function (u) { return offIds[u]; })) offIds[r.o.id] = true; });
  var nOff = Object.keys(offIds).length;
  var base = aasSgnaShowOff ? all : all.filter(function (r) { return !offIds[r.o.id]; });
  var hasKid = {}; base.forEach(function (r) { if (r.up.length) hasKid[r.up[r.up.length - 1]] = true; });
  var q = aasApplied.org, w = q && (q._q || '').trim().toLowerCase();
  var vis = aogVisible(base, w, aasSgnaFold), rows = vis.rows, hit = vis.hit;
  if (aogOnlyV) {   // 가상 조직과 그 상위만
    var keepV = {}; base.forEach(function (r) { if (r.o.img) { keepV[r.o.id] = true; r.up.forEach(function (u) { keepV[u] = true; }); } });
    rows = rows.filter(function (r) { return keepV[r.o.id]; });
  }
  var nV = base.filter(function (r) { return r.o.img; }).length;
  var cols = ['조직명', '상태', 'CC조직 코드', '실제 조직 코드', '조직 약어 명', '조직 영문 명', '조직 유형', '조직 시작 일자', '조직 종료 일자'];
  var body = rows.length ? rows.map(function (r) {
    var o = r.o, kid = hasKid[o.id], open = w ? true : !aasSgnaFold[o.id];
    var cls = (aogEnded(o) ? 'aas-ended' : '') + ((w && !hit[o.id]) || (aogOnlyV && !o.img) ? ' aorg-dim' : '');
    var forever = !o.end || o.end === AAS_SGNA_FOREVER;
    var nm = '<a class="asg-link' + (kid ? ' aorg-nm-p' : '') + '" onclick="aogDetail(' + o.id + ')" title="눌러서 상세 보기 · 가상 조직 여부 바꾸기">' + aogMark(o.name, w) + '</a>' + aogVirtualTag(o);
    return '<tr class="' + cls + '">' + aogTreeCell(r, kid, open, w, 'aasSgnaToggle', nm)
      + '<td class="asg-c">' + aogPill(o) + '</td>'
      + '<td class="adm-code">' + aogMark(o.cc, w) + '</td><td class="adm-code">' + aogMark(o.real, w) + '</td>'
      + '<td>' + aogMark(o.abbr, w) + '</td><td class="adm-muted">' + aogMark(o.eng, w) + '</td>'
      + '<td>' + (o.type ? aogE(o.type) : '<span class="adm-muted">-</span>') + '</td>'
      + '<td class="adm-muted">' + aogE(o.start) + '</td><td class="adm-muted">' + (forever ? '계속' : aogE(o.end)) + '</td></tr>';
  }).join('') : aasEmpty(cols.length, '조건에 맞는 조직이 없습니다.');
  var d = aasDraftOf('org');
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>조직</label>'
    + '<input class="adm-search aorg-q" placeholder="조직명 · 영문명 · 약어명 · CC조직 코드 · 조직장" value="' + aogE(d._q || '') + '" oninput="aasSetDraft(\'org\',\'_q\',this.value)" onkeydown="if(event.key===\'Enter\')aasSearch(\'org\')"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasReset(\'org\')">초기화</button><button class="adm-btn pri" onclick="aasSearch(\'org\')">조회</button></div></div>';
  var cnt = w ? '검색결과 <b>' + Object.keys(hit).length + '</b>건 <span class="adm-muted">/ 총 ' + base.length + '건 · 상위 조직은 흐리게</span>'
    : '총 <b>' + base.length + '</b>건' + (!aasSgnaShowOff && nOff ? ' <span class="adm-muted">(종료 ' + nOff + '건 숨김)</span>' : '');
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">' + cnt + '</span>'
    + '<label class="asg-chk"><input type="checkbox"' + (aogOnlyV ? ' checked' : '') + ' onclick="aogToggleV()"> 가상 조직만 <span class="adm-muted">(' + nV + ')</span></label>'
    + '<label class="asg-chk"><input type="checkbox"' + (aasSgnaShowOff ? ' checked' : '') + ' onclick="aasSgnaToggleOff()"> 종료된 조직 보기</label>'
    + (w ? '' : '<button class="adm-btn sm asg-fold" onclick="aasSgnaFoldAll(false)">모두 펼치기</button><button class="adm-btn sm" onclick="aasSgnaFoldAll(true)">모두 접기</button>')
    + '<span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="aogOverview()">한눈에 보기</button></div>';
  return search + bar
    + '<div class="aas-scroll"><table class="adm-table aas-table aas-nowrap asg-table"><thead><tr>' + cols.map(function (c, n) { return '<th' + (n === 1 ? ' class="asg-c"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note">※ HR 에서 받은 조직을 조회합니다. 조직 정보는 HR 에서 바꾸고, 여기서는 <b>가상 조직 여부</b>만 정합니다(조직명을 누르면 상세 팝업).<br>'
    + '※ 가상 조직은 조직명 옆에 <span class="aog-tag">가상</span> 이 붙습니다. [한눈에 보기]는 조직 구조를 조직명 · 코드 · 조직장 위주로 간단히 보여 줍니다.</div>';
}
function aogToggleV() { aogOnlyV = !aogOnlyV; asiteRender(); }

// ── 상세 팝업 — 보기만, 가상 조직 여부만 바꿈 ──
function aogDetail(id) {
  var o = aasSgnaById(id); if (!o) return;
  var up = o.parent ? (aasSgnaById(o.parent) || {}).name : '최상위';
  var forever = !o.end || o.end === AAS_SGNA_FOREVER;
  var f = function (label, v, code) { return '<div class="aog-f"><em>' + label + '</em><span' + (code ? ' class="adm-code"' : '') + '>' + (v === '' || v == null ? '<span class="adm-muted">-</span>' : aogE(v)) + '</span></div>'; };
  admModal('<div class="adm-modal aog-modal"><div class="adm-modal-head"><b>조직 상세</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aog-d-body"><div class="aog-d-title">' + aogE(o.name) + aogVirtualTag(o) + ' ' + aogPill(o) + '</div>'
    + '<div class="aog-grid">'
    + f('상위 조직', up) + f('조직장', o.head) + f('조직 코드', o.code, 1) + f('CC조직 코드', o.cc, 1)
    + f('실제 조직 코드', o.real, 1) + f('조직 유형', o.type) + f('조직 약어 명', o.abbr) + f('조직 영문 명', o.eng)
    + f('조직 시작 일자', o.start) + f('조직 종료 일자', forever ? '계속 (9999-12-31)' : o.end) + f('조직단계', o.phase) + f('조직 정렬 ID', o.sort)
    + f('임원 조직', o.exec ? '예' : '아니오') + f('ID', o.id) + '</div>'
    + '<div class="aog-v"><label class="aog-v-l"><input type="checkbox" id="aog-img"' + (o.img ? ' checked' : '') + ' onchange="aogVChange(' + o.id + ')"> <b>가상 조직</b></label>'
    + '<span class="adm-muted">SG&A 집계용 가상 조직이면 체크합니다. 다른 정보는 HR 에서 받아 여기서 고칠 수 없습니다.</span></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button><button class="adm-btn pri" id="aog-save" disabled onclick="aogSave(' + o.id + ')">저장</button></div></div>');
}
function aogVChange(id) {
  var o = aasSgnaById(id), el = document.getElementById('aog-img'), b = document.getElementById('aog-save');
  if (o && el && b) b.disabled = !!o.img === el.checked;
}
function aogSave(id) {
  var o = aasSgnaById(id), el = document.getElementById('aog-img'); if (!o || !el) return;
  if (!!o.img === el.checked) { admCloseModal(); return; }
  o.img = el.checked;
  if (typeof aasPersist === 'function') aasPersist();
  admCloseModal(); asiteRender();
  admToast('「' + o.name + '」을(를) ' + (o.img ? '가상 조직으로 지정했습니다.' : '가상 조직에서 뺐습니다.'));
}

// ── 한눈에 보기 — 지금까지의 조직도 모양 + CC조직 코드 · 조직 영문 명 ──
var aogOv = { q: '', qOn: '', fold: null };
function aogOverview() { aogOv = { q: '', qOn: '', fold: null }; aogOvRender(); }
function aogOvSearch() { var el = document.getElementById('aog-ov-q'); aogOv.q = el ? el.value : ''; aogOv.qOn = aogOv.q.trim().toLowerCase(); aogOvRender(); }
function aogOvReset() { aogOv.q = ''; aogOv.qOn = ''; aogOvRender(); }
function aogOvToggle(id) { aogOv.fold[id] = !aogOv.fold[id]; aogOvRender(); }
function aogOvAll(open) { aogOv.fold = {}; if (!open) AAS.sgna.forEach(function (o) { if (aasSgnaKids(o.id).length) aogOv.fold[o.id] = true; }); aogOvRender(); }
function aogOvRender() {
  aogMerge();
  var all = aogRows();
  var offIds = {}; all.forEach(function (r) { if (aogEnded(r.o) || r.up.some(function (u) { return offIds[u]; })) offIds[r.o.id] = true; });
  var base = all.filter(function (r) { return !offIds[r.o.id]; });   // 사용 중인 조직만
  if (!aogOv.fold) { aogOv.fold = {}; base.forEach(function (r) { if (r.lv >= 1) aogOv.fold[r.o.id] = true; }); }   // 처음: 2단계까지
  var hasKid = {}; base.forEach(function (r) { if (r.up.length) hasKid[r.up[r.up.length - 1]] = true; });
  var w = aogOv.qOn, vis = aogVisible(base, w, aogOv.fold);
  var body = vis.rows.length ? vis.rows.map(function (r) {
    var o = r.o, kid = hasKid[o.id], open = w ? true : !aogOv.fold[o.id];
    var nm = '<span class="aorg-nm' + (kid ? ' aorg-nm-p' : '') + '">' + aogMark(o.name, w) + '</span>' + aogVirtualTag(o);
    return '<tr' + (w && !vis.hit[o.id] ? ' class="aorg-dim"' : '') + '>' + aogTreeCell(r, kid, open, w, 'aogOvToggle', nm)
      + '<td class="adm-code">' + aogMark(o.cc, w) + '</td>'
      + '<td>' + aogMark(o.head || '-', w) + '</td><td class="adm-muted">' + aogMark(o.eng || '-', w) + '</td></tr>';
  }).join('') : '<tr><td colspan="4" class="aas-empty">조건에 맞는 조직이 없습니다.</td></tr>';
  admModal('<div class="adm-modal aog-ov"><div class="adm-modal-head"><b>조직도 한눈에 보기</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aog-ov-top"><input id="aog-ov-q" class="adm-search" placeholder="조직명 · CC조직 코드 · 조직장 · 영문명" value="' + aogE(aogOv.q) + '" onkeydown="if(event.key===\'Enter\')aogOvSearch()">'
    + '<button class="adm-btn" onclick="aogOvReset()">초기화</button><button class="adm-btn pri" onclick="aogOvSearch()">검색</button>'
    + '<span class="aas-sp"></span><span class="adm-muted aog-ov-cnt">' + (w ? '검색결과 ' + Object.keys(vis.hit).length + '건 · 상위 조직은 흐리게' : '사용 중인 조직 ' + base.length + '개') + '</span>'
    + (w ? '' : '<button class="adm-btn sm" onclick="aogOvAll(true)">모두 펼치기</button><button class="adm-btn sm" onclick="aogOvAll(false)">모두 접기</button>') + '</div>'
    + '<div class="aog-ov-grid"><table class="adm-table aas-table aorg-table"><colgroup><col style="width:38%"><col style="width:16%"><col style="width:18%"><col style="width:28%"></colgroup>'
    + '<thead><tr><th>조직명</th><th>CC조직 코드</th><th>조직장</th><th>조직 영문 명</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-modal-foot"><span class="adm-muted" style="margin-right:auto;font-size:12.5px">종료된 조직은 빼고 보여 줍니다.</span><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
  setTimeout(function () { var el = document.getElementById('aog-ov-q'); if (el && document.activeElement !== el) el.focus(); }, 20);
}

// ── 설치: 조직도 · (옛) SG&A 화면을 이것으로 ──
(function aogInstall() {
  if (typeof AAS_RENDER === 'undefined') return;
  AAS_RENDER.org = aogHtml; AAS_RENDER.sgna = aogHtml;
  if (typeof ADMIN_SECTIONS !== 'undefined') {
    var s = ADMIN_SECTIONS.find(function (x) { return x.key === 'org'; });
    if (s) { s.desc = 'HR 조직(SG&A 조직 포함)을 트리로 조회하고 가상 조직 여부를 정합니다.'; s.src = 'HR 조직 연동(조회) · 가상 조직 여부만 관리자 지정'; }
  }
  if (document.getElementById('aog-style')) return;
  var st = document.createElement('style'); st.id = 'aog-style';
  st.textContent = ''
    + '.aog-tag{display:inline-block;margin-left:6px;font-size:11.5px;font-weight:800;color:#92400e;background:#fef3c7;border:1px solid #fde68a;border-radius:6px;padding:0 6px;line-height:18px;vertical-align:middle}'
    + '.aog-modal{width:640px;max-width:96vw}.aog-d-body{padding:16px 20px}.aog-d-title{font-size:17px;font-weight:900;margin-bottom:12px;display:flex;align-items:center;gap:6px}'
    + '.aog-grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #eef2f7;border-radius:10px;overflow:hidden}'
    + '.aog-f{display:flex;border-bottom:1px solid #eef2f7;font-size:13.5px}.aog-f:nth-child(odd){border-right:1px solid #eef2f7}'
    + '.aog-f em{flex:0 0 112px;font-style:normal;font-weight:800;color:#64748b;background:#f8fafc;padding:8px 10px}.aog-f span{padding:8px 10px;word-break:break-all}.aog-f span.adm-code{font-size:13px}'
    + '.aog-v{margin-top:14px;padding:12px 14px;border:1px solid #fde68a;background:#fffbeb;border-radius:10px;display:flex;flex-direction:column;gap:4px;font-size:13px}'
    + '.aog-v-l{display:inline-flex;align-items:center;gap:8px;font-size:14px;cursor:pointer}.aog-v-l input{width:17px;height:17px}'
    + '.aog-ov{width:1000px;max-width:96vw}.aog-ov-top{display:flex;align-items:center;gap:6px;padding:12px 20px 0}.aog-ov-top .adm-search{width:280px}'
    + '.aog-ov-cnt{font-size:12.5px;margin-right:6px}.aog-ov-grid{padding:10px 20px 4px;max-height:62vh;overflow:auto}';
  document.head.appendChild(st);
})();
