// ════════════════════════════════════════════════════════════════
//  관리자 > 코드 · 단가 관리 > [P단가] 탭 — [2026.12.02 남주]
//  AS-IS: base-front src/views/admin/unitPrice/UnitPriceManagement.vue ("표준노무비 관리") · SelectUnitPricePopup.vue ("표준노무비 선택")
//  백엔드: its-biz-project-master — 인건비 계산 때 UnitPriceProxy.get(날짜, 등급)으로 그 날짜가 든 적용기간의 단가표에서 등급 줄을 꺼냄
//          (등급 = PR등급, 없으면 총경력 연차 코드). 직접비 → 투입계획 금액, 간접비 → 실행예산 인건비(실행예산에는 값으로 저장됨)
//  수진 admin.js 의 P단가(행별 등록 · 수정 · 삭제 표)를 admSectionBody 데코레이터로 덮는다(admin.js 는 고치지 않음).
//
//  AS-IS 와 같게
//   · 연도별 단가표 1장 = 적용연도 · 적용기간 · 확정/임시 · 확정일자(옆에 이름(사번)) + 구분(P0~P10)별 줄
//   · 칸: 구분 · 인건비(월단가) · 직접비 · 간접비 · IB(인센티브) · 급여단가 — 고칠 수 있는 칸은 직접비 · 간접비 · IB
//   · [수정] → 표에서 바로 고침 → [저장](AS-IS [완료]) · [취소]. 확정된 단가표도 고칠 수 있음(AS-IS 와 같음)
//   · [다음 연도 등록]: 적용연도 = 마지막 연도 + 1, 적용기간 3/1 ~ 다음 해 2월 말, 확정/임시, 인상률 기본 7%(전년 직접비 · 간접비 × 인상률)
//  바꾼 것(불편 · 버그 개선)
//   · 목업의 '역할' 칸 없앰 — AS-IS · 백엔드 모두 P레벨 → 역할 짝이 없고, 등급은 PR등급 · 경력 연차로 정해짐
//   · 연도 고르면 바로 바뀜(AS-IS 는 연도 고른 뒤 [검색])
//   · 인건비(월단가) = 직접비 + 간접비 자동(AS-IS 등록 팝업은 문자열로 붙여 '7000000300000' 처럼 되는 버그)
//   · 인상률: AS-IS 는 '확정' 고르면 칸이 꺼지는데 값은 그대로 적용됨 → 늘 고칠 수 있게. 새 단가 미리 보기 표 추가
//   · 적용기간 끝 = 다음 해 2월 말일(윤년이면 29일). AS-IS 는 28일 고정
//   · [2026.12.03 현업] 확정은 AS-IS 처럼 — [확정] 버튼 없앰. [수정] 중 '단가 구분'(확정단가 / 임시단가)을 고르고 [저장](AS-IS [완료])하면 반영.
//     확정단가로 저장할 때마다 확정일자 = 저장한 날, 이름 = 저장한 사람(AS-IS: confirmDate 를 저장 때마다 오늘로, 이름은 마지막 수정자 audit.modifiedBy).
//     확정자 칸은 따로 두지 않고 AS-IS 처럼 확정일자 옆에 '이름(사번)'. 임시단가로 저장하면 확정일자 · 이름 비움. 확정 뒤에도 수정 가능
//   · 확정된 단가표를 [수정]하면 확인창: 이미 만든 실행예산은 옛 단가로 남아 섞일 수 있음(제 해석)
//   · 전년 대비 % 칸 추가(인건비 기준)
//   · 줄 삭제 없음(구분 줄은 단가표마다 같음)
//  [2026.12.02] 엑셀 올리기는 확정 단가만(남주) — 수정 중 [엑셀 올리기]는 확정된 단가표에서만, 다음 연도 등록의 '엑셀 파일 올리기'는 상태가 확정일 때만
//  [2026.12.02] 엑셀 올리기 — 현업: 구분 추가 기능은 빼고, 엑셀은 항목이 안 맞으면 받지 않음.
//   칸(구분 · 직접비 · 간접비 · IB(인센티브))이 없거나 구분 목록이 지금 단가표(다음 연도 등록이면 전년 단가표)와 하나라도 다르면
//   '고칠 곳'으로 막고 반영하지 않음 → 엑셀로는 금액(직접비 · 간접비 · IB)만 바뀜. 구분은 AS-IS 처럼 전년 그대로(화면에서 추가 · 삭제 없음).
//   [엑셀 내려받기] = 양식(지금 구분 그대로). 수정 중 [엑셀 올리기] → 미리 보기 → [반영] → [저장]. 다음 연도 등록은 '전년 × 인상률' 또는 '엑셀 파일'.
//   비용 최대 · 최소: AS-IS 화면(UnitPriceManagement.vue) · 데이터(UnitPrice.ts PriceList)에 없음 → 넣지 않음(현업: 없으면 그대로)
//  확인 필요: 실제 단가표의 구분 코드가 P0~P10 뿐인지 — AS-IS 다른 팝업에 P1B · P1P 를 거르는 코드가 있음(뜻은 소스에 없음)
// ════════════════════════════════════════════════════════════════

// [2026.12.09 남주] 현업 — ① 단가표는 고치지 못하게: [수정] 버튼 뺌(수정 코드 aprEdit 등은 남김 — 다시 켤 때 버튼만 되살리면 됨)
//   ② [다음 연도 등록] → [등록] · 팝업 제목 '단가표 등록' ③ 적용연도는 직접 치거나 목록에서 고름(input + datalist). 이미 있는 연도는 막음
//   연도를 바꾸면 적용기간 기본값(3/1 ~ 다음 해 2월 말, 바로 앞 연도 끝 다음 날)과 전년(바로 앞에 등록된 연도) 단가를 다시 잡음
var APR_KEY = 'apr-v1';
var APR_ME = '13016';                       // 목업 로그인 사용자(IP 탭 AIP_ME 와 같은 사람) — 확정단가로 저장한 사람
// [2026.12.17] AP 등급(AP9 ~ AP0) 추가 — 현업이 준 단가표가 P레벨표 + AP등급표 두 장이라 한 단가표로 합침(직급명 칸은 두지 않음)
var APR_GRADES = ['P10', 'P9', 'P8', 'P7', 'P6', 'P5', 'P4', 'P3', 'P2', 'P1', 'P0', 'AP9', 'AP8', 'AP7', 'AP6', 'AP5', 'AP4', 'AP3', 'AP2', 'AP1', 'AP0'];
// AP 등급 목업 인건비(2026년, 지어낸 값 — 실제 단가는 넣지 않음). 직접비 83% · 간접비 17%
var APR_AP_UNIT = { AP9: 30000000, AP8: 21000000, AP7: 19000000, AP6: 16000000, AP5: 11500000, AP4: 9200000, AP3: 7400000, AP2: 5900000, AP1: 3500000, AP0: 3800000 };
var APR_RATE = 7;                           // 인상률 기본값(현업 확인: 7%)
var APR = { years: [] };                    // [{ year, from, to, confirmed, cdate, cby, rows: [{ grade, direct, indirect, ib, pay }] }]
var APR_SEL = null;                         // 고른 연도
// [2026.12.07] UX 점검 — 급여단가를 다른 금액과 같은 글자로(예전 11.5px 회색 — 따로 뜻 없음) · 건수 · 확정한 사람 · 안내 글자 진하게 · 수정 중 안내 문장 줄임(버튼이 한 줄에)
var APR_ED = null;                          // 수정 중: { from, to, rows, err: { 'P8.direct': 메시지, from: 메시지 } }
var APR_NEW = null;                         // 다음 연도 등록 팝업 값

