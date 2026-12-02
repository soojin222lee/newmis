// ════════════════════════════════════════════════════════════════
//  관리자 > 코드 · 단가 관리 > [P단가] 탭 — [2026.12.02 남주]
//  AS-IS: base-front src/views/admin/unitPrice/UnitPriceManagement.vue ("표준노무비 관리") · SelectUnitPricePopup.vue ("표준노무비 선택")
//  백엔드: its-biz-project-master — 인건비 계산 때 UnitPriceProxy.get(날짜, 등급)으로 그 날짜가 든 적용기간의 단가표에서 등급 줄을 꺼냄
//          (등급 = PR등급, 없으면 총경력 연차 코드). 직접비 → 투입계획 금액, 간접비 → 실행예산 인건비(실행예산에는 값으로 저장됨)
//  수진 admin.js 의 P단가(행별 등록 · 수정 · 삭제 표)를 admSectionBody 데코레이터로 덮는다(admin.js 는 고치지 않음).
//
//  AS-IS 와 같게
//   · 연도별 단가표 1장 = 적용연도 · 적용기간 · 확정/임시 · 확정일자 · 확정자 + 구분(P0~P10)별 줄
//   · 칸: 구분 · 인건비(월단가) · 직접비 · 간접비 · IB(인센티브) · 급여단가 — 고칠 수 있는 칸은 직접비 · 간접비 · IB
//   · [수정] → 표에서 바로 고침 → [저장](AS-IS [완료]) · [취소]. 확정된 단가표도 고칠 수 있음(AS-IS 와 같음)
//   · [다음 연도 등록]: 적용연도 = 마지막 연도 + 1, 적용기간 3/1 ~ 다음 해 2월 말, 확정/임시, 인상률 기본 7%(전년 직접비 · 간접비 × 인상률)
//  바꾼 것(불편 · 버그 개선)
//   · 목업의 '역할' 칸 없앰 — AS-IS · 백엔드 모두 P레벨 → 역할 짝이 없고, 등급은 PR등급 · 경력 연차로 정해짐
//   · 연도 고르면 바로 바뀜(AS-IS 는 연도 고른 뒤 [검색])
//   · 인건비(월단가) = 직접비 + 간접비 자동(AS-IS 등록 팝업은 문자열로 붙여 '7000000300000' 처럼 되는 버그)
//   · 인상률: AS-IS 는 '확정' 고르면 칸이 꺼지는데 값은 그대로 적용됨 → 늘 고칠 수 있게. 새 단가 미리 보기 표 추가
//   · 적용기간 끝 = 다음 해 2월 말일(윤년이면 29일). AS-IS 는 28일 고정
//   · 확정자 = 실제로 [확정]을 누른 사람(AS-IS 는 마지막 수정자 audit.modifiedBy 를 보여 줌). 임시 → [확정] 버튼 따로
//   · 확정된 단가표를 [수정]하면 확인창: 이미 만든 실행예산은 옛 단가로 남아 섞일 수 있음(제 해석)
//   · 전년 대비 % 칸 추가(인건비 기준)
//   · 줄 삭제 없음(구분 줄은 단가표마다 같음)
//  확인 필요: 실제 단가표의 구분 코드가 P0~P10 뿐인지 — AS-IS 다른 팝업에 P1B · P1P 를 거르는 코드가 있음(뜻은 소스에 없음)
// ════════════════════════════════════════════════════════════════

var APR_KEY = 'apr-v1';
var APR_ME = '13016';                       // 목업 로그인 사용자(IP 탭 AIP_ME 와 같은 사람) — 확정자
var APR_GRADES = ['P10', 'P9', 'P8', 'P7', 'P6', 'P5', 'P4', 'P3', 'P2', 'P1', 'P0'];
var APR_RATE = 7;                           // 인상률 기본값(현업 확인: 7%)
var APR = { years: [] };                    // [{ year, from, to, confirmed, cdate, cby, rows: [{ grade, direct, indirect, ib, pay }] }]
var APR_SEL = null;                         // 고른 연도
var APR_ED = null;                          // 수정 중: { from, to, rows, err: { 'P8.direct': 메시지, from: 메시지 } }
var APR_NEW = null;                         // 다음 연도 등록 팝업 값

