// ════════════════════════════════════════════════════════════════
//  관리자 > 코드 · 단가 관리 > [회계결산일자] 탭 — [2026.12.02 남주]
//  AS-IS: base-front src/views/admin/accountday/AccountDayManagement.vue ("회계결산일자 관리", 조회 전용)
//  백엔드: its-biz-project-master — StacLogic.getLastestAccountDay = 적용연월이 가장 최근인 1줄(최종 결산월),
//          TotalExecutionBudgetCalcLogic = 그 달의 회계 마감 일시 전에 승인된 실행예산만 집계(비면 오늘 − 1개월)
//  수진 admin-closedate.js 의 화면을 admSectionBody 데코레이터로 덮는다(admin-closedate.js 는 고치지 않음).
//  데이터(ADM_CLOSEDATE · localStorage 'budgetai.admin.closedate.v1' · { s: 결산일, c: 마감일 })는 그대로 씀
//  → close-month.js(수행원가 실적 / 계획 월 구분)가 같은 값을 읽음
//
//  바꾼 것
//   · '이전 회계 결산 · 마감 일시' 두 칸 없앰 — 목업은 바로 아래 줄(직전 월) 값을 한 번 더 띄우던 것
//   · 연도 고르면 바로 바뀜, [검색] 없앰. 연도 목록 = 데이터 있는 연도 + 올해(AS-IS 와 같음, 2027 고정 없앰)
//   · 줄마다 [수정] [삭제] 팝업 → [수정] → 표에서 바로 고침 → [저장](사용자 · IP · 공통코드 · P단가와 같은 흐름)
//   · [＋ 결산월 추가]: 마지막 적용연월의 다음 달을 넣음(아무 연월이나 넣다가 있는 달을 덮어쓰던 문제 없앰)
//   · 검사: 결산일 · 마감일 필수, 결산일 ≤ 마감일, 마감일은 그 달 1일 이후, 앞 달 마감일보다 뒤
//   · 삭제: 마감일이 아직 안 온 줄만(지난 달 줄은 실적 / 계획 구분 · 결산월의 근거라 고치기만)
//   · [2026.12.09 남주] 마감일이 지난 줄(마감됨 · 지금 마감월)은 고치기도 막음 — [수정] 눌러도 날짜가 글자로만 보이고, 마감 전 줄 · 새로 넣은 줄만 고침/지움
//   · 표 위에 지금 기준(마감월 → 당월 실적 + 계획 → 그다음 달부터 계획)과 줄마다 상태(마감됨 · 지금 마감월 · 마감 전)
//   · 시간: 지금처럼 날짜만 넣고 00:00 으로 보임 — 실제 데이터에 시간이 있는지 보고 정하기로 함(2026.12.02 남주)
//   · [2026.12.22 남주] 지우기는 마지막 달부터만 — AS-IS 저장(AccountDayLogic.saveListAccountDay)이 앞 달 줄에서 '이전 결산일'을 채우므로
//     중간 달을 지워 앞 달이 비면 서버가 저장을 막음. [삭제]는 맨 마지막 달에만 보이고, 저장 때 달이 이어지는지 한 번 더 봄
//     날짜만(시간 없음) — AS-IS 서버 칸이 LocalDate
// ════════════════════════════════════════════════════════════════

// [2026.12.07] UX 점검 — 표 · 기준 줄 · 표 위 줄 최대 너비 960px(날짜 칸이 375px씩 퍼져 있었음) · 수정 중 줄마다 붙던 '지울 수 없음' 없앰(지울 수 있는 줄에만 [삭제]) ·
//   건수 · 마감일 · 안내 글자 진하게(대비 4.5:1 이상)
var ACX_ED = null;   // 수정 중: { data: { ym: { s, c } }, add: { ym: 1 }, err: { 'ym.s' | 'ym.c': 메시지 } }

