// ════════════════════════════════════════
//  관리자 > 결재라인 관리 — AS-IS 결재선 관리 구조        작성: 남주
// ════════════════════════════════════════
//
// AS-IS: base-front src/views/shared/approvalLine/ApprovalLineManagement.vue (화면 제목 「결재선 관리」)
//   · 왼쪽: 서비스 선택 + 결재선 목록(정보변경 · 삭제하기) + [＋ 결재선 생성](결재선 명 · 표시제목 · 관련 업무)
//   · 오른쪽: 결재선 미리보기 + 「결재선 정의」 표(결재자 한 줄씩) + 「전결기준」 표(어디서 결재가 끝나는지)
//   · 새 결재선은 기본 결재자(기안 → 팀리더 → 본부장 → 부문장 → 총괄 → 대표이사)와 '기본' 전결기준을 갖고 시작
//     (components/biz/classes/Approval.ts:getDefaultApprovalLine · getDefaultArbitraryDecisionRegulation)
// admin-approval.js(수진)의 'apvline' 화면(업무구분 탭 + 적용 조건 · 결재선 글자 입력)은 고치지 않고, 이 파일이 'apvline' 키를 덮는다.
// 목업에서 바꾼 것: 결재자유형 '사용자그룹' 제외(2차에서 사용자 그룹 안 씀) · 줄 끌기 대신 ▲▼ · 정보변경/삭제하기는 목록 줄의 버튼

// ── 목업 데이터 ──
var AAV_SVC = ['기반관리', '수주관리', '플랫폼관리', '추정관리', '투자관리', '데이터 인사이트'];
var AAV_ACT = ['실행예산 상신', '사내 프로젝트 개설 신청', 'W/G 프로젝트 개설 신청', '프로젝트 종료 신청', '원가 조정 상신'];
var AAV_STEP_TYPES = ['기안', '협조', '검토', '참조', '승인', '회람'];
var AAV_APPROVER_TYPES = ['개인', '역할', '조직_구성원', '조직_직책자'];   // AS-IS 의 '사용자그룹'은 제외
var AAV_ADT = ['팀리더', '본부장', '부문장', '총괄', '대표이사'];          // 전결권자(기본 결재자) — AS-IS ArbitraryDecisionTypes(CoE장은 AS-IS 도 주석 처리)

function aavDefaultSteps() {
  return [{ par: false, org: false, type: '기안', aType: '개인', detail: '개인', title: '기안', alias: '', approver: '', req: false, def: true, adt: '' }]
    .concat(AAV_ADT.map(function (t) { return { par: false, org: false, type: '검토', aType: '조직_직책자', detail: '기안자의 조직', title: t, alias: '', approver: '', req: false, def: true, adt: t }; }));
}
function aavDefaultRegs() { return [{ name: '기본', map: { 기안자: false, 팀리더: false, 본부장: false, 부문장: false, 총괄: false, 대표이사: false }, used: true }]; }
function aavReg(name, on) { var m = aavDefaultRegs()[0].map; Object.keys(on || {}).forEach(function (k) { m[k] = on[k]; }); return { name: name, map: m, used: true }; }
function aavWith(extra) { var s = aavDefaultSteps(); s.splice.apply(s, [1, 0].concat(extra)); return s; }

