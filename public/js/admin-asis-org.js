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
// [2026.12.03 남주] 현업 요청: 등록 다시 넣음(무조건 가상 조직) · HR 조직은 가상 여부 포함 수정 불가 · 직접 만든 조직은 폐쇄돼도 수정 · 삭제는 '삭제됨'으로 남김 · '종료' → '폐쇄'
//   (아래 aogRows 위 주석 참고. 위 12.02 의 '등록 · 삭제 없앰 · 가상 여부만 바꿈'은 이것으로 바뀜)
// [2026.12.07 남주] UX 점검 — 표에서 '실제 조직 코드' 칸 뺌(상세 팝업 · 등록 / 수정 팝업에는 그대로, 1280px 화면에 표가 다 들어가게) ·
//   [＋ 하위]를 '하위 조직' 칸에서 맨 오른쪽 칸으로 옮기고 가벼운 글자 버튼 [＋ 하위 등록]으로 · 코드 13px · 건수 · 안내 · 영문명 · 날짜 글자 진하게(대비 4.5:1 이상)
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
  // [2026.12.03] 직접 만든 가상 조직 예시(사용 중 1 · 폐쇄 1) — 한 번만
  if (!AAS.aogSeedOwn) {
    AAS.aogSeedOwn = true;
    if (!AAS.sgna.some(function (o) { return o.own; })) {
      var nid = Math.max.apply(null, AAS.sgna.map(function (o) { return Number(o.id) || 0; })) + 1;
      AAS.sgna.push({ id: nid, name: '전사 공통비 집계', cc: 'CCV9100', real: '', abbr: '공통비', eng: 'Common Cost Pool', start: '2024-01-01', end: '9999-12-31', parent: 100, phase: 2, sort: 9, type: '', code: 'CCCV9100', used: true, img: true, exec: false, head: '', own: true });
      AAS.sgna.push({ id: nid + 1, name: 'ERP 전환 TF', cc: 'CCV9200', real: '', abbr: 'ERP TF', eng: 'ERP Transition TF', start: '2024-03-01', end: '2025-06-30', parent: 200, phase: 2, sort: 9, type: '', code: 'CCCV9200', used: true, img: true, exec: false, head: '', own: true });
    }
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

// [2026.12.03 남주] 현업 요청으로 등록을 다시 넣음 — 규칙
//   · 여기서 등록하는 조직은 무조건 가상 조직(own=true · img=true). 최상위 또는 사용 중인 조직(HR · 가상 상관없음) 아래 하위로 등록
//   · HR 조직(own 아님)은 가상이든 아니든 수정 · 삭제 절대 불가, 가상 조직 여부도 못 바꿈 → 조직명을 누르면 보기만(aogDetail)
//   · 직접 만든 조직은 종료 일자가 지나 폐쇄되어도 수정 가능(aogForm)
//   · 삭제는 실제로 지우지 않고 used=false '삭제됨'으로 남김(기록 보존). 하위 조직도 함께 삭제됨
//   · 상태 이름: 사용 중 / 폐쇄(종료 일자가 오늘 전 — 예전 '종료') / 삭제됨. 폐쇄 · 삭제된 조직은 기본으로 숨김
function aogRows() { return aasSgnaRows(); }
function aogState(o) { return aasSgnaState(o); }   // on · end(폐쇄) · del
function aogEnded(o) { return aogState(o) !== 'on'; }   // 기본으로 숨기는 조직(폐쇄 · 삭제됨)
function aogPill(o) {
  var s = aogState(o);
  return s === 'del' ? '<span class="adm-pill red">삭제됨</span>' : s === 'end' ? '<span class="adm-pill gray">폐쇄</span>' : '<span class="adm-pill green">사용 중</span>';
}
function aogOwn(o) { return !aasSgnaIsHr(o); }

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
  var cols = ['조직명', '상태', 'CC조직 코드', '조직 약어 명', '조직 영문 명', '조직 유형', '조직 시작 일자', '조직 종료 일자', ''];   // 마지막 = [＋ 하위 등록] 칸(제목 없음)
  var body = rows.length ? rows.map(function (r) {
    var o = r.o, kid = hasKid[o.id], open = w ? true : !aasSgnaFold[o.id];
    var cls = (aogEnded(o) ? 'aas-ended' : '') + ((w && !hit[o.id]) || (aogOnlyV && !o.img) ? ' aorg-dim' : '');
    var forever = !o.end || o.end === AAS_SGNA_FOREVER;
    var tip = aogOwn(o) ? (aogState(o) === 'del' ? '삭제된 조직 — 눌러서 보기 · 되살리기' : '직접 만든 가상 조직 — 눌러서 수정') : 'HR 조직 — 눌러서 상세 보기(수정 불가)';
    var nm = '<a class="asg-link' + (kid ? ' aorg-nm-p' : '') + '" onclick="aogOpen(' + o.id + ')" title="' + tip + '">' + aogMark(o.name, w) + '</a>' + aogVirtualTag(o);
    var addKid = aogState(o) === 'on' ? '<button class="aog-kid" onclick="aogForm(\'child\',' + o.id + ')" title="' + aogE(o.name) + ' 아래에 하위 가상 조직 등록">＋ 하위 등록</button>' : '';
    return '<tr class="' + cls + '">' + aogTreeCell(r, kid, open, w, 'aasSgnaToggle', nm)
      + '<td class="asg-c">' + aogPill(o) + '</td>'
      + '<td class="adm-code">' + aogMark(o.cc, w) + '</td>'
      + '<td>' + aogMark(o.abbr, w) + '</td><td class="adm-muted">' + aogMark(o.eng, w) + '</td>'
      + '<td>' + (o.type ? aogE(o.type) : '<span class="adm-muted">-</span>') + '</td>'
      + '<td class="adm-muted">' + aogE(o.start) + '</td><td class="adm-muted">' + (forever ? '계속' : aogE(o.end)) + '</td>'
      + '<td class="aog-kid-c">' + addKid + '</td></tr>';
  }).join('') : aasEmpty(cols.length, '조건에 맞는 조직이 없습니다.');
  var d = aasDraftOf('org');
  var search = '<div class="aas-searchbox"><div class="aas-sf"><label>조직</label>'
    + '<input class="adm-search aorg-q" placeholder="조직명 · 영문명 · 약어명 · CC조직 코드 · 조직장" value="' + aogE(d._q || '') + '" oninput="aasSetDraft(\'org\',\'_q\',this.value)" onkeydown="if(event.key===\'Enter\')aasSearch(\'org\')"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasReset(\'org\')">초기화</button><button class="adm-btn pri" onclick="aasSearch(\'org\')">조회</button></div></div>';
  var cnt = w ? '검색결과 <b>' + Object.keys(hit).length + '</b>건 <span class="adm-muted">/ 총 ' + base.length + '건 · 상위 조직은 흐리게</span>'
    : '총 <b>' + base.length + '</b>건' + (!aasSgnaShowOff && nOff ? ' <span class="adm-muted">(폐쇄 · 삭제 ' + nOff + '건 숨김)</span>' : '');
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">' + cnt + '</span>'
    + '<label class="asg-chk"><input type="checkbox"' + (aogOnlyV ? ' checked' : '') + ' onclick="aogToggleV()"> 가상 조직만 <span class="adm-muted">(' + nV + ')</span></label>'
    + '<label class="asg-chk"><input type="checkbox"' + (aasSgnaShowOff ? ' checked' : '') + ' onclick="aasSgnaToggleOff()"> 폐쇄 · 삭제된 조직 보기</label>'
    + (w ? '' : '<button class="adm-btn sm asg-fold" onclick="aasSgnaFoldAll(false)">모두 펼치기</button><button class="adm-btn sm" onclick="aasSgnaFoldAll(true)">모두 접기</button>')
    + '<span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="aogOverview()">한눈에 보기</button>'
    + '<button class="adm-btn pri" onclick="aogForm(\'top\')">＋ 최상위 조직 등록</button></div>';
  return '<div class="aog-wrap">' + search + bar
    + '<div class="aas-scroll"><table class="adm-table aas-table aas-nowrap asg-table"><thead><tr>' + cols.map(function (c, n) { return '<th' + (n === 1 ? ' class="asg-c"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note">※ HR 에서 받은 조직은 <b>조회만</b> 됩니다(가상 조직이어도 같고, 가상 조직 여부도 바꿀 수 없음). 수정 · 삭제는 여기서 직접 만든 조직만 됩니다.<br>'
    + '※ [＋ 최상위 조직 등록] · [＋ 하위 등록]으로 등록하는 조직은 모두 <span class="aog-tag">가상</span> 조직이 됩니다. 직접 만든 조직은 종료 일자가 지나 폐쇄되어도 고칠 수 있습니다.<br>'
    + '※ 삭제한 조직은 기록을 남기려고 실제로 지우지 않고 <b>삭제됨</b>으로 남깁니다. [폐쇄 · 삭제된 조직 보기]를 켜면 보입니다.</div></div>';
}
function aogToggleV() { aogOnlyV = !aogOnlyV; asiteRender(); }
function aogOpen(id) { var o = aasSgnaById(id); if (!o) return; if (aogOwn(o)) aogForm('edit', id); else aogDetail(id); }

// ── HR 조직 상세 팝업 — 보기만(가상 조직 여부도 못 바꿈) ──
function aogDetail(id) {
  var o = aasSgnaById(id); if (!o) return;
  var up = o.parent ? (aasSgnaById(o.parent) || {}).name : '최상위';
  var forever = !o.end || o.end === AAS_SGNA_FOREVER;
  var f = function (label, v, code) { return '<div class="aog-f"><em>' + label + '</em><span' + (code ? ' class="adm-code"' : '') + '>' + (v === '' || v == null ? '<span class="adm-muted">-</span>' : aogE(v)) + '</span></div>'; };
  admModal('<div class="adm-modal aog-modal"><div class="adm-modal-head"><b>조직 상세 (HR)</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aog-d-body"><div class="aog-d-title">' + aogE(o.name) + aogVirtualTag(o) + ' ' + aogPill(o) + '</div>'
    + '<div class="aog-grid">'
    + f('상위 조직', up) + f('조직장', o.head) + f('조직 코드', o.code, 1) + f('CC조직 코드', o.cc, 1)
    + f('실제 조직 코드', o.real, 1) + f('조직 유형', o.type) + f('조직 약어 명', o.abbr) + f('조직 영문 명', o.eng)
    + f('조직 시작 일자', o.start) + f('조직 종료 일자', forever ? '계속 (9999-12-31)' : o.end) + f('조직단계', o.phase) + f('조직 정렬 ID', o.sort)
    + f('가상 조직', o.img ? '예' : '아니오') + f('임원 조직', o.exec ? '예' : '아니오') + '</div>'
    + '<div class="aog-v">HR 에서 받은 조직이라 수정 · 삭제할 수 없습니다(가상 조직 여부 포함). 바꿀 내용은 HR 에서 고칩니다.</div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

// ── 직접 만든 가상 조직 — 등록 · 수정 · 삭제 · 되살리기 ──
// mode: top(최상위 등록) · child(id 아래 등록) · edit(id 수정, 직접 만든 조직만). 오류 표시는 admin-asis.js aasSgnaErr · aasSgnaClrErr(칸 id aas-sg-*) 를 씀
function aogForm(mode, id) {
  var tgt = id != null ? aasSgnaById(id) : null;
  if ((mode === 'child' || mode === 'edit') && !tgt) return;
  if (mode === 'edit' && !aogOwn(tgt)) { aogDetail(id); return; }
  if (mode === 'child' && aogState(tgt) !== 'on') { admToast('폐쇄되었거나 삭제된 조직 아래에는 등록할 수 없습니다.'); return; }
  var r = mode === 'edit' ? tgt : { start: aasToday(), end: AAS_SGNA_FOREVER, type: '' };
  var st = mode === 'edit' ? aogState(r) : 'on', ro = st === 'del';
  var up = mode === 'top' ? '최상위' : mode === 'child' ? tgt.name : (r.parent ? (aasSgnaById(r.parent) || {}).name : '최상위');
  var inp = function (k, label, req, type, ph) {
    return '<div class="adm-field"><label>' + label + (req ? '<span class="req">*</span>' : '') + '</label><input id="aas-sg-' + k + '"' + (type ? ' type="' + type + '"' : '')
      + (ph ? ' placeholder="' + ph + '"' : '') + (ro ? ' readonly' : '') + ' value="' + aogE(r[k] == null ? '' : r[k]) + '" oninput="aasSgnaClrErr()"></div>';
  };
  var info = '<div class="asg-info"><span><em>상위 조직</em>' + aogE(up) + '</span>'
    + '<span><em>조직 코드</em>' + (r.code ? '<code>' + aogE(r.code) + '</code>' : '<span class="adm-muted">저장하면 C + CC조직 코드</span>') + '</span>'
    + (mode === 'edit' ? '<span><em>상태</em>' + aogPill(r) + '</span><span><em>조직단계</em>' + aogE(r.phase) + '</span><span><em>ID</em>' + aogE(r.id) + '</span>' : '') + '</div>';
  var notice = st === 'end' ? '<div class="asg-notice">폐쇄된 조직입니다(종료 일자가 지남). 직접 만든 조직이라 그대로 고칠 수 있고, 종료 일자를 오늘 이후로 바꾸면 다시 <b>사용 중</b>이 됩니다.</div>'
    : st === 'del' ? '<div class="asg-notice red">삭제된 조직입니다. 기록을 남기려고 지우지 않고 보관 중입니다. 고치려면 먼저 [되살리기]를 눌러 주세요.</div>' : '';
  var left = mode !== 'edit' ? '' : st === 'del' ? '<button class="adm-btn pri" onclick="aogRestore(' + r.id + ')">되살리기</button>'
    : '<button class="adm-btn del" onclick="aogAskDel(' + r.id + ')">삭제</button>';
  var right = '<button class="adm-btn" onclick="admCloseModal()">' + (ro ? '닫기' : '취소') + '</button>'
    + (ro ? '' : '<button class="adm-btn pri" onclick="aogFormSave(\'' + mode + '\',' + (id != null ? id : 'null') + ')">' + (mode === 'edit' ? '수정' : '등록') + '</button>');
  var title = ro ? '삭제된 가상 조직' : mode === 'edit' ? '가상 조직 수정' : mode === 'child' ? '하위 가상 조직 등록' : '최상위 가상 조직 등록';
  admModal('<div class="adm-modal asg-modal"><div class="adm-modal-head"><b>' + title + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + info + notice
    + '<div class="adm-form asg-form">'
    + inp('name', '조직명', 1) + inp('cc', 'CC조직 코드', 1, '', '다른 조직과 겹치면 안 됨') + inp('real', '실제 조직 코드')
    + inp('abbr', '조직 약어 명') + inp('eng', '조직 영문 명')
    + '<div class="adm-field"><label>조직 유형</label><select id="aas-sg-type"' + (ro ? ' disabled' : '') + '><option value="">선택 안 함</option>'
    + AAS_SGNA_TYPE.map(function (t) { return '<option' + (r.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + inp('start', '조직 시작 일자', 1, 'date') + inp('end', '조직 종료 일자 <span class="asg-lh">(없으면 9999-12-31)</span>', 1, 'date')
    + inp('sort', '조직 정렬 ID <span class="asg-lh">(비우면 맨 아래)</span>', 0, 'number')
    + '<div class="adm-field full"><div class="asg-chks">'
    + '<label class="asg-chk"><input type="checkbox" checked disabled> 가상 조직 <span class="asg-lh">(여기서 만든 조직은 모두 가상 — 바꿀 수 없음)</span></label>'
    + '<label class="asg-chk"><input type="checkbox" id="aas-sg-exec"' + (r.exec ? ' checked' : '') + (ro ? ' disabled' : '') + '> 임원 조직</label></div></div>'
    + '</div><div class="adm-modal-foot asg-foot">' + left + '<span class="aas-sp"></span>' + right + '</div></div>');
}
function aogFormSave(mode, id) {
  var g = function (k) { var el = document.getElementById('aas-sg-' + k); return el ? el.value.trim() : ''; };
  var tgt = id != null ? aasSgnaById(id) : null, self = mode === 'edit' ? tgt : null;
  if (self && !aogOwn(self)) { admToast('HR 에서 받은 조직은 수정할 수 없습니다.'); return false; }
  if (self && aogState(self) === 'del') { admToast('삭제된 조직은 먼저 되살려 주세요.'); return false; }
  if (!g('name')) return aasSgnaErr('name', '조직명을 입력해 주세요.');
  if (!g('cc')) return aasSgnaErr('cc', 'CC조직 코드를 입력해 주세요.');
  var dup = AAS.sgna.find(function (o) { return o !== self && String(o.cc).toLowerCase() === g('cc').toLowerCase(); });
  if (dup) return aasSgnaErr('cc', '이미 쓰고 있는 CC조직 코드입니다 (' + dup.name + (aasSgnaUsed(dup) ? '' : ', 삭제됨') + ').');
  if (!g('start')) return aasSgnaErr('start', '조직 시작 일자를 입력해 주세요.');
  if (!g('end')) return aasSgnaErr('end', '조직 종료 일자를 입력해 주세요. 끝나는 날이 없으면 9999-12-31 입니다.');
  if (g('start') > g('end')) return aasSgnaErr('end', '조직 종료 일자가 시작 일자보다 빠릅니다.');
  if (g('sort') !== '' && !/^\d+$/.test(g('sort'))) return aasSgnaErr('sort', '0 이상의 숫자로 입력해 주세요.');
  var o = self || { id: Math.max.apply(null, AAS.sgna.map(function (x) { return Number(x.id) || 0; }).concat([0])) + 1, parent: mode === 'child' ? tgt.id : '', phase: mode === 'child' ? (tgt.phase || 1) + 1 : 1, used: true, head: '' };
  ['name', 'cc', 'real', 'abbr', 'eng', 'type', 'start', 'end'].forEach(function (k) { o[k] = g(k); });
  var ex = document.getElementById('aas-sg-exec');
  o.img = true; o.own = true; o.exec = !!(ex && ex.checked);   // 여기서 만든 조직 = 무조건 가상
  if (!o.code) o.code = 'C' + o.cc;   // AS-IS: 추가할 때 organizationCode = 'C' + ccOrganizationCode
  o.sort = g('sort') !== '' ? Number(g('sort')) : (self ? o.sort : aasSgnaKids(o.parent).reduce(function (m, k) { return Math.max(m, k.sort || 0); }, 0) + 1);
  if (!self) { AAS.sgna.push(o); if (mode === 'child') aasSgnaFold[tgt.id] = false; }
  aasPersist(); admCloseModal(); asiteRender();
  admToast(self ? '「' + o.name + '」을(를) 수정했습니다.' + (aogState(o) === 'end' ? ' (폐쇄 상태)' : '') : '가상 조직 「' + o.name + '」을(를) 등록했습니다.');
}
function aogAskDel(id) {
  var o = aasSgnaById(id); if (!o) return;
  if (!aogOwn(o)) { admToast('HR 에서 받은 조직은 삭제할 수 없습니다.'); return; }
  var desc = aasSgnaDesc(o.id).map(aasSgnaById);
  var hrKid = desc.find(function (k) { return aasSgnaUsed(k) && !aogOwn(k); });
  if (hrKid) { admToast('아래에 HR 조직(' + hrKid.name + ')이 있어 삭제할 수 없습니다.'); return; }
  var n = desc.filter(function (k) { return aasSgnaUsed(k); }).length;
  aasConfirm('삭제 확인', '<b>' + aogE(o.name) + '</b> 을(를) 삭제하시겠습니까?'
    + (n ? '<br><span style="color:#c40025">하위 조직 ' + n + '개도 함께 삭제됩니다.</span>' : '')
    + '<br><span class="adm-muted">기록을 남기려고 실제로 지우지 않고 <b>삭제됨</b>으로 남깁니다. [폐쇄 · 삭제된 조직 보기]를 켜면 보입니다.</span>', '삭제', 'aogDel(' + o.id + ')');
}
function aogDel(id) {
  var o = aasSgnaById(id); if (!o || !aogOwn(o)) return;
  [id].concat(aasSgnaDesc(id)).forEach(function (k) { var x = aasSgnaById(k); if (x && aogOwn(x)) { x.used = false; x.delAt = aasToday(); } });
  aasPersist(); admCloseModal(); asiteRender(); admToast('「' + o.name + '」을(를) 삭제했습니다. 기록은 삭제됨으로 남습니다.');
}
function aogRestore(id) {
  var o = aasSgnaById(id); if (!o || !aogOwn(o)) return;
  var p = o.parent ? aasSgnaById(o.parent) : null;
  if (p && !aasSgnaUsed(p)) { admToast('상위 조직(' + p.name + ')이 삭제된 상태입니다. 상위 조직을 먼저 되살려 주세요.'); return; }
  o.used = true; delete o.delAt; aasPersist(); admCloseModal(); asiteRender();
  var n = aasSgnaDesc(id).filter(function (k) { return !aasSgnaUsed(aasSgnaById(k)); }).length;
  admToast('되살렸습니다.' + (n ? ' 하위 조직 ' + n + '개는 삭제된 그대로입니다 — 필요하면 하나씩 되살려 주세요.' : ''));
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
    + '<div class="adm-modal-foot"><span class="adm-muted" style="margin-right:auto;font-size:12.5px">폐쇄 · 삭제된 조직은 빼고 보여 줍니다.</span><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
  setTimeout(function () { var el = document.getElementById('aog-ov-q'); if (el && document.activeElement !== el) el.focus(); }, 20);
}

// ── 설치: 조직도 · (옛) SG&A 화면을 이것으로 ──
(function aogInstall() {
  if (typeof AAS_RENDER === 'undefined') return;
  AAS_RENDER.org = aogHtml; AAS_RENDER.sgna = aogHtml;
  if (typeof ADMIN_SECTIONS !== 'undefined') {
    var s = ADMIN_SECTIONS.find(function (x) { return x.key === 'org'; });
    if (s) { s.desc = 'HR 조직(SG&A 조직 포함)을 트리로 조회하고, 필요한 가상 조직을 직접 등록 · 수정 · 삭제합니다.'; s.src = 'HR 조직 연동(조회 전용) + 관리자 직접 등록(가상 조직)'; }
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
    // [2026.12.07 UX 점검] 표 글자 진하게 · 코드 13px — 공유 .adm-muted · .adm-code · .adm-note 는 고치지 않고 .aog-wrap 안에서만
    + '.aog-wrap .asg-table td.adm-code{font-size:13px;color:#334155}.aog-wrap .asg-table td.adm-muted,.aog-wrap .aas-cnt .adm-muted,.aog-wrap .asg-chk .adm-muted{color:#475569}.aog-wrap .asg-table td.adm-muted{font-size:12.5px}'
    + '.asite-content .aog-wrap .asg-table th,.asite-content .aog-wrap .asg-table td{padding-left:8px;padding-right:8px}'
    + '.aog-wrap .adm-note{color:#475569}.aog-wrap .adm-note b{color:#1e293b}.aog-wrap .aorg-dim td{color:#94a3b8}'
    // [＋ 하위 등록] = 맨 오른쪽, 가벼운 글자 버튼(줄마다 굵은 버튼이 늘어서지 않게)
    + '.aog-kid-c{text-align:right!important;white-space:nowrap}.aog-kid{border:0;background:none;font-family:inherit;font-size:12.5px;font-weight:600;color:#1d4ed8;padding:2px 4px;border-radius:6px;cursor:pointer}.aog-wrap .asg-table td.aog-kid-c{padding-left:2px;padding-right:4px}'
    + '.aog-kid:hover{background:#eff6ff;text-decoration:underline}.aog-kid:focus-visible{outline:2px solid #2563eb;outline-offset:1px}'
    + '.aog-ov-cnt{font-size:12.5px;margin-right:6px}.aog-ov-grid{padding:10px 20px 4px;max-height:62vh;overflow:auto}';
  document.head.appendChild(st);
})();