function acxToday() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function acxYmText(k) { return k.slice(0, 4) + '-' + k.slice(4, 6); }
function acxNextYm(k) { var y = +k.slice(0, 4), m = +k.slice(4, 6) + 1; if (m > 12) { m = 1; y++; } return '' + y + (m < 10 ? '0' : '') + m; }
function acxData() { return ACX_ED ? ACX_ED.data : ADM_CLOSEDATE; }
function acxKeys(d) { return Object.keys(d || acxData()).filter(function (k) { return /^\d{6}$/.test(k); }).sort(); }
// 지금 마감월 = 마감일이 오늘 이전인 가장 최근 달(close-month.js cmCloseInfo 와 같은 규칙)
function acxCloseYm(d) {
  d = d || acxData(); var t = acxToday(), best = '';
  acxKeys(d).forEach(function (k) { if (d[k] && d[k].c && d[k].c <= t && k > best) best = k; });
  return best;
}
function acxLast(d) { var ks = acxKeys(d); return ks[ks.length - 1] || ''; }   // 맨 마지막 적용연월 — 이 달만 지울 수 있음
function acxCanDel(k) { if (!ACX_ED) return false;   // [2026.12.22] 보기 화면(수정 전)에도 불려서 ACX_ED 가 없으면 탭이 안 열렸음
  return (ACX_ED.add[k] || !acxPast(k, ADM_CLOSEDATE)) && k === acxLast(ACX_ED.data); }
function acxPast(k, d) { d = d || acxData(); return !!(d[k] && d[k].c && d[k].c <= acxToday()); }
function acxYears() {
  var set = {}; acxKeys().forEach(function (k) { set[k.slice(0, 4)] = 1; }); set[String(new Date().getFullYear())] = 1;
  return Object.keys(set).sort().reverse();
}

// 11월 결산월 — 목업 데이터가 10월에서 멈춰 있어(오늘 2026-12-02) 넣음. 이미 있으면 그대로
(function acxSeed() {
  if (typeof ADM_CLOSEDATE === 'undefined') return;
  if (!ADM_CLOSEDATE['202611']) { ADM_CLOSEDATE['202611'] = { s: '2026-11-26', c: '2026-11-27' }; if (typeof admCloseDatePersist === 'function') admCloseDatePersist(); }
})();

// ── 보기 ──
function acxYear(y) { if (ACX_ED) return; admCloseYear = String(y); asiteRender(); }