var AAV_DEF = {
  lines: [
    { id: 1, svc: '수주관리', name: 'BUDGET_EXEC', title: '실행예산 결재', activity: '실행예산 상신',
      steps: aavWith([]),
      regs: aavDefaultRegs().concat([aavReg('1억원 미만', { 팀리더: true }), aavReg('1억 ~ 5억원', { 본부장: true }), aavReg('5억원 이상', { 부문장: true })]) },
    { id: 2, svc: '기반관리', name: 'PJT_OPEN_INTERNAL', title: '사내 프로젝트 개설', activity: '사내 프로젝트 개설 신청',
      steps: aavWith([{ par: false, org: false, type: '협조', aType: '조직_직책자', detail: '(전사)IT운영팀', title: '운영팀장', alias: '', approver: '', req: true, def: false, adt: '' }]),
      regs: aavDefaultRegs().concat([aavReg('사내 개설', { 본부장: true })]) },
    { id: 3, svc: '기반관리', name: 'PJT_OPEN_WG', title: 'W/G 프로젝트 개설', activity: 'W/G 프로젝트 개설 신청',
      steps: aavWith([
        { par: false, org: true,  type: '협조', aType: '역할', detail: '담당자', title: 'Account WG담당자', alias: '', approver: '', req: true, def: false, adt: '' },
        { par: true,  org: false, type: '협조', aType: '조직_직책자', detail: '기안자의 조직', title: 'Account 팀장', alias: '', approver: '', req: false, def: false, adt: '' },
      ]),
      regs: aavDefaultRegs().concat([aavReg('W/G 30억 미만', { 본부장: true }), aavReg('W/G 30억 이상', { 부문장: true })]) },
  ],
};
var AAV_KEY = 'budgetai.admin.asisapv.v1';
var AAV = {};
(function aavLoad() {
  var s = {};
  try { s = JSON.parse(localStorage.getItem(AAV_KEY) || '{}') || {}; } catch (e) { s = {}; }
  Object.keys(AAV_DEF).forEach(function (k) { AAV[k] = s[k] != null ? s[k] : JSON.parse(JSON.stringify(AAV_DEF[k])); });
})();
function aavPersist() { try { localStorage.setItem(AAV_KEY, JSON.stringify(AAV)); } catch (e) {} }
function aavE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function aavToast(m) { if (typeof admToast === 'function') admToast(m); }

// ── 화면 상태 ──
var aavSvc = '';          // 왼쪽 서비스 선택('' = 전체)
var aavSelId = null;      // 고른 결재선
var aavRow = null;        // 결재선 정의에서 고른 줄
var aavRegRow = null;     // 전결기준에서 고른 줄
var aavRegName = '기본';  // 미리보기에 쓰는 전결기준
var aavDirty = false;

function aavLines() { return AAV.lines.filter(function (l) { return !aavSvc || l.svc === aavSvc; }); }
function aavCur() {
  var ls = aavLines();
  var c = ls.find(function (l) { return l.id === aavSelId; });
  if (!c && ls.length) { c = ls[0]; aavSelId = c.id; }
  return c || null;
}

// 미리보기 — 고른 전결기준에서 결재가 끝나는 곳까지(제 해석: 체크한 전결권자 뒤의 기본 결재자는 생략, 기안전결은 기안만)
function aavPreview(l) {
  var reg = l.regs.find(function (r) { return r.name === aavRegName && r.used; }) || l.regs[0];
  var stop = -1;
  if (reg && !reg.map.기안자) AAV_ADT.forEach(function (t, i) { if (stop < 0 && reg.map[t]) stop = i; });
  var html = [];
  l.steps.forEach(function (s, i) {
    var skip = reg && reg.map.기안자 ? i > 0 : (stop >= 0 && s.adt && AAV_ADT.indexOf(s.adt) > stop);
    var who = s.approver || (s.aType === '개인' ? '' : s.aType === '역할' ? s.detail + ' 권한 사용자' : (s.detail === '기안자의 조직' ? '기안자 조직' : s.detail) + (s.aType === '조직_직책자' ? '의 직책자' : ' 구성원'));
    html.push((i && !s.par ? '<span class="aav-arr">→</span>' : i ? '<span class="aav-arr">∥</span>' : '')
      + '<span class="aav-chip' + (skip ? ' skip' : '') + (stop >= 0 && s.adt === AAV_ADT[stop] ? ' stop' : '') + '"><b>' + aavE(s.type) + '</b> ' + aavE(s.alias || s.title) + (who ? '<i>' + aavE(who) + '</i>' : '') + '</span>');
  });
  return '<div class="aav-prev">' + html.join('') + '</div>'
    + '<div class="aav-prev-n">전결기준 「' + aavE(reg ? reg.name : '기본') + '」 기준 · 회색은 생략되는 결재자, 빨간 테두리는 전결권자(여기서 결재 끝)</div>';
}