function aprE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function aprFmt(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
function aprNum(v) { var s = String(v == null ? '' : v).replace(/[^\d]/g, ''); return s === '' ? null : Number(s); }
function aprReflect(r) { return (Number(r.direct) || 0) + (Number(r.indirect) || 0); }   // 인건비(월단가) — 숫자로 더함
function aprFebEnd(y) { var d = new Date(y, 2, 0).getDate(); return y + '-02-' + d; }    // 그 해 2월 말일(윤년 29일)
function aprDay(s, add) { var p = String(s).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + (add || 0)); var z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function aprToday() { var d = new Date(); return aprDay(d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()); }
// 확정일자 옆 이름 — AS-IS 처럼 '이름(사번)'
function aprCby(emp) { var n = (typeof aasMemberName === 'function') ? aasMemberName(emp) : ''; return n ? aprE(n) + '(' + aprE(emp) + ')' : aprE(emp); }
function aprName(emp) { var n = (typeof aasMemberName === 'function') ? aasMemberName(emp) : ''; return aprE(emp || '-') + (n ? ' ' + aprE(n) : ''); }

// 목업 줄 만들기 — P 는 수진 목업 월 표준단가를 2026년 인건비로 보고 직접비 70% · 간접비 30%, AP 는 APR_AP_UNIT 을 83% · 17%. 지난해는 7%씩 거꾸로
function aprMkRow(g, y, base) {
  var f = Math.pow(1 + APR_RATE / 100, 2026 - y), ap = g.indexOf('AP') === 0;
  var u = Math.round(((ap ? APR_AP_UNIT[g] : base[g]) || 4000000) / f / 1000) * 1000, dir = Math.round(u * (ap ? 0.83 : 0.7) / 1000) * 1000;
  return { grade: g, direct: dir, indirect: u - dir, ib: ap ? 0 : Math.round(dir * 0.05 / 1000) * 1000, pay: Math.round(u * 0.6 / 1000) * 1000 };
}
(function aprLoad() {
  var s = null; try { s = JSON.parse(localStorage.getItem(APR_KEY) || 'null'); } catch (e) {}
  if (s && s.years && s.years.length) {
    APR = s;
    // [2026.12.17] 예전에 저장된 단가표에 AP 등급 줄이 없으면 목업 값으로 채움
    APR.years.forEach(function (t) { APR_GRADES.forEach(function (g) { if (!t.rows.some(function (r) { return r.grade === g; })) t.rows.push(aprMkRow(g, t.year, {})); }); });
    return;
  }
  // 처음: 수진 목업의 월 표준단가(ADM_DEFAULTS.price.unit)를 2026년 인건비로 보고 직접비 70% · 간접비 30%로 나눔. 지난해는 7%씩 거꾸로
  var base = {};
  ((typeof ADM_DEFAULTS !== 'undefined' && ADM_DEFAULTS.price) || []).forEach(function (r) { base[r.grade] = Number(r.unit) || 0; });
  var mk = function (y) { return APR_GRADES.map(function (g) { return aprMkRow(g, y, base); }); };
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
// 구분은 단가표마다 같은 목록(AS-IS: 새 연도는 전년 구분 복사) — 화면 · 엑셀 모두 구분 추가 · 삭제 없음, 금액만 고침. 줄은 순서(i)로 다룸
function aprEdit() {
  var t = aprCur(); if (!t) return;
  if (t.confirmed) {
    // [2026.12.02] 현업: 안내 목록은 빼고 한 줄만
    aasConfirm('확정된 단가표 수정', '<b>' + t.year + '년</b> 단가표는 확정되어 있습니다. 수정하시겠습니까?', '수정', 'aprEditDo()');
    return;
  }
  aprEditDo();
}
function aprEditDo() {
  var t = aprCur(); if (typeof admCloseModal === 'function') admCloseModal();
  APR_ED = { from: t.from, to: t.to, confirmed: !!t.confirmed, rows: JSON.parse(JSON.stringify(t.rows)), err: {} };
  asiteRender();
}
function aprEdCancel() {
  if (aprDirty() && !confirm('바뀐 내용을 버리고 수정을 끝낼까요?')) return;
  APR_ED = null; asiteRender();
}
function aprEdOrig(r) { return (r && aprCur().rows.find(function (x) { return x.grade === r.grade; })) || {}; }
function aprDirty() {
  if (!APR_ED) return 0; var n = 0;
  if (APR_ED.from !== aprCur().from || APR_ED.to !== aprCur().to) n++;
  if (APR_ED.confirmed !== !!aprCur().confirmed) n++;
  APR_ED.rows.forEach(function (r) { var o = aprEdOrig(r); if (['direct', 'indirect', 'ib'].some(function (k) { return r[k] !== o[k]; })) n++; });
  return n;
}
function aprEdCnt() { var c = document.getElementById('apr-ed-cnt'); if (c) c.textContent = aprDirty(); }
// 칸 입력 — 다시 그리지 않고(커서 유지) 인건비 · 전년 대비 · 바뀐 건수만 갱신
function aprEdSet(i, k, el) {
  var r = APR_ED.rows[i]; if (!r) return;
  r[k] = aprNum(el.value); delete APR_ED.err[i + '.' + k];
  el.classList.remove('apr-bad'); var er = el.parentNode.querySelector('.apr-err'); if (er) er.remove();
  el.parentNode.classList.toggle('apr-chg', r[k] !== aprEdOrig(r)[k]);
  var rf = document.getElementById('apr-rf-' + i); if (rf) rf.textContent = aprFmt(aprReflect(r));
  var pc = document.getElementById('apr-pc-' + i); if (pc) pc.innerHTML = aprPct(aprCur().year, r);
  aprEdCnt();
}
function aprEdBlur(el) { var n = aprNum(el.value); el.value = n == null ? '' : aprFmt(n); }
// 단가 구분(확정단가 / 임시단가) — 엑셀 올리기 버튼이 바뀌므로 다시 그림(입력값은 APR_ED 에 있어 그대로)
function aprEdConf(v) { APR_ED.confirmed = !!v; asiteRender(); }
function aprEdPeriod(k, v) { APR_ED[k] = v; delete APR_ED.err[k]; aprEdCnt(); }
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
  APR_ED.rows.forEach(function (r, i) { ['direct', 'indirect', 'ib'].forEach(function (k) { if (r[k] == null) err[i + '.' + k] = '금액을 넣어 주세요.'; }); });
  if (Object.keys(err).length) { APR_ED.err = err; asiteRender(); admToast('입력 내용을 확인해 주세요.'); return; }
  if (!aprDirty()) { APR_ED = null; asiteRender(); admToast('바뀐 내용이 없습니다.'); return; }
  aprEdSaveDo();
}
function aprEdSaveDo() {
  var t = aprCur(), n = aprDirty(), was = !!t.confirmed;
  if (typeof admCloseModal === 'function') admCloseModal();
  t.confirmed = APR_ED.confirmed; t.cdate = t.confirmed ? aprToday() : ''; t.cby = t.confirmed ? APR_ME : '';   // AS-IS onConfirm: 확정단가면 confirmDate = 오늘
  t.from = APR_ED.from; t.to = APR_ED.to; t.rows = APR_ED.rows.map(function (r) { return { grade: r.grade, direct: r.direct, indirect: r.indirect, ib: r.ib, pay: r.pay || 0 }; });
  APR_ED = null; aprPersist(); asiteRender();
  admToast(t.year + '년 단가표를 저장했습니다. (' + n + '건' + (was !== t.confirmed ? (t.confirmed ? ' · 확정단가로 바꿈' : ' · 임시단가로 바꿈') : '') + ')');
}

// ── 엑셀(SheetJS — 빌드가 없어 공식 CDN 에서 쓸 때 불러옴) ──
// 칸: 구분 · 직접비 · 간접비 · IB(인센티브) — 넷 다 있어야 함(급여단가 · 인건비는 있어도 읽지 않음). 첫 줄 = 칸 이름
// [2026.12.03] 현업: 막지 말고 맞는 줄만 반영 — 칸이 없거나 파일을 못 읽을 때만 막고, 줄 단위로 안 맞으면 그 줄만 뺌(aprXlsSort)
var APR_XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
// [2026.12.17] 양식 칸 = 등급 · 인건비(월단가) · 직접비 · 간접비 · IB(인센티브). 앞 4개는 꼭 있어야 하고 IB 는 없어도 됨(없거나 비면 지금 값 그대로)
//   현업이 준 표의 칸 이름도 그대로 읽음 — 직접비 = 간접비제외 = 사내인건비, 간접비 = 사내간접원가, 등급 = P레벨 · 구분
//   (AP 표처럼 '구분'(직급명)과 '등급'이 둘 다 있으면 등급을 씀). 칸 이름 줄은 맨 위 5줄 안에서 찾음(위에 '26년' 같은 묶음 줄이 있어도 됨)
var APR_XCOLS = [
  ['grade', '등급', ['등급', 'P레벨', '레벨', '구분'], true],
  ['reflect', '인건비(월단가)', ['인건비(월단가)', '인건비', '월단가'], true],
  ['direct', '직접비', ['직접비', '간접비제외', '사내인건비'], true],
  ['indirect', '간접비', ['간접비', '사내간접원가', '간접원가'], true],
  ['ib', 'IB(인센티브)', ['IB(인센티브)', 'IB', '인센티브'], false],
];
function aprXHead(h) { return String(h == null ? '' : h).replace(/[\s\u00a0\u3000]/g, '').toUpperCase(); }
// 칸 이름 줄에서 칸 위치 찾기 — 이름이 정확히 같은 것만(별칭 순서대로). 못 찾으면 -1
function aprXFind(head) {
  var at = {};
  APR_XCOLS.forEach(function (c) { at[c[0]] = -1; c[2].some(function (n) { var i = head.indexOf(aprXHead(n)); if (i >= 0) at[c[0]] = i; return i >= 0; }); });
  return at;
}
function aprXlsx(done) {
  if (window.XLSX) return done(true);
  var s = document.createElement('script'); s.src = APR_XLSX_URL;
  s.onload = function () { done(!!window.XLSX); }; s.onerror = function () { done(false); };
  document.head.appendChild(s);
}
function aprXlsDown(year, rows) {
  aprXlsx(function (ok) {
    if (!ok) { admToast('엑셀 기능을 불러오지 못했습니다(인터넷 연결 확인).'); return; }
    var aoa = [APR_XCOLS.map(function (c) { return c[1]; })].concat(rows.map(function (r) { return [r.grade, aprReflect(r), r.direct, r.indirect, r.ib || 0]; }));
    var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 8 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
    Object.keys(ws).forEach(function (a) { var c = ws[a]; if (a[0] !== '!' && c && c.t === 'n') c.z = '#,##0'; });   // 금액은 천 단위 쉼표
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '표준노무비');
    XLSX.writeFile(wb, '표준노무비_' + year + '.xlsx');
    admToast(year + '년 단가표를 엑셀로 내려받았습니다. 이 파일을 고쳐 다시 올릴 수 있습니다.');
  });
}
// 파일 → (rows, fatal) — fatal: 칸이 없거나 못 읽음(전체 막음). 줄마다 r.bad = ['직접비 값이 숫자가 아닙니다'](그 줄만 뺌)
function aprXlsRead(file, done) {
  aprXlsx(function (ok) {
    if (!ok) { done(null, ['엑셀 기능을 불러오지 못했습니다(인터넷 연결 확인).']); return; }
    var fr = new FileReader();
    fr.onload = function (ev) {
      var errs = [], rows = [];
      try {
        var wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
        var aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, blankrows: false, raw: true });
        // 칸 이름 줄 = 맨 위 5줄 중 꼭 있어야 할 칸이 가장 많이 보이는 줄
        //   칸 이름이 두 줄에 걸친 표(윗줄 구분 · 등급 · '26년', 아랫줄 인건비 · 사내인건비 …)도 두 줄을 칸마다 합쳐 봄(아랫줄 우선)
        var hi = 0, best = -1, head = [];
        aoa.slice(0, 5).forEach(function (line, i) {
          [1, 2].forEach(function (span) {
            if (span === 2 && !aoa[i + 1]) return;
            var h = span === 1 ? (line || []).map(aprXHead) : [];
            if (span === 2) { var up = (line || []).map(aprXHead), dn = (aoa[i + 1] || []).map(aprXHead); for (var c = 0; c < Math.max(up.length, dn.length); c++) h[c] = dn[c] || up[c] || ''; }
            var at = aprXFind(h), n = APR_XCOLS.filter(function (x) { return x[3] && at[x[0]] >= 0; }).length;
            if (n > best) { best = n; hi = i + span - 1; head = h; }
          });
        });
        var at = aprXFind(head);
        APR_XCOLS.forEach(function (c) { if (c[3] && at[c[0]] < 0) errs.push('칸 이름 줄에 「' + c[1] + '」 칸이 없습니다.'); });
        if (!errs.length) aoa.slice(hi + 1).forEach(function (line, n) {
          var g = String(line[at.grade] == null ? '' : line[at.grade]).replace(/[\s\u00a0\u3000]/g, '').toUpperCase();   // 'p 8' → 'P8'
          if (!g && line.every(function (v) { return v == null || String(v).trim() === ''; })) return;
          var num = function (k) { if (at[k] < 0) return undefined; var v = line[at[k]]; if (v == null || String(v).trim() === '') return null; return aprXNum(v); };
          var r = { grade: g, reflect: num('reflect'), direct: num('direct'), indirect: num('indirect'), ib: num('ib'), _line: hi + n + 2 };
          var bad = [];
          if (!g) bad.push('등급이 비었습니다');
          ['reflect', 'direct', 'indirect', 'ib'].forEach(function (k) {
            var lb = APR_XCOLS.find(function (c) { return c[0] === k; })[1];
            if (r[k] === undefined || r[k] === null) { if (k !== 'ib') bad.push(lb + ' 값이 비었습니다'); }
            else if (isNaN(r[k])) bad.push(lb + ' 값이 숫자가 아닙니다(0 이상 정수만 — 소수점 · 마이너스 · 글자 안 됨)');
          });
          if (!bad.length && r.reflect !== r.direct + r.indirect) bad.push('인건비(월단가)가 직접비 + 간접비(' + aprFmt(r.direct + r.indirect) + ')와 다릅니다');
          if (g && rows.some(function (x) { return x.grade === g; })) bad.push('같은 등급이 또 있습니다(위 줄만 씀)');
          if (r.ib == null) delete r.ib;   // IB 칸이 없거나 비었으면 지금 값 그대로(aprXlsSort 에서 채움)
          delete r.reflect;
          r.bad = bad; rows.push(r);
        });
        if (!errs.length && !rows.length) errs.push('읽을 줄이 없습니다.');
      } catch (e) { errs = ['파일을 읽지 못했습니다. 엑셀(.xlsx · .xls) 또는 CSV 인지 확인해 주세요.']; rows = []; }
      done(rows, errs);
    };
    fr.readAsArrayBuffer(file);
  });
}
// [2026.12.17] 엑셀 금액 읽기 — 지워도 되는 것(공백 · 안 보이는 공백 · 쉼표 · 끝의 '원')만 지우고, 나머지는 추측하지 않음.
//   예전엔 숫자 아닌 글자를 전부 지워서(aprNum) '7.5' → 75, '-300000' → 300000, '1.2E+07' → 1207 처럼 틀린 값을 받았음
//   0 이상 정수만. 아니면 NaN → 그 줄은 '숫자가 아닙니다'로 빠짐
function aprXNum(v) {
  if (typeof v === 'number') return isFinite(v) && v >= 0 && Math.round(v) === v ? v : NaN;
  var t = String(v).replace(/[\s\u00a0\u3000,]/g, '').replace(/원$/, '');
  return /^\d+$/.test(t) ? Number(t) : NaN;
}
// 기준 단가표와 맞춰 나눔 — use: 반영할 줄 / skip: 뺀 줄(r.bad 에 까닭) / miss: 파일에 없는 기준 구분(값 그대로)
// 기준에 없는 구분은 뺌(구분 추가 안 됨)
function aprXlsSort(rows, base, label) {
  var want = base.map(function (r) { return r.grade; });
  rows.forEach(function (r) { if (!r.bad.length && want.indexOf(r.grade) < 0) r.bad.push(label + '에 없는 등급 — 등급은 추가할 수 없습니다'); });
  rows.forEach(function (r) { if (!r.bad.length && r.ib === undefined) { var o = base.find(function (x) { return x.grade === r.grade; }); r.ib = (o && o.ib) || 0; r.ibKeep = true; } });   // IB 없으면 지금 값
  var use = rows.filter(function (r) { return !r.bad.length; });
  return { use: use, skip: rows.filter(function (r) { return r.bad.length; }), miss: want.filter(function (g) { return !use.some(function (r) { return r.grade === g; }); }) };
}
// 뺀 줄 · 파일에 없는 구분 안내(노란 상자)
function aprXlsNote(X, missTxt) {
  if (!X.skip.length && !X.miss.length) return '';
  return '<div class="apr-up-warn">'
    + (X.skip.length ? '<b>빼고 올린 줄 ' + X.skip.length + '개</b><ul>' + X.skip.slice(0, 10).map(function (r) { return '<li>' + r._line + '번째 줄(' + aprE(r.grade || '구분 없음') + '): ' + aprE(r.bad.join(' · ')) + '</li>'; }).join('') + (X.skip.length > 10 ? '<li>외 ' + (X.skip.length - 10) + '개</li>' : '') + '</ul>' : '')
    + (X.miss.length ? '<div' + (X.skip.length ? ' style="margin-top:6px"' : '') + '><b>파일에 없는 구분</b> ' + aprE(X.miss.join(', ')) + ' — ' + missTxt + '</div>' : '')
    + '</div>';
}
function aprXlsFatal(errs) { return errs.length ? '<div class="apr-up-err"><b>파일을 받을 수 없습니다</b><ul>' + errs.map(function (m) { return '<li>' + aprE(m) + '</li>'; }).join('') + '</ul></div>' : ''; }
// 수정 중 [엑셀 올리기] → 미리 보기 → [반영](아직 저장 아님, [저장]을 눌러야 저장)
var APR_UP = null;   // { name, rows, errs(전체 막음), use, skip, miss }
function aprEdUpload(input) {
  if (!APR_ED || !APR_ED.confirmed) { admToast('엑셀 올리기는 확정단가에서만 할 수 있습니다. 단가 구분을 확정단가로 고르세요.'); if (input) input.value = ''; return; }
  var f = input.files && input.files[0]; input.value = ''; if (!f) return;
  aprXlsRead(f, function (rows, errs) { rows = rows || []; var S = errs.length ? { use: [], skip: [], miss: [] } : aprXlsSort(rows, APR_ED.rows, '지금 단가표'); if (!errs.length && !S.use.length) errs = ['맞는 줄이 하나도 없습니다 — 양식을 내려받아 금액만 고쳐 주세요.']; APR_UP = { name: f.name, rows: rows, errs: errs, use: S.use, skip: S.skip, miss: S.miss }; aprUpRender(); });
}
// [2026.12.09 3차] 임시 단가표 — 확정 금액을 엑셀로 올리면 반영과 함께 확정(수정 모드 없이). 확정 단가표는 아무것도 못 함. [확정] 버튼은 두지 않음(현업)
function aprTmpUpload(input) {
  var t = aprCur(), f = input.files && input.files[0]; input.value = ''; if (!f || !t || t.confirmed) return;
  aprXlsRead(f, function (rows, errs) { rows = rows || []; var S = errs.length ? { use: [], skip: [], miss: [] } : aprXlsSort(rows, t.rows, '지금 단가표'); if (!errs.length && !S.use.length) errs = ['맞는 줄이 하나도 없습니다 — 양식을 내려받아 금액만 고쳐 주세요.']; APR_UP = { tmp: true, name: f.name, rows: rows, errs: errs, use: S.use, skip: S.skip, miss: S.miss }; aprUpRender(); });
}
function aprUpRender() {
  var U = APR_UP, cur = U.tmp ? aprCur().rows : APR_ED.rows, y = aprCur().year;
  var stat = function (r) {
    if (r.bad && r.bad.length) return '<span class="adm-pill red" title="' + aprE(r.bad.join(' · ')) + '">빼고 올림</span>';
    var o = cur.find(function (x) { return x.grade === r.grade; });
    return ['direct', 'indirect', 'ib'].some(function (k) { return o[k] !== r[k]; }) ? '<span class="adm-pill amber">바뀜</span>' : '<span class="adm-muted">같음</span>';
  };
  // [2026.12.17] 금액 칸은 바뀌면 '지금 → 새 값'으로, 30% 넘게 바뀌면 주황(0 하나 더 붙은 실수 등이 눈에 띄게)
  var cell = function (r, k) {
    var v = r[k]; if (k === 'ib' && v === undefined) return '<td class="num adm-muted">-</td>';
    if (k === 'ib' && r.ibKeep) return '<td class="num adm-muted">' + aprFmt(v) + '<span class="apr-was" style="display:block">지금 값 그대로</span></td>';
    if (v == null || isNaN(v)) return '<td class="num"><span class="apr-x">?</span></td>';
    var o = !(r.bad && r.bad.length) && cur.find(function (x) { return x.grade === r.grade; });
    if (!o || o[k] === v) return '<td class="num">' + aprFmt(v) + '</td>';
    var big = o[k] ? Math.abs(v - o[k]) / o[k] > 0.3 : v > 0;
    return '<td class="num' + (big ? ' apr-big' : '') + '"><span class="apr-was">' + aprFmt(o[k]) + ' →</span> <b>' + aprFmt(v) + '</b>' + (big ? '<span class="apr-big-t">' + (o[k] ? (v > o[k] ? '+' : '') + Math.round((v - o[k]) / o[k] * 100) + '%' : '새 값') + '</span>' : '') + '</td>';
  };
  var body = U.rows.map(function (r) {
    return '<tr' + (r.bad && r.bad.length ? ' class="apr-skip"' : '') + '><td><span class="adm-tag">' + aprE(r.grade || '-') + '</span></td>' + cell(r, 'direct') + cell(r, 'indirect')
      + cell(r, 'ib') + '<td class="num"><b>' + (isNaN(r.direct) || isNaN(r.indirect) ? '-' : aprFmt(aprReflect(r))) + '</b></td><td>' + stat(r) + '</td></tr>';
  }).join('');
  admModal('<div class="adm-modal wide apr-modal"><div class="adm-modal-head"><b>엑셀 올리기 미리 보기 — ' + y + '년</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="apr-up-top"><span class="adm-muted">' + aprE(U.name) + ' · ' + U.rows.length + '줄</span>'
    + (U.errs.length ? aprXlsFatal(U.errs) : '<div><b>반영할 줄 ' + U.use.length + '개</b>' + (U.skip.length ? ' · <span class="apr-x">빼는 줄 ' + U.skip.length + '개</span>' : '') + '</div>' + aprXlsNote(U, '지금 금액 그대로 둡니다.'))
    + '</div>'
    + '<div class="apr-prev"><table class="adm-table aas-table"><thead><tr><th>구분</th><th class="num">직접비</th><th class="num">간접비</th><th class="num">IB(인센티브)</th><th class="num">인건비(자동)</th><th>지금과 비교</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-modal-foot"><span class="adm-muted" style="margin-right:auto;font-size:12.5px">' + (U.tmp ? '금액(직접비 · 간접비 · IB)이 바뀌고 <b>확정 단가</b>가 됩니다(확정일자 오늘). 확정한 뒤에는 바꿀 수 없습니다.' : '금액(직접비 · 간접비 · IB)만 바뀝니다. 반영해도 아직 저장 전 — 표에서 확인한 뒤 [저장]을 누르세요.') + '</span>'
    + '<button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aprUpApply()"' + (U.errs.length || !U.use.length ? ' disabled' : '') + '>' + (U.tmp ? '맞는 줄 반영하고 확정' : '맞는 줄만 반영') + '</button></div></div>');
}
function aprUpApply() {
  var U = APR_UP; if (!U || U.errs.length || !U.use.length) return;
  var n = U.use.length, k = U.skip.length;
  if (U.tmp) {   // 임시 단가표: 바로 반영 + 확정
    var t = aprCur(); if (!t || t.confirmed) return;
    t.rows.forEach(function (o) { var r = U.use.find(function (x) { return x.grade === o.grade; }); if (r) { o.direct = r.direct; o.indirect = r.indirect; o.ib = r.ib; } });
    t.confirmed = true; t.cdate = aprToday(); t.cby = APR_ME; APR_UP = null; aprPersist(); admCloseModal(); asiteRender();
    admToast(t.year + '년 단가표에 엑셀 ' + n + '줄을 반영하고 확정했습니다' + (k ? '(' + k + '줄은 뺌)' : '') + '.');
    return;
  }
  APR_ED.rows.forEach(function (o) {   // 구분 · 순서는 그대로, 맞는 줄의 금액만
    var r = U.use.find(function (x) { return x.grade === o.grade; });
    if (r) { o.direct = r.direct; o.indirect = r.indirect; o.ib = r.ib; }
  });
  APR_ED.err = {}; APR_UP = null; admCloseModal(); asiteRender();
  admToast('엑셀 ' + n + '줄을 표에 반영했습니다' + (k ? '(' + k + '줄은 뺌)' : '') + '. 확인한 뒤 [저장]을 누르세요.');
}