function aprE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function aprFmt(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
function aprNum(v) { var s = String(v == null ? '' : v).replace(/[^\d]/g, ''); return s === '' ? null : Number(s); }
function aprReflect(r) { return (Number(r.direct) || 0) + (Number(r.indirect) || 0); }   // 인건비(월단가) — 숫자로 더함
function aprFebEnd(y) { var d = new Date(y, 2, 0).getDate(); return y + '-02-' + d; }    // 그 해 2월 말일(윤년 29일)
function aprDay(s, add) { var p = String(s).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + (add || 0)); var z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function aprToday() { var d = new Date(); return aprDay(d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()); }
function aprName(emp) { var n = (typeof aasMemberName === 'function') ? aasMemberName(emp) : ''; return aprE(emp || '-') + (n ? ' ' + aprE(n) : ''); }

(function aprLoad() {
  var s = null; try { s = JSON.parse(localStorage.getItem(APR_KEY) || 'null'); } catch (e) {}
  if (s && s.years && s.years.length) { APR = s; return; }
  // 처음: 수진 목업의 월 표준단가(ADM_DEFAULTS.price.unit)를 2026년 인건비로 보고 직접비 70% · 간접비 30%로 나눔. 지난해는 7%씩 거꾸로
  var base = {};
  ((typeof ADM_DEFAULTS !== 'undefined' && ADM_DEFAULTS.price) || []).forEach(function (r) { base[r.grade] = Number(r.unit) || 0; });
  var mk = function (y) {
    var f = Math.pow(1 + APR_RATE / 100, 2026 - y);
    return APR_GRADES.map(function (g) {
      var u = Math.round((base[g] || 4000000) / f / 1000) * 1000, dir = Math.round(u * 0.7 / 1000) * 1000;
      return { grade: g, direct: dir, indirect: u - dir, ib: Math.round(dir * 0.05 / 1000) * 1000, pay: Math.round(u * 0.6 / 1000) * 1000 };
    });
  };
  APR.years = [
    { year: 2024, from: '2024-03-01', to: aprFebEnd(2025), confirmed: true, cdate: '2024-02-20', cby: '13016', rows: mk(2024) },
    { year: 2025, from: '2025-03-01', to: aprFebEnd(2026), confirmed: true, cdate: '2025-02-18', cby: '13016', rows: mk(2025) },
    { year: 2026, from: '2026-03-01', to: aprFebEnd(2027), confirmed: true, cdate: '2026-02-23', cby: '13016', rows: mk(2026) },
  ];
})();
function aprPersist() { try { localStorage.setItem(APR_KEY, JSON.stringify(APR)); } catch (e) {} }

function aprYears() { return APR.years.slice().sort(function (a, b) { return a.year - b.year; }); }
function aprGet(y) { return APR.years.find(function (x) { return x.year === y; }); }
function aprPrev(y) { return aprYears().filter(function (x) { return x.year < y; }).pop() || null; }
function aprNext(y) { return aprYears().find(function (x) { return x.year > y; }) || null; }
function aprNow() { var t = aprToday(); return APR.years.find(function (x) { return x.from <= t && t <= x.to; }); }   // 오늘이 든 단가표 = 지금 인건비 계산에 쓰이는 것
function aprCur() {
  if (APR_SEL == null || !aprGet(APR_SEL)) { var n = aprNow(), ys = aprYears(); APR_SEL = n ? n.year : (ys.length ? ys[ys.length - 1].year : null); }
  return aprGet(APR_SEL);
}

// ── 보기 ──
function aprPick(y) { if (APR_ED) return; APR_SEL = Number(y); asiteRender(); }

// ── 수정 ──
function aprEdit() {
  var t = aprCur(); if (!t) return;
  if (t.confirmed) {
    aasConfirm('확정된 단가표 수정', '<b>' + t.year + '년</b> 단가표는 확정되어 있습니다. 그래도 수정하시겠습니까?'
      + '<ul class="aip-impact"><li>단가는 날짜로 꺼내 씁니다 — 저장 뒤 이 적용기간(' + t.from + ' ~ ' + t.to + ')의 인건비 계산은 새 단가를 씁니다.</li>'
      + '<li><b>이미 만든 실행예산</b>은 계산한 간접비를 값으로 저장해 두어 <b>옛 단가로 남습니다</b> — 같은 기간 예산끼리 단가가 섞일 수 있습니다(제 해석).</li></ul>', '수정', 'aprEditDo()');
    return;
  }
  aprEditDo();
}
function aprEditDo() {
  var t = aprCur(); if (typeof admCloseModal === 'function') admCloseModal();
  APR_ED = { from: t.from, to: t.to, rows: JSON.parse(JSON.stringify(t.rows)), err: {} };
  asiteRender();
}
function aprEdCancel() { APR_ED = null; asiteRender(); }
function aprEdOrig(g) { return aprCur().rows.find(function (r) { return r.grade === g; }) || {}; }
function aprDirty() {
  if (!APR_ED) return 0; var t = aprCur(), n = 0;
  if (APR_ED.from !== t.from || APR_ED.to !== t.to) n++;
  APR_ED.rows.forEach(function (r) { var o = aprEdOrig(r.grade); if (['direct', 'indirect', 'ib'].some(function (k) { return r[k] !== o[k]; })) n++; });
  return n;
}
// 칸 입력 — 다시 그리지 않고(커서 유지) 인건비 · 전년 대비 · 바뀐 건수만 갱신
function aprEdSet(g, k, el) {
  var r = APR_ED.rows.find(function (x) { return x.grade === g; }); if (!r) return;
  r[k] = aprNum(el.value); delete APR_ED.err[g + '.' + k];
  el.classList.remove('apr-bad'); var er = el.parentNode.querySelector('.apr-err'); if (er) er.remove();
  el.parentNode.classList.toggle('apr-chg', r[k] !== aprEdOrig(g)[k]);
  var rf = document.getElementById('apr-rf-' + g); if (rf) rf.textContent = aprFmt(aprReflect(r));
  var pc = document.getElementById('apr-pc-' + g); if (pc) pc.innerHTML = aprPct(aprCur().year, r);
  var c = document.getElementById('apr-ed-cnt'); if (c) c.textContent = aprDirty();
}
function aprEdBlur(el) { var n = aprNum(el.value); el.value = n == null ? '' : aprFmt(n); }
function aprEdPeriod(k, v) { APR_ED[k] = v; delete APR_ED.err[k]; var c = document.getElementById('apr-ed-cnt'); if (c) c.textContent = aprDirty(); }
// 적용기간 검사 — 시작 ≤ 끝, 앞 연도 끝보다 뒤, 뒤 연도 시작보다 앞(날짜로 단가표를 하나만 찾게)
function aprPeriodErr(y, from, to) {
  var e = {}, pv = aprPrev(y), nx = aprNext(y);
  if (!from) e.from = '시작일을 넣어 주세요.';
  if (!to) e.to = '종료일을 넣어 주세요.';
  if (from && to && from > to) e.to = '종료일이 시작일보다 앞입니다.';
  if (from && pv && from <= pv.to) e.from = pv.year + '년 적용기간(~' + pv.to + ') 뒤여야 합니다.';
  if (to && nx && to >= nx.from) e.to = nx.year + '년 적용기간(' + nx.from + '~) 앞이어야 합니다.';
  return e;
}
function aprEdSave() {
  var t = aprCur(), err = aprPeriodErr(t.year, APR_ED.from, APR_ED.to);
  APR_ED.rows.forEach(function (r) { ['direct', 'indirect', 'ib'].forEach(function (k) { if (r[k] == null) err[r.grade + '.' + k] = '금액을 넣어 주세요.'; }); });
  if (Object.keys(err).length) { APR_ED.err = err; asiteRender(); admToast('입력 내용을 확인해 주세요.'); return; }
  var n = aprDirty();
  if (!n) { APR_ED = null; asiteRender(); admToast('바뀐 내용이 없습니다.'); return; }
  t.from = APR_ED.from; t.to = APR_ED.to; t.rows = APR_ED.rows;
  APR_ED = null; aprPersist(); asiteRender();
  admToast(t.year + '년 단가표를 저장했습니다. (' + n + '건)');
}

// ── 확정(임시 → 확정) ──
function aprConfirm() {
  var t = aprCur(); if (!t || t.confirmed) return;
  aasConfirm('단가표 확정', '<b>' + t.year + '년</b> 단가표(' + t.from + ' ~ ' + t.to + ')를 확정하시겠습니까?'
    + '<ul class="aip-impact"><li>확정일자는 오늘, 확정자는 <b>' + aprName(APR_ME) + '</b>로 남습니다.</li><li>확정한 뒤에도 [수정]할 수 있습니다(수정할 때 한 번 더 알림).</li></ul>', '확정', 'aprConfirmDo()');
}
function aprConfirmDo() {
  var t = aprCur(); t.confirmed = true; t.cdate = aprToday(); t.cby = APR_ME;
  admCloseModal(); aprPersist(); asiteRender(); admToast(t.year + '년 단가표를 확정했습니다.');
}

// ── 다음 연도 등록 팝업 ──
function aprNewOpen() {
  var ys = aprYears(), last = ys[ys.length - 1], y = last ? last.year + 1 : new Date().getFullYear();
  APR_NEW = { year: y, from: last ? aprDay(last.to, 1) : y + '-03-01', to: aprFebEnd(y + 1), confirmed: false, rate: String(APR_RATE), err: {} };
  aprNewRender();
}
function aprNewRows() {
  var last = aprPrev(APR_NEW.year), f = 1 + (Number(APR_NEW.rate) || 0) / 100;
  return APR_GRADES.map(function (g) {
    var o = (last && last.rows.find(function (r) { return r.grade === g; })) || { direct: 0, indirect: 0, ib: 0, pay: 0 };
    return { prev: o, row: { grade: g, direct: Math.round((o.direct || 0) * f), indirect: Math.round((o.indirect || 0) * f), ib: o.ib || 0, pay: o.pay || 0 } };
  });
}
function aprNewRender() {
  var n = APR_NEW, e = n.err, last = aprPrev(n.year);
  var em = function (k) { return e[k] ? '<div class="apr-err">' + e[k] + '</div>' : ''; };
  var prev = aprNewRows().map(function (x) {
    return '<tr><td><span class="adm-tag">' + x.row.grade + '</span></td>'
      + '<td class="num adm-muted">' + aprFmt(aprReflect(x.prev)) + '</td><td class="num"><b>' + aprFmt(aprReflect(x.row)) + '</b></td>'
      + '<td class="num">' + aprFmt(x.row.direct) + '</td><td class="num">' + aprFmt(x.row.indirect) + '</td></tr>';
  }).join('');
  admModal('<div class="adm-modal wide apr-modal">'
    + '<div class="adm-modal-head"><b>다음 연도 단가표 등록</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="apr-form">'
    + '<div class="apr-f"><em>적용연도</em><b class="apr-yv">' + n.year + '년</b><span class="adm-muted">마지막 연도 다음 해만 등록됩니다.</span></div>'
    + '<div class="apr-f"><em>적용기간 <span class="req">*</span></em><div class="apr-period"><div><input type="date" class="aco-in' + (e.from ? ' apr-bad' : '') + '" value="' + n.from + '" onchange="aprNewSet(\'from\',this.value)">' + em('from') + '</div><span>~</span>'
      + '<div><input type="date" class="aco-in' + (e.to ? ' apr-bad' : '') + '" value="' + n.to + '" onchange="aprNewSet(\'to\',this.value)">' + em('to') + '</div></div>'
      + '<span class="adm-muted">기본: 3월 1일 ~ 다음 해 2월 말일' + (last ? ' · ' + last.year + '년 끝(' + last.to + ') 다음 날부터' : '') + '</span></div>'
    + '<div class="apr-f"><em>상태</em><div class="apr-radio"><label><input type="radio" name="apr-new-st"' + (n.confirmed ? '' : ' checked') + ' onclick="aprNewSet(\'confirmed\',false)"> 임시</label>'
      + '<label><input type="radio" name="apr-new-st"' + (n.confirmed ? ' checked' : '') + ' onclick="aprNewSet(\'confirmed\',true)"> 확정</label></div>'
      + '<span class="adm-muted">' + (n.confirmed ? '확정일자 오늘 · 확정자 ' + aprName(APR_ME) : '임시로 두면 나중에 [확정]할 수 있습니다.') + '</span></div>'
    + '<div class="apr-f"><em>인상률 <span class="req">*</span></em><div class="apr-rate"><input id="apr-new-rate" class="aco-in num' + (e.rate ? ' apr-bad' : '') + '" value="' + aprE(n.rate) + '" oninput="aprNewRate(this.value)"> %</div>' + em('rate')
      + '<span class="adm-muted">' + (last ? last.year + '년' : '전년') + ' 직접비 · 간접비에 곱합니다. IB · 급여단가는 그대로 옮깁니다.</span></div>'
    + '</div>'
    + '<div class="apr-prev-h"><b>새 단가 미리 보기</b> <span class="adm-muted">(원, 원 단위 반올림 — 등록한 뒤 [수정]으로 고칠 수 있음)</span></div>'
    + '<div class="apr-prev"><table class="adm-table aas-table"><thead><tr><th>구분</th><th class="num">' + (last ? last.year : '전년') + ' 인건비</th><th class="num">' + n.year + ' 인건비</th><th class="num">직접비</th><th class="num">간접비</th></tr></thead><tbody id="apr-new-body">' + prev + '</tbody></table></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aprNewSave()">등록</button></div></div>');
}
function aprNewSet(k, v) { APR_NEW[k] = v; delete APR_NEW.err[k]; aprNewRender(); }
// 인상률 — 칠 때마다 미리 보기만 갱신(커서 유지)
function aprNewRate(v) {
  APR_NEW.rate = v; delete APR_NEW.err.rate;
  var b = document.getElementById('apr-new-body'); if (!b) return;
  b.innerHTML = aprNewRows().map(function (x) {
    return '<tr><td><span class="adm-tag">' + x.row.grade + '</span></td><td class="num adm-muted">' + aprFmt(aprReflect(x.prev)) + '</td><td class="num"><b>' + aprFmt(aprReflect(x.row)) + '</b></td>'
      + '<td class="num">' + aprFmt(x.row.direct) + '</td><td class="num">' + aprFmt(x.row.indirect) + '</td></tr>';
  }).join('');
}
function aprNewSave() {
  var n = APR_NEW, e = aprPeriodErr(n.year, n.from, n.to), r = String(n.rate).trim();
  if (r === '' || isNaN(Number(r)) || Number(r) < 0 || Number(r) > 100) e.rate = '0 ~ 100 사이 숫자를 넣어 주세요.';
  if (Object.keys(e).length) { n.err = e; aprNewRender(); return; }
  APR.years.push({ year: n.year, from: n.from, to: n.to, confirmed: !!n.confirmed, cdate: n.confirmed ? aprToday() : '', cby: n.confirmed ? APR_ME : '',
    rows: aprNewRows().map(function (x) { return x.row; }) });
  APR_SEL = n.year; APR_NEW = null; admCloseModal(); aprPersist(); asiteRender();
  admToast(n.year + '년 단가표를 등록했습니다. (' + (n.confirmed ? '확정' : '임시') + ')');
}

// ── 화면 ──
function aprPct(y, r) {
  var pv = aprPrev(y), o = pv && pv.rows.find(function (x) { return x.grade === r.grade; }), a = o ? aprReflect(o) : 0;
  if (!a) return '<span class="adm-muted">-</span>';
  var p = (aprReflect(r) - a) / a * 100, s = (Math.round(p * 10) / 10).toFixed(1);
  return '<span class="apr-pct' + (p > 0 ? ' up' : p < 0 ? ' down' : '') + '">' + (p > 0 ? '+' : '') + s + '%</span>';
}
function aprHtml() {
  var t = aprCur(), ed = !!APR_ED, now = aprNow();
  if (!t) return '<div class="aco-none">단가표가 없습니다.</div>';
  var ys = aprYears();
  var ysel = '<div class="aas-searchbox"><div class="aas-sf"><label>적용연도</label><select class="adm-filter"' + (ed ? ' disabled title="수정 중에는 연도를 바꿀 수 없습니다"' : '') + ' onchange="aprPick(this.value)">'
    + ys.slice().reverse().map(function (x) { return '<option value="' + x.year + '"' + (x.year === t.year ? ' selected' : '') + '>' + x.year + '년' + (now && now.year === x.year ? ' (적용 중)' : '') + (x.confirmed ? '' : ' · 임시') + '</option>'; }).join('')
    + '</select></div><span class="adm-muted apr-hint">고르면 바로 바뀝니다.</span></div>';

  var E = ed ? APR_ED.err : {};
  var st = t.confirmed ? '<span class="adm-pill green">확정</span>' : '<span class="adm-pill amber">임시</span>';
  var hf = function (label, body, chg) { return '<div class="aco-gf' + (chg ? ' aco-chg' : '') + '"><em>' + label + '</em>' + body + '</div>'; };
  var em = function (k) { return E[k] ? '<div class="apr-err">' + E[k] + '</div>' : ''; };
  var period = ed
    ? '<div class="apr-period"><div><input type="date" class="aco-in' + (E.from ? ' apr-bad' : '') + '" value="' + APR_ED.from + '" onchange="aprEdPeriod(\'from\',this.value)">' + em('from') + '</div><span>~</span>'
      + '<div><input type="date" class="aco-in' + (E.to ? ' apr-bad' : '') + '" value="' + APR_ED.to + '" onchange="aprEdPeriod(\'to\',this.value)">' + em('to') + '</div></div>'
    : '<span>' + t.from + ' ~ ' + t.to + '</span>';
  var head = '<div class="aco-ghead apr-head">'
    + '<div class="aco-gtitle-v">' + t.year + '년 단가표 ' + st + (now && now.year === t.year ? ' <span class="adm-pill apr-on">적용 중</span>' : '') + '</div>'
    + hf('적용기간', period, ed && (APR_ED.from !== t.from || APR_ED.to !== t.to))
    + hf('확정일자', '<span>' + aprE(t.cdate || '-') + '</span>')
    + hf('확정자', '<span>' + (t.cby ? aprName(t.cby) : '-') + '</span>')
    + '</div>';

  var bar = ed
    ? '<div class="adm-toolbar aas-bar aco-edbar"><b>수정 중</b><span>직접비 · 간접비 · IB 를 고친 뒤 [저장]을 누르세요. 인건비는 자동으로 계산됩니다.</span><span class="aas-sp"></span>'
      + '<span class="adm-muted">바뀐 것 <b id="apr-ed-cnt">' + aprDirty() + '</b>건</span>'
      + '<button class="adm-btn" onclick="aprEdCancel()">취소</button><button class="adm-btn pri" onclick="aprEdSave()">저장</button></div>'
    : '<div class="adm-toolbar aas-bar"><span class="adm-muted">구분 ' + t.rows.length + '개 · 단위: 원(월)</span><span class="aas-sp"></span>'
      + '<button class="adm-btn" onclick="aprNewOpen()">다음 연도 등록</button>'
      + (t.confirmed ? '' : '<button class="adm-btn" onclick="aprConfirm()">확정</button>')
      + '<button class="adm-btn pri" onclick="aprEdit()">수정</button></div>';

  var rows = (ed ? APR_ED.rows : t.rows).map(function (r) {
    var o = ed ? aprEdOrig(r.grade) : r;
    var cell = function (k) {
      if (!ed) return '<td class="num">' + aprFmt(r[k]) + '</td>';
      var m = E[r.grade + '.' + k];
      return '<td class="num' + (r[k] !== o[k] ? ' apr-chg' : '') + '"><input class="aco-in num' + (m ? ' apr-bad' : '') + '" inputmode="numeric" value="' + (r[k] == null ? '' : aprFmt(r[k])) + '"'
        + ' oninput="aprEdSet(\'' + r.grade + '\',\'' + k + '\',this)" onblur="aprEdBlur(this)">' + (m ? '<div class="apr-err">' + m + '</div>' : '') + '</td>';
    };
    return '<tr><td><span class="adm-tag">' + r.grade + '</span></td>'
      + '<td class="num apr-rf"><b id="apr-rf-' + r.grade + '">' + aprFmt(aprReflect(r)) + '</b></td>'
      + cell('direct') + cell('indirect') + cell('ib')
      + '<td class="num adm-muted">' + aprFmt(r.pay) + '</td>'
      + '<td class="num" id="apr-pc-' + r.grade + '">' + aprPct(t.year, r) + '</td></tr>';
  }).join('');
  var table = '<div class="aas-scroll"><table class="adm-table aas-table apr-table' + (ed ? ' ed' : '') + '"><thead><tr>'
    + '<th>구분</th><th class="num" title="직접비 + 간접비 — 자동">인건비(월단가)</th><th class="num">직접비' + (ed ? ' <span class="req">*</span>' : '') + '</th><th class="num">간접비' + (ed ? ' <span class="req">*</span>' : '') + '</th>'
    + '<th class="num">IB(인센티브)' + (ed ? ' <span class="req">*</span>' : '') + '</th><th class="num" title="고칠 수 없음(AS-IS 와 같음)">급여단가</th><th class="num" title="인건비 기준, 앞 연도 같은 구분과 비교">전년 대비</th>'
    + '</tr></thead><tbody>' + rows + '</tbody></table></div>';

  return ysel + head + bar + table
    + '<div class="adm-note">※ 인건비를 계산할 때 그 날짜가 든 <b>적용기간</b>의 단가표에서, 사람의 <b>PR등급</b>(없으면 총경력 연차 코드)에 맞는 구분 줄을 꺼내 씁니다. 직접비 → 투입계획 금액, 간접비 → 실행예산 인건비.<br>'
    + '※ 인건비(월단가) = 직접비 + 간접비(자동). 급여단가는 고칠 수 없습니다. 적용기간은 연도끼리 겹칠 수 없습니다.</div>';
}

// ── 등록: 'price' 키를 이 화면으로 ──
(function aprRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'price' ? aprHtml() : before(key); };
  var sec = (typeof ADMIN_SECTIONS !== 'undefined' ? ADMIN_SECTIONS : []).find(function (s) { return s.key === 'price'; });
  if (sec) { sec.desc = '연도별 표준노무비 단가표(구분 P0~P10 · 직접비 · 간접비 · IB)와 적용기간 · 확정 여부를 관리합니다.'; sec.src = '관리자 직접 관리 (AS-IS 표준노무비 관리)'; }
})();