function aavHtml() {
  var l = aavCur();
  var list = aavLines();
  var left = '<div class="aas-side aav-side"><div class="aav-svc"><select class="adm-search" onchange="aavSetSvc(this.value)"><option value="">전체</option>'
    + AAV_SVC.map(function (s) { return '<option' + (aavSvc === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + (list.length ? list.map(function (x) {
      return '<div class="aav-li' + (l && x.id === l.id ? ' on' : '') + '" onclick="aavPick(' + x.id + ')"><div class="aav-li-t">' + aavE(x.title) + '</div>'
        + '<div class="aav-li-s">' + aavE(x.svc) + ' · ' + aavE(x.activity) + '</div>'
        + '<div class="aav-li-b"><button class="adm-btn sm" onclick="event.stopPropagation();aavLineForm(' + x.id + ')">정보변경</button><button class="adm-btn sm del" onclick="event.stopPropagation();aavAskDelLine(' + x.id + ')">삭제하기</button></div></div>';
    }).join('') : '<div class="aav-empty0">결재선이 존재하지 않습니다.</div>')
    + '<div class="aas-side-btns"><button class="adm-btn pri" style="flex:1" onclick="aavLineForm(null)">＋ 결재선 생성</button></div></div>';

  if (!l) return '<div class="aas-split">' + left + '<div class="aas-main aar-empty">왼쪽에서 결재선을 고르거나 [＋ 결재선 생성]으로 만드세요.</div></div>' + aavNote();

  var regOpts = l.regs.filter(function (r) { return r.used; }).map(function (r) { return '<option' + (r.name === aavRegName ? ' selected' : '') + '>' + aavE(r.name) + '</option>'; }).join('');
  var head = '<div class="aav-head"><b class="aav-title">' + aavE(l.svc) + ' &gt; ' + aavE(l.title) + '</b><span class="aas-sp"></span>'
    + '<label class="aav-reglbl">전결기준 <select class="adm-search" onchange="aavSetRegName(this.value)">' + regOpts + '</select></label></div>';

  // 결재선 정의
  var firstAdt = l.steps.findIndex(function (s) { return !!s.adt; });
  var steps = l.steps.map(function (s, i) {
    var lock = s.def;
    var dis = lock ? ' disabled' : '';
    var detail = s.aType === '개인' ? '<span class="adm-muted">개인</span>'
      : '<button class="aav-pickbtn" onclick="aavPickDetail(' + i + ')"' + dis + '>' + aavE(s.detail || '선택') + ' 🔍</button>';
    var who = s.aType === '조직_직책자' && s.detail === '기안자의 조직' ? '<span class="adm-muted">기안 때 정해짐</span>'
      : '<button class="aav-pickbtn" onclick="aavPickApprover(' + i + ')">' + (s.approver ? aavE(s.approver) : '<span class="adm-muted">지정</span>') + ' 🔍</button>';
    var mv = lock ? '' : '<button class="aav-mv" onclick="aavMove(' + i + ',-1)"' + (i <= 1 ? ' disabled' : '') + '>▲</button><button class="aav-mv" onclick="aavMove(' + i + ',1)"' + (i + 1 >= (firstAdt < 0 ? l.steps.length : firstAdt) ? ' disabled' : '') + '>▼</button>';
    return '<tr class="' + (aavRow === i ? 'aav-sel' : '') + (lock ? ' aav-def' : '') + '" onclick="aavPickRow(' + i + ')">'
      + '<td class="num">' + (i + 1) + (mv ? ' ' + mv : '') + '</td>'
      + '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSet(' + i + ',\'par\',this.checked)"' + (s.par ? ' checked' : '') + (lock || i === 0 ? ' disabled' : '') + '></td>'
      + '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSet(' + i + ',\'org\',this.checked)"' + (s.org ? ' checked' : '') + (s.aType !== '역할' ? ' disabled' : '') + '></td>'
      + '<td><select onchange="aavSet(' + i + ',\'type\',this.value)"' + dis + '>' + AAV_STEP_TYPES.map(function (t) { return '<option' + (s.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></td>'
      + '<td><select onchange="aavSetType(' + i + ',this.value)"' + dis + '>' + AAV_APPROVER_TYPES.map(function (t) { return '<option' + (s.aType === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></td>'
      + '<td>' + detail + '</td>'
      + '<td>' + (s.aType === '개인' && !lock ? '<input class="aav-in" value="' + aavE(s.title) + '" onchange="aavSet(' + i + ',\'title\',this.value)">' : aavE(s.title)) + '</td>'
      + '<td>' + (s.adt ? '<input class="aav-in" value="' + aavE(s.alias) + '" placeholder="별칭" onchange="aavSet(' + i + ',\'alias\',this.value)">' : '<span class="adm-muted">-</span>') + '</td>'
      + '<td>' + who + '</td>'
      + '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSet(' + i + ',\'req\',this.checked)"' + (s.req ? ' checked' : '') + '></td></tr>';
  }).join('');
  var stepBox = '<div class="adm-toolbar aas-bar"><b class="aar-h0">결재선 정의</b><span class="aas-sp"></span>'
    + '<button class="adm-btn sm" onclick="aavAddStep()">＋ 결재선 추가</button><button class="adm-btn sm del" onclick="aavDelStep()">결재선 삭제</button><button class="adm-btn sm pri" onclick="aavSave()">저장</button></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table aav-table"><thead><tr><th class="num">순번</th><th class="aav-c">병렬</th><th class="aav-c">담당조직</th><th>구분</th><th>결재자유형</th><th>결재자유형상세</th><th>결재선명</th><th>결재선명별칭</th><th>결재자</th><th class="aav-c">필수</th></tr></thead><tbody>' + steps + '</tbody></table></div>';

  // 전결기준
  var regs = l.regs.map(function (r, i) {
    var base = r.name === '기본';
    return '<tr class="' + (aavRegRow === i ? 'aav-sel' : '') + '" onclick="aavPickReg(' + i + ')">'
      + '<td>' + (base ? '<b>기본</b>' : '<input class="aav-in" value="' + aavE(r.name) + '" onclick="event.stopPropagation()" onchange="aavSetReg(' + i + ',\'name\',this.value)">') + '</td>'
      + AAV_ADT.map(function (t) { return '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSetReg(' + i + ',\'' + t + '\',this.checked)"' + (r.map[t] ? ' checked' : '') + (r.map.기안자 ? ' disabled' : '') + '></td>'; }).join('')
      + '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSetReg(' + i + ',\'기안자\',this.checked)"' + (r.map.기안자 ? ' checked' : '') + '></td>'
      + '<td class="aav-c"><button class="adm-pill ' + (r.used ? 'green' : 'gray') + ' aas-pillbtn" onclick="event.stopPropagation();aavSetReg(' + i + ',\'used\',' + !r.used + ')">' + (r.used ? '사용' : '미사용') + '</button></td></tr>';
  }).join('');
  var regBox = '<div class="adm-toolbar aas-bar aav-mt"><b class="aar-h0">전결기준</b><span class="aas-sp"></span>'
    + '<button class="adm-btn sm" onclick="aavAddReg()">＋ 전결기준 추가</button><button class="adm-btn sm del" onclick="aavDelReg()">전결기준 삭제</button><button class="adm-btn sm pri" onclick="aavSave()">저장</button></div>'
    + '<table class="adm-table aas-table aav-table"><thead><tr><th>구분</th>' + AAV_ADT.map(function (t) { return '<th class="aav-c">' + t + '</th>'; }).join('') + '<th class="aav-c">기안전결</th><th class="aav-c">사용여부</th></tr></thead><tbody>' + regs + '</tbody></table>';

  return '<div class="aas-split">' + left + '<div class="aas-main">' + head
    + '<div class="aav-box"><div class="aav-box-h">결재선 미리보기</div>' + aavPreview(l) + '</div>'
    + (aavDirty ? '<div class="aav-dirty">저장하지 않은 변경이 있습니다. [저장]을 눌러 확정하세요.</div>' : '')
    + stepBox + regBox + '</div></div>' + aavNote();
}
function aavNote() {
  return '<div class="adm-note">※ 결재선 = 업무(관련 업무)마다 누가 어떤 순서로 결재하는지입니다. 새 결재선은 기본 결재자(기안 → 팀리더 → 본부장 → 부문장 → 총괄 → 대표이사, 기안자 조직의 직책자)로 시작하고, 기본 결재자는 지우거나 옮길 수 없습니다. [＋ 결재선 추가]한 줄은 기본 결재자 앞(기안 다음)에 들어갑니다.<br>'
    + '※ 전결기준 = 어디서 결재가 끝나는지입니다. 업무 화면이 상황(예: 금액 구간)에 맞는 전결기준을 골라 씁니다. \'기본\'은 지우거나 이름을 바꿀 수 없고, 구분 이름은 겹칠 수 없습니다. 기안전결을 켜면 기안만으로 끝납니다.<br>'
    + '※ 결재자유형: 개인(사람 지정) · 역할(권한 관리의 권한 그룹, 담당조직을 켜면 그 사람의 담당 조직 기준) · 조직_구성원 · 조직_직책자(기안자의 조직이면 기안 때 정해짐). AS-IS 의 사용자그룹은 쓰지 않아 뺐습니다.</div>';
}

// ── 왼쪽: 서비스 · 결재선 ──
function aavSetSvc(v) { aavSvc = v; aavSelId = null; aavRow = aavRegRow = null; aavRegName = '기본'; aavDirty = false; asiteRender(); }
function aavPick(id) { aavSelId = id; aavRow = aavRegRow = null; aavRegName = '기본'; aavDirty = false; asiteRender(); }
function aavLineForm(id) {
  var l = id != null ? AAV.lines.find(function (x) { return x.id === id; }) : null;
  if (!l && !aavSvc) { aavToast('서비스 선택 후 생성해 주세요.'); return; }
  var r = l || { svc: aavSvc, name: '', title: '', activity: '' };
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>결재선 ' + (l ? '수정' : '생성') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form"><div class="adm-field full"><label>서비스</label><input readonly value="' + aavE(r.svc) + '"></div>'
    + '<div class="adm-field full"><label>결재선 명<span class="req">*</span></label><input id="aav-f-name" value="' + aavE(r.name) + '" placeholder="결재선 명을 입력 하세요."></div>'
    + '<div class="adm-field full"><label>결재선 표시제목<span class="req">*</span></label><input id="aav-f-title" value="' + aavE(r.title) + '" placeholder="결재선 표시제목을 입력 하세요."></div>'
    + '<div class="adm-field full"><label>관련 업무<span class="req">*</span></label><select id="aav-f-act"><option value="">관련 업무를 선택 하세요.</option>'
    + AAV_ACT.map(function (a) { return '<option' + (r.activity === a ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aavLineSave(' + (l ? l.id : 'null') + ')">저장</button></div></div>');
}
function aavLineSave(id) {
  var g = function (k) { var el = document.getElementById(k); return el ? String(el.value).trim() : ''; };
  var name = g('aav-f-name'), title = g('aav-f-title'), act = g('aav-f-act');
  if (!name || !title || !act) { aavToast('결재선 명 · 표시제목 · 관련 업무는 필수입니다.'); return; }
  if (id != null && id !== 'null') {
    var l = AAV.lines.find(function (x) { return x.id === Number(id); });
    l.name = name; l.title = title; l.activity = act;
  } else {
    var nid = AAV.lines.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
    AAV.lines.push({ id: nid, svc: aavSvc, name: name, title: title, activity: act, steps: aavDefaultSteps(), regs: aavDefaultRegs() });
    aavSelId = nid; aavRegName = '기본'; aavRow = aavRegRow = null;
  }
  aavPersist(); admCloseModal(); asiteRender(); aavToast('저장했습니다.');
}
function aavAskDelLine(id) {
  var l = AAV.lines.find(function (x) { return x.id === id; }); if (!l) return;
  admModal('<div class="adm-modal" style="width:380px"><div class="adm-modal-head"><b>결재선 삭제</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">삭제 하시겠습니까?<br><span class="adm-muted">' + aavE(l.title) + '</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn aas-danger" onclick="aavDelLine(' + id + ')">삭제</button></div></div>');
}
function aavDelLine(id) {
  AAV.lines = AAV.lines.filter(function (x) { return x.id !== id; });
  if (aavSelId === id) aavSelId = null;
  aavPersist(); admCloseModal(); asiteRender(); aavToast('삭제했습니다.');
}

// ── 결재선 정의 ──
function aavPickRow(i) { aavRow = i; asiteRender(); }
function aavTouch() { aavDirty = true; asiteRender(); }
function aavSet(i, k, v) { var s = aavCur().steps[i]; if (!s) return; s[k] = v; aavTouch(); }
// 결재자유형을 바꾸면 상세 · 결재자를 비움(AS-IS onApprovalGridChanged)
function aavSetType(i, v) {
  var s = aavCur().steps[i]; if (!s) return;
  s.aType = v; s.detail = v === '개인' ? '개인' : v.indexOf('조직') >= 0 ? '기안자의 조직' : '';
  s.title = v === '개인' ? '' : s.detail; s.approver = ''; s.org = false;
  aavTouch();
}
function aavAddStep() {
  var l = aavCur(); if (!l) return;
  var at = l.steps.findIndex(function (s) { return !!s.adt; }); if (at < 0) at = l.steps.length;
  l.steps.splice(at, 0, { par: false, org: false, type: '협조', aType: '개인', detail: '개인', title: '', alias: '', approver: '', req: false, def: false, adt: '' });
  aavRow = at; aavTouch();
}
function aavDelStep() {
  var l = aavCur(); if (!l) return;
  if (aavRow == null || !l.steps[aavRow]) { aavToast('삭제할 줄을 먼저 고르세요.'); return; }
  if (l.steps[aavRow].def) { aavToast('기본 결재자 (기안자, 전결권자)는 삭제 할 수 없습니다.'); return; }
  l.steps.splice(aavRow, 1); aavRow = null; aavTouch();
}
function aavMove(i, d) {
  var l = aavCur(); var j = i + d; var s = l.steps;
  if (!s[i] || !s[j] || s[i].def || s[j].def) return;
  var t = s[i]; s[i] = s[j]; s[j] = t; aavRow = j; aavTouch();
}
// 결재자유형상세 고르기 — 역할: 권한 그룹 / 조직: 조직(+ 기안자의 조직)
function aavPickDetail(i) {
  var s = aavCur().steps[i]; if (!s) return;
  var opts = s.aType === '역할'
    ? ((typeof AAR !== 'undefined' && AAR.roles) || []).filter(function (r) { return r.used; }).map(function (r) { return r.name; })
    : ['기안자의 조직'].concat(((typeof AAS !== 'undefined' && AAS.memberOrg) || []).map(function (o) { return o.name; }));
  aavPicker(s.aType === '역할' ? '역할(권한 그룹) 선택' : '조직 선택', opts, 'aavPickDetailSave(' + i + ',', s.detail);
}
function aavPickDetailSave(i, v) {
  var s = aavCur().steps[i];
  if (s.detail !== v) s.approver = '';
  if (!s.title || s.title === s.detail) s.title = v;
  s.detail = v; admCloseModal(); aavTouch();
}
// 결재자 지정 — 개인: 구성원 전체 / 역할: 그 권한 그룹 사람 / 조직: 그 조직 구성원(직책자면 팀원 제외)
function aavPickApprover(i) {
  var s = aavCur().steps[i]; if (!s) return;
  var mem = (typeof AAS !== 'undefined' && AAS.member) || [], opts;
  if (s.aType === '역할') {
    if (typeof aarSeedUsers === 'function') aarSeedUsers();
    var r = ((typeof AAR !== 'undefined' && AAR.roles) || []).find(function (x) { return x.name === s.detail; });
    if (!r) { aavToast('결재자유형상세(역할)를 먼저 고르세요.'); return; }
    opts = ((AAR.roleUsers || {})[r.id] || []).map(function (u) { return u.name + ' (' + u.emp + ')'; });
  } else if (s.aType === '개인') {
    opts = mem.map(function (m) { return m.name + ' (' + m.emp + ')'; });
  } else {
    if (!s.detail) { aavToast('결재자유형상세(조직)를 먼저 고르세요.'); return; }
    opts = mem.filter(function (m) { return m.dept === s.detail && (s.aType === '조직_구성원' || m.duty !== '팀원'); }).map(function (m) { return m.name + ' (' + m.emp + ')'; });
  }
  aavPicker('결재자 지정', [''].concat(opts), 'aavPickApproverSave(' + i + ',', s.approver);
}
function aavPickApproverSave(i, v) { aavCur().steps[i].approver = v; admCloseModal(); aavTouch(); }
function aavPicker(title, opts, call, cur) {
  admModal('<div class="adm-modal" style="width:420px"><div class="adm-modal-head"><b>' + aavE(title) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-pick">' + (opts.length ? opts.map(function (o) {
      return '<div class="aas-pick-i' + (o === cur ? ' aav-on' : '') + '" onclick="' + call + '\'' + String(o).replace(/'/g, "\\'") + '\')">' + (o ? aavE(o) : '<span class="adm-muted">(지정 안 함 — 기안 때 정함)</span>') + '</div>';
    }).join('') : '<div class="adm-muted" style="padding:14px 0">고를 수 있는 대상이 없습니다.</div>') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

// ── 전결기준 ──
function aavSetRegName(v) { aavRegName = v; asiteRender(); }
function aavPickReg(i) { aavRegRow = i; var r = aavCur().regs[i]; if (r && r.used) aavRegName = r.name; asiteRender(); }
function aavSetReg(i, k, v) {
  var r = aavCur().regs[i]; if (!r) return;
  if (k === 'name') { if (aavRegName === r.name) aavRegName = v; r.name = v; }
  else if (k === 'used') { if (r.name === '기본' && !v) { aavToast("'기본' 전결기준은 끌 수 없습니다."); return; } r.used = v; if (!v && aavRegName === r.name) aavRegName = '기본'; }
  else { r.map[k] = v; if (k === '기안자' && v) AAV_ADT.forEach(function (t) { r.map[t] = false; }); }
  aavTouch();
}
function aavAddReg() { var l = aavCur(); if (!l) return; l.regs.push(aavReg('', {})); aavRegRow = l.regs.length - 1; aavTouch(); }
function aavDelReg() {
  var l = aavCur(); if (!l) return;
  var r = l.regs[aavRegRow];
  if (!r) { aavToast('삭제할 줄을 먼저 고르세요.'); return; }
  if (r.name === '기본') { aavToast("'기본' 전결기준은 삭제할 수 없습니다."); return; }
  l.regs.splice(aavRegRow, 1); aavRegRow = null; if (aavRegName === r.name) aavRegName = '기본'; aavTouch();
}

// ── 저장 (결재선 정의 · 전결기준 함께, AS-IS saveApprovalLine) ──
function aavSave() {
  var l = aavCur(); if (!l) return;
  var bad = l.steps.find(function (s) { return !s.type || !s.aType || !s.detail; });
  if (bad) { aavToast('구분 · 결재자유형 · 결재자유형상세는 필수입니다.'); return; }
  if (l.regs.some(function (r) { return !String(r.name).trim(); })) { aavToast('전결기준 구분을 입력해 주세요.'); return; }
  var names = l.regs.map(function (r) { return String(r.name).trim(); });
  if (new Set(names).size !== names.length) { aavToast('전결기준 구분은 중복될 수 없습니다.'); return; }
  aavPersist(); aavDirty = false; asiteRender(); aavToast('저장했습니다.');
}

// ── 화면 등록: 'apvline' 을 이 화면으로 덮음 ──
(function aavRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  var sec = ADMIN_SECTIONS.find(function (x) { return x.key === 'apvline'; });
  if (sec) { sec.desc = '업무마다 결재자 순서(결재선 정의)와 결재가 끝나는 곳(전결기준)을 관리합니다.'; sec.src = '관리자 직접 설정 (AS-IS 결재선 관리)'; }
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'apvline' ? aavHtml() : before(key); };
})();

(function aavStyle() {
  if (document.getElementById('aav-style')) return;
  var st = document.createElement('style'); st.id = 'aav-style';
  st.textContent = ''
    + '.aav-side{flex:0 0 220px;padding:10px}'
    + '.aav-svc select{width:100%;margin-bottom:8px}'
    + '.aav-li{border:1px solid transparent;border-radius:10px;padding:9px 10px;cursor:pointer;margin-bottom:4px}'
    + '.aav-li:hover{background:#f5f7fb}'
    + '.aav-li.on{background:var(--sk-blue-soft,#eaf2fe);border-color:#cfe0fb}'
    + '.aav-li-t{font-size:14px;font-weight:800;color:#1f2937}'
    + '.aav-li-s{font-size:12px;color:#64748b;margin-top:2px}'
    + '.aav-li-b{display:none;gap:4px;margin-top:6px}'
    + '.aav-li.on .aav-li-b{display:flex}'
    + '.aav-empty0{padding:20px 6px;color:#94a3b8;font-size:13px;text-align:center}'
    + '.aav-head{display:flex;align-items:center;gap:10px;margin:2px 0 10px}'
    + '.aav-title{font-size:16px}'
    + '.aav-reglbl{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#334155;white-space:nowrap}.aav-reglbl select{width:auto;min-width:150px}'
    + '.aav-box{background:#f8fafc;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:12px 14px;margin-bottom:14px}'
    + '.aav-box-h{font-size:13px;font-weight:800;color:#475569;margin-bottom:8px}'
    + '.aav-prev{display:flex;flex-wrap:wrap;align-items:center;gap:4px 0}'
    + '.aav-chip{display:inline-flex;flex-direction:column;background:#fff;border:1px solid #cfe0fb;border-radius:8px;padding:4px 10px;font-size:13px;color:#1e3a8a;line-height:1.35}'
    + '.aav-chip b{font-size:11.5px;color:#2563eb}'
    + '.aav-chip i{font-style:normal;font-size:11.5px;color:#64748b}'
    + '.aav-chip.skip{opacity:.38;border-style:dashed}'
    + '.aav-chip.stop{border:2px solid #dc2626}'
    + '.aav-arr{color:#94a3b8;margin:0 6px;font-weight:800}'
    + '.aav-prev-n{font-size:12px;color:#64748b;margin-top:8px}'
    + '.aav-dirty{background:#fffbea;border:1px solid #fde68a;border-radius:8px;padding:8px 12px;font-size:13px;color:#92400e;margin-bottom:10px}'
    + '.aav-table td,.aav-table th{white-space:nowrap}'
    + '.aav-table select,.aav-in{font:inherit;font-size:13px;padding:4px 6px;border:1px solid var(--sk-border,#e5e7eb);border-radius:6px;background:#fff}'
    + '.aav-in{width:100px}.aav-table td,.aav-table th{padding-left:8px!important;padding-right:8px!important}'
    + '.aav-table select:disabled{background:#f1f5f9;color:#64748b}'
    + '.aav-c{text-align:center!important}'
    + '.aav-sel td{background:#eef5ff!important}'
    + '.aav-def td{color:#475569}'
    + '.aav-pickbtn{border:1px solid var(--sk-border,#e5e7eb);background:#fff;border-radius:6px;padding:4px 8px;font:inherit;font-size:13px;cursor:pointer}'
    + '.aav-pickbtn:disabled{background:#f1f5f9;cursor:default}'
    + '.aav-mv{border:0;background:none;cursor:pointer;color:#64748b;font-size:11px;padding:0 3px}'
    + '.aav-mv:disabled{opacity:.25;cursor:default}'
    + '.aav-mt{margin-top:18px}'
    + '.aav-on{background:#eef5ff}';
  document.head.appendChild(st);
})();