// ── 다음 연도 등록 팝업 — 만드는 방법: 전년 × 인상률 / 엑셀 파일 ──
function aprNewDef(y) {   // 그 연도의 적용기간 기본값 — 바로 앞 연도(y-1)가 있으면 그 끝 다음 날부터
  var p = aprGet(y - 1); return { from: p ? aprDay(p.to, 1) : y + '-03-01', to: aprFebEnd(y + 1) };
}
function aprNewOpen() {
  var ys = aprYears(), last = ys[ys.length - 1], y = last ? last.year + 1 : new Date().getFullYear(), d = aprNewDef(y);
  APR_NEW = { year: y, yin: String(y), from: d.from, to: d.to, confirmed: false, rate: String(APR_RATE), how: 'rate', xls: null, err: {} };
  aprNewRender();
}
// [2026.12.09] 적용연도 — 직접 치거나(4자리) 목록에서 고름. 바꾸면 기간 기본값 · 전년 단가를 다시 잡음
// [2026.12.09 2차] 브라우저 datalist 는 친 값으로 목록을 걸러 하나만 보이고 '2027 / 2027년'처럼 두 번 찍혀 이상함 → 드롭다운(select) + 맨 끝 '직접 입력'
//   목록 = 등록된 연도 사이에 빈 해 + 마지막 다음 해부터 3년(가까운 해부터). 그 밖의 해는 '직접 입력'
// [2026.12.09 4차] 임시 단가표가 있는 연도도 고를 수 있음 — 확정으로만 덮어씀(임시 → 확정). 확정된 연도만 막음
//   [5차] 엑셀뿐 아니라 '전년 단가 × 인상률'로 다시 계산해 확정하는 것도 허용(요청). 상태는 확정 고정
function aprNewBase() { return APR_NEW.over && APR_NEW.how === 'xls' ? aprGet(APR_NEW.year) : aprPrev(APR_NEW.year); }   // 엑셀이면 그 임시 표와 비교, 인상률이면 전년 기준
function aprNewYearOpts() {
  var ys = aprYears().map(function (x) { return x.year; }), last = ys.length ? ys[ys.length - 1] : new Date().getFullYear() - 1, out = [];
  aprYears().forEach(function (x) { if (!x.confirmed) out.push(x.year); });   // 임시 연도 먼저
  for (var y = last + 1; y <= last + 3; y++) if (out.indexOf(y) < 0) out.push(y);
  if (ys.length) for (var g = ys[0] + 1; g < last; g++) if (ys.indexOf(g) < 0) out.push(g);
  return out;
}
function aprNewYearPick(v) {
  if (v === '_in') { APR_NEW.ymode = 'in'; APR_NEW.yin = ''; delete APR_NEW.err.year; aprNewRender(); setTimeout(function () { var el = document.getElementById('apr-new-year'); if (el) el.focus(); }, 30); return; }
  if (v === '_sel') { APR_NEW.ymode = 'sel'; return aprNewYear(String(aprNewYearOpts()[0])); }
  aprNewYear(v);
}
function aprNewYear(v) {
  var s = String(v || '').trim(); APR_NEW.yin = s; delete APR_NEW.err.year;
  if (!/^\d{4}$/.test(s)) { APR_NEW.err.year = '연도를 4자리 숫자로 넣어 주세요. (예: ' + (APR_NEW.year) + ')'; aprNewRender(); return; }
  var y = Number(s), ex = aprGet(y);
  if (ex && ex.confirmed) { APR_NEW.err.year = y + '년 단가표는 이미 확정되어 있습니다.'; aprNewRender(); return; }
  APR_NEW.year = y; APR_NEW.over = !!ex; delete APR_NEW.err.from; delete APR_NEW.err.to; delete APR_NEW.err.xls;
  if (ex) { APR_NEW.from = ex.from; APR_NEW.to = ex.to; APR_NEW.confirmed = true; APR_NEW.how = 'xls'; }   // 임시 → 확정: 확정 + 엑셀만, 적용기간은 그 표 그대로
  else { var d = aprNewDef(y); APR_NEW.from = d.from; APR_NEW.to = d.to; }
  APR_NEW.xls = null;   // 기준이 바뀌면 엑셀 비교도 바뀜 → 다시 올리게
  aprNewRender();
}
// 미리 보기 줄 — 구분은 늘 전년 목록 그대로(AS-IS 와 같음). 엑셀이면 맞는 줄의 금액(직접비 · 간접비 · IB)만 파일 값, 파일에 없거나 뺀 구분 · 급여단가는 전년 그대로
function aprNewRows() {
  var last = aprNewBase(), f = 1 + (Number(APR_NEW.rate) || 0) / 100;
  if (APR_NEW.how === 'xls') {
    var X = APR_NEW.xls; if (!X || X.errs.length || !X.use.length) return [];
    return ((last && last.rows) || []).map(function (o) { var r = X.use.find(function (x) { return x.grade === o.grade; }); var keep = !r; r = r || o; return { prev: o, keep: keep, row: { grade: o.grade, direct: r.direct, indirect: r.indirect, ib: r.ib, pay: o.pay || 0 } }; });
  }
  return ((last && last.rows) || []).map(function (o) {
    return { prev: o, row: { grade: o.grade, direct: Math.round((o.direct || 0) * f), indirect: Math.round((o.indirect || 0) * f), ib: o.ib || 0, pay: o.pay || 0 } };
  });
}
function aprNewBody() {
  var list = aprNewRows(), last = aprNewBase();
  if (!list.length) return '<tr><td colspan="5" class="aas-empty">' + (APR_NEW.how === 'xls' ? '엑셀 파일을 고르면 여기에 보입니다.' : '전년 단가표가 없습니다.') + '</td></tr>';
  var body = list.map(function (x) {
    return '<tr><td><span class="adm-tag">' + aprE(x.row.grade) + '</span>' + (x.prev ? '' : ' <span class="adm-pill blue">새 구분</span>') + (x.keep ? ' <span class="adm-pill amber" title="파일에 없거나 뺀 줄 — 전년 금액 그대로">전년 그대로</span>' : '') + '</td>'
      + '<td class="num adm-muted">' + (x.prev ? aprFmt(aprReflect(x.prev)) : '-') + '</td><td class="num"><b>' + aprFmt(aprReflect(x.row)) + '</b></td>'
      + '<td class="num">' + aprFmt(x.row.direct) + '</td><td class="num">' + aprFmt(x.row.indirect) + '</td></tr>';
  }).join('');
  var gone = last ? last.rows.filter(function (o) { return !list.some(function (x) { return x.row.grade === o.grade; }); }) : [];
  return body + (gone.length ? '<tr><td colspan="5" class="apr-gone">전년에 있던 구분 <b>' + gone.map(function (o) { return o.grade; }).join(', ') + '</b> 은(는) 새 단가표에 없습니다.</td></tr>' : '');
}
function aprNewRender() {
  var n = APR_NEW, e = n.err, last = aprNewBase(), X = n.xls;
  var em = function (k) { return e[k] ? '<div class="apr-err">' + e[k] + '</div>' : ''; };
  var how = '<div class="apr-f"><em>만드는 방법</em><div class="apr-radio"><label><input type="radio" name="apr-new-how"' + (n.how === 'rate' ? ' checked' : '') + ' onclick="aprNewSet(\'how\',\'rate\')"> ' + (aprPrev(n.year) ? aprPrev(n.year).year + '년' : '전년') + ' 단가 × 인상률</label>'
    + '<label' + (n.confirmed ? '' : ' class="apr-dis" title="엑셀 올리기는 확정 단가만 — 아래 상태를 확정으로 고르세요"') + '><input type="radio" name="apr-new-how"' + (n.how === 'xls' ? ' checked' : '') + (n.confirmed ? '' : ' disabled') + ' onclick="aprNewSet(\'how\',\'xls\')"> 엑셀 파일 올리기' + (n.confirmed ? '' : ' <span class="adm-muted">(확정일 때만)</span>') + '</label></div>'
    + '<span class="adm-muted">' + (n.how === 'rate' ? '전년과 같은 구분으로 만듭니다.' : '파일의 금액(직접비 · 간접비 · IB)으로 만듭니다. 맞는 줄만 쓰고, 파일에 없거나 안 맞는 구분은 ' + (n.over ? '임시' : last ? last.year + '년' : '전년') + ' 금액 그대로(급여단가도 ' + (n.over ? '임시' : '전년') + ' 그대로).') + '</span></div>';
  var src = n.how === 'rate'
    ? '<div class="apr-f"><em>인상률 <span class="req">*</span></em><div class="apr-rate"><input id="apr-new-rate" class="aco-in num' + (e.rate ? ' apr-bad' : '') + '" value="' + aprE(n.rate) + '" oninput="aprNewRate(this.value)"> %</div>' + em('rate')
      + '<span class="adm-muted">' + (last ? last.year + '년' : '전년') + ' 직접비 · 간접비에 곱합니다. IB · 급여단가는 그대로 옮깁니다.</span></div>'
    : '<div class="apr-f"><em>엑셀 파일 <span class="req">*</span></em><div class="apr-xls"><label class="adm-btn apr-file">파일 고르기<input type="file" accept=".xlsx,.xls,.csv" onchange="aprNewFile(this)"></label>'
      + (X ? '<span>' + aprE(X.name) + ' · ' + X.rows.length + '줄</span>' : '<span class="adm-muted">고른 파일 없음</span>')
      + '<button class="adm-btn sm" onclick="aprXlsDown(' + (last ? last.year : n.year) + ', aprNewBase() ? aprNewBase().rows : [])">양식 내려받기' + (last ? '(' + last.year + '년 단가)' : '') + '</button></div>' + em('xls')
      + (X ? (X.errs.length ? aprXlsFatal(X.errs) : aprXlsNote(X, (last ? last.year + '년' : '전년') + ' 금액 그대로 옮깁니다.')) : '')
      + '<span class="adm-muted">칸: 구분 · 직접비 · 간접비 · IB(인센티브) (첫 줄은 칸 이름 — 칸이 없으면 받지 않음). 안 맞는 줄(없는 구분 · 빈 값 · 숫자 아님)은 빼고 맞는 줄만 씁니다.</span></div>';
  admModal('<div class="adm-modal wide apr-modal">'
    + '<div class="adm-modal-head"><b>단가표 등록</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="apr-form">'
    + '<div class="apr-f"><em>적용연도 <span class="req">*</span></em><div><div class="apr-year">' + (n.ymode === 'in'
        ? '<input id="apr-new-year" class="aco-in num' + (e.year ? ' apr-bad' : '') + '" inputmode="numeric" maxlength="4" value="' + aprE(n.yin) + '" placeholder="예: ' + aprNewYearOpts()[0] + '" onchange="aprNewYear(this.value)"> 년 <button class="adm-btn sm" onclick="aprNewYearPick(\'_sel\')">목록에서 고르기</button>'
        : '<select id="apr-new-year" class="aco-in apr-ysel' + (e.year ? ' apr-bad' : '') + '" onchange="aprNewYearPick(this.value)">' + aprNewYearOpts().map(function (y) { var g = aprGet(y); return '<option value="' + y + '"' + (y === n.year ? ' selected' : '') + '>' + y + '년' + (g && !g.confirmed ? ' (임시 있음)' : '') + '</option>'; }).join('') + '<option value="_in">직접 입력</option></select>')
      + '</div>' + em('year') + (n.over ? '<div class="apr-info">' + n.year + '년 임시 단가표가 있습니다 — 확정 금액 엑셀을 올리거나 인상률로 다시 계산하면 확정으로 바뀝니다(적용기간 그대로).</div>' : '') + '</div>'
      + '<span class="adm-muted">' + (n.ymode === 'in' ? '4자리로 넣습니다.' : '목록에 없는 해는 \'직접 입력\'을 고릅니다.') + ' 확정된 연도는 등록할 수 없고, 임시 연도는 확정으로만 덮어씁니다.' + (last && !n.over ? ' 인상률은 ' + last.year + '년 단가 기준.' : '') + '</span></div>'
    + '<div class="apr-f"><em>적용기간 <span class="req">*</span></em><div class="apr-period"><div><input type="date" class="aco-in' + (e.from ? ' apr-bad' : '') + '" value="' + n.from + '" onchange="aprNewSet(\'from\',this.value)">' + em('from') + '</div><span>~</span>'
      + '<div><input type="date" class="aco-in' + (e.to ? ' apr-bad' : '') + '" value="' + n.to + '" onchange="aprNewSet(\'to\',this.value)">' + em('to') + '</div></div>'
      + '<span class="adm-muted">' + (n.over ? '임시 단가표의 적용기간 그대로입니다.' : '기본: 3월 1일 ~ 다음 해 2월 말일' + (last ? ' · ' + last.year + '년 끝(' + last.to + ') 다음 날부터' : '')) + '</span></div>'
    + '<div class="apr-f"><em>상태</em><div class="apr-radio"><label><input type="radio" name="apr-new-st"' + (n.confirmed ? '' : ' checked') + (n.over ? ' disabled' : '') + ' onclick="aprNewSet(\'confirmed\',false)"> 임시</label>'
      + '<label><input type="radio" name="apr-new-st"' + (n.confirmed ? ' checked' : '') + ' onclick="aprNewSet(\'confirmed\',true)"> 확정</label></div>'
      + '<span class="adm-muted">' + (n.confirmed ? '확정일자는 오늘, 옆에 등록한 사람(' + aprCby(APR_ME) + ')이 남습니다.' : '임시로 등록하면 나중에 확정 금액을 엑셀로 올려 확정합니다.') + '</span></div>'
    + how + src
    + '</div>'
    + '<div class="apr-prev-h"><b>새 단가 미리 보기</b> <span class="adm-muted">(원 — 확정한 뒤에는 고칠 수 없습니다)</span></div>'
    + '<div class="apr-prev"><table class="adm-table aas-table"><thead><tr><th>구분</th><th class="num">' + (n.over && n.how === 'xls' ? '임시' : last ? last.year : '전년') + ' 인건비</th><th class="num">' + n.year + ' 인건비</th><th class="num">직접비</th><th class="num">간접비</th></tr></thead><tbody id="apr-new-body">' + aprNewBody() + '</tbody></table></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="aprNewSave()">등록</button></div></div>');
}
function aprNewSet(k, v) {
  if (APR_NEW.over && k === 'confirmed' && !v) return;   // 임시 → 확정은 확정만
  APR_NEW[k] = v; delete APR_NEW.err[k];
  if (k === 'confirmed' && !v && APR_NEW.how === 'xls') { APR_NEW.how = 'rate'; APR_NEW.xls = null; delete APR_NEW.err.xls; admToast('엑셀 올리기는 확정 단가만 됩니다. 만드는 방법을 \'전년 × 인상률\'로 바꿨습니다.'); }
  aprNewRender();
}
function aprNewFile(input) {
  var f = input.files && input.files[0]; input.value = ''; if (!f) return;
  aprXlsRead(f, function (rows, errs) {
    rows = rows || []; var last = aprNewBase();
    if (!errs.length && !last) errs = ['전년 단가표가 없어 엑셀로 만들 수 없습니다.'];
    var S = errs.length ? { use: [], skip: [], miss: [] } : aprXlsSort(rows, last.rows, last.year + '년 단가표');
    if (!errs.length && !S.use.length) errs = ['맞는 줄이 하나도 없습니다 — 양식을 내려받아 금액만 고쳐 주세요.'];
    APR_NEW.xls = { name: f.name, rows: rows, errs: errs, use: S.use, skip: S.skip, miss: S.miss }; delete APR_NEW.err.xls; aprNewRender();
  });
}
// 인상률 — 칠 때마다 미리 보기만 갱신(커서 유지)
function aprNewRate(v) { APR_NEW.rate = v; delete APR_NEW.err.rate; var b = document.getElementById('apr-new-body'); if (b) b.innerHTML = aprNewBody(); }
function aprNewSave() {
  var n = APR_NEW, e = aprPeriodErr(n.year, n.from, n.to), r = String(n.rate).trim();
  if (!/^\d{4}$/.test(String(n.yin || '').trim()) || Number(n.yin) !== n.year) e.year = '연도를 4자리 숫자로 넣어 주세요.';
  else if (aprGet(n.year) && (aprGet(n.year).confirmed || !n.over)) e.year = n.year + '년 단가표는 이미 ' + (aprGet(n.year).confirmed ? '확정되어 있습니다.' : '있습니다.');
  if (n.how === 'rate' && (r === '' || isNaN(Number(r)) || Number(r) < 0 || Number(r) > 100)) e.rate = '0 ~ 100 사이 숫자를 넣어 주세요.';
  if (n.how === 'xls' && !n.confirmed) e.xls = '엑셀 올리기는 확정 단가만 됩니다. 상태를 확정으로 고르세요.';
  else if (n.how === 'xls' && (!n.xls || n.xls.errs.length || !n.xls.use.length)) e.xls = !n.xls ? '엑셀 파일을 골라 주세요.' : '받을 수 있는 파일이 아닙니다 — 위 안내를 보고 다시 올려 주세요.';
  if (n.how === 'rate' && !aprNewRows().length) e.rate = '전년 단가표가 없어 인상률로 만들 수 없습니다. 엑셀 파일로 올려 주세요.';
  if (Object.keys(e).length) { n.err = e; aprNewRender(); return; }
  var rows = aprNewRows().map(function (x) { return x.row; });
  if (n.over) {   // 임시 → 확정(엑셀)
    var ex = aprGet(n.year); ex.rows = rows; ex.from = n.from; ex.to = n.to; ex.confirmed = true; ex.cdate = aprToday(); ex.cby = APR_ME;
    APR_SEL = n.year; APR_NEW = null; admCloseModal(); aprPersist(); asiteRender();
    admToast(n.year + '년 임시 단가표를 ' + (n.how === 'xls' ? '엑셀 금액' : '인상률 ' + n.rate + '%') + '로 확정했습니다. (구분 ' + rows.length + '개)'); return;
  }
  APR.years.push({ year: n.year, from: n.from, to: n.to, confirmed: !!n.confirmed, cdate: n.confirmed ? aprToday() : '', cby: n.confirmed ? APR_ME : '', rows: rows });
  APR_SEL = n.year; APR_NEW = null; admCloseModal(); aprPersist(); asiteRender();
  admToast(n.year + '년 단가표를 등록했습니다. (' + (n.confirmed ? '확정' : '임시') + ' · 구분 ' + rows.length + '개' + (n.how === 'xls' ? ' · 엑셀' : '') + ')');
}

