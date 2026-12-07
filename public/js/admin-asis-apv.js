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
// [2026.12.07] UX 점검 — 결재자 순서 표 칸 너비를 줄여 1280px 에도 들어가게 · 연회색 글자 진하게(대비 4.5:1 이상) · 미리보기에서 빠지는 결재자도 읽히게('빠짐' 글자 + 점선) ·
//   결재라인 탭을 닫거나 브라우저를 닫을 때 확인(다른 메뉴로 옮겨 가는 건 고친 내용이 남아 있어 묻지 않음) ·
//   결재선 생성 팝업 칸 이름 옆 설명 뺌 · 결재자 지정 팝업 사번 13px · 전결기준 설명 줄임
// 목업에서 바꾼 것: 결재자유형 '사용자그룹' 제외(2차에서 사용자 그룹 안 씀) · 줄 끌기 대신 ▲▼ · 정보변경/삭제하기는 제목 줄 [정보 수정] · 팝업 안 [삭제]

// ── 목업 데이터 ──
var AAV_SVC = ['기반관리', '수주관리', '플랫폼관리', '추정관리', '투자관리', '데이터 인사이트'];
var AAV_ACT = ['실행예산 상신', '사내 프로젝트 개설 신청', 'W/G 프로젝트 개설 신청', '프로젝트 종료 신청', '원가 조정 상신'];
var AAV_STEP_TYPES = ['기안', '협조', '검토', '참조', '승인', '회람'];
var AAV_APPROVER_TYPES = ['개인', '권한 그룹', '조직_구성원', '조직_직책자'];   // AS-IS 의 '사용자그룹'은 제외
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
        { par: false, org: true,  type: '협조', aType: '권한 그룹', detail: '담당자', title: 'Account WG담당자', alias: '', approver: '', req: true, def: false, adt: '' },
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
  // [2026.12.01] 화면 말 '역할' → '권한 그룹' — 예전에 저장된 결재자유형 값도 바꿈
  (function walk(o) { if (!o || typeof o !== 'object') return; if (o.aType === '역할') o.aType = '권한 그룹'; Object.keys(o).forEach(function (k) { walk(o[k]); }); })(AAV);
})();
function aavPersist() { try { localStorage.setItem(AAV_KEY, JSON.stringify(AAV)); } catch (e) {} }
function aavE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function aavToast(m) { if (typeof admToast === 'function') admToast(m); }

// ── 화면 상태 ──
// [2026.12.01 남주] UI/UX 개선
//   · 저장 한 곳(제목 줄) + 저장 안 한 변경 표시 · 다른 결재선/서비스로 넘어갈 때 확인 · 작업본(aavWork)에서만 고침 — 예전엔 저장 전 변경이 원본에 바로 섞였음
//   · 용어: 결재선 정의 → 결재자 순서 · [결재선 추가] → [＋ 결재자 추가] · 결재선명 → 결재자 이름 · 결재선명별칭 → 별칭 · 결재선 명 → 결재선 코드
//   · 줄 끝 [삭제](골라서 위 버튼 → 줄마다) · 기본 결재자 줄은 드롭다운 대신 글자 + [기본] · 칸 순서(자주 보는 칸 앞으로)
//   · 제목 줄에 결재선 코드 · 관련 업무 + [정보 수정](삭제는 팝업 안) · 결재선 코드 중복 검사 · 이모지 · 작은 ▲▼ · 알약 토글 정리
//   · AS-IS 맞춤: '기안자의 조직'이어도 결재자를 전체 구성원에서 지정 가능 · 결재자 이름 필수
var aavSvc = '';          // 왼쪽 서비스 선택('' = 전체)
var aavSelId = null;      // 고른 결재선
var aavWork = null;       // 고른 결재선의 작업본 — [저장] 전 변경은 여기에만
var aavRegName = '기본';  // 미리보기에 쓰는 전결기준
var aavDirty = false;
var aavErrRow = null;     // 저장 검사에서 걸린 결재자 줄

function aavLines() { return AAV.lines.filter(function (l) { return !aavSvc || l.svc === aavSvc; }); }
function aavBase() {
  var ls = aavLines();
  var b = ls.find(function (l) { return l.id === aavSelId; });
  if (!b && ls.length) { b = ls[0]; aavSelId = b.id; }
  return b || null;
}
function aavCur() {
  var b = aavBase();
  if (!b) { aavWork = null; return null; }
  if (!aavWork || aavWork.id !== b.id) { aavWork = JSON.parse(JSON.stringify(b)); aavDirty = false; aavErrRow = null; }
  return aavWork;
}

// 미리보기 — AS-IS 결재정보(서버 regulatedPreset)와 같게. [2026.12.01] AS-IS 화면으로 직접 시험해 확인:
//   · 전결권자(팀리더~대표이사)는 체크한 사람만 결재 — 중간을 비우면 그 사람도 빠짐
//   · 체크한 사람 중 가장 높은 사람이 '승인'(최종) · 아무것도 안 켜면 전결권자 없음
//   · 추가한 결재자(전결권자 아님)는 늘 포함 · 기안전결은 기안만
function aavPreview(l) {
  var reg = l.regs.find(function (r) { return r.name === aavRegName && r.used; }) || l.regs[0];
  var self = !!(reg && reg.map.기안자), top = -1;
  if (reg && !self) AAV_ADT.forEach(function (t, i) { if (reg.map[t]) top = i; });
  var html = [];
  l.steps.forEach(function (s, i) {
    var skip = self ? i > 0 : (s.adt ? !(reg && reg.map[s.adt]) : false);
    var fin = !self && top >= 0 && s.adt === AAV_ADT[top];
    var who = s.approver || (s.aType === '개인' ? '' : s.aType === '권한 그룹' ? s.detail + ' 권한 사용자' : (s.detail === '기안자의 조직' ? '기안자 조직' : s.detail) + (s.aType === '조직_직책자' ? '의 직책자' : ' 구성원'));
    html.push((i && !s.par ? '<span class="aav-arr">→</span>' : i ? '<span class="aav-arr" title="동시에 결재">∥</span>' : '')
      + '<span class="aav-chip' + (skip ? ' skip' : '') + (fin ? ' stop' : '') + '"' + (skip ? ' title="이 전결기준에서는 빠짐"' : '') + '><b>' + (fin ? '승인' : aavE(s.type)) + (skip ? ' <em class="aav-skip-t">빠짐</em>' : '') + '</b> ' + aavE(s.alias || s.title || '(이름 없음)') + (who ? '<i>' + aavE(who) + '</i>' : '') + '</span>');
  });
  return '<div class="aav-prev">' + html.join('') + '</div>'
    + '<div class="aav-prev-n">' + (self ? '기안전결 — 기안만으로 끝납니다. ' : top < 0 ? '켠 전결권자가 없어 팀리더~대표이사는 모두 빠집니다. ' : '')
    + '점선 · \'빠짐\'은 이 기준에서 빠지는 결재자, 빨간 테두리는 최종 승인자(켠 전결권자 중 가장 높은 사람), ∥ 는 바로 앞 사람과 동시에 결재</div>';
}

var AAV_SEL_IC = 'url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 12 12%22%3E%3Cpath d=%22M2.5 4.5 6 8l3.5-3.5%22 fill=%22none%22 stroke=%22%23475569%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E")';