(function aprStyle() {
  if (document.getElementById('apr-style')) return;
  var st = document.createElement('style'); st.id = 'apr-style';
  st.textContent = ''
    + '.apr-hint{align-self:center;font-size:12.5px}.adm-pill.apr-on{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}'
    + '.apr-head{align-items:flex-start}.apr-period{display:flex;align-items:flex-start;gap:8px}.apr-period>span{padding-top:6px;color:#64748b}.apr-period input{width:150px}'
    + '.apr-table td{vertical-align:middle}.apr-table.ed td{vertical-align:middle;padding-top:7px;padding-bottom:7px}'
    + '.apr-table th:nth-child(1){width:80px}.apr-table th:nth-child(7){width:96px}.apr-table.ed input{max-width:150px;margin-left:auto;display:block}'
    + '.apr-rf{background:#f8fafc}.apr-rf b{color:#0f172a}'
    + '.apr-table td.apr-chg,.apr-chg{background:#fef9c3!important}.aco-in.apr-bad{border-color:#dc2626}.apr-err{color:#dc2626;font-size:11.5px;font-weight:700;margin-top:3px;text-align:left}'
    + '.apr-pct{font-size:12.5px;font-weight:700;color:#64748b}.apr-pct.up{color:#c2410c}.apr-pct.down{color:#2563eb}'
    + '.apr-modal{width:720px;max-width:calc(100vw - 32px)}.apr-form{display:grid;gap:14px;padding:18px 20px 6px}'
    + '.apr-f{display:grid;grid-template-columns:96px 1fr;align-items:start;gap:4px 12px;font-size:13.5px}.apr-f>em{font-style:normal;font-weight:700;color:#475569;padding-top:6px}.apr-f .req{color:#dc2626}'
    + '.apr-f>.adm-muted{grid-column:2;font-size:12.5px}.apr-f>.apr-err{grid-column:2}.apr-yv{font-size:15px;padding-top:4px}'
    + '.apr-radio{display:flex;gap:18px;padding-top:6px}.apr-radio label{display:inline-flex;align-items:center;gap:5px;cursor:pointer}'
    + '.apr-rate{display:flex;align-items:center;gap:6px}.apr-rate input{width:80px}'
    + '.apr-prev-h{padding:10px 20px 6px;font-size:13.5px}.apr-prev{padding:0 20px 12px;max-height:300px;overflow:auto}';
  document.head.appendChild(st);
})();