// ── 화면 ──
function aprPct(y, r) {
  var pv = aprPrev(y), o = pv && r.grade && pv.rows.find(function (x) { return x.grade === r.grade; }), a = o ? aprReflect(o) : 0;
  if (!a) return '<span class="adm-muted">' + (pv && r.grade && !o ? '새 구분' : '-') + '</span>';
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
    + (ed ? hf('단가 구분', '<div class="apr-radio"><label><input type="radio" name="apr-ed-st"' + (APR_ED.confirmed ? ' checked' : '') + ' onclick="aprEdConf(true)"> 확정단가</label>'
      + '<label><input type="radio" name="apr-ed-st"' + (APR_ED.confirmed ? '' : ' checked') + ' onclick="aprEdConf(false)"> 임시단가</label></div>', APR_ED.confirmed !== !!t.confirmed) : '')
    + hf('확정일자', '<span>' + (t.cdate ? aprE(t.cdate) + (t.cby ? ' <span class="adm-muted">' + aprCby(t.cby) + '</span>' : '') : '-') + '</span>')
    + '</div>';

  var bar = ed
    ? '<div class="adm-toolbar aas-bar aco-edbar"><b>수정 중</b><span>직접비 · 간접비 · IB 와 단가 구분을 고친 뒤 [저장]하세요. 확정단가로 저장하면 확정일자가 오늘이 됩니다.</span><span class="aas-sp"></span>'
      + '<span class="adm-muted">바뀐 것 <b id="apr-ed-cnt">' + aprDirty() + '</b>건</span>'
      + '<button class="adm-btn" onclick="aprXlsDown(' + t.year + ', APR_ED.rows)">엑셀 내려받기</button>'
      + (APR_ED.confirmed ? '<label class="adm-btn apr-file">엑셀 올리기<input type="file" accept=".xlsx,.xls,.csv" onchange="aprEdUpload(this)"></label>'
        : '<button class="adm-btn" disabled title="엑셀 올리기는 확정단가에서만 할 수 있습니다. 단가 구분을 확정단가로 고르세요.">엑셀 올리기</button>')
      + '<button class="adm-btn" onclick="aprEdCancel()">취소</button><button class="adm-btn pri" onclick="aprEdSave()">저장</button></div>'
    : '<div class="adm-toolbar aas-bar"><span class="adm-muted">구분 ' + t.rows.length + '개 · 단위: 원(월)' + (t.confirmed ? '' : ' · <b class="apr-tmp-t">임시 단가 — 확정 금액을 엑셀로 올리면 확정됩니다</b>') + '</span><span class="aas-sp"></span>'
      + '<button class="adm-btn" onclick="aprXlsDown(' + t.year + ', aprCur().rows)">엑셀 내려받기</button>'
      + (t.confirmed ? '' : '<label class="adm-btn apr-file" title="확정 금액을 엑셀로 올리면 반영과 함께 확정됩니다">엑셀 올리기(확정)<input type="file" accept=".xlsx,.xls,.csv" onchange="aprTmpUpload(this)"></label>')   // [2026.12.09 3차] 임시만
      + '<button class="adm-btn pri" onclick="aprNewOpen()">등록</button></div>';   // [2026.12.09] [수정] 뺌 — 단가표는 고치지 못함(현업)

  var rows = (ed ? APR_ED.rows : t.rows).map(function (r, i) {
    var o = ed ? aprEdOrig(r) : r;
    var cell = function (k) {
      if (!ed || k === 'pay') return '<td class="num">' + aprFmt(r[k]) + '</td>';
      var m = E[i + '.' + k];
      return '<td class="num' + (r[k] !== o[k] ? ' apr-chg' : '') + '"><input class="aco-in num' + (m ? ' apr-bad' : '') + '" inputmode="numeric" value="' + (r[k] == null ? '' : aprFmt(r[k])) + '"'
        + ' oninput="aprEdSet(' + i + ',\'' + k + '\',this)" onblur="aprEdBlur(this)">' + (m ? '<div class="apr-err">' + m + '</div>' : '') + '</td>';
    };
    return '<tr><td><span class="adm-tag">' + aprE(r.grade) + '</span></td>'
      + '<td class="num apr-rf"><b id="apr-rf-' + i + '">' + aprFmt(aprReflect(r)) + '</b></td>'
      + cell('direct') + cell('indirect') + cell('ib') + cell('pay')
      + '<td class="num" id="apr-pc-' + i + '">' + aprPct(t.year, r) + '</td></tr>';
  }).join('');
  var table = '<div class="aas-scroll"><table class="adm-table aas-table apr-table' + (ed ? ' ed' : '') + '"><thead><tr>'
    + '<th>구분</th><th class="num" title="직접비 + 간접비 — 자동">인건비(월단가)</th><th class="num">직접비' + (ed ? ' <span class="req">*</span>' : '') + '</th><th class="num">간접비' + (ed ? ' <span class="req">*</span>' : '') + '</th>'
    + '<th class="num">IB(인센티브)' + (ed ? ' <span class="req">*</span>' : '') + '</th><th class="num" title="고칠 수 없음(AS-IS 와 같음)">급여단가</th><th class="num" title="인건비 기준, 앞 연도 같은 구분과 비교">전년 대비</th>'
    + '</tr></thead><tbody>' + rows + '</tbody></table></div>';

  return '<div class="apr-wrap">' + ysel + head + bar + table
    + '<div class="adm-note">※ 인건비를 계산할 때 그 날짜가 든 <b>적용기간</b>의 단가표에서, 사람의 <b>PR등급</b>(없으면 총경력 연차 코드)에 맞는 구분 줄을 꺼내 씁니다. 직접비 → 투입계획 금액, 간접비 → 실행예산 인건비.<br>'
    + '※ <b>임시</b> 단가표는 확정 금액을 [엑셀 올리기(확정)]로 올리면 확정되고, <b>확정</b> 단가표는 고칠 수 없습니다. 새 연도를 엑셀로 등록하려면 [엑셀 내려받기]한 파일에서 금액만 고쳐 [등록] → \'엑셀 파일 올리기\'로 올립니다(칸이나 구분 목록이 다르면 받지 않음).<br>'
    + '※ 인건비(월단가) = 직접비 + 간접비(자동). 급여단가는 고칠 수 없습니다. 적용기간은 연도끼리 겹칠 수 없습니다.</div></div>';
}