function aavHtml() {
  var l = aavCur();
  var list = aavLines();
  var left = '<div class="aas-side aav-side"><div class="aav-svc"><select class="adm-search aav-select" onchange="aavAskSvc(this.selectedIndex - 1)"><option value="">전체 서비스</option>'
    + AAV_SVC.map(function (s) { return '<option' + (aavSvc === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + (list.length ? list.map(function (x) {
      return '<div class="aav-li' + (l && x.id === l.id ? ' on' : '') + '" onclick="aavAskPick(' + x.id + ')"><div class="aav-li-t">' + aavE(x.title) + (l && x.id === l.id && aavDirty ? ' <span class="aav-dot" title="저장 안 한 변경">●</span>' : '') + '</div>'
        + '<div class="aav-li-s">' + aavE(x.svc) + ' · ' + aavE(x.activity) + '</div></div>';
    }).join('') : '<div class="aav-empty0">결재선이 존재하지 않습니다.</div>')
    + '<div class="aas-side-btns"><button class="adm-btn pri" style="flex:1" onclick="aavLineForm(null)">＋ 결재선 생성</button></div></div>';

  if (!l) return '<div class="aav-wrap"><div class="aas-split">' + left + '<div class="aas-main aar-empty">왼쪽에서 결재선을 고르거나 [＋ 결재선 생성]으로 만드세요.</div></div>' + aavNote() + '</div>';

  // 제목 줄: 결재선 정보 + [정보 수정] · 저장(한 곳)
  var head = '<div class="aav-head"><div class="aav-head-l"><div class="aav-title-row"><b class="aav-title">' + aavE(l.svc) + ' &gt; ' + aavE(l.title) + '</b>'
    + '<button class="adm-btn sm" onclick="aavLineForm(' + l.id + ')">정보 수정</button></div>'
    + '<div class="aav-meta"><span><em>결재선 코드</em><code>' + aavE(l.name) + '</code></span><span><em>관련 업무</em>' + aavE(l.activity) + '</span></div></div>'
    + '<span class="aas-sp"></span>'
    + (aavDirty ? '<span class="aav-dirty-pill">저장 안 한 변경 있음</span><button class="adm-btn" onclick="aavRevert()">되돌리기</button>' : '<span class="adm-muted aav-saved">변경 없음</span>')
    + '<button class="adm-btn pri" onclick="aavSave()"' + (aavDirty ? '' : ' disabled') + '>저장</button></div>';

  // 미리보기 + 전결기준 고르기
  var regOpts = l.regs.filter(function (r) { return r.used && String(r.name).trim(); }).map(function (r) { return '<option' + (r.name === aavRegName ? ' selected' : '') + '>' + aavE(r.name) + '</option>'; }).join('');
  var prev = '<div class="aav-box"><div class="aav-box-h"><span>결재선 미리보기</span><span class="aas-sp"></span>'
    + '<label class="aav-reglbl">전결기준 <select class="aav-select" onchange="aavSetRegName(this.value)">' + regOpts + '</select></label></div>' + aavPreview(l) + '</div>';

  // 결재자 순서 (AS-IS: 결재선 정의)
  var firstAdt = l.steps.findIndex(function (s) { return !!s.adt; });
  var lastFree = (firstAdt < 0 ? l.steps.length : firstAdt) - 1;
  var steps = l.steps.map(function (s, i) {
    var lock = s.def;
    var mv = lock ? '' : '<span class="aav-mvs"><button class="aav-mv" title="위로" onclick="aavMove(' + i + ',-1)"' + (i <= 1 ? ' disabled' : '') + '><i class="up"></i></button>'
      + '<button class="aav-mv" title="아래로" onclick="aavMove(' + i + ',1)"' + (i >= lastFree ? ' disabled' : '') + '><i></i></button></span>';
    var type = lock ? aavE(s.type) : '<select class="aav-select" onchange="aavSet(' + i + ',\'type\',this.value)">' + AAV_STEP_TYPES.map(function (t) { return '<option' + (s.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>';
    var name = (s.aType === '개인' && !lock ? '<input class="aav-in aav-in-name' + (aavErrRow === i ? ' aav-bad' : '') + '" value="' + aavE(s.title) + '" placeholder="예: 운영팀장" oninput="aavSetQuiet(' + i + ',\'title\',this.value)">' : '<span class="aav-nm">' + aavE(s.title) + '</span>')
      + (lock ? ' <span class="aav-base" title="기본 결재자 — 지우거나 순서 · 구분 · 결재자 유형을 바꿀 수 없음">기본</span>' : '');
    var alias = s.adt ? '<input class="aav-in aav-in-alias" title="별칭 — 이 기본 결재자를 다른 이름으로 보일 때" value="' + aavE(s.alias) + '" placeholder="별칭" oninput="aavSetQuiet(' + i + ',\'alias\',this.value)">' : '';
    var fixed = s.aType === '조직_직책자' && s.detail === '기안자의 조직';
    var who = '<button class="aav-pickbtn" onclick="aavPickApprover(' + i + ')">' + (s.approver ? aavE(s.approver) : '<span class="adm-muted">' + (fixed ? '기안 때 정해짐' : '지정') + '</span>') + '</button>';
    var aType = lock ? aavE(s.aType) : '<select class="aav-select" onchange="aavSetType(' + i + ',this.value)">' + AAV_APPROVER_TYPES.map(function (t) { return '<option' + (s.aType === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>';
    // 기본 결재자(전결권자)도 어느 조직의 직책자인지는 바꿀 수 있음 — AS-IS 관리 화면이 막지 않고,
    // 결재 컴포넌트(BizBaseApproval:getApproverOrgId)가 이 조직(없으면 기안자 조직)과 그 상위 조직에서 직책자를 찾음
    var detail = s.aType === '개인' ? '<span class="adm-muted">개인</span>' : lock && !s.adt ? aavE(s.detail)
      : '<button class="aav-pickbtn" onclick="aavPickDetail(' + i + ')">' + (s.detail ? aavE(s.detail) : '<span class="adm-muted">선택</span>') + '</button>';
    var par = lock || i === 0 ? '<span class="adm-muted">-</span>' : '<input type="checkbox" onchange="aavSet(' + i + ',\'par\',this.checked)"' + (s.par ? ' checked' : '') + '>';
    var org = s.aType === '권한 그룹' ? '<input type="checkbox" onchange="aavSet(' + i + ',\'org\',this.checked)"' + (s.org ? ' checked' : '') + '>' : '<span class="adm-muted">-</span>';
    return '<tr class="' + (lock ? 'aav-def' : '') + (aavErrRow === i ? ' aav-err' : '') + '">'
      + '<td class="aav-c aav-no">' + (i + 1) + mv + '</td>'
      + '<td>' + type + '</td><td><div class="aav-namec">' + name + alias + '</div></td><td>' + who + '</td>'
      + '<td>' + aType + '</td><td>' + detail + '</td>'
      + '<td class="aav-c">' + par + '</td><td class="aav-c">' + org + '</td>'
      + '<td class="aav-c"><input type="checkbox" onchange="aavSet(' + i + ',\'req\',this.checked)"' + (s.req ? ' checked' : '') + '></td>'
      + '<td class="aav-c">' + (lock ? '' : '<button class="adm-btn sm del" onclick="aavDelStep(' + i + ')">삭제</button>') + '</td></tr>';
  }).join('');
  var th = function (t, tip, c) { return '<th' + (c ? ' class="aav-c"' : '') + (tip ? ' title="' + tip + '"' : '') + '>' + t + (tip && !c ? ' <span class="aav-q">?</span>' : '') + '</th>'; };
  var stepBox = '<div class="adm-toolbar aas-bar"><b class="aar-h0">결재자 순서</b><span class="adm-muted aav-sub">위에서부터 차례로 결재합니다</span><span class="aas-sp"></span>'
    + '<button class="adm-btn sm" onclick="aavAddStep()">＋ 결재자 추가</button></div>'
    + '<div class="aav-legend"><b>병렬</b> 바로 위 결재자와 동시에 결재 · <b>담당조직</b> 결재자 유형이 권한 그룹일 때, 그 그룹 사람 중 기안 조직을 맡은 사람 · <b>필수</b> 기안자가 결재선을 바꿀 때 지우거나 옮길 수 없는 결재자 · <b>별칭</b> 기본 결재자를 다른 이름으로 보일 때 · <b class="aav-base">기본</b> 결재자는 결재자 · 별칭 · 유형 상세(어느 조직의 직책자인지) · 필수만 바꿀 수 있음</div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table aav-table aav-steps"><thead><tr>'
    + th('순서', '', 1) + th('구분') + th('결재자 이름 · 별칭', '결재자 이름: 미리보기에 보이는 이름 (AS-IS: 결재선명) / 별칭: 기본 결재자(팀리더 등)를 다른 이름으로 보일 때 (AS-IS: 결재선명별칭)')
    + th('결재자', '정해진 사람. 비우면 기안할 때 정함') + th('결재자 유형') + th('유형 상세', '권한 그룹이면 어느 그룹, 조직이면 어느 조직 (AS-IS: 결재자유형상세)')
    + th('병렬', '바로 위 결재자와 동시에 결재', 1) + th('담당<br>조직', '권한 그룹 결재자를 기안 조직 담당자로 찾음', 1) + th('필수', '기안자가 결재선을 바꿀 때 지우거나 옮길 수 없는 결재자', 1) + '<th></th>'
    + '</tr></thead><tbody>' + steps + '</tbody></table></div>';

  // 전결기준
  var regs = l.regs.map(function (r, i) {
    var base = r.name === '기본', on = r.used && r.name === aavRegName;
    return '<tr class="aav-regtr' + (on ? ' aav-sel' : '') + (r.used ? '' : ' aav-off') + '" onclick="aavPickReg(' + i + ')" title="누르면 위 미리보기에 이 기준이 보입니다">'
      + '<td>' + (base ? '<b>기본</b>' : '<input class="aav-in aav-in-reg" value="' + aavE(r.name) + '" placeholder="예: 1억원 미만" onclick="event.stopPropagation()" oninput="aavSetRegQuiet(' + i + ',this.value)">')
      + (on ? ' <span class="aav-now">미리보기 중</span>' : '') + '</td>'
      + AAV_ADT.map(function (t) { return '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSetReg(' + i + ',\'' + t + '\',this.checked)"' + (r.map[t] ? ' checked' : '') + (r.map.기안자 ? ' disabled' : '') + '></td>'; }).join('')
      + '<td class="aav-c"><input type="checkbox" onclick="event.stopPropagation()" onchange="aavSetReg(' + i + ',\'기안자\',this.checked)"' + (r.map.기안자 ? ' checked' : '') + '></td>'
      + '<td class="aav-c"><button class="aav-sw' + (r.used ? ' on' : '') + '"' + (base ? ' disabled title="\'기본\'은 끌 수 없습니다"' : '') + ' onclick="event.stopPropagation();aavSetReg(' + i + ',\'used\',' + !r.used + ')"><span></span></button></td>'
      + '<td class="aav-c">' + (base ? '' : '<button class="adm-btn sm del" onclick="event.stopPropagation();aavDelReg(' + i + ')">삭제</button>') + '</td></tr>';
  }).join('');
  var regBox = '<div class="adm-toolbar aas-bar aav-mt"><b class="aar-h0">전결기준</b><span class="adm-muted aav-sub">켠 사람 중 가장 높은 사람이 최종 승인 · 줄을 누르면 미리보기</span><span class="aas-sp"></span>'
    + '<button class="adm-btn sm" onclick="aavAddReg()">＋ 전결기준 추가</button></div>'
    + '<table class="adm-table aas-table aav-table"><thead><tr><th>구분</th>' + AAV_ADT.map(function (t) { return '<th class="aav-c">' + t + '</th>'; }).join('')
    + th('기안전결', '켜면 기안만으로 결재가 끝남', 1) + '<th class="aav-c">사용</th><th></th></tr></thead><tbody>' + regs + '</tbody></table>';

  return '<div class="aav-wrap"><div class="aas-split">' + left + '<div class="aas-main">' + head + prev + stepBox + regBox + '</div></div>' + aavNote() + '</div>';
}
function aavNote() {
  return '<div class="adm-note">※ 결재선 = 업무(관련 업무)마다 누가 어떤 순서로 결재하는지입니다. 새 결재선은 기본 결재자(기안 → 팀리더 → 본부장 → 부문장 → 총괄 → 대표이사, 기안자 조직의 직책자)로 시작하고, [＋ 결재자 추가]한 줄은 기본 결재자 앞(기안 다음)에 들어갑니다.<br>'
    + '※ 전결기준 = 이번 결재에 들어갈 전결권자입니다. 켠 사람만 결재하고(중간을 비우면 그 사람도 빠짐) 그중 가장 높은 사람이 최종 승인, 아무것도 안 켜면 전결권자 없이 끝납니다(AS-IS 화면으로 확인). 업무 화면이 상황(예: 금액 구간)에 맞는 전결기준을 골라 씁니다. \'기본\'은 지우거나 이름을 바꿀 수 없고, 구분 이름은 겹칠 수 없습니다.<br>'
    + '※ 결재자 순서 · 전결기준을 고친 뒤에는 위 [저장]을 눌러야 확정됩니다. AS-IS 의 결재자 유형 \'사용자그룹\'은 쓰지 않아 뺐습니다.</div>';
}

// ── 왼쪽: 서비스 · 결재선 (저장 안 한 변경이 있으면 넘어가기 전에 확인) ──
function aavAskSvc(idx) { aavGuard('svc', idx); }
function aavAskPick(id) { if (aavWork && aavWork.id === id) return; aavGuard('pick', id); }
function aavGuard(kind, v) {
  if (!aavDirty) { aavGo(kind, v); return; }
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>저장하지 않은 변경</b><button class="adm-modal-x" onclick="aavCancelGo()">✕</button></div>'
    + '<div class="aas-confirm">「' + aavE(aavWork.title) + '」에 저장하지 않은 변경이 있습니다.<br><span class="adm-muted">저장하지 않고 넘어가면 고친 내용이 사라집니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="aavCancelGo()">취소</button>'
    + '<button class="adm-btn" onclick="aavGoNow(\'' + kind + '\',' + v + ',false)">저장 안 하고 이동</button>'
    + '<button class="adm-btn pri" onclick="aavGoNow(\'' + kind + '\',' + v + ',true)">저장하고 이동</button></div></div>');
}
function aavCancelGo() { admCloseModal(); asiteRender(); }   // 서비스 드롭다운을 원래 값으로 되돌림
function aavGoNow(kind, v, save) {
  admCloseModal();
  if (save && !aavSave()) return;
  aavGo(kind, v);
}
function aavGo(kind, v) {
  if (kind === 'svc') { aavSvc = v < 0 ? '' : AAV_SVC[v]; aavSelId = null; }
  else aavSelId = v;
  aavWork = null; aavDirty = false; aavErrRow = null; aavRegName = '기본';
  asiteRender();
}
function aavRevert() { aavWork = null; aavDirty = false; aavErrRow = null; asiteRender(); aavToast('저장 전 상태로 되돌렸습니다.'); }

// 결재선 생성/수정 팝업 — 결재선 코드(AS-IS: 결재선 명) · 표시 제목 · 관련 업무. 삭제는 수정 팝업 안
function aavLineForm(id) {
  var l = id != null ? AAV.lines.find(function (x) { return x.id === id; }) : null;
  // [2026.12.01 남주] AS-IS 는 왼쪽 위 서비스를 먼저 골라야 생성됨('서비스 선택 후 생성해 주세요.') — 알기 어려워 팝업 안에서 서비스를 고르게 바꿈(지금 고른 서비스가 기본값)
  var r = l || { svc: aavSvc || '', name: '', title: '', activity: '' };
  var svcField = l ? '<input readonly value="' + aavE(r.svc) + '">'
    : '<select id="aav-f-svc" onchange="aavFClr()"><option value="">서비스를 선택 하세요.</option>' + AAV_SVC.map(function (s) { return '<option' + (r.svc === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>';
  admModal('<div class="adm-modal aav-modal"><div class="adm-modal-head"><b>결재선 ' + (l ? '정보 수정' : '생성') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="adm-form aav-form"><div class="adm-field full"><label>서비스' + (l ? '' : '<span class="req">*</span>') + '</label>' + svcField + '</div>'
    + '<div class="adm-field full"><label>결재선 코드<span class="req">*</span></label><input id="aav-f-name" value="' + aavE(r.name) + '" placeholder="예: BUDGET_EXEC" oninput="aavFClr()">'
    + (l ? '<div class="aav-warn">바꾸면 이 결재선을 쓰는 업무 화면과 연결이 끊길 수 있습니다.</div>' : '') + '</div>'
    + '<div class="adm-field full"><label>표시 제목<span class="req">*</span></label><input id="aav-f-title" value="' + aavE(r.title) + '" placeholder="예: 실행예산 결재" oninput="aavFClr()"></div>'
    + '<div class="adm-field full"><label>관련 업무<span class="req">*</span></label><select id="aav-f-act" onchange="aavFClr()"><option value="">관련 업무를 선택 하세요.</option>'
    + AAV_ACT.map(function (a) { return '<option' + (r.activity === a ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div></div>'
    + '<div class="adm-modal-foot aav-foot">' + (l ? '<button class="adm-btn del" onclick="aavAskDelLine(' + l.id + ')">삭제</button>' : '') + '<span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aavLineSave(' + (l ? l.id : 'null') + ')">저장</button></div></div>');
}
function aavFClr() {
  Array.prototype.forEach.call(document.querySelectorAll('.aav-fbad'), function (el) { el.classList.remove('aav-fbad'); });
  Array.prototype.forEach.call(document.querySelectorAll('.aav-ferr'), function (el) { el.remove(); });
}
function aavFErr(id, msg) {
  aavFClr();
  var el = document.getElementById(id); if (!el) { aavToast(msg); return; }
  el.classList.add('aav-fbad');
  var m = document.createElement('div'); m.className = 'aav-ferr'; m.textContent = msg; el.insertAdjacentElement('afterend', m);
  el.focus();
}
function aavLineSave(id) {
  var g = function (k) { var el = document.getElementById(k); return el ? String(el.value).trim() : ''; };
  var name = g('aav-f-name'), title = g('aav-f-title'), act = g('aav-f-act'), svc = g('aav-f-svc');
  if (id == null && !svc) return aavFErr('aav-f-svc', '서비스를 선택해 주세요.');
  if (!name) return aavFErr('aav-f-name', '결재선 코드를 입력해 주세요.');
  var dup = AAV.lines.find(function (x) { return x.id !== id && String(x.name).toLowerCase() === name.toLowerCase(); });
  if (dup) return aavFErr('aav-f-name', '이미 쓰고 있는 결재선 코드입니다 (' + dup.svc + ' > ' + dup.title + ').');
  if (!title) return aavFErr('aav-f-title', '표시 제목을 입력해 주세요.');
  if (!act) return aavFErr('aav-f-act', '관련 업무를 선택해 주세요.');
  if (id != null) {
    var l = AAV.lines.find(function (x) { return x.id === id; });
    [l, aavWork && aavWork.id === id ? aavWork : null].forEach(function (o) { if (o) { o.name = name; o.title = title; o.activity = act; } });
  } else {
    if (aavDirty) { aavToast('지금 결재선에 저장하지 않은 변경이 있습니다. 먼저 저장하거나 되돌려 주세요.'); return; }
    var nid = AAV.lines.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
    AAV.lines.push({ id: nid, svc: svc, name: name, title: title, activity: act, steps: aavDefaultSteps(), regs: aavDefaultRegs() });
    if (aavSvc && aavSvc !== svc) aavSvc = svc;   // 다른 서비스로 만들면 목록도 그 서비스로 바꿔 새 결재선이 보이게
    aavSelId = nid; aavWork = null; aavRegName = '기본';
  }
  aavPersist(); admCloseModal(); asiteRender(); aavToast('저장했습니다.');
}
function aavAskDelLine(id) {
  var l = AAV.lines.find(function (x) { return x.id === id; }); if (!l) return;
  admModal('<div class="adm-modal" style="width:400px"><div class="adm-modal-head"><b>결재선 삭제</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">「' + aavE(l.title) + '」 결재선을 삭제 하시겠습니까?<br><span class="adm-muted">결재선 코드 ' + aavE(l.name) + ' · 삭제하면 되돌릴 수 없습니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn aas-danger" onclick="aavDelLine(' + id + ')">삭제</button></div></div>');
}
function aavDelLine(id) {
  AAV.lines = AAV.lines.filter(function (x) { return x.id !== id; });
  if (aavSelId === id) { aavSelId = null; aavWork = null; aavDirty = false; }
  aavPersist(); admCloseModal(); asiteRender(); aavToast('삭제했습니다.');
}

// ── 결재자 순서 (작업본에서 고침 → [저장]) ──
function aavTouch() { aavDirty = true; aavErrRow = null; asiteRender(); }
function aavSet(i, k, v) { var s = aavCur().steps[i]; if (!s) return; s[k] = v; aavTouch(); }
// 글자 입력칸은 다시 그리지 않고 값만 바꿈 — 입력 직후 [저장]을 누를 때 다시 그리기로 클릭이 사라지지 않게
function aavSetQuiet(i, k, v) { var s = aavCur().steps[i]; if (s) s[k] = v; aavDirtyDom(); }
function aavSetRegQuiet(i, v) { var r = aavCur().regs[i]; if (!r) return; if (aavRegName === r.name) aavRegName = v; r.name = v; aavDirtyDom(); }
function aavDirtyDom() {
  aavDirty = true;
  var b = document.querySelector('.aav-head .adm-btn.pri'); if (b) b.disabled = false;
  var t = document.querySelector('.aav-saved'); if (t) { t.className = 'aav-dirty-pill'; t.textContent = '저장 안 한 변경 있음'; }
}
// 결재자 유형을 바꾸면 상세 · 결재자를 비움(AS-IS onApprovalGridChanged)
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
  aavTouch();
}
function aavDelStep(i) {
  var l = aavCur(); if (!l || !l.steps[i] || l.steps[i].def) return;
  l.steps.splice(i, 1); aavTouch();
}
function aavMove(i, d) {
  var l = aavCur(); var j = i + d; var s = l.steps;
  if (!s[i] || !s[j] || s[i].def || s[j].def) return;
  var t = s[i]; s[i] = s[j]; s[j] = t; aavTouch();
}
// 유형 상세 고르기 — 역할: 권한 그룹 / 조직: 조직(+ 기안자의 조직)
// ── 고르기 팝업 — AS-IS 결재선 관리(ApprovalLineManagement.vue onIconClick)의 팝업대로 ──
// [2026.12.01] 단순 목록 → AS-IS 팝업 구성으로 바꿈
//   유형 상세: 조직 유형 → 조직 검색(조직명 검색 + 조직 트리, BizBaseOrganizationSearchPopup) / 권한 그룹 → 권한 그룹 트리(BizBaseRoleSearchPopup)
//   결재자 지정: 조직 유형 + 조직 있음 → 그 조직 구성원(이름/사번 검색, 직책자면 팀원 제외 — BizBaseMemberSearchByOranizationPopup)
//               권한 그룹 + 그룹 있음 → 그 그룹 사용자(이름/사번 검색 — BizBaseUserSearchByRolePopup)
//               그 밖(개인 · 기안자의 조직 · 상세 없음) → 구성원 검색(이름/사번 + 왼쪽 조직 트리 + 상세 — BizBaseMemberSearchPopup)
//   공통: 줄을 누르면 고름(아래에 고른 이름), 두 번 누르면 바로 선택, [선택]으로 확정. 결재자는 [지정 해제]로 비울 수 있음(기안할 때 정함)
var aavPop = null;   // { kind: 'org'|'role'|'mem'|'orgmem'|'rolemem', i, by, q, qOn, org, pick, items }
function aavOrgs() { return ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).filter(function (o) { return o.lv > 0; }); }   // '전체'(lv 0)는 조직이 아님
function aavMembers() {
  var acc = (typeof ADM !== 'undefined' && ADM.user) || [];
  return ((typeof AAS !== 'undefined' && AAS.member) || []).map(function (m) {
    var u = acc.find(function (x) { return x.emp === m.emp; }) || {};
    return { emp: m.emp, name: m.name, dept: m.dept, pos: m.pos, duty: m.duty, email: u.email || '', phone: u.phone || '' };
  });
}
function aavInOrg(dept, org) {
  if (!org || org === '전체') return true;
  if (dept === org) return true;
  var d = aavOrgs().find(function (o) { return o.name === dept; });
  return !!(d && d.up === org);
}
function aavPickDetail(i) {
  var s = aavCur().steps[i]; if (!s) return;
  aavPop = { kind: s.aType === '권한 그룹' ? 'role' : 'org', i: i, q: '', qOn: '', pick: null };
  aavPopRender();
}
function aavPickApprover(i) {
  var s = aavCur().steps[i]; if (!s) return;
  var kind = 'mem';
  if (s.aType === '권한 그룹') {
    if (!s.detail) { aavToast('유형 상세(권한 그룹)를 먼저 고르세요.'); return; }
    kind = 'rolemem';
  } else if (s.aType.indexOf('조직') === 0 && s.detail && s.detail !== '기안자의 조직') kind = 'orgmem';
  aavPop = { kind: kind, i: i, by: 'name', q: '', qOn: '', org: '전체', pick: null };
  aavPopRender();
}
function aavPopSearch() {
  var el = document.getElementById('aav-pop-q'); aavPop.q = el ? el.value : aavPop.q;
  var q = (aavPop.q || '').trim();
  if (!q && (aavPop.kind === 'mem')) { aavToast('검색어를 입력하세요.'); return; }
  aavPop.qOn = q; aavPop.pick = null; aavPopRender();
}
function aavPopBy(v) { aavPop.by = v; }
function aavPopOrg(name) { aavPop.org = name; aavPop.q = ''; aavPop.qOn = ''; aavPop.pick = null; aavPopRender(); }
function aavPopPick(n) { aavPop.pick = n; aavPopRender(); }
function aavPopOk() {
  var it = aavPop.pick != null ? aavPop.items[aavPop.pick] : null;
  if (!it) { aavToast('선택된 항목이 없습니다.'); return; }
  var i = aavPop.i, k = aavPop.kind; aavPop = null;
  if (k === 'org' || k === 'role') aavPickDetailSave(i, it.name);
  else aavPickApproverSave(i, it.name + ' (' + it.emp + ')');
}
function aavPopClear() { var i = aavPop.i; aavPop = null; aavPickApproverSave(i, ''); }
function aavPopClose() { aavPop = null; admCloseModal(); }
function aavPopRender() {
  var P = aavPop, s = aavCur().steps[P.i], items = [], title, body, picked = P.pick != null ? P.pick : -1;
  var by = function (m) { var v = P.by === 'emp' ? m.emp : m.name; return !P.qOn || String(v).indexOf(P.qOn) >= 0; };
  var row = function (n, cells, extraCls) { return '<tr class="aav-pr' + (n === picked ? ' on' : '') + (extraCls || '') + '" onclick="aavPopPick(' + n + ')" ondblclick="aavPopPick(' + n + ');aavPopOk()">' + cells + '</tr>'; };
  var radio = '<span class="aav-pop-lbl">조회</span>' + [['name', '이름'], ['emp', '사번']].map(function (o) {
    return '<label class="aav-pop-radio"><input type="radio" name="aav-pop-by"' + (P.by === o[0] ? ' checked' : '') + ' onchange="aavPopBy(\'' + o[0] + '\')"> ' + o[1] + '</label>';
  }).join('');
  var searchBox = function (ph, withRadio) {
    return '<div class="aav-pop-top">' + (withRadio ? radio : '') + '<div class="aav-pop-q"><input id="aav-pop-q" maxlength="50" value="' + aavE(P.q) + '" placeholder="' + ph + '" onkeydown="if(event.key===\'Enter\')aavPopSearch()"><button class="adm-btn" onclick="aavPopSearch()">검색</button></div></div>';
  };
  if (P.kind === 'org') {
    title = '조직 검색';
    var orgs = aavOrgs(), q = (P.qOn || '').trim(), keep = {};
    orgs.forEach(function (o) { if (!q || o.name.indexOf(q) >= 0) { keep[o.name] = 1; var u = o.up; while (u) { keep[u] = 1; var p = orgs.find(function (x) { return x.name === u; }); u = p ? p.up : ''; } } });
    items.push({ name: '기안자의 조직', special: true });
    orgs.forEach(function (o) { if (keep[o.name]) items.push({ name: o.name, lv: o.lv }); });
    body = searchBox('조직명', false) + '<div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th>조직명</th></tr></thead><tbody>'
      + items.map(function (o, n) { return row(n, '<td>' + (o.special ? '<b>기안자의 조직</b> <span class="adm-muted">— 기안하는 사람의 조직</span>' : '<span style="padding-left:' + ((o.lv - 1) * 18) + 'px">' + (o.lv === 1 ? '<b>' + aavE(o.name) + '</b>' : aavE(o.name)) + '</span>') + '</td>'); }).join('')
      + '</tbody></table></div>';
  } else if (P.kind === 'role') {
    title = '권한 그룹 선택';
    var tree = typeof aarTree === 'function' ? aarTree().filter(function (x) { return x.r.used; }) : [];
    items = tree.map(function (x) { return { name: x.r.name, lv: x.lv, ident: x.r.identity }; });
    body = '<div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th>그룹명</th><th>그룹 코드</th></tr></thead><tbody>'
      + (items.length ? items.map(function (o, n) { return row(n, '<td><span style="padding-left:' + (o.lv * 18) + 'px">' + aavE(o.name) + '</span></td><td class="adm-code">' + aavE(o.ident) + '</td>'); }).join('') : '<tr><td colspan="2" class="aas-empty">사용 중인 권한 그룹이 없습니다.</td></tr>')
      + '</tbody></table></div>';
  } else if (P.kind === 'rolemem') {
    title = '결재자 지정 — ' + s.detail + ' 그룹';
    if (typeof aarSeedUsers === 'function') aarSeedUsers();
    var r = ((typeof AAR !== 'undefined' && AAR.roles) || []).find(function (x) { return x.name === s.detail; });
    items = (r ? ((AAR.roleUsers || {})[r.id] || []) : []).filter(by).map(function (u) { return { emp: u.emp, name: u.name, dept: u.dept, grp: r.name }; });
    body = searchBox('', true) + '<div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th class="num">No.</th><th>권한 그룹</th><th>사번</th><th>이름</th></tr></thead><tbody>'
      + (items.length ? items.map(function (m, n) { return row(n, '<td class="num adm-muted">' + (n + 1) + '</td><td>' + aavE(m.grp) + '</td><td class="adm-code">' + aavE(m.emp) + '</td><td><b>' + aavE(m.name) + '</b></td>'); }).join('') : '<tr><td colspan="4" class="aas-empty">조회된 데이터가 없습니다.</td></tr>')
      + '</tbody></table></div>';
  } else if (P.kind === 'orgmem') {
    var leader = s.aType === '조직_직책자';
    title = '결재자 지정 — ' + s.detail + (leader ? ' 직책자' : ' 구성원');
    items = aavMembers().filter(function (m) { return m.dept === s.detail && (!leader || m.duty !== '팀원') && by(m); });
    body = searchBox('', true) + '<div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th class="num">No</th><th>이름</th><th>사번</th><th>직책</th></tr></thead><tbody>'
      + (items.length ? items.map(function (m, n) { return row(n, '<td class="num adm-muted">' + (n + 1) + '</td><td><b>' + aavE(m.name) + '</b></td><td class="adm-code">' + aavE(m.emp) + '</td><td>' + aavE(m.duty) + '</td>'); }).join('') : '<tr><td colspan="4" class="aas-empty">조회된 데이터가 없습니다.</td></tr>')
      + '</tbody></table></div>';
  } else {
    title = '결재자 지정';
    var all = aavMembers();
    items = P.qOn ? all.filter(by) : all.filter(function (m) { return aavInOrg(m.dept, P.org); });
    var sel = picked >= 0 ? items[picked] : null;
    var tree = '<button class="aav-tree-i' + (!P.qOn && P.org === '전체' ? ' on' : '') + '" onclick="aavPopOrg(\'전체\')"><b>전체</b></button>' + aavOrgs().map(function (o) {
      return '<button class="aav-tree-i lv' + o.lv + (!P.qOn && P.org === o.name ? ' on' : '') + '" onclick="aavPopOrg(\'' + aavE(o.name).replace(/'/g, "\\'") + '\')">' + aavE(o.name) + '</button>';
    }).join('');
    body = searchBox('', true) + '<div class="aav-pop-body"><div class="aav-pop-tree">' + tree + '</div><div class="aav-pop-main">'
      + (sel ? '<div class="aav-pop-card"><div><b>' + aavE(sel.name) + '</b> ' + aavE(sel.pos || '') + '<div class="adm-muted">' + aavE(sel.dept) + '</div></div><div class="aav-pop-card-r"><span>' + aavE(sel.email || '-') + '</span><span>' + aavE(sel.phone || '-') + '</span></div></div>' : '')
      + '<div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th class="num">No</th><th>이름</th><th>사번</th><th>직위</th><th>직책</th><th>부서</th></tr></thead><tbody>'
      + (items.length ? items.map(function (m, n) { return row(n, '<td class="num adm-muted">' + (n + 1) + '</td><td><b>' + aavE(m.name) + '</b></td><td class="adm-code">' + aavE(m.emp) + '</td><td>' + aavE(m.pos) + '</td><td>' + aavE(m.duty) + '</td><td>' + aavE(m.dept) + '</td>'); }).join('') : '<tr><td colspan="6" class="aas-empty">조회된 데이터가 없습니다.</td></tr>')
      + '</tbody></table></div></div></div>';
  }
  P.items = items;
  var it = picked >= 0 ? items[picked] : null;
  var approver = P.kind !== 'org' && P.kind !== 'role';
  admModal('<div class="adm-modal' + (P.kind === 'mem' ? ' aav-pop-wide' : '') + '" style="' + (P.kind === 'mem' ? '' : 'width:520px') + '"><div class="adm-modal-head"><b>' + aavE(title) + '</b><button class="adm-modal-x" onclick="aavPopClose()">✕</button></div>'
    + '<div class="aav-pop">' + body + '<input class="aav-pop-picked" readonly value="' + aavE(it ? it.name + (it.emp ? ' (' + it.emp + ')' : '') : '') + '" placeholder="목록에서 고르세요 (두 번 누르면 바로 선택)"></div>'
    + '<div class="adm-modal-foot">' + (approver ? '<button class="adm-btn" style="margin-right:auto" onclick="aavPopClear()" title="결재자를 비우면 기안할 때 정합니다">지정 해제</button>' : '')
    + '<button class="adm-btn" onclick="aavPopClose()">취소</button><button class="adm-btn pri" onclick="aavPopOk()">선택</button></div></div>');
  setTimeout(function () { var q = document.getElementById('aav-pop-q'); if (q && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 20);
}
function aavPickDetailSave(i, v) {
  var s = aavCur().steps[i];
  if (s.detail !== v) s.approver = '';
  if (!s.title || s.title === s.detail) s.title = v;
  s.detail = v; admCloseModal(); aavTouch();
}
function aavPickApproverSave(i, v) { aavCur().steps[i].approver = v; admCloseModal(); aavTouch(); }

// ── 전결기준 ──
function aavSetRegName(v) { aavRegName = v; asiteRender(); }
function aavPickReg(i) { var r = aavCur().regs[i]; if (r && r.used && String(r.name).trim()) { aavRegName = r.name; asiteRender(); } }
function aavSetReg(i, k, v) {
  var r = aavCur().regs[i]; if (!r) return;
  if (k === 'name') { if (aavRegName === r.name) aavRegName = v; r.name = v; }
  else if (k === 'used') { if (r.name === '기본' && !v) { aavToast("'기본' 전결기준은 끌 수 없습니다."); return; } r.used = v; if (!v && aavRegName === r.name) aavRegName = '기본'; }
  else { r.map[k] = v; if (k === '기안자' && v) AAV_ADT.forEach(function (t) { r.map[t] = false; }); }
  aavTouch();
}
function aavAddReg() { var l = aavCur(); if (!l) return; l.regs.push(aavReg('', {})); aavTouch(); }
function aavDelReg(i) {
  var l = aavCur(); if (!l) return;
  var r = l.regs[i]; if (!r || r.name === '기본') return;
  l.regs.splice(i, 1); if (aavRegName === r.name) aavRegName = '기본'; aavTouch();
}

// ── 저장 (결재자 순서 · 전결기준 함께, AS-IS saveApprovalLine) — 성공하면 true ──
function aavSave() {
  var l = aavCur(); if (!l) return false;
  var bi = l.steps.findIndex(function (s) { return !s.type || !s.aType || !s.detail; });
  if (bi >= 0) { aavErrRow = bi; asiteRender(); aavToast((bi + 1) + '번째 결재자: 유형 상세를 골라 주세요.'); return false; }
  var ti = l.steps.findIndex(function (s) { return !String(s.title || '').trim(); });   // AS-IS: 결재선명(approverTitle) 필수
  if (ti >= 0) { aavErrRow = ti; asiteRender(); aavToast((ti + 1) + '번째 결재자의 결재자 이름을 입력해 주세요.'); var el = document.querySelector('.aav-err .aav-in-name'); if (el) el.focus(); return false; }
  if (l.regs.some(function (r) { return !String(r.name).trim(); })) { aavToast('전결기준 구분을 입력해 주세요.'); return false; }
  var names = l.regs.map(function (r) { return String(r.name).trim(); });
  if (new Set(names).size !== names.length) { aavToast('전결기준 구분은 중복될 수 없습니다.'); return false; }
  var at = AAV.lines.findIndex(function (x) { return x.id === l.id; });
  if (at >= 0) AAV.lines[at] = JSON.parse(JSON.stringify(l));
  aavPersist(); aavDirty = false; aavErrRow = null; asiteRender(); aavToast('저장했습니다.');
  return true;
}

// ── 화면 등록: 'apvline' 을 이 화면으로 덮음 ──
(function aavRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  var sec = ADMIN_SECTIONS.find(function (x) { return x.key === 'apvline'; });
  if (sec) { sec.desc = '업무마다 결재자 순서와 결재가 끝나는 곳(전결기준)을 관리합니다.'; sec.src = '관리자 직접 설정 (AS-IS 결재선 관리)'; }
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'apvline' ? aavHtml() : before(key); };
})();

// [2026.12.07] 저장 안 한 변경 확인 — 고친 내용은 aavWork(메모리)에 있어 다른 메뉴 · 탭으로 옮겨 가도 남음(묻지 않음).
//   사라지는 경우만 물음: 결재라인 탭 닫기 · 모든 탭 닫기(admin.js adminCloseTab · adminClearTabs 를 데코레이터로 감쌈) · 브라우저 탭 닫기 / 새로고침(beforeunload)
function aavDiscard() { aavWork = null; aavDirty = false; aavErrRow = null; }
function aavAskClose(how, id) {
  admModal('<div class="adm-modal" style="width:460px"><div class="adm-modal-head"><b>저장하지 않은 변경</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">결재라인 「' + aavE(aavWork ? aavWork.title : '') + '」에 저장하지 않은 변경이 있습니다.<br><span class="adm-muted">저장하지 않고 닫으면 고친 내용이 사라집니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button>'
    + '<button class="adm-btn" onclick="aavCloseNow(\'' + how + '\',' + id + ',false)">저장 안 하고 닫기</button>'
    + '<button class="adm-btn pri" onclick="aavCloseNow(\'' + how + '\',' + id + ',true)">저장하고 닫기</button></div></div>');
}
function aavCloseNow(how, id, save) {
  admCloseModal();
  if (save && !aavSave()) return;
  aavDiscard();
  if (how === 'all') aavClearTabsBefore(); else aavCloseTabBefore(id);
}
var aavCloseTabBefore = typeof adminCloseTab === 'function' ? adminCloseTab : function () {};
var aavClearTabsBefore = typeof adminClearTabs === 'function' ? adminClearTabs : function () {};
if (typeof adminCloseTab === 'function') adminCloseTab = function (id) {
  var t = (typeof adminTabs !== 'undefined' ? adminTabs : []).find(function (x) { return x.id === id; });
  if (t && t.key === 'apvline' && aavDirty && adminTabs.length > 1) { aavAskClose('one', id); return; }
  aavCloseTabBefore(id);
};
if (typeof adminClearTabs === 'function') adminClearTabs = function () {
  if (aavDirty && (typeof adminTabs !== 'undefined' ? adminTabs : []).some(function (x) { return x.key === 'apvline'; })) { aavAskClose('all', 0); return; }
  aavClearTabsBefore();
};
window.addEventListener('beforeunload', function (e) { if (aavDirty) { e.preventDefault(); e.returnValue = ''; } });

(function aavStyle() {
  if (document.getElementById('aav-style')) return;
  var st = document.createElement('style'); st.id = 'aav-style';
  st.textContent = ''
    + '.aav-pop{padding:12px 18px 4px}.aav-pop-top{display:flex;align-items:center;gap:12px;margin-bottom:10px;flex-wrap:wrap}.aav-pop-lbl{font-size:12.5px;font-weight:800;color:#475569}.aav-pop-radio{display:inline-flex;gap:4px;align-items:center;font-size:13.5px;cursor:pointer}.aav-pop-q{display:flex;gap:6px;margin-left:auto;flex:1;min-width:220px;max-width:340px}.aav-pop-q input{flex:1;min-width:0;padding:7px 10px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-size:14px}'
    + '.aav-pop-grid{max-height:340px;overflow:auto;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px}.aav-pop-grid .adm-table{margin:0}.aav-pr{cursor:pointer}.aav-pr:hover td{background:#f1f5fd}.aav-pr.on td{background:#dbeafe!important}'
    + '.aav-pop-picked{width:100%;box-sizing:border-box;margin-top:10px;padding:8px 10px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;background:#f8fafc;font-weight:700;color:#1d4ed8;font-size:14px}'
    + '.aav-pop-wide{width:900px;max-width:96vw}.aav-pop-body{display:flex;gap:12px}.aav-pop-tree{flex:0 0 200px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:6px;max-height:390px;overflow:auto}.aav-pop-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}'
    + '.aav-tree-i{display:block;width:100%;text-align:left;border:0;background:none;padding:6px 8px;border-radius:6px;font:inherit;font-size:13.5px;cursor:pointer;color:#0f172a}.aav-tree-i.lv2{padding-left:24px}.aav-tree-i:hover{background:#f1f5f9}.aav-tree-i.on{background:#dbeafe;font-weight:700}'
    + '.aav-pop-card{display:flex;justify-content:space-between;gap:12px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:8px 12px;font-size:13.5px}.aav-pop-card-r{display:flex;flex-direction:column;align-items:flex-end;color:#475569;font-size:13px}'
    + '.aav-side{flex:0 0 210px;padding:10px}'
    + '.aav-svc select{width:100%;margin-bottom:8px}'
    + '.aav-li{border:1px solid transparent;border-radius:10px;padding:9px 10px;cursor:pointer;margin-bottom:4px}'
    + '.aav-li:hover{background:#f5f7fb}'
    + '.aav-li.on{background:var(--sk-blue-soft,#eaf2fe);border-color:#cfe0fb}'
    + '.aav-li-t{font-size:14px;font-weight:800;color:#1f2937}.aav-dot{color:#d97706;font-size:10px;vertical-align:middle}'
    + '.aav-li-s{font-size:12px;color:#64748b;margin-top:2px}'
    + '.aav-empty0{padding:20px 6px;color:#94a3b8;font-size:13px;text-align:center}'
    // 제목 줄
    + '.aav-head{display:flex;align-items:center;gap:10px;margin:2px 0 12px;padding-bottom:12px;border-bottom:1px solid var(--sk-border,#e5e7eb)}'
    + '.aav-title-row{display:flex;align-items:center;gap:10px}.aav-title{font-size:17px}'
    + '.aav-meta{display:flex;gap:22px;margin-top:6px;font-size:13px;color:#0f172a;font-weight:600}'
    + '.aav-meta em{font-style:normal;color:#64748b;font-weight:700;font-size:12.5px;margin-right:7px}.aav-meta code{font-size:12.5px;background:#f1f5f9;padding:1px 6px;border-radius:5px}'
    + '.aav-dirty-pill{background:#fff7ed;color:#b45309;border:1px solid #fed7aa;border-radius:999px;font-size:12.5px;font-weight:800;padding:4px 11px;white-space:nowrap}'
    + '.aav-saved{font-size:12.5px;white-space:nowrap}'
    + '.aav-head .adm-btn[disabled]{opacity:.45;cursor:not-allowed}'
    // 미리보기
    + '.aav-box{background:#f8fafc;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:12px 14px;margin-bottom:16px}'
    + '.aav-box-h{display:flex;align-items:center;font-size:13px;font-weight:800;color:#475569;margin-bottom:10px}'
    + '.aav-reglbl{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#334155;white-space:nowrap}.aav-reglbl select{min-width:160px}'
    + '.aav-prev{display:flex;flex-wrap:wrap;align-items:center;gap:6px 0}'
    + '.aav-chip{display:inline-flex;flex-direction:column;background:#fff;border:1px solid #cfe0fb;border-radius:8px;padding:4px 10px;font-size:13px;color:#1e3a8a;line-height:1.35}'
    + '.aav-chip b{font-size:11.5px;color:#2563eb}'
    + '.aav-chip i{font-style:normal;font-size:11.5px;color:#64748b}'
    + '.aav-chip.skip{opacity:.38;border-style:dashed}'
    + '.aav-chip.stop{border:2px solid #dc2626}'
    + '.aav-arr{color:#94a3b8;margin:0 6px;font-weight:800}'
    + '.aav-prev-n{font-size:12px;color:#64748b;margin-top:8px}'
    // 표
    + '.aav-sub{font-size:12.5px;margin-left:10px}'
    + '.aav-legend{font-size:12.5px;color:#64748b;margin:-2px 0 8px;line-height:1.7}.aav-legend b{color:#334155;font-weight:800}'
    + '.aav-table td,.aav-table th{white-space:nowrap;padding-left:8px!important;padding-right:8px!important}'
    + '.aav-q{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#e2e8f0;color:#475569;font-size:10px;font-weight:900;cursor:help;vertical-align:1px}'
    + '.aav-in,.aav-pickbtn,.aav-select{font:inherit;font-size:13px;height:32px;padding:0 9px;border:1px solid var(--sk-border-strong,#d3d9e2);border-radius:7px;background:#fff;color:#1f2937;box-sizing:border-box}'
    + '.aav-in{width:110px}.aav-in-reg{width:150px}.aav-in.aav-in-alias{width:84px;margin-left:auto}.aav-namec{display:flex;align-items:center;gap:6px;width:100%;min-width:190px}'
    + '.aav-steps td:last-child,.aav-steps th:last-child{position:sticky;right:0;z-index:1;box-shadow:-8px 0 8px -8px rgba(15,23,42,.25)}.aav-steps td:last-child{background:#fff}.aav-steps th:last-child{background:#eef1f6}'
    + '.aav-select,.aav-pickbtn{-webkit-appearance:none;-moz-appearance:none;appearance:none;padding-right:28px;cursor:pointer;text-align:left;background:#fff ' + AAV_SEL_IC + ' no-repeat right 9px center/11px 11px}'
    + '.aav-pickbtn{min-width:100px}'
    + '.aav-select:hover,.aav-pickbtn:hover,.aav-in:hover{border-color:#94a3b8}'
    + '.aav-in:focus,.aav-select:focus,.aav-pickbtn:focus{outline:none;border-color:var(--sk-blue,#2563eb);box-shadow:0 0 0 3px var(--sk-blue-soft,#e0ebff)}'
    + '.aav-svc .aav-select{height:38px;font-size:13.5px}'
    + '.aav-c{text-align:center!important}'
    + '.aav-no{min-width:64px}.aav-mvs{display:inline-flex;gap:2px;margin-left:6px;vertical-align:middle}'
    + '.aav-mv{width:22px;height:22px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:5px;cursor:pointer;padding:0;display:inline-flex;align-items:center;justify-content:center}'
    + '.aav-mv i{width:6px;height:6px;border-right:2px solid #475569;border-bottom:2px solid #475569;transform:translateY(-2px) rotate(45deg)}.aav-mv i.up{transform:translateY(2px) rotate(-135deg)}'
    + '.aav-mv:hover{background:#eef2f7}.aav-mv:disabled{opacity:.3;cursor:default;background:#fff}'
    + '.aav-def td{background:#fafbfc}.aav-nm{font-weight:700;color:#1f2937}'
    + '.aav-base{display:inline-block;font-size:11px;font-weight:800;color:#475569;background:#eef2f7;border:1px solid #d6dbe4;border-radius:999px;padding:1px 8px;vertical-align:1px}'
    + '.aav-err td{background:#fff5f5!important}.aav-in.aav-bad{border-color:#c40025;box-shadow:0 0 0 2px #fdecec}'
    + '.aav-regtr{cursor:pointer}.aav-regtr:hover td{background:#f5f8fd}'
    + '.aav-sel td{background:#eef5ff!important}.aav-off td{color:#94a3b8}'
    + '.aav-now{font-size:11px;font-weight:800;color:#2563eb;margin-left:6px}'
    + '.aav-sw{width:40px;height:22px;border-radius:999px;border:0;background:#cbd5e1;position:relative;cursor:pointer;padding:0;vertical-align:middle}'
    + '.aav-sw span{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:left .15s}'
    + '.aav-sw.on{background:#16a34a}.aav-sw.on span{left:21px}.aav-sw:disabled{opacity:.55;cursor:not-allowed}'
    + '.aav-mt{margin-top:22px}'
    + '.aav-on{background:#eef5ff}'
    // 팝업
    + '.adm-modal.aav-modal{width:560px}.aav-foot{justify-content:flex-start}'
    + '.aav-lh{font-weight:500;color:#94a3b8;margin-left:4px}'
    + '.aav-warn{font-size:12.5px;color:#b45309;font-weight:600;margin-top:5px}'
    + '.aav-form select{-webkit-appearance:none;-moz-appearance:none;appearance:none;height:37px;padding-right:34px;cursor:pointer;background:#fff ' + AAV_SEL_IC + ' no-repeat right 12px center/12px 12px}'
    + '.aav-ferr{color:#c40025;font-size:12.5px;font-weight:700;margin-top:5px}'
    + '.adm-form .aav-fbad{border-color:#c40025!important;box-shadow:0 0 0 2px #fdecec}'
    // [2026.12.07 UX 점검] 1. 결재자 순서 표 — 칸 안 여백 · 입력칸 너비를 줄여 1280px 에도 들어가게
    + '.aav-steps td,.aav-steps th{padding-left:4px!important;padding-right:4px!important}.aav-no{min-width:0}.aav-steps .aav-mv{width:18px;height:20px}.aav-steps .aav-mvs{margin-left:4px}.aav-steps th{line-height:1.3}'
    + '.aav-steps .aav-in-name{width:96px}.aav-steps .aav-in.aav-in-alias{width:68px}.aav-steps .aav-namec{min-width:0}'
    + '.aav-steps .aav-pickbtn,.aav-steps .aav-select{padding-left:7px;padding-right:22px;background-position:right 7px center}.aav-steps .aav-pickbtn{min-width:0}'
    // 2. 연회색 글자 진하게 — 공유 .adm-muted 는 고치지 않고 .aav-wrap 안에서만
    + '.aav-wrap .adm-muted{color:#64748b}.aav-wrap .aav-saved,.aav-wrap .aav-sub{color:#475569}.aav-arr{color:#64748b}.aav-empty0{color:#64748b}.aav-off td{color:#64748b}.aav-legend,.aav-prev-n{color:#475569}'
    + '.aav-pop .adm-code{font-size:13px;color:#334155}'   // 7. 결재자 지정 팝업 사번
    // 3. 빠지는 결재자 — 흐리게(opacity) 하지 않고 점선 · 옅은 바탕 + '빠짐' 글자(색만으로 구분하지 않음)
    + '.aav-chip.skip{opacity:1;border-style:dashed;border-color:#94a3b8;background:#f1f5f9;color:#475569}.aav-chip.skip b,.aav-chip.skip i{color:#64748b}'
    + '.aav-skip-t{font-style:normal;font-size:11px;font-weight:800;color:#475569;background:#e2e8f0;border-radius:4px;padding:0 4px;margin-left:2px}';
  document.head.appendChild(st);
})();