// ── 수정 ──
function acxEdit() { ACX_ED = { data: JSON.parse(JSON.stringify(ADM_CLOSEDATE)), add: {}, err: {} }; asiteRender(); }
function acxEdCancel() { ACX_ED = null; asiteRender(); }
function acxEdAdd() {
  var ks = acxKeys(), k = ks.length ? acxNextYm(ks[ks.length - 1]) : (new Date().getFullYear() + ('0' + (new Date().getMonth() + 1)).slice(-2));
  ACX_ED.data[k] = { s: '', c: '' }; ACX_ED.add[k] = 1; admCloseYear = k.slice(0, 4); asiteRender();
  setTimeout(function () { var el = document.getElementById('acx-' + k + '-s'); if (el) el.focus(); }, 30);
}
function acxEdSet(k, f, v) { ACX_ED.data[k][f] = v; delete ACX_ED.err[k + '.' + f]; asiteRender(); }
function acxEdDel(k) {
  if (!ACX_ED.add[k] && acxPast(k, ADM_CLOSEDATE)) return;   // 지난 달 줄은 지울 수 없음
  if (k !== acxLast(ACX_ED.data)) { admToast('마지막 달(' + acxYmText(acxLast(ACX_ED.data)) + ')부터 지울 수 있습니다. 중간 달이 비면 저장되지 않습니다.'); return; }
  delete ACX_ED.data[k]; delete ACX_ED.add[k];
  Object.keys(ACX_ED.err).forEach(function (e) { if (e.indexOf(k + '.') === 0) delete ACX_ED.err[e]; });
  asiteRender();
}
function acxDirty() {
  if (!ACX_ED) return 0; var d = ACX_ED.data, o = ADM_CLOSEDATE, n = 0;
  acxKeys(d).forEach(function (k) { if (!o[k] || o[k].s !== d[k].s || o[k].c !== d[k].c) n++; });
  acxKeys(o).forEach(function (k) { if (!d[k]) n++; });
  return n;
}
function acxEdSave() {
  var d = ACX_ED.data, ks = acxKeys(d), err = {};
  ks.forEach(function (k, i) {
    if (!ACX_ED.add[k] && acxPast(k, ADM_CLOSEDATE)) return;   // [2026.12.09] 마감된 달은 그대로 두므로 검사 안 함
    var r = d[k], first = k.slice(0, 4) + '-' + k.slice(4, 6) + '-01', pv = i ? d[ks[i - 1]] : null;
    if (!r.s) err[k + '.s'] = '결산일을 넣어 주세요.';
    if (!r.c) err[k + '.c'] = '마감일을 넣어 주세요.';
    if (r.s && r.c && r.s > r.c) err[k + '.c'] = '마감일이 결산일보다 앞입니다.';
    else if (r.c && r.c < first) err[k + '.c'] = acxYmText(k) + '-01 이후여야 합니다.';
    else if (r.c && pv && pv.c && r.c <= pv.c) err[k + '.c'] = '앞 달 마감일(' + pv.c + ')보다 뒤여야 합니다.';
  });
  var bad = Object.keys(err);
  // [2026.12.22] 달이 이어지는지 — 앞 달이 빈 달은 서버가 저장을 막음(AS-IS saveListAccountDay)
  var gap = ks.filter(function (k, i) { return i && k !== acxNextYm(ks[i - 1]); })[0];
  if (!bad.length && gap) { admCloseYear = gap.slice(0, 4); asiteRender(); admToast(acxYmText(gap) + ' 앞 달이 비어 있어 저장할 수 없습니다. 달은 빠짐없이 이어져야 합니다.'); return; }
  if (bad.length) { ACX_ED.err = err; admCloseYear = bad.sort()[0].slice(0, 4); asiteRender(); admToast('입력 내용을 확인해 주세요.'); return; }
  var n = acxDirty();
  if (!n) { ACX_ED = null; asiteRender(); admToast('바뀐 내용이 없습니다.'); return; }
  var before = acxCloseYm(ADM_CLOSEDATE), after = acxCloseYm(d);
  ADM_CLOSEDATE = d; ACX_ED = null; admCloseDatePersist(); asiteRender();
  admToast('회계결산일자를 저장했습니다. (' + n + '건)' + (before !== after ? ' 마감월이 ' + (before ? acxYmText(before) : '없음') + ' → ' + (after ? acxYmText(after) : '없음') + '로 바뀌었습니다.' : ''));
}