// ── 등록: 'price' 키를 이 화면으로 ──
(function aprRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'price' ? aprHtml() : before(key); };
  var sec = (typeof ADMIN_SECTIONS !== 'undefined' ? ADMIN_SECTIONS : []).find(function (s) { return s.key === 'price'; });
  if (sec) { sec.desc = '연도별 표준노무비 단가표(구분 · 직접비 · 간접비 · IB)와 적용기간 · 확정 여부를 관리합니다. 금액은 엑셀로 한 번에 올릴 수 있습니다.'; sec.src = '관리자 직접 관리 (AS-IS 표준노무비 관리)'; }
})();

(function aprStyle() {
  if (document.getElementById('apr-style')) return;
  var st = document.createElement('style'); st.id = 'apr-style';
  st.textContent = '.apr-year{display:flex;align-items:center;gap:6px}.apr-tmp-t{color:#b45309;font-weight:700}.apr-info{margin-top:6px;padding:6px 10px;border-radius:7px;background:#eff6ff;color:#1e40af;font-size:13px}.apr-year input{width:110px}.apr-year .apr-ysel{width:170px}.apr-modal .apr-f .apr-err{text-align:left}'
    + '.apr-wrap .adm-muted{color:#475569;font-size:12.5px}.apr-wrap .adm-note{color:#475569}'   // [2026.12.07 UX 점검] .apr-wrap 안에서만
    + '.apr-hint{align-self:center;font-size:12.5px}.adm-pill.apr-on{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}'
    + '.apr-head{align-items:flex-start}.apr-period{display:flex;align-items:flex-start;gap:8px}.apr-period>span{padding-top:6px;color:#64748b}.apr-period input{width:150px}'
    + '.apr-table td{vertical-align:middle}.apr-table.ed td{vertical-align:middle;padding-top:7px;padding-bottom:7px}'
    + '.apr-table th:nth-child(1){width:80px}.apr-table th:nth-child(7){width:96px}.apr-table.ed input{max-width:150px;margin-left:auto;display:block}'
    + '.apr-rf{background:#f8fafc}.apr-rf b{color:#0f172a}'
    + '.apr-table td.apr-chg,.apr-chg{background:#fef9c3!important}.aco-in.apr-bad{border-color:#dc2626}.apr-err{color:#dc2626;font-size:11.5px;font-weight:700;margin-top:3px;text-align:left}'
    + '.apr-pct{font-size:12.5px;font-weight:700;color:#64748b}.apr-pct.up{color:#c2410c}.apr-pct.down{color:#2563eb}'
    + '.apr-modal{width:720px;max-width:calc(100vw - 32px)}.apr-form{display:grid;gap:14px;padding:18px 20px 6px}'
    + '.apr-f{display:grid;grid-template-columns:96px 1fr;align-items:start;gap:4px 12px;font-size:13.5px}.apr-f>em{font-style:normal;font-weight:700;color:#475569;padding-top:6px}.apr-f .req{color:#dc2626}.apr-f>.apr-up-warn,.apr-f>.apr-up-err,.apr-f>.adm-muted,.apr-f>.apr-err{grid-column:2}.apr-modal .adm-modal-foot .adm-btn{white-space:nowrap}'
    + '.apr-f>.adm-muted{grid-column:2;font-size:12.5px}.apr-f>.apr-err{grid-column:2}.apr-yv{font-size:15px;padding-top:4px}'
    + '.apr-radio{display:flex;gap:18px;padding-top:6px}.apr-radio label{display:inline-flex;align-items:center;gap:5px;cursor:pointer}'
    + '.apr-rate{display:flex;align-items:center;gap:6px}.apr-rate input{width:80px}'
    // [2026.12.02] 엑셀 올리기
    + '.apr-file{position:relative;overflow:hidden;cursor:pointer}.apr-file input{position:absolute;inset:0;opacity:0;cursor:pointer}'
    + '.apr-was{color:#64748b;font-size:12.5px}.apr-big{background:#fff7ed}.apr-big-t{display:block;font-size:12px;font-weight:800;color:#c2410c}'
    + '.apr-x{color:#dc2626;font-weight:800}.apr-gone{color:#b45309;font-size:12.5px;background:#fffbeb}'
    + '.apr-up-top{padding:14px 20px 4px;display:flex;flex-direction:column;gap:8px;font-size:13.5px}.apr-up-err{border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;border-radius:8px;padding:8px 12px;font-size:13px}.apr-up-err ul{margin:4px 0 0;padding-left:18px}'
    + '.apr-up-warn{border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:8px;padding:8px 12px;font-size:13px}.apr-up-warn ul{margin:4px 0 0;padding-left:18px}.apr-skip td{color:#94a3b8;background:#f8fafc}'
    + '.apr-xls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.apr-dis{color:#94a3b8;cursor:not-allowed}'
    + '.apr-prev-h{padding:10px 20px 6px;font-size:13.5px}.apr-prev{padding:0 20px 12px;max-height:300px;overflow:auto}';
  document.head.appendChild(st);
})();
