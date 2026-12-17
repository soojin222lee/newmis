// ═══════════════════════════════════════════════════════════════════════════
//  수행원가 > 원가현황 — 월별 그리드 보기 좋게 (원가조정 월별 팝업과 같은 UI)   작성: 남주
// ───────────────────────────────────────────────────────────────────────────
// AI GUIDE: 원가 현황의 가로로 긴 월별 그리드를 원가조정 [월별 계획/실적] 팝업과 같은 모양으로 다시 그립니다.
//   - 전체 현황(renderProjectPlanSummary): 달마다 계획/실적 2칸이던 표를
//     지난 달 = 실적, 이후 달 = 계획 1칸으로 바꾸고, 월별 · 분기별 · 연도별 / 연도 / 단위(원 · 만원 · 억원) /
//     실적 접기 / 연도 합계 / 왼쪽 고정 열 / [⬇ 엑셀 다운로드] 를 붙입니다.
//   - 실적 금액 링크(지난 달 펼침 시) · 실적조회 팝업 [⬇ 엑셀 다운로드]는 기존과 같습니다.
//   - 열 묶기 · 도구줄 · 단위는 budget-monthly-view.js(bmvColumns · bmvTools · bmvHead · bmvNum)를 같이 씁니다.
//   공유 파일(budget-status-*.js)은 고치지 않습니다. budget-excel-export.js 뒤에 로드합니다.
// ═══════════════════════════════════════════════════════════════════════════