// ── 화면 ──
function acxBasis(d) {
  var c = acxCloseYm(d);
  if (!c) return '<div class="acx-basis">마감일이 지난 결산월이 없습니다 — 수행원가 화면은 모든 달을 계획으로 봅니다.</div>';
  var cur = acxNextYm(c), nx = acxNextYm(cur);
  return '<div class="acx-basis' + (ACX_ED ? ' ed' : '') + '"><b>지금 기준' + (ACX_ED ? '(저장하면)' : '') + '</b>'
    + '<span>마감월 <b>' + acxYmText(c) + '</b> <span class="adm-muted">(마감일 ' + d[c].c + ')</span></span><i>→</i>'
    + '<span><b>' + acxYmText(cur) + '</b> 실적 + 계획</span><i>→</i><span><b>' + acxYmText(nx) + '</b>부터 계획</span>'
    + '<span class="aas-sp"></span><span class="adm-muted">수행원가 화면의 실적 / 계획 월 구분 기준</span></div>';
}
function acxHtml() {
  var ed = !!ACX_ED, d = acxData(), E = ed ? ACX_ED.err : {}, closeYm = acxCloseYm(d), now = acxToday();
  var ys = acxYears(); if (ys.indexOf(admCloseYear) < 0) admCloseYear = ys[0];
  var ysel = '<div class="aas-searchbox"><div class="aas-sf"><label>적용연도</label><select class="adm-filter"' + (ed ? ' disabled title="수정 중에는 연도를 바꿀 수 없습니다"' : '') + ' onchange="acxYear(this.value)">'
    + ys.map(function (y) { return '<option' + (y === admCloseYear ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></div><span class="adm-muted apr-hint">고르면 바로 바뀝니다.</span></div>';
  var keys = acxKeys(d).filter(function (k) { return k.slice(0, 4) === admCloseYear; }).reverse();
  var delCol = ed && keys.some(acxCanDel);   // [2026.12.07] 지울 수 있는 줄이 하나도 없으면 [삭제] 칸 자체를 안 보임
  var bar = ed
    ? '<div class="adm-toolbar aas-bar aco-edbar"><b>수정 중</b><span>마감 전 달만 고칠 수 있고, 지우기는 마지막 달부터 합니다. 날짜를 고친 뒤 [저장]을 누르세요.</span><span class="aas-sp"></span>'
      + '<span class="adm-muted">바뀐 것 <b>' + acxDirty() + '</b>건</span><button class="adm-btn" onclick="acxEdAdd()">＋ 결산월 추가</button>'
      + '<button class="adm-btn" onclick="acxEdCancel()">취소</button><button class="adm-btn pri" onclick="acxEdSave()">저장</button></div>'
    : '<div class="adm-toolbar aas-bar"><span class="acd-title acx-title">' + admEsc(admCloseYear) + '년 회계결산일자 <span class="adm-muted">' + keys.length + '개월</span></span><span class="aas-sp"></span>'
      + '<button class="adm-btn pri" onclick="acxEdit()">수정</button></div>';
  var st = function (k) {
    if (k === closeYm) return '<span class="adm-pill apr-on">지금 마감월</span>';
    return acxPast(k, d) ? '<span class="adm-pill green">마감됨</span>' : '<span class="adm-pill amber">마감 전</span>';
  };
  var rows = keys.length ? keys.map(function (k) {
    var r = d[k], o = ADM_CLOSEDATE[k] || {}, isNew = ed && ACX_ED.add[k];
    var lock = ed && !isNew && acxPast(k, ADM_CLOSEDATE);   // [2026.12.09] 마감된 달은 고칠 수 없음
    var cell = function (f) {
      if (lock) return '<td class="num acx-lock" title="마감된 달은 고칠 수 없습니다">' + admCdTime(r[f]) + '</td>';
      if (!ed) return '<td class="num">' + admCdTime(r[f]) + '</td>';
      var m = E[k + '.' + f], chg = !isNew && r[f] !== o[f];
      return '<td class="num' + (chg ? ' apr-chg' : '') + '"><input type="date" id="acx-' + k + '-' + f + '" class="aco-in' + (m ? ' apr-bad' : '') + '" value="' + admEsc(r[f] || '') + '" onchange="acxEdSet(\'' + k + '\',\'' + f + '\',this.value)">'
        + (m ? '<div class="apr-err">' + m + '</div>' : '') + '</td>';
    };
    var canDel = acxCanDel(k);
    return '<tr' + (isNew ? ' class="aco-new"' : '') + '><td style="text-align:center"><b>' + acxYmText(k) + '</b></td>' + cell('s') + cell('c')
      + '<td style="text-align:center">' + (isNew ? '<span class="adm-pill gray">저장 전</span>' : st(k)) + '</td>'
      + (delCol ? '<td style="text-align:center">' + (canDel ? '<button class="adm-btn sm del" onclick="acxEdDel(\'' + k + '\')">삭제</button>'
        : '') + '</td>' : '') + '</tr>';
  }).join('') : '<tr><td colspan="' + (delCol ? 5 : 4) + '" class="aas-empty">' + admEsc(admCloseYear) + '년 회계결산일자가 없습니다.' + (ed ? ' [＋ 결산월 추가]로 넣으세요.' : ' [수정] → [＋ 결산월 추가]로 넣으세요.') + '</td></tr>';
  return '<div class="acx-wrap">' + ysel + acxBasis(d) + bar
    + '<table class="adm-table aas-table acx-table' + (ed ? ' ed' : '') + '"><thead><tr><th style="text-align:center">적용 연월</th><th class="num">회계 결산 일시' + (ed ? ' <span class="req">*</span>' : '') + '</th>'
    + '<th class="num">회계 마감 일시' + (ed ? ' <span class="req">*</span>' : '') + '</th><th style="text-align:center">상태</th>' + (delCol ? '<th></th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table>'
    + '<div class="adm-note">※ 회계팀 공지에 따라 운영자가 매달 넣습니다. <b>마감일이 지난 가장 최근 달</b>이 마감월이 되어, 수행원가 화면의 실적 / 계획 월 구분 기준이 됩니다.<br>'
    + '※ [＋ 결산월 추가]는 마지막 적용연월의 다음 달을 넣습니다. 마감일이 지난 달은 고치거나 지울 수 없습니다.<br>'
    + '※ 지우기는 <b>마지막 달부터</b>만 됩니다 — 중간 달이 비면 그다음 달을 저장할 수 없습니다. 날짜만 넣습니다(시간 없음).</div></div>';
}

// ── 등록: 'closedate' 키를 이 화면으로 ──
(function acxRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'closedate' ? acxHtml() : before(key); };
  var sec = (typeof ADMIN_SECTIONS !== 'undefined' ? ADMIN_SECTIONS : []).find(function (s) { return s.key === 'closedate'; });
  if (sec) { sec.desc = '월별 회계 결산일 · 마감일을 운영자가 넣습니다. 마감일이 지난 가장 최근 달이 수행원가 실적 / 계획 구분 기준입니다.'; sec.src = '운영자 직접 입력 (회계팀 공지 · AS-IS 회계결산일자 관리)'; }
})();

(function acxStyle() {
  if (document.getElementById('acx-style')) return;
  var st = document.createElement('style'); st.id = 'acx-style';
  st.textContent = ''
    + '.acx-basis{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:11px 16px;margin:0 0 12px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;font-size:13.5px;color:#1e3a8a}'
    + '.acx-basis.ed{border-style:dashed}.acx-basis i{font-style:normal;color:#93c5fd;font-weight:800}.acx-basis .adm-muted{font-weight:500}'
    + '.acx-title{margin:0}.acx-table td{vertical-align:middle}.acx-table.ed td{padding-top:7px;padding-bottom:7px}'
    + '.acx-table.ed input{width:160px;margin-left:auto;display:block}.acx-table th:nth-child(4){width:130px}.acx-table.ed th:nth-child(5){width:110px}'
    + '.acx-wrap .acx-table,.acx-wrap .acx-basis,.acx-wrap>.adm-toolbar{max-width:960px}'   // [2026.12.07 UX 점검]
    + '.acx-wrap .adm-muted{color:#475569;font-size:12.5px}.acx-wrap .acx-basis .adm-muted{color:#334155}.acx-wrap .adm-note{color:#475569}'
    + '.apr-hint{align-self:center;font-size:12.5px}.adm-pill.apr-on{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}'
    + '.apr-chg,.acx-table td.apr-chg{background:#fef9c3!important}.aco-in.apr-bad{border-color:#dc2626}.apr-err{color:#dc2626;font-size:11.5px;font-weight:700;margin-top:3px;text-align:right}'
    + '.aco-in{padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}.aco-new td{background:#f0f9ff}'
    + '.acx-table.ed td.acx-lock{color:#64748b}'
    + '.aco-edbar{gap:10px;padding:10px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:13.5px;margin-bottom:10px}';
  document.head.appendChild(st);
})();