/* ── 전체 현황 ─────────────────────────────────────────────────────────── */
// [2026.11.17] 계정 접기/펴기 상태 — { 계정 이름: true(접힘) }. 처음엔 모두 펼침, 다시 그려도 유지
var bsvFold = {};
var bsvAllFolded = false;                     // 지금 모든 계정이 접혀 있나(도구줄 버튼 하나로 [전체 접기] ↔ [전체 펴기])
var BSV_CHEVRON = '<svg class="bsv-chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function bsvToggle(name) {                    // crud N — 계정(인건비 등) 하위 계정 접기/펴기
  bsvFold[name] = !bsvFold[name];
  bmvRerender();
}
function bsvFoldAll(fold) {                   // crud N — 모든 계정 접기(true) / 펴기(false)
  bsvFold = {};
  if (fold) {
    try {
      document.querySelectorAll('.bsv-table tr.bsv-lv1 td.bmv-c0').forEach(function (td) { bsvFold[td.textContent.replace(/^[⊟⊞○\s]+/, '').trim()] = true; });
    } catch (e) { /* 화면에 없으면 무시 */ }
  }
  bmvRerender();
}
var renderProjectPlanSummaryBeforeBsv = (typeof renderProjectPlanSummary === 'function') ? renderProjectPlanSummary : null;
renderProjectPlanSummary = function (data, actual, quasi) {
  try { return bsvSummary(data, actual, quasi); } catch (e) {
    if (typeof console !== 'undefined') console.warn('[budget-status-view]', e);
    return renderProjectPlanSummaryBeforeBsv ? renderProjectPlanSummaryBeforeBsv.apply(this, arguments) : '';
  }
};
function bsvSummary(data, actual, quasi) {
  bmvInjectStyle(); bsvInjectStyle();
  // [2026.11.27] 실적 금액을 누르면 뜨는 실적 상세(budget-monthly-view.js bmvApOpen)의 「해당 줄」 · 탭에 이 데이터를 씀
  if (typeof bmvApView !== 'undefined' && data && data.months) bmvApView = data;
  const rows = getProjectSummaryGridRows(data, actual, quasi);
  const months = (data.months || []).map(function (x) { return x.m; });
  if (!rows.length || !months.length) throw new Error('no data');
  const total = rows[0];
  const cv = bmvColumns(months);
  const cols = cv.cols;
  // 달마다 한 값 — 지난 달은 실적, 이후 달은 계획
  const vals = function (row) { return (row.months || []).map(function (it, i) { return bmvIsPast(months[i]) ? Number(it.actual) || 0 : Number(it.plan) || 0; }); };
  const cell = function (row, c) {
    const v = bmvSumIdx(vals(row), c.idx);
    // [2026.11.17] 마감 전 당월 — 칸을 넓히지 않고 두 줄로: 위 계획 · 아래 실적(작게, 파랑). 실적 ≤ 계획
    if (c.m && typeof CUR_YM !== 'undefined' && c.m === CUR_YM) {
      const it = (row.months || [])[c.idx[0]] || {};
      const p = Number(it.plan) || 0, a = Number(it.actual) || 0;
      if (!p && !a) return '<span class="bmv-zero">–</span>';
      return '<span class="bsv-cur">' + bmvNum(p) + '<em title="이번 달 지금까지 실적">실적 ' + bmvNum(a) + '</em></span>';
    }
    if (c.m && c.kind === 'past' && v && typeof summaryActualCell === 'function') {
      const it = row.months[c.idx[0]];
      const h = String(summaryActualCell(row, it));
      if (/<\/button>|<\/a>/.test(h)) return h.replace(/>[^<]*<\/(button|a)>/, function (m0, tag) { return '>' + bmvNum(v) + '</' + tag + '>'; });
    }
    return v ? bmvNum(v) : '<span class="bmv-zero">–</span>';
  };
  const head = bmvHead(cols, [['계정', 'bmv-fix bmv-c0'], ['계획', 'bmv-fix bmv-c1'], ['실적', 'bmv-fix bmv-c2'], ['잔여예산', 'bmv-fix bmv-c3'], ['진행률', 'bmv-fix bsv-c4']]);
  // [2026.11.17] 계정(1단) 접기/펴기 — 접은 계정의 하위(2단) 행은 그리지 않습니다(엑셀도 보이는 그대로)
  const parents = rows.filter(function (r) { return r.level === 1; }).map(function (r) { return r.name; });
  const hasKids = {};
  let cur = null;
  rows.forEach(function (r) { if (r.level === 1) cur = r.name; else if (r.level === 2 && cur) hasKids[cur] = true; });
  cur = null;
  const allFolded = parents.some(function (p) { return hasKids[p]; }) && parents.every(function (p) { return !hasKids[p] || bsvFold[p]; });
  bsvAllFolded = !!allFolded;
  const body = rows.filter(function (row) {
    if (row.level === 1) cur = row.name;
    else if (row.level === 0) cur = null;
    return !(row.level === 2 && cur && bsvFold[cur]);
  }).map(function (row) {
    // [2026.11.17] 트리 표시 — ⊟⊞○ 글자 대신 꺾쇠 아이콘(펼침 = 아래, 접힘 = 오른쪽). 하위 계정은 아이콘 없이 들여쓰기
    let icon = '<span class="bsv-sp"></span>';
    if (row.level === 1 && hasKids[row.name]) {
      const folded = !!bsvFold[row.name];
      const q = escHtml(String(row.name).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
      icon = `<button type="button" class="bsv-tog${folded ? '' : ' open'}" onclick="bsvToggle('${q}')" aria-expanded="${folded ? 'false' : 'true'}"
        aria-label="${escHtml(row.name)} 하위 계정 ${folded ? '펴기' : '접기'}" title="${escHtml(row.name)} 하위 계정 ${folded ? '펴기' : '접기'}">${BSV_CHEVRON}</button>`;
    } else if (row.level === 0) {
      icon = `<button type="button" class="bsv-tog${allFolded ? '' : ' open'}" onclick="bsvFoldAll(${allFolded ? 'false' : 'true'})" aria-expanded="${allFolded ? 'false' : 'true'}"
        aria-label="모든 계정 ${allFolded ? '펴기' : '접기'}" title="모든 계정 ${allFolded ? '펴기' : '접기'}">${BSV_CHEVRON}</button>`;
    } else if (row.level === 2) {
      icon = '';
    }
    return `<tr class="bsv-lv${row.level}${row.level === 0 ? ' bmv-total' : ''}${row.level === 1 && bsvFold[row.name] ? ' bsv-folded' : ''}">
      <td class="bmv-fix bmv-c0">${icon}${escHtml(row.name)}</td>
      <td class="bmv-fix bmv-c1 num">${bmvNum(row.totalPlan)}</td>
      <td class="bmv-fix bmv-c2 num">${bmvNum(row.totalActual)}</td>
      <td class="bmv-fix bmv-c3 num">${bmvNum(row.remain)}</td>
      <td class="bmv-fix bsv-c4"><div class="bsv-rate"><i style="width:${Math.min(Number(row.rate) || 0, 100)}%"></i></div><b>${row.rate}%</b></td>
      ${cols.map(function (c) { return `<td class="num ${c.kind}">${cell(row, c)}</td>`; }).join('')}</tr>`;
  }).join('');

  return `
    <div class="bsvs-card">
      <h3 class="bsvs-title">프로젝트 수행비용</h3>
      <dl class="bsvs-kpi">
        <div><dt>총 계획예산</dt><dd>${fmt(total.totalPlan)}<small>원</small></dd></div>
        <div><dt>실적</dt><dd>${fmt(total.totalActual)}<small>원</small></dd></div>
        <div><dt>잔여예산</dt><dd>${fmt(total.remain)}<small>원</small></dd></div>
        <div class="rate"><dt>실행예산 진행률</dt><dd>${total.rate}<small>%</small></dd>
          <div class="bsvs-bar" role="progressbar" aria-label="실행예산 진행률" aria-valuenow="${total.rate}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(total.rate, 100)}%"></i></div></div>
      </dl>
      <div class="bmv-wrap bsv-wrap">
        ${bmvTools(cv, "bxeMonthly('전체 현황', this)").replace('<em class="bmv-unit">',
          `<button type="button" class="bmv-act bsv-foldall${bsvAllFolded ? '' : ' open'}" onclick="bsvFoldAll(${bsvAllFolded ? 'false' : 'true'})"
            aria-expanded="${bsvAllFolded ? 'false' : 'true'}" title="${bsvAllFolded ? '모든 계정의 하위 계정을 펼칩니다' : '모든 계정의 하위 계정을 접고 계정 합계만 봅니다'}">${BSV_CHEVRON}${bsvAllFolded ? '전체 펴기' : '전체 접기'}</button><em class="bmv-unit">`)}
        <div class="bmv-scroll">
          <table class="bmv-table bsv-table">
            <thead>${head}</thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        <p class="bmv-note"><b class="act"></b>확정 실적 <b class="plan"></b>계획 <b class="sum"></b>합계 · 회계 마감된 달은 실적, 진행 중인 달은 계획(위) + 지금까지 실적(아래 파랑), 이후 달은 계획 · 실적 금액(밑줄)을 누르면 계정별 상세 실적 내역을 볼 수 있습니다.</p>
      </div>
    </div>`;
}

function bsvInjectStyle() {
  if (document.getElementById('bsv-style')) return;
  const st = document.createElement('style');
  st.id = 'bsv-style';
  st.textContent = `
  #s-budget .bsv-cur { display:inline-flex; flex-direction:column; align-items:flex-end; line-height:1.15; }
  #s-budget .bsv-cur em { font-style:normal; font-size:11.5px; font-weight:700; color:#2563eb; margin-top:2px; white-space:nowrap; }
  .bsv-wrap { margin-top:14px; }
  .bsv-wrap .bmv-scroll { max-height:none; }
  .bsv-table .bmv-c0 { min-width:178px; }
  .bsv-table .bmv-c1 { left:178px; min-width:100px; } .bsv-table .bmv-c2 { left:278px; min-width:100px; }
  .bsv-table .bmv-c3 { left:378px; min-width:100px; box-shadow:none; }
  .bsv-c4 { left:478px; min-width:118px; box-shadow:inset -1px 0 0 #e2e8f0; }
  .bsv-c4 .bsv-rate { display:inline-block; vertical-align:middle; width:54px; height:6px; border-radius:99px; background:#e2e8f0; overflow:hidden; margin-right:6px; }
  .bsv-c4 .bsv-rate i { display:block; height:100%; background:#3b82f6; border-radius:99px; }
  .bsv-c4 b { font-size:11.5px; color:#475569; font-variant-numeric:tabular-nums; }
  .bsv-ico { display:inline-block; width:16px; color:#64748b; font-weight:700; }
  .bsv-tog, .bsv-sp { display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; margin:0 6px 0 -4px; vertical-align:-5px; }
  .bsv-tog { padding:0; border:0; border-radius:6px; background:transparent; color:#64748b; cursor:pointer; }
  .bsv-tog:hover { background:#e8eef6; color:#1d4ed8; }
  .bsv-tog:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
  .bsv-chev { display:block; transition:transform .15s ease; }
  .bsv-tog.open .bsv-chev, .bsv-foldall.open .bsv-chev { transform:rotate(90deg); }
  .bsv-foldall .bsv-chev { margin-right:2px; }
  .bsv-table tr.bsv-folded td { border-bottom-color:#e2e8f0; }
  .bsv-table tr.bsv-lv1 td.bmv-c0 { padding-left:22px; }
  .bsv-table tr.bsv-lv2 td.bmv-c0 { padding-left:46px; font-weight:600; color:#334155; }
  .bsv-table tr.bsv-lv1 td { border-top:1px solid #e2e8f0; }
  .bsv-table tr.bsv-lv1 td:not(.sum):not(.act):not(.past) { background:#fcfdff; }
  /* [2026.12.16] 전체 현황 다시 그리기 — 예산 확정 화면과 같은 톤(흰 바탕 · 옅은 1px 회색 선 · 남색 주요 버튼 · 색은 상태에만) */
  .bsvs-card { margin-top:16px; padding:20px 24px 18px; background:#fff; border:1px solid #e2e8f0; border-radius:12px; color:#0f172a; }
  .bsvs-title { margin:0 0 14px; font-size:18px; font-weight:800; color:#0f172a; }
  .bsvs-kpi { display:grid; grid-template-columns:repeat(4, 1fr); margin:0; padding:16px 0; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; }
  .bsvs-kpi > div { padding:0 22px; border-left:1px solid #e2e8f0; min-width:0; }
  .bsvs-kpi > div:first-child { border-left:0; }
  .bsvs-kpi dt { font-size:14px; font-weight:600; color:#475569; }
  .bsvs-kpi dd { margin:6px 0 0; font-size:24px; font-weight:800; color:#0f172a; font-variant-numeric:tabular-nums; letter-spacing:-.01em; white-space:nowrap; }
  .bsvs-kpi dd small { margin-left:2px; font-size:15px; font-weight:600; color:#475569; }
  .bsvs-bar { height:8px; margin-top:8px; border-radius:99px; background:#e2e8f0; overflow:hidden; }
  .bsvs-bar i { display:block; height:100%; border-radius:99px; background:#1e3a8a; }
  .bsvs-card .bsv-wrap { margin-top:16px; }
  .bsvs-card .bsv-table tbody td { border-bottom:1px solid #eef2f6 !important; }
  .bsvs-card .bsv-table tr.bsv-lv1 td { border-top:1px solid #e2e8f0 !important; }
  .bsvs-card .bsv-c4 b { font-size:13px; }
  .bsvs-card .bsv-c4 .bsv-rate i { background:#1e3a8a; }
  .bsvs-card .bmv-note { font-size:13px; color:#475569; line-height:1.5; }
  #s-budget .bsvs-card .bmv-seg button, #s-budget .bsvs-card .bmv-act, #s-budget .bsvs-card .bxe-btn { font-size:14px !important; }
  #s-budget .bsvs-card .bmv-sel, #s-budget .bsvs-card .bmv-sel select, #s-budget .bsvs-card .bmv-unit { font-size:14px !important; }
  #s-budget .bsvs-head .budget-process-sub { color:#475569 !important; }
  /* [2026.12.16] /ui-ux-pro-max 점검 — 글자 12px 이상 · 대비 4.5:1 이상 · 누르는 곳 28px 이상(전체 현황 카드 안만) */
  #s-budget .bsvs-card .bmv-table thead th i { font-size:12.5px !important; color:#475569 !important; }
  #s-budget .bsvs-card .bsv-cur em { font-size:12.5px !important; color:#1d4ed8 !important; }
  #s-budget .bsvs-card .bmv-seg button { height:32px !important; padding:0 14px !important; color:#475569 !important; }
  #s-budget .bsvs-card .bmv-seg button.on { color:#0f172a !important; }
  #s-budget .bsvs-card .bmv-unit { color:#475569 !important; }
  #s-budget .bsvs-card .bmv-acttg { font-size:13px !important; padding:5px 10px !important; }
  #s-budget .bsvs-card .bsv-tog { width:28px; height:28px; margin:0 4px 0 -6px; vertical-align:-8px; }
  /* 머리(공유 showBudgetSummaryGrid 출력) — 원가현황에서만 바꿈, bsvsHead 가 클래스를 붙임 */
  #s-budget .budget-process-head.bsvs-head { display:flex !important; align-items:flex-end; gap:16px; padding:4px 2px 0 !important; margin-bottom:0 !important; background:transparent !important; border:0 !important; box-shadow:none !important; }
  .bsvs-head > div:not(.budget-process-actions) { flex:1 1 auto; }
  .bsvs-head .budget-process-title { font-size:22px; font-weight:800; color:#0f172a; }
  .bsvs-head .budget-process-sub { margin-top:4px; font-size:15px; }
  .bsvs-head .budget-process-actions { display:flex; gap:8px; }
  #s-budget .bsvs-head .budget-process-actions button, .bsvs-head .budget-process-actions button { height:40px !important; padding:0 18px !important; border-radius:8px !important; font-size:15px !important; font-weight:700 !important; cursor:pointer; box-shadow:none !important; }
  #s-budget .bsvs-head .budget-process-actions .labor-main-btn { border:1px solid #1e3a8a !important; background:#1e3a8a !important; color:#fff !important; }
  #s-budget .bsvs-head .budget-process-actions .labor-main-btn:hover { background:#172e6e !important; }
  #s-budget .bsvs-head .budget-process-actions .bsvs-sub { border:1px solid #cbd5e1 !important; background:#fff !important; color:#1e3a8a !important; }
  #s-budget .bsvs-head .budget-process-actions .bsvs-sub:hover { background:#f8fafc !important; border-color:#94a3b8 !important; }
  `;
  document.head.appendChild(st);
}

/* ── [2026.12.16] 원가현황 > 전체 현황 머리 — 뒤로가기 하나만 ───────────────────────────
   원가현황은 목록 → 전체 현황으로 들어오는데 머리에 [← 상세 예산 수립]이 있어 '뒤로'가 둘(오른쪽 위 ← 목록)이었음.
   원가현황에서는 화살표를 떼고 오른쪽 버튼 줄로 옮김([상세 예산 수립] · [예산 확정 →]) — 가는 곳 · 동작은 그대로.
   원가조정(상세 예산 수립 → 전체 현황 보기)에서는 실제로 돌아가는 길이라 그대로 둠. 공유 showBudgetSummaryGrid 는 고치지 않고 감쌈. */
function bsvsHead() {
  const head = document.querySelector('#budget-body .budget-process-head');
  if (!head || head.classList.contains('bsvs-head')) return;
  head.classList.add('bsvs-head');
  const back = head.querySelector('.budget-process-back');
  const acts = head.querySelector('.budget-process-actions');
  if (back && acts && typeof costMode !== 'undefined' && costMode === 'status') {
    // [2026.12.17] 상세 예산 수립 3단계는 없앰 — 계정별 작성은 원가조정과 같고, 이력 · 결재는 [버전 · 결재 이력]으로 합침
    back.remove();
    acts.insertAdjacentHTML('afterbegin',
      '<button type="button" class="bsvs-sub" onclick="bvhOpen()">버전 · 결재 이력</button>'
      + '<button type="button" class="bsvs-sub" onclick="bvhGoAdjust()">원가 조정</button>');
  }
}
var showBudgetSummaryGridBeforeBsvs = (typeof showBudgetSummaryGrid === 'function') ? showBudgetSummaryGrid : null;
if (showBudgetSummaryGridBeforeBsvs) {
  showBudgetSummaryGrid = function () {               // crud R — 전체 현황(머리만 손봄)
    const r = showBudgetSummaryGridBeforeBsvs.apply(this, arguments);
    try { bsvsHead(); } catch (e) { /* 머리가 없으면 그대로 */ }
    return r;
  };
}

/* ── [2026.12.15] 원가현황 > 예산 확정 — 화면 다시 그리기 · 버튼 이름 정리 ───────────────────────────
   사용자 지적(12/15): ① 버튼 이름에 '화면'이 들어가 어색함 ② 예산 확정에서 왼쪽 위 버튼이 '전체 계획 요약'이라 전체 현황으로 돌아갈 수 없음
   ③ 보기 불편하고 눈이 편하지 않음. /ui-ux-pro-max 점검 기준(업무용 화면 — 흰 바탕 · 옅은 1px 선 · 색은 상태에만,
   뒤로가기는 들어온 곳으로)으로 다시 그립니다. 글자(제목 · 단계 · 칸 이름 · 버튼 이름)는 예전 그대로 둡니다(사용자 지시).
   · [예산 확정 화면 →] → [예산 확정 →] (모든 화면의 같은 버튼 글자만 바꿈 — 공유 코드는 안 고침)
   · 왼쪽 위 = 원가현황에서 들어오면 [← 전체 현황](showBudgetSummaryGrid), 원가조정에서 들어오면 [← 상세 예산 수립]
   · 머리: 제목 왼쪽 정렬 + 버전 · 상태 · ERP 상태를 작은 꼬리표로(주황 큰 상자 없앰)
   · 진행 단계: 큰 상자 3개 → 한 줄 단계(완료 ✓ · 지금 · 남음)
   · 메일 수신 · 메일 상태 · 확정 일시 · ERP 전송 일시: 큰 카드 4개 → 회색 띠 한 줄
   · 변동 표: 가로 스크롤 없이 한 화면, 0원은 0으로(0원과 '–'는 다름 — 사용자 지시), 맨 위 합계 줄, 계정 줄 옅은 바탕
   · 아래 버튼: 왼쪽 [계획 다시 보기](상세 예산 수립) · [실투입 생성](budget-os-po.js), 오른쪽 [예산 확정] · [ERP 전송 및 팀장 메일]
     — ERP 전송은 확정 전에도 보이되 비활성 + 옆에 '예산 확정 후 보낼 수 있습니다' 글자
   공유 렌더러 renderBudgetConfirmScreen(budget-status-3.js)은 고치지 않고 이 파일에서 다시 정의합니다(뒤에 로드되므로 이김). */
function bsvcBack() {                                   // crud N — 들어온 곳으로 돌아가기
  if (typeof costMode !== 'undefined' && costMode === 'status' && typeof showBudgetSummaryGrid === 'function') { showBudgetSummaryGrid(); return; }
  budgetDetailStep = 'setup'; budgetSetupEditAccount = null; renderBudgetPage();
}
function bsvcNum(n, sign) {
  if (!n) return '0';
  const s = (typeof fmt === 'function' ? fmt(Math.abs(n)) : String(Math.abs(n)));
  if (!sign) return (n < 0 ? '−' : '') + s;
  return `<span class="${n > 0 ? 'up' : 'down'}">${n > 0 ? '+' : '−'}${s}</span>`;
}
renderBudgetConfirmScreen = function (data, actual, quasi) {
  const st = getBudgetConfirm();
  const rows = getConfirmCompareRows(data, actual, quasi);
  const fromStatus = typeof costMode !== 'undefined' && costMode === 'status';
  const confirmed = st.status === '확정완료' || st.erpStatus === '전송완료', sent = st.erpStatus === '전송완료';
  const step = sent ? 3 : confirmed ? 2 : 1;
  const tops = rows.filter(r => !r.level);
  const tot = k => tops.reduce((t, r) => t + (r[k] || 0), 0);
  const line = (r, cls) => `<tr class="${cls}">
      <td class="nm">${r.level ? '<i class="bsvc-indent"></i>' : ''}${escHtml(r.name)}</td>
      <td class="num">${bsvcNum(r.before)}</td><td class="num">${bsvcNum(r.after)}</td><td class="num dif">${bsvcNum(r.diff, true)}</td>
      <td class="num erp">${bsvcNum(r.erp)}</td>
      <td class="num">${bsvcNum(r.remainBefore)}</td><td class="num">${bsvcNum(r.remainAfter)}</td><td class="num dif">${bsvcNum(r.remainDiff, true)}</td>
    </tr>`;
  const total = { name: '합계', before: tot('before'), after: tot('after'), diff: tot('diff'), erp: tot('erp'),
    remainBefore: tot('remainBefore'), remainAfter: tot('remainAfter'), remainDiff: tot('remainDiff') };
  const stepHtml = ['계획 요약 확인', '예산 확정', 'ERP 전송/팀장 메일'].map((t, i) => {
    const n = i + 1, cls = n < step || (n === 3 && sent) ? 'done' : n === step ? 'now' : '';
    return `<li class="${cls}"><b>${cls === 'done' ? '✓' : n}</b><span>${t}</span></li>`;
  }).join('<li class="bar" aria-hidden="true"></li>');
  // [ERP 전송]은 늘 보이되 확정 전엔 비활성 + 이유를 글자로(툴팁 아님)
  const erpBtn = confirmed
    ? '<button type="button" class="bsvc-btn bsvc-main" onclick="sendBudgetToErp()">ERP 전송 및 팀장 메일</button>'
    : '<span class="bsvc-why">예산 확정 후 보낼 수 있습니다</span><button type="button" class="bsvc-btn bsvc-main" disabled>ERP 전송 및 팀장 메일</button>';
  const confirmBtn = `<button type="button" class="bsvc-btn ${confirmed ? 'bsvc-sub' : 'bsvc-main'}" onclick="confirmBudgetVersion()">예산 확정</button>`;
  return `
    <div class="bsvc">
      <div class="bsvc-top">
        <button type="button" class="bsvc-back" onclick="bsvcBack()">← ${fromStatus ? '전체 현황' : '상세 예산 수립'}</button>
      </div>
      <div class="bsvc-head">
        <div>
          <div class="bsvc-eyebrow">실행예산 확정</div>
          <h2>이전 버전 대비 변동 내역 확인</h2>
          <p>확정 전 변경전/변경후/증감과 ERP 실적, 잔여예산 변동을 확인합니다.</p>
        </div>
        <div class="bsvc-tags">
          <span class="tag">v${st.version}</span>
          <span class="tag ${confirmed ? 'ok' : 'wait'}">${escHtml(st.status)}</span>
          <span class="tag ${sent ? 'ok' : 'wait'}">ERP ${escHtml(st.erpStatus)}</span>
        </div>
      </div>
      <ol class="bsvc-steps" aria-label="진행 단계">${stepHtml}</ol>
      <dl class="bsvc-info">
        <div><dt>메일 수신</dt><dd>${escHtml(st.mailTo)}</dd></div>
        <div><dt>메일 상태</dt><dd>${escHtml(st.mailStatus)}</dd></div>
        <div><dt>확정일시</dt><dd>${escHtml(st.confirmedAt || '-')}</dd></div>
        <div><dt>ERP 전송일시</dt><dd>${escHtml(st.sentAt || '-')}</dd></div>
      </dl>
      <div class="bsvc-tbwrap">
        <table class="bsvc-tb">
          <colgroup><col class="c-nm"><col span="7"></colgroup>
          <thead>
            <tr><th rowspan="2" class="nm">구분</th><th colspan="3" class="grp">실행예산</th><th rowspan="2" class="num erp">ERP 실적<br>(누계)</th><th colspan="3" class="grp">잔여예산</th></tr>
            <tr><th class="num">변경전(A)</th><th class="num">변경후(B)</th><th class="num">증감(B-A)</th><th class="num">변경전(A)</th><th class="num">변경후(B)</th><th class="num">증감(B-A)</th></tr>
          </thead>
          <tbody>${line(total, 'total')}${rows.map(r => line(r, r.level ? 'child' : 'parent')).join('')}</tbody>
        </table>
      </div>
      <p class="bsvc-note">단위 원 · 증감 <span class="up">+ 빨강</span> = 늘어남, <span class="down">− 파랑</span> = 줄어듦.</p>
      <div class="bsvc-foot">
        ${fromStatus ? '' : `<button type="button" class="bsvc-btn bsvc-sub" onclick="budgetDetailStep='setup';renderBudgetPage()">계획 다시 보기</button>`}
        ${typeof bopRiOpen === 'function' ? '<button type="button" class="bsvc-btn bsvc-sub" onclick="bopRiOpen()">실투입 생성</button>' : ''}
        <span class="bsvc-sp"></span>
        ${confirmBtn}
        ${erpBtn}
      </div>
    </div>`;
};
// 모든 화면의 [예산 확정 화면 →] 글자를 [예산 확정 →]로 (공유 코드는 그대로, 그려진 뒤 글자만)
(function () {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  let q = false;
  const fix = () => {
    document.querySelectorAll('#budget-body button[onclick*="budgetDetailStep=\'confirm\'"]').forEach(b => {
      if (/예산 확정 화면/.test(b.textContent)) b.textContent = '예산 확정 →';
    });
  };
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fix(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
(function bsvcStyle() {
  if (typeof document === 'undefined' || document.getElementById('bsvc-style')) return;
  const st = document.createElement('style');
  st.id = 'bsvc-style';
  st.textContent = `
  .bsvc { max-width:1180px; margin:0 auto; padding:22px 28px 24px; background:#fff; border:1px solid #e2e8f0; border-radius:12px; color:#0f172a; }
  .bsvc-top { margin:0 0 14px; }
  .bsvc-back { height:36px; padding:0 14px; border:1px solid #cbd5e1; border-radius:8px; background:#fff; color:#334155; font-size:14px; font-weight:600; cursor:pointer; }
  .bsvc-back:hover { background:#f8fafc; border-color:#94a3b8; }
  .bsvc-head { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; padding:0 0 16px; border-bottom:1px solid #e2e8f0; }
  .bsvc-head h2 { margin:0; font-size:22px; font-weight:800; letter-spacing:-.01em; }
  .bsvc-head p { margin:6px 0 0; font-size:15px; color:#475569; }
  .bsvc-tags { display:flex; gap:6px; flex-shrink:0; }
  .bsvc-tags .tag { display:inline-flex; align-items:center; height:28px; padding:0 10px; border-radius:6px; font-size:13.5px; font-weight:700; background:#f1f5f9; color:#334155; }
  .bsvc-tags .tag.wait { background:#fff7ed; color:#9a3412; }
  .bsvc-tags .tag.ok { background:#ecfdf5; color:#047857; }
  .bsvc-steps { display:flex; align-items:center; gap:0; margin:18px 0 16px; padding:0; list-style:none; }
  .bsvc-steps li:not(.bar) { display:flex; align-items:center; gap:8px; font-size:15px; color:#64748b; font-weight:600; white-space:nowrap; }
  .bsvc-steps li b { display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; border-radius:50%; border:1.5px solid #cbd5e1; font-size:13.5px; color:#64748b; background:#fff; }
  .bsvc-steps li.now { color:#0f172a; font-weight:800; }
  .bsvc-steps li.now b { border-color:#1e3a8a; background:#1e3a8a; color:#fff; }
  .bsvc-steps li.done { color:#334155; }
  .bsvc-steps li.done b { border-color:#047857; background:#ecfdf5; color:#047857; }
  .bsvc-steps li.bar { flex:1; height:1.5px; margin:0 14px; background:#e2e8f0; min-width:24px; }
  .bsvc-info { display:flex; margin:0 0 16px; padding:12px 0; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; }
  .bsvc-info div { flex:1; padding:0 18px; border-left:1px solid #e2e8f0; }
  .bsvc-info div:first-child { border-left:0; }
  .bsvc-info dt { font-size:13px; color:#64748b; }
  .bsvc-info dd { margin:3px 0 0; font-size:15px; font-weight:700; color:#0f172a; }
  .bsvc-tbwrap { border:1px solid #e2e8f0; border-radius:8px; overflow:hidden; }
  .bsvc-tb { width:100%; border-collapse:collapse; table-layout:fixed; font-variant-numeric:tabular-nums; }
  .bsvc-tb col.c-nm { width:200px; }
  .bsvc-tb th { padding:9px 12px; font-size:13.5px; font-weight:700; color:#475569; background:#f8fafc; border-bottom:1px solid #e2e8f0; text-align:left; }
  .bsvc-tb th.grp { text-align:center; border-bottom:1px solid #e2e8f0; border-left:1px solid #e2e8f0; }
  .bsvc-tb thead tr:first-child th.erp, .bsvc-tb thead tr:first-child th.grp:last-child { border-left:1px solid #e2e8f0; }
  .bsvc-tb thead tr:nth-child(2) th:nth-child(1), .bsvc-tb thead tr:nth-child(2) th:nth-child(4) { border-left:1px solid #e2e8f0; }
  .bsvc-tb th.num, .bsvc-tb td.num { text-align:right; }
  #s-budget .bsvc-tb tbody td, .bsvc-tb tbody td { padding:9px 12px; font-size:14.5px; line-height:1.4; border-top:0; border-bottom:1px solid #eef2f6 !important; color:#1e293b; font-weight:400; }
  .bsvc-tb td { border-left:0 !important; border-right:0 !important; }
  .bsvc-tb td.erp, .bsvc-tb td:nth-child(6) { border-left:1px solid #e2e8f0 !important; }
  .bsvc-tb td.erp { background:#fbfcfe; }
  .bsvc-tb tr.total td { font-weight:800 !important; background:#f1f5f9; border-bottom:1px solid #e2e8f0; }
  .bsvc-tb tr.parent td { font-weight:700 !important; background:#fafbfc; box-shadow:inset 0 1px 0 #e2e8f0; }
  .bsvc-tb tr.child td.nm { color:#334155; }
  .bsvc-indent { display:inline-block; width:16px; }
  .bsvc-tb .up, .bsvc-note .up { color:#d1242f; font-weight:700; }
  .bsvc-tb .down, .bsvc-note .down { color:#1d5bd8; font-weight:700; }
  .bsvc-eyebrow { font-size:13.5px; font-weight:700; color:#1e3a8a; margin:0 0 4px; }
  .bsvc-why { font-size:14px; color:#475569; }
  .bsvc-foot .bsvc-btn.bsvc-main:disabled { background:#e2e8f0 !important; border-color:#e2e8f0 !important; color:#64748b !important; cursor:not-allowed; }
  .bsvc-note { margin:8px 2px 0; font-size:13px; color:#64748b; }
  .bsvc-foot { display:flex; align-items:center; gap:10px; margin-top:18px; padding-top:16px; border-top:1px solid #e2e8f0; }
  .bsvc-foot .bsvc-sp { flex:1 1 auto; }
  .bsvc-foot .bsvc-btn { flex:0 0 auto !important; width:auto !important; height:42px; padding:0 20px; border-radius:8px; font-size:15px; font-weight:700; cursor:pointer; }
  .bsvc-foot .bsvc-btn.bsvc-main { border:1px solid #1e3a8a !important; background:#1e3a8a !important; color:#fff !important; }
  .bsvc-foot .bsvc-btn.bsvc-main:hover { background:#172e6e !important; }
  .bsvc-foot .bsvc-btn.bsvc-sub { border:1px solid #cbd5e1 !important; background:#fff !important; color:#1e3a8a !important; }
  .bsvc-foot .bsvc-btn.bsvc-sub:hover { background:#f8fafc !important; border-color:#94a3b8 !important; }
  .bsvc-btn:focus-visible, .bsvc-back:focus-visible { outline:2px solid #3b82f6; outline-offset:2px; }
`;
  document.head.appendChild(st);
})();

/* ── [2026.12.17] 원가현황 > [버전 · 결재 이력] — 보기 전용 팝업 ───────────────────────────
   상세 예산 수립 3단계(①이력 · ②계정별 작성 · ③결재)를 없애면서, ①이력과 ③결재를 한 표로 합친 것.
   · 바깥 줄 = 버전(상태 · 날짜 · 총액 · 이전 버전 대비 · 결재 요약), 누르면 펼쳐서
     작성중 버전 → 그 버전에 담긴 기안(D001 …)별 결재 상태 / 지난 버전 → 결재 기록 + 변경 내역
   · 원가현황에서는 보기만 한다. 상신 · 상신 취소 · 승인은 원가조정(직책자는 업무함)에서.
   · 데이터: AGENT_VERSIONS_FINAL(budget-agent-console.js, 목업용 프로젝트) — 없으면 getExecBudgetVersionSnapshotsFinal.
     작성중 버전의 기안은 agentDraftsFinal('submitted' | 'confirmed' | 'returned'). */
var bvhOpenKeys = null;   // 펼친 버전 key 목록

function bvhGoAdjust(verKey) {                             // crud N — 원가조정으로 이동(그 버전을 고른 채로)
  bvhClose();
  if (typeof openCostAdjust !== 'function') return;
  openCostAdjust(typeof currentBudgetProj !== 'undefined' ? currentBudgetProj : 'budgetMock');
  if (verKey && typeof selectedExecBudgetVersionFinal !== 'undefined') {
    selectedExecBudgetVersionFinal = verKey;
    if (typeof renderBudgetPage === 'function') renderBudgetPage();
  }
}
// [2026.12.17] 원가조정에서 [반영]만 해 두고 아직 기안으로 올리지 않은 조정안 수(원가조정 [기안 올리기 N건]과 같은 수)
function bvhUnsentN() {
  try { return (typeof bffSelN === 'function') ? bffSelN() : 0; } catch (e) { return 0; }
}
// 원가조정으로 가서 기안 올리기까지 바로 엶 — 상신은 원가조정 한 곳(CP총액 검사 · 결재선 지정 그대로)
function bvhGoDraft() {                                      // crud N — 원가조정으로 이동 + 기안 올리기 열기
  bvhGoAdjust('');
  if (typeof agentSimDraftFinal === 'function') setTimeout(function () { agentSimDraftFinal(); }, 0);
}
function bvhUnsentHtml() {
  const n = bvhUnsentN();
  if (!n) return '';
  return `<div class="bvh-unsent"><span>기안 안 올린 반영 <b>${n}건</b> — 원가 조정에서 [반영]해 두었지만 아직 상신하지 않았습니다.</span>
    <button type="button" class="bvh-btn sm pri" onclick="event.stopPropagation();bvhGoDraft()">원가 조정에서 기안 올리기</button></div>`;
}
function bvhSum(b) { return Object.keys(b || {}).reduce((t, k) => t + (Number(b[k]) || 0), 0); }
function bvhWon(n) { return (typeof fmt === 'function' ? fmt(Math.abs(n || 0)) : String(Math.abs(n || 0))); }
function bvhDiff(n) {
  if (!n) return '<span class="bvh-zero">0</span>';
  return `<span class="${n > 0 ? 'bvh-up' : 'bvh-down'}">${n > 0 ? '+' : '−'}${bvhWon(n)}</span>`;
}
function bvhMd(s) { return s ? String(s).slice(5) : ''; }        // 2026-07-28 16:40 → 07-28 16:40

function bvhVersions() {
  const pj = typeof currentBudgetProj !== 'undefined' ? currentBudgetProj : '';
  const ag = (typeof AGENT_VERSIONS_FINAL !== 'undefined' && AGENT_VERSIONS_FINAL[pj]) || null;
  if (ag) return ag;
  if (typeof getExecBudgetVersionSnapshotsFinal === 'function' && typeof BUDGET_SOURCE !== 'undefined' && BUDGET_SOURCE[pj]) {
    try { return getExecBudgetVersionSnapshotsFinal(BUDGET_SOURCE[pj]).map(v => Object.assign({}, v, { approvals: [], changes: [] })); } catch (e) {}
  }
  return [];
}
// 작성중 버전의 기안 — 원가조정에서 만든 기안 묶음
function bvhLiveDrafts() {
  if (typeof agentDraftsFinal !== 'function') return [];
  const ST = { submitted: ['결재 대기', 'wait'], confirmed: ['승인', 'ok'], returned: ['반려', 'bad'] };
  const out = [];
  Object.keys(ST).forEach(s => {
    agentDraftsFinal(s).forEach(d => {
      const legs = (typeof agentAggregateLegsFinal === 'function') ? agentAggregateLegsFinal(d.items) : [];
      out.push({
        no: d.no || '', st: ST[s], at: d.at || '',
        approver: d.approver && typeof d.approver === 'object' ? (d.approver.name + (d.approver.title ? ' ' + d.approver.title : '')) : (d.approver || ''),
        accts: legs.map(l => l.acct).join(' · ') || d.items.map(p => p.acct).filter(Boolean).join(' · '),
        delta: legs.reduce((t, l) => t + (l.delta || 0), 0),
        note: s === 'returned' ? (d.returnReason || '') : (d.note || ''),
        decidedAt: s === 'returned' ? (d.returnedAt || '') : (d.decidedAt || ''),
      });
    });
  });
  return out.sort((a, b) => String(b.no).localeCompare(String(a.no)));
}
function bvhApprovalSummary(v, drafts) {
  if (v.status === '작성중') {
    const un = bvhUnsentN() ? ` <span class="bvh-tag un">기안 안 올림 ${bvhUnsentN()}</span>` : '';
    if (!drafts.length) return (un ? '' : '<span class="bvh-mute">상신한 기안 없음</span>') + un;
    const c = k => drafts.filter(d => d.st[1] === k).length;
    return [['wait', '결재 대기'], ['ok', '승인'], ['bad', '반려']]
      .filter(([k]) => c(k)).map(([k, t]) => `<span class="bvh-tag ${k}">${t} ${c(k)}</span>`).join(' ') + un;
  }
  const ap = v.approvals || [];
  if (!ap.length) return '<span class="bvh-mute">결재 기록 없음</span>';
  const sub = ap.slice().reverse().find(a => a.act === 'submitted');
  const ok = ap.find(a => a.act === 'confirmed');
  const back = ap.filter(a => a.act === 'returned').length;
  return `${escHtml((sub && sub.by) || v.owner || '')} 상신 → ${escHtml((ok && ok.by) || v.approver || '')} 승인`
    + (ok ? ` <span class="bvh-mute">${escHtml(bvhMd(ok.at))}</span>` : '')
    + (back ? ` <span class="bvh-tag bad">반려 ${back}회</span>` : '');
}
function bvhDetailHtml(v, drafts) {
  if (v.status === '작성중') {
    const rows = drafts.length ? drafts.map(d => `
      <tr>
        <td class="c">${escHtml(d.no)}</td>
        <td>${escHtml(d.accts)}</td>
        <td class="num">${bvhDiff(d.delta)}</td>
        <td>${escHtml(bvhMd(d.at))}</td>
        <td>${escHtml(d.approver)}</td>
        <td class="c"><span class="bvh-tag ${d.st[1]}">${d.st[0]}</span></td>
        <td>${escHtml(d.note)}</td>
      </tr>`).join('')
      : '<tr><td colspan="7" class="bvh-empty">아직 상신한 기안이 없습니다. 원가 조정에서 예산 조정안을 기안으로 묶어 상신합니다.</td></tr>';
    return `
      <div class="bvh-sub-t">이 버전에 담긴 기안</div>
      <table class="bvh-in">
        <thead><tr><th class="c">기안번호</th><th>계정</th><th class="num">증감</th><th>상신 일시</th><th>결재자</th><th class="c">결재 상태</th><th>의견 · 반려 사유</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="bvh-hint">기안이 모두 승인되면 이 버전이 확정됩니다. 상신 · 상신 취소는 원가 조정에서 합니다.</p>`;
  }
  const ACT = { submitted: ['상신', 'wait'], confirmed: ['승인', 'ok'], returned: ['반려', 'bad'] };
  const ap = (v.approvals || []).slice().reverse();
  const ch = v.changes || [];
  return `
    <div class="bvh-sub-t">결재 기록</div>
    <table class="bvh-in">
      <thead><tr><th>일시</th><th class="c">처리</th><th>처리자</th><th>의견</th></tr></thead>
      <tbody>${ap.length ? ap.map(a => {
        const t = ACT[a.act] || ['처리', ''];
        return `<tr><td>${escHtml(a.at)}</td><td class="c"><span class="bvh-tag ${t[1]}">${t[0]}</span></td><td>${escHtml(a.by)}</td><td>${escHtml(a.memo || '')}</td></tr>`;
      }).join('') : '<tr><td colspan="4" class="bvh-empty">결재 기록이 없습니다.</td></tr>'}</tbody>
    </table>
    <div class="bvh-sub-t">변경 내역</div>
    <table class="bvh-in">
      <thead><tr><th>일시</th><th>계정</th><th class="num">변경 전</th><th class="num">변경 후</th><th class="num">증감</th><th>사유</th></tr></thead>
      <tbody>${ch.length ? ch.map(c => `<tr><td>${escHtml(c.at)}</td><td>${escHtml(c.acct)}</td><td class="num">${bvhWon(c.from)}</td><td class="num">${bvhWon(c.to)}</td><td class="num">${bvhDiff((c.to || 0) - (c.from || 0))}</td><td>${escHtml(c.reason || '')}</td></tr>`).join('')
        : '<tr><td colspan="6" class="bvh-empty">변경 내역이 없습니다.</td></tr>'}</tbody>
    </table>`;
}
function bvhTableHtml() {
  const vs = bvhVersions();
  const drafts = bvhLiveDrafts();
  if (!bvhOpenKeys) bvhOpenKeys = vs.filter(v => v.status === '작성중').map(v => v.key);
  const src = (typeof BUDGET_SOURCE !== 'undefined' && BUDGET_SOURCE[currentBudgetProj]) || {};
  const rows = vs.map((v, i) => {
    const prev = vs[i + 1];
    const live = v.status === '작성중';
    const tot = bvhSum(v.budgets) + (live ? drafts.filter(d => d.st[1] !== 'bad').reduce((t, d) => t + d.delta, 0) : 0);
    const prevTot = prev ? bvhSum(prev.budgets) : 0;
    const open = bvhOpenKeys.indexOf(v.key) >= 0;
    const stCls = live ? 'live' : v.status === '확정' ? 'ok' : '';
    return `
      <tr class="bvh-v${open ? ' open' : ''}" onclick="bvhToggle('${escHtml(v.key)}')">
        <td class="c"><span class="bvh-car">${open ? '▾' : '▸'}</span></td>
        <td class="ver">${escHtml(v.label)}</td>
        <td class="c"><span class="bvh-st ${stCls}">${escHtml(v.status)}</span></td>
        <td>${escHtml(v.date || '')}</td>
        <td class="num">${bvhWon(tot)}</td>
        <td class="num">${prev ? bvhDiff(tot - prevTot) : '<span class="bvh-mute">최초 편성</span>'}</td>
        <td>${bvhApprovalSummary(v, drafts)}</td>
      </tr>
      <tr class="bvh-memo${open ? '' : ' hide'}"><td></td><td colspan="6"><div class="bvh-memo-in"><span>${escHtml(v.memo || '')}</span>
        <button type="button" class="bvh-btn sm" onclick="event.stopPropagation();bvhGoAdjust('${escHtml(v.key)}')">${live ? `${escHtml(v.label)} 원가 조정에서 고치기` : `${escHtml(v.label)} 원가 조정에서 보기`}</button></div></td></tr>
      ${open ? `<tr class="bvh-d"><td></td><td colspan="6">${live ? bvhUnsentHtml() : ''}${bvhDetailHtml(v, drafts)}</td></tr>` : ''}`;
  }).join('');
  return `
          <table class="bvh-tb">
            <colgroup><col style="width:36px"><col style="width:80px"><col style="width:90px"><col style="width:120px"><col style="width:160px"><col style="width:150px"><col></colgroup>
            <thead><tr><th></th><th>버전</th><th class="c">상태</th><th>날짜</th><th class="num">실행예산 총액</th><th class="num">이전 버전 대비</th><th>결재</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="7" class="bvh-empty">버전이 없습니다.</td></tr>'}</tbody>
          </table>
          <p class="bvh-note">단위 원 · 증감 <span class="bvh-up">+ 빨강</span> = 늘어남, <span class="bvh-down">− 파랑</span> = 줄어듦 · 작성중 버전의 총액은 확정 버전에 상신 · 승인된 기안(반려 제외)을 더한 금액입니다.</p>`;
}
function bvhHtml() {
  const src = (typeof BUDGET_SOURCE !== 'undefined' && BUDGET_SOURCE[currentBudgetProj]) || {};
  return `
    <div class="bvh-ov" role="dialog" aria-modal="true" aria-label="버전 · 결재 이력">
      <div class="bvh-pop">
        <div class="bvh-h">
          <div>
            <strong>버전 · 결재 이력</strong>
            <span class="bvh-pj">${escHtml(src.projName || '')}</span>
            <span class="bvh-ro">보기 전용</span>
          </div>
          <button type="button" class="bvh-x" onclick="bvhClose()" aria-label="닫기">✕</button>
        </div>
        <div class="bvh-b">
          <p class="bvh-lead">버전 줄을 누르면 그 버전의 기안 · 결재 기록 · 변경 내역이 펼쳐집니다. 결재 상신은 원가 조정에서 합니다.</p>
          ${bvhTableHtml()}
        </div>
      </div>
    </div>`;
}
function bvhRender() {
  const page = document.getElementById('bvh-page');
  if (page && !document.querySelector('#bvh-host .bvh-ov')) { page.innerHTML = bvhTableHtml(); return; }
  let host = document.getElementById('bvh-host');
  if (!host) { host = document.createElement('div'); host.id = 'bvh-host'; document.body.appendChild(host); }
  host.innerHTML = bvhHtml();
}
function bvhOpen() { bvhInjectStyle(); bvhOpenKeys = null; bvhRender(); }     // crud R — 버전 · 결재 이력 열기
function bvhClose() { const h = document.getElementById('bvh-host'); if (h) h.innerHTML = ''; }   // crud N — 닫기
function bvhToggle(key) {                                                     // crud N — 버전 줄 펼치기/접기
  const i = bvhOpenKeys.indexOf(key);
  if (i >= 0) bvhOpenKeys.splice(i, 1); else bvhOpenKeys.push(key);
  bvhRender();
}
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && document.querySelector('#bvh-host .bvh-ov')) bvhClose();
});
function bvhInjectStyle() {
  if (document.getElementById('bvh-style')) return;
  const st = document.createElement('style'); st.id = 'bvh-style';
  st.textContent = `
  .bvh-ov{position:fixed;inset:0;z-index:1500;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:24px}
  .bvh-pop{background:#fff;border-radius:10px;width:1120px;max-width:100%;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 60px -20px rgba(15,23,42,.5);color:#0f172a;font-family:'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif}
  .bvh-h{display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid #e2e8f0}
  .bvh-h strong{font-size:18px;font-weight:800;margin-right:10px}
  .bvh-pj{font-size:14px;color:#475569;margin-right:8px}
  .bvh-ro{font-size:12px;font-weight:700;color:#475569;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:4px;padding:2px 7px}
  .bvh-x{border:0;background:none;font-size:18px;color:#475569;cursor:pointer;width:34px;height:34px;border-radius:6px}
  .bvh-x:hover{background:#f1f5f9}
  .bvh-b{padding:14px 22px 6px;overflow:auto}
  .bvh-lead{margin:0 0 10px;font-size:14px;color:#334155}
  .bvh-tb,.bvh-in{width:100%;border-collapse:collapse;font-size:14px}
  .bvh-tb th{background:#f8fafc;color:#334155;font-size:13px;font-weight:700;text-align:left;padding:9px 10px;border-top:1px solid #cbd5e1;border-bottom:1px solid #e2e8f0}
  .bvh-tb td{padding:11px 10px;border-bottom:1px solid #eef2f6;vertical-align:middle;font-size:14px !important;font-weight:400;white-space:nowrap}
  .bvh-tb td:last-child{white-space:normal}
  .bvh-tb .bvh-d td,.bvh-tb .bvh-memo td{white-space:normal}
  .bvh-tb .num,.bvh-in .num{text-align:right;font-variant-numeric:tabular-nums}
  .bvh-tb .c,.bvh-in .c{text-align:center}
  .bvh-v{cursor:pointer}
  .bvh-v:hover td{background:#f8fafc}
  .bvh-v.open td{background:#f1f5f9;border-bottom-color:transparent}
  .bvh-v .ver{font-weight:800}
  .bvh-car{color:#475569;font-size:14px}
  .bvh-memo td{padding:0 10px 10px;background:#f1f5f9;color:#475569;font-size:13px;border-bottom:0}
  .bvh-memo.hide{display:none}
  .bvh-memo-in{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .bvh-btn.sm{height:32px;padding:0 12px;font-size:13px}
  .bvh-pg-head{display:flex;align-items:flex-end;justify-content:space-between;margin:20px 0 14px}
  .bvh-pg-head h2{margin:0;font-size:22px;font-weight:800;color:#0f172a}
  .bvh-pg-head p{margin:4px 0 0;font-size:14px;color:#475569}
  #bvh-page{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px 18px 6px}
  .bvh-d > td{background:#f1f5f9;padding:2px 10px 16px}
  .bvh-st{display:inline-block;min-width:52px;font-size:13px;font-weight:700;padding:2px 8px;border-radius:4px;border:1px solid #cbd5e1;color:#334155;background:#fff}
  .bvh-st.live{border-color:#1e3a8a;color:#1e3a8a}
  .bvh-st.ok{border-color:#15803d;color:#15803d}
  .bvh-tag{display:inline-block;font-size:12.5px;font-weight:700;padding:1px 7px;border-radius:4px;background:#f1f5f9;color:#334155}
  .bvh-tag.wait{background:#eff6ff;color:#1e3a8a}
  .bvh-tag.ok{background:#f0fdf4;color:#15803d}
  .bvh-tag.bad{background:#fef2f2;color:#b91c1c}
  .bvh-up{color:#d1242f;font-weight:700}
  .bvh-down{color:#1d5bd8;font-weight:700}
  .bvh-zero,.bvh-mute{color:#64748b}
  .bvh-sub-t{font-size:13px;font-weight:800;color:#334155;margin:12px 0 6px}
  .bvh-in{background:#fff;border:1px solid #e2e8f0}
  .bvh-in th{font-size:12.5px;font-weight:700;color:#475569;text-align:left;padding:7px 9px;background:#fff;border-bottom:1px solid #e2e8f0}
  .bvh-in td{font-size:13.5px !important;padding:8px 9px;border-bottom:1px solid #f1f5f9;white-space:normal}
  .bvh-empty{text-align:center;color:#64748b;padding:16px !important}
  .bvh-hint{margin:8px 0 0;font-size:13px;color:#475569}
  .bvh-note{margin:10px 0 8px;font-size:13px;color:#64748b}
  .bvh-f{display:flex;justify-content:flex-end;gap:8px;padding:12px 22px;border-top:1px solid #e2e8f0}
  .bvh-btn{height:38px;padding:0 16px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#1e3a8a;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
  .bvh-btn:hover{background:#f8fafc;border-color:#94a3b8}
  .bvh-btn:focus-visible,.bvh-x:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}
  `;
  document.head.appendChild(st);
}

/* ── [2026.12.17] 수행원가 > 변경 이력 화면 = 버전 · 결재 이력 표 ───────────────────────────
   변경 이력 메뉴는 남김(사용자 결정 — 필요할 수 있음). 프로젝트를 고르면 예전엔 상세 예산 수립 ①이력 단계(버전 칩 · 단계 표시)가
   열렸는데, 원가현황 팝업과 같은 표를 화면에 펼쳐 보임. 공유 renderBudgetPage 는 고치지 않고 그린 뒤 머리 · 본문만 바꿈. */
function bvhHistoryPage() {
  if (typeof costMode === 'undefined' || costMode !== 'history') return;
  if (typeof budgetScreenView !== 'undefined' && budgetScreenView !== 'detail') return;
  if (typeof budgetDetailStep !== 'undefined' && budgetDetailStep !== 'setup') return;
  const ov = document.querySelector('#budget-body .setup-overview');
  if (!ov || ov.querySelector('#bvh-page')) return;
  bvhInjectStyle();
  // 프로젝트 정보 줄만 남기고 ①이력 · ②계정별 작성 · ③결재 단계 표시 · 버전 칩 · 버전 상세 · [신규 버전 생성]은 걷어 냄
  [...ov.children].forEach(c => { if (!c.classList.contains('budget-proj-info')) c.remove(); });
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="bvh-pg-head">
      <div>
        <h2>변경 이력</h2>
        <p>버전마다 결재 기록과 변경 내역을 봅니다. 버전 줄을 누르면 펼쳐집니다. 결재 상신은 원가 조정에서 합니다.</p>
      </div>
    </div>
    <div id="bvh-page"></div>`;
  ov.append(...wrap.childNodes);
  bvhOpenKeys = null;
  document.getElementById('bvh-page').innerHTML = bvhTableHtml();
}
if (typeof renderBudgetPage === 'function') {
  var renderBudgetPageBeforeBvh = renderBudgetPage;
  renderBudgetPage = function () {                       // crud R — 변경 이력 화면(그린 뒤 바꿈)
    const r = renderBudgetPageBeforeBvh.apply(this, arguments);
    try { bvhHistoryPage(); } catch (e) { /* 변경 이력이 아니면 그대로 */ }
    return r;
  };
}

/* ── [2026.12.17] 원가조정 [이력 조회]를 원가현황 [버전 · 결재 이력]과 맞춤 ─────────────────────
   1) 결재 이력 탭 — 작성중 버전이면 원가현황 표와 같은 '이 버전에 담긴 기안'(기안별 결재 대기 · 승인 · 반려)을 먼저 보여 줌.
      전에는 결재 처리 로그(AGENT_APPROVAL_LOG_FINAL)만 보여서, 원가현황엔 '결재 대기 2'인데 원가조정엔 '결재 이력 없음'으로 달랐음.
   2) 변경 이력의 증감 색 — 원가조정 다른 곳과 같게 증액 빨강 · 감액 파랑(전에는 증액도 파랑).
   원본: budget-agent-console.js renderAgentApprovalHistoryFinal(다른 담당 파일이라 여기서 덮어씀) */
(function () {
  const before = window.renderAgentApprovalHistoryFinal;
  if (typeof before !== 'function') return;
  window.renderAgentApprovalHistoryFinal = function () {
    const html = before.apply(this, arguments);
    const v = (typeof agentVerSelFinal === 'function') ? agentVerSelFinal() : null;
    if (v && !v.live) return html;                       // 지난 버전 팝업은 따로 그림(renderAgentVerHistPopFinal)
    const drafts = bvhLiveDrafts();
    if (!drafts.length) return html;
    bvhInjectStyle();
    const hasLog = typeof AGENT_APPROVAL_LOG_FINAL !== 'undefined' && AGENT_APPROVAL_LOG_FINAL.length;
    const body = bvhDetailHtml({ status: '작성중' }, drafts)
      .replace('상신 · 상신 취소는 원가 조정에서 합니다.', '새 기안은 위 [기안 올리기]로 상신합니다.');   // 여기가 원가조정이라
    return `<div class="bvh-embed">${body}</div>`
      + (hasLog ? `<div class="bvh-sub-t">결재 처리 기록</div>${html}` : '');
  };
})();
(function bvhUnsentStyle() {
  if (typeof document === 'undefined' || document.getElementById('bvh-un-style')) return;
  const st = document.createElement('style');
  st.id = 'bvh-un-style';
  st.textContent = `
  .bvh-unsent { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0 0 12px; padding:10px 14px;
    border:1px solid #f5d08a; border-radius:8px; background:#fff8e6; font-size:14px; color:#5b4206; }
  .bvh-unsent b { color:#9a5b00; }
  .bvh-btn.sm.pri { background:#2f5bea !important; border-color:#2f5bea !important; color:#fff !important; }
  .bvh-tag.un { background:#fff3d6; color:#9a5b00; }`;
  document.head.appendChild(st);
})();
(function bvhAdjStyle() {
  if (typeof document === 'undefined' || document.getElementById('bvh-adj-style')) return;
  const st = document.createElement('style');
  st.id = 'bvh-adj-style';
  st.textContent = `
  .agv-pop .agl-amt em.up { color:#d1242f !important; }
  .agv-pop .agl-amt em.down { color:#1d5bd8 !important; }
  .bvh-embed .bvh-sub-t:first-child { margin-top:0; }
  .bvh-embed .bvh-hint { margin-bottom:14px; }`;
  document.head.appendChild(st);
})();

/* ── [2026.12.17] 편성 전 프로젝트도 고른 메뉴 그대로 ───────────────────────────────────
   원가조정 원본(budget-agent-console.js openBudgetProjectScreen 데코레이터)이 편성 전 프로젝트(AGENT_PJT_CP_FINAL — 차세대 여신심사 등)를
   고르면 메뉴와 상관없이 costMode = 'adjust'로 바꿔 원가조정으로 보냈음 → 변경 이력 · 원가현황에서 눌러도 원가조정이 열림(사용자 지적).
   원가현황은 이미 '아직 편성 전입니다 · [원가 조정에서 편성 →]' 안내가 있어(shell-v2.js) 강제 이동이 필요 없음.
   → 원가조정 메뉴일 때만 그 처리를 타고, 원가현황 · 변경 이력은 고른 메뉴 그대로 엶(편성 전 데이터 준비 agentEnsureCreditFinal 은 그대로). */
(function () {
  if (typeof openBudgetProjectScreenBeforeAgentFinal !== 'function' || typeof window.openBudgetProjectScreen !== 'function') return;
  const viaAgent = window.openBudgetProjectScreen;
  const direct = openBudgetProjectScreenBeforeAgentFinal;
  window.openBudgetProjectScreen = function (projectKey) {
    const fresh = typeof AGENT_PJT_CP_FINAL !== 'undefined' && AGENT_PJT_CP_FINAL[projectKey];
    if (fresh && typeof costMode !== 'undefined' && costMode !== 'adjust') {
      if (typeof agentEnsureCreditFinal === 'function') agentEnsureCreditFinal();
      return direct.apply(this, arguments);
    }
    return viaAgent.apply(this, arguments);
  };
  try { openBudgetProjectScreen = window.openBudgetProjectScreen; } catch (e) {}
})();

// [2026.12.17] 수행원가를 다시 그릴 때마다 지금 탭의 메뉴 · 프로젝트 · 버전 값을 기억(app-tabs.js tabCaptureState)
//   — 탭을 오가도 각 탭이 자기 메뉴로 돌아오게(원가조정 탭을 보고 변경 이력 탭으로 와서 누르면 원가조정이 열리던 것)
(function () {
  if (typeof renderBudgetPage !== 'function') return;
  const before = renderBudgetPage;
  renderBudgetPage = function () {
    const r = before.apply(this, arguments);
    if (typeof window.tabCaptureState === 'function') { try { window.tabCaptureState(); } catch (e) {} }
    return r;
  };
})();
