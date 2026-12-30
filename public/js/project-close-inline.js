// ═══════════════════════════════════════════════════════════════════════════
//  프로젝트 > 수주형 프로젝트 상세 — [프로젝트 종료] 영역 (종료 페이지를 상세 안으로)   작성: 남주
// ───────────────────────────────────────────────────────────────────────────
// AI GUIDE: 따로 있던 '프로젝트 종료' 화면(project-close.js)을 프로젝트 상세 안의 한 영역으로 옮깁니다(2026.11.12, 담당자 없음 → 상세로 통합).
//   - 수주형 상세(siDetailHtml, backType '수주형') 맨 아래에 [프로젝트 종료] 영역을 넣고(2026.11.12 맨 위 → 맨 아래),
//     머리의 [종료 처리 →] 버튼은 뺍니다(종료는 끝에 한 번 하는 일 — 주요 버튼으로 맨 위에 둘 필요 없음).
//   - 영역 구성: 상태 · 종료 조건 체크(입금 제외) · 계약/프로젝트 종료일 · 산출물 · 자동종료 예외(등록된 경우) · 사후점검 결과보고서
//     버튼: [종료연기 (결재)] [종료 신청]  |  관리자 전용: [강제종료] [자동종료 예외 등록/해제]
//   - [2026.12.23] 종료연기는 결재로 — 요청 팝업 → 결재 대기 줄 → 결재자 승인 · 반려(맨 아래 '종료연기 결재' 묶음, AS-IS PostClosingCheck.vue)
//   - 결정 사항(2026.11.12): 입금 여부 표시 안 함 · 임시종료일/자동종료 예정일 표기 안 함 ·
//     강제종료 / 자동종료 예외 등록은 관리자에게만 보임(목업은 PCI_IS_ADMIN=true 로 '관리자 전용' 표시와 함께 보여 줌)
//   - 미확정: 종료 조건은 4개 정도로 줄 예정(어느 4개인지 확인 필요) · 사후점검 결과보고서 칸은 없어질 수 있음
//   - 동작(종료연기 · 예외 · 종료 신청 · 강제종료 팝업)은 project-close.js 의 pc* 함수를 그대로 쓰고,
//     끝난 뒤 다시 그리기(renderProjectClose)만 상세로 돌립니다. 공유 파일은 고치지 않습니다.
//   - 메뉴 · 프로세스 지도 · AI 길안내의 '프로젝트 종료'(showProjectClose)는 수주형 프로젝트 목록으로 보냅니다.
// ═══════════════════════════════════════════════════════════════════════════

var PCI_IS_ADMIN = true;          // 목업: 관리자로 보고 관리자 전용 버튼을 보여 줌(실서비스는 권한으로 판단)
var PCI_NEAR_DAYS = 30;           // 종료일 며칠 전부터 종료 영역 전체를 보여 줄지(2026.11.12 결정: 30일)

/* ── 종료 조건 — 입금 제외(2026.11.12) ─────────────────────────────────── */
if (typeof pcConditions === 'function') {
  var pcConditionsBeforePci = pcConditions;
  pcConditions = function (p) {
    return pcConditionsBeforePci(p).filter(function (c) { return c.label !== '입금 완료'; });
  };
}

/* ── 수주형 프로젝트도 종료 데이터에 포함 ─────────────────────────────── */
if (typeof getProjectCloseRows === 'function') {
  var getProjectCloseRowsBeforePci = getProjectCloseRows;
  getProjectCloseRows = function () {
    const rows = getProjectCloseRowsBeforePci();
    if (typeof SI_PROJECTS === 'undefined') return rows;
    Object.keys(SI_PROJECTS).forEach(function (id) {
      const s = SI_PROJECTS[id];
      if (!s || !s.code || rows.some(function (r) { return r.key === s.code; })) return;
      const ex = PROJECT_CLOSE_EXTRA[s.code] || {};
      const end = s.end;                                     // 프로젝트 종료일 = 기본정보 프로젝트기간 끝(한 곳에서만 관리)
      if (!s.contractEnd) s.contractEnd = s.end;             // 계약 종료일 — 처음 값을 고정(종료연기로 프로젝트 기간이 바뀌어도 그대로)
      const row = {
        key: s.code, no: s.code, name: s.name, closeNo: s.code, closeName: s.name,
        purchaseInspection: ex.purchaseInspection || '완료', deliverables: ex.deliverables || '미완료',
        billing: ex.billing || '완료', payment: '완료', staffing: ex.staffing || (s.stage === '종료완료' ? '완료' : '미완료'),
        expense: ex.expense || '완료', budgetInProgress: !!ex.budgetInProgress, rentalEquip: !!ex.rentalEquip,
        contractEnd: ex.contractEnd || s.contractEnd, projectEnd: end, exception: ex.exception || null,
        closed: ex.closed || (s.stage === '종료완료' ? { date: end, by: '종료' } : null), reportStatus: '계획',
      };
      row.tmpCloseDt = pcAddDays(end, 30);
      row.autoCloseDt = pcAddDays(end, 60);
      row.closeState = pcStatus(row);
      rows.push(row);
    });
    return rows;
  };
}

/* ── 다시 그리기 · 진입 ────────────────────────────────────────────────── */
if (typeof renderProjectClose === 'function') {
  var renderProjectCloseBeforePci = renderProjectClose;
  renderProjectClose = function () {
    // 상세 안에서 처리한 뒤에는 그 상세를 다시 그립니다(별도 종료 화면은 쓰지 않음)
    if (typeof siView !== 'undefined' && siView === 'detail' && typeof renderSIDetail === 'function') { renderSIDetail(); return; }
    return renderProjectCloseBeforePci.apply(this, arguments);
  };
}
// '프로젝트 종료' 메뉴 · 프로세스 지도 · AI 길안내 → 수주형 프로젝트 목록(종료는 상세에서)
showProjectClose = function () {                     // crud N
  if (typeof showSIProject === 'function') showSIProject();
  if (typeof showToast === 'function') showToast('프로젝트 종료는 각 프로젝트 상세의 [프로젝트 종료] 영역에서 처리합니다.');
};
// 머리 [종료 처리 →] — 종료 영역으로 스크롤
function pciGoto() {                                  // crud N
  const el = document.getElementById('pci-sec');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.remove('pci-flash'); void el.offsetWidth; el.classList.add('pci-flash');
}

/* ── 영역 그리기 ───────────────────────────────────────────────────────── */
function pciRowOf(code) {
  return (typeof getProjectCloseRows === 'function') ? getProjectCloseRows().find(function (r) { return r.key === code || r.closeNo === code; }) : null;
}
function pciSection(s) {
  const p = pciRowOf(s.code);
  if (!p) return '';
  pciInjectStyle();
  const st = p.closeState, closed = !!p.closed;
  const conds = pcConditions(p);
  const okN = conds.filter(function (c) { return c.ok; }).length;
  const esc = function (v) { return typeof siEsc === 'function' ? siEsc(v == null ? '' : String(v)) : String(v == null ? '' : v); };
  const k = esc(p.key);
  let note = '';
  if (closed) note = `<div class="pci-note ok">${esc(p.closed.date)}에 <b>${esc(p.closed.by)}</b>된 프로젝트입니다. ERP에 종료 정보를 전송했습니다.</div>`;
  else if (p.exception) note = `<div class="pci-note ok"><b>자동종료 예외</b> 등록 — ${esc(p.exception.until)}까지 ERP 프로젝트를 Active로 유지합니다. (사유: ${esc(p.exception.reason)} · ${esc(p.exception.memo)})</div>`;
  else if (st === '자동종료 보류') note = `<div class="pci-note warn">종료 조건을 충족하지 못해 <b>자동종료가 보류</b>됐습니다. 아래 미충족 조건을 처리하면 다음 자동종료 처리 때 종료됩니다.</div>`;
  const condHtml = conds.map(function (c) {
    const act = c.label === '빌링 완료' ? '<button class="pci-link" onclick="pcFieldAction(this)">빌링 이력조회</button>' : '';
    return `<div class="pci-cond ${c.ok ? 'ok' : 'ng'}" title="${c.ok ? '충족' : esc(c.msg)}"><i>${c.ok ? '✔' : '✖'}</i><span>${esc(c.label)}</span>${act}</div>`;
  }).join('');
  const field = function (label, v, btn) {
    return `<div class="pci-field"><span>${label}</span><b>${esc(v || '-')}</b>${btn ? `<button class="pci-link" onclick="pcFieldAction(this)">${btn}</button>` : ''}</div>`;
  };
  const stColor = (typeof PC_STATUS_COLOR !== 'undefined' && PC_STATUS_COLOR[st]) || '#1d4ed8';
  // [2026.11.12] 평소엔 숨김 — 종료일 30일 전부터(지난 경우 포함) · 자동종료 예외 등록 건만 영역 전체를 보여 줍니다.
  //   이미 종료된 건은 한 줄 안내, 그 밖에는 관리자에게만 [강제종료] [예외 등록] 한 줄. 일찍 끝내려면 [종료연기]로 종료일을 앞당기면 나타납니다.
  const left = pcDays(PC_TODAY, p.projectEnd);
  // [2026.12.23] 종료연기 결재 — 대기 · 반려 줄과 버튼 문구
  const ecBar = (typeof pciEcBar === 'function') ? pciEcBar(s, k) : '';
  const ecWait = (typeof pciEcPending === 'function') && !!pciEcPending(s);
  if (closed) {
    return `<div class="sifr-sec pci-sec pci-mini" id="pci-sec"><div class="pci-line ok"><b>프로젝트 종료</b>${esc(p.closed.date)} ${esc(p.closed.by)} · ERP 종료 전송 완료</div></div>`;
  }
  if (left > PCI_NEAR_DAYS && !p.exception) {
    // 일찍 끝내야 하면 [종료일 변경]으로 종료일을 앞당김 → 30일 안으로 들어오면 영역 전체가 보임
    return `
    <div class="sifr-sec pci-sec pci-mini" id="pci-sec">
      <div class="pci-line">
        <b>프로젝트 종료</b><span>종료일 ${PCI_NEAR_DAYS}일 전부터 종료 조건 · [종료 신청]이 보입니다(종료일까지 ${left}일)</span>
        ${ecWait ? '' : `<button class="sifr-btn" onclick="pcOpenDelay('${k}')">종료일 변경 (결재)</button>`}
        ${PCI_IS_ADMIN ? `<div class="pci-admin">
          <em title="관리자(PMO · 시스템관리자)에게만 보이는 버튼입니다">관리자 전용</em>
          <button class="sifr-btn pci-danger" onclick="pcForceClose('${k}')">⚠ 강제종료</button>
          <button class="sifr-btn" onclick="pcOpenException('${k}')">자동종료 예외 등록</button>
        </div>` : ''}
      </div>
      ${ecBar}
    </div>`;
  }
  const admin = (!closed && PCI_IS_ADMIN) ? `
      <div class="pci-admin">
        <em title="관리자(PMO · 시스템관리자)에게만 보이는 버튼입니다">관리자 전용</em>
        <button class="sifr-btn pci-danger" onclick="pcForceClose('${k}')">⚠ 강제종료</button>
        ${p.exception
          ? `<button class="sifr-btn" onclick="pcClearException('${k}')">자동종료 예외 해제</button>`
          : `<button class="sifr-btn" onclick="pcOpenException('${k}')">자동종료 예외 등록</button>`}
      </div>` : '';
  return `
    <div class="sifr-sec pci-sec" id="pci-sec">
      <div class="sifr-sec-head">
        <h2>프로젝트 종료 <span class="pci-st" style="--c:${stColor}">${esc(st)}</span></h2>
        <div class="sifr-sub">${closed ? '종료된 프로젝트' : `종료 조건 ${okN}/${conds.length} 충족 · 모두 충족하면 [종료 신청], 종료일이 지나면 조건을 확인해 자동종료`}</div>
      </div>
      <div class="sifr-card pci-card">
        ${note}
        ${ecBar}
        <div class="pci-conds">${condHtml}</div>
        <div class="pci-fields">
          ${pciContractField(p, esc)}
          ${field('산출물 등록(선택)', p.deliverables, '산출물 등록')}
          ${field('종료 선언일', closed ? p.closed.date + ' (' + p.closed.by + ')' : '')}
          ${field('사후점검 결과보고서', p.reportStatus, '작성')}
        </div>
        ${p.exception && !closed ? `<div class="pci-exc"><b>자동종료 예외</b> ${esc(p.exception.reason)} · ERP 유지 기한 ${esc(p.exception.until)} · ${esc(p.exception.memo)} <span>(${esc(p.exception.by)} / ${esc(p.exception.at)})</span></div>` : ''}
        ${(typeof pciEcHist === 'function') ? pciEcHist(s, k) : ''}
        <p class="pci-help">※ 구매검수 “미완료”면 POP “검수/정산 &gt; 검수/대금지급현황”에서 AP번호 채번 여부를 확인하세요. 자동종료도 위 종료 조건을 똑같이 확인하며, 채우지 못하면 보류됩니다.</p>
        ${closed ? '' : `
        <div class="pci-foot">
          ${admin}
          <div class="pci-main">
            ${p.rentalEquip ? `<button class="sifr-btn" onclick="pcRentalCheck()">대여장비확인</button>` : ''}
            ${ecWait ? '' : `<button class="sifr-btn" onclick="pcOpenDelay('${k}')">종료연기 (결재)</button>`}
            <button class="sifr-btn sifr-btn-primary" onclick="pcDeclareClose('${k}')">종료 신청</button>
          </div>
        </div>`}
      </div>
    </div>`;
}

/* ── 수주형 상세에 끼워 넣기 ───────────────────────────────────────────── */
if (typeof siDetailHtml === 'function') {
  var siDetailHtmlBeforePci = siDetailHtml;
  siDetailHtml = function (p, backOnclick, extraMeta, backType, backKey) {
    let html = siDetailHtmlBeforePci.apply(this, arguments);
    if (backType !== '수주형' || typeof html !== 'string') return html;
    // 머리의 [종료 처리 →]는 두지 않습니다(종료는 끝에 한 번 하는 일 — 맨 아래 영역에서 처리)
    html = html.replace(/\s*<button class="sifr-btn sifr-btn-primary" onclick="showProjectClose\(\)">종료 처리 →<\/button>/, '');
    // 착수 전(등록완료)은 종료 대상이 아니므로 영역을 두지 않습니다
    if (typeof siPhase === 'function' && siPhase(p.stage) === 0) return html;
    let sec = '';
    try { sec = pciSection(p); } catch (e) { if (typeof console !== 'undefined') console.warn('[project-close-inline]', e); }
    if (!sec) return html;
    const at = html.lastIndexOf('</div>');                       // 상세 맨 마지막 섹션 다음(.sifr 닫기 앞)
    return at < 0 ? html + sec : html.slice(0, at) + sec + html.slice(at);
  };
}

function pciInjectStyle() {
  if (document.getElementById('pci-style')) return;
  const st = document.createElement('style');
  st.id = 'pci-style';
  st.textContent = `
  .pci-sec .sifr-sec-head h2 { display:flex; align-items:center; gap:8px; }
  .pci-st { font-size:12px; font-weight:800; color:var(--c); background:color-mix(in srgb, var(--c) 10%, #fff); border:1px solid color-mix(in srgb, var(--c) 30%, #fff);
    border-radius:99px; padding:2px 10px; }
  .pci-card { padding:16px 18px; }
  .pci-note { border-radius:10px; padding:10px 13px; margin:0 0 12px; font-size:13px; line-height:1.55; }
  .pci-note.ok { background:#f0fdf4; border:1px solid #bbf7d0; color:#14532d; }
  .pci-note.warn { background:#fef2f2; border:1px solid #fecaca; color:#7f1d1d; }
  .pci-conds { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:8px; }
  .pci-cond { display:flex; align-items:center; gap:8px; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px; font-size:13px; font-weight:700; color:#1c2432; background:#fff; }
  .pci-cond i { font-style:normal; width:20px; height:20px; border-radius:99px; display:inline-flex; align-items:center; justify-content:center; font-size:11px; font-weight:900; flex:0 0 auto; }
  .pci-cond.ok i { background:#dcfce7; color:#166534; }
  .pci-cond.ng { border-color:#fecaca; background:#fffafa; }
  .pci-cond.ng i { background:#fee2e2; color:#b91c1c; }
  .pci-cond .pci-link { margin-left:auto; }
  .pci-mini { margin-top:18px; }
  .pci-line { display:flex; align-items:center; gap:10px; flex-wrap:wrap; border:1px solid #e2e8f0; border-radius:12px; background:#fafbfc; padding:8px 12px; font-size:12.5px; color:#64748b; }
  .pci-line > b { color:#1c2432; font-size:13px; }
  .pci-line .pci-admin { margin-left:6px; }
  .pci-line > span { margin-right:auto; }
  .pci-line.ok { background:#f0fdf4; border-color:#bbf7d0; color:#14532d; }
  .pci-fields { display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:6px 18px; margin:14px 0 4px; padding-top:12px; border-top:1px dashed #e2e8f0; }
  .pci-field { display:flex; align-items:center; gap:8px; font-size:13px; min-height:28px; }
  .pci-field > span { color:#64748b; font-weight:700; min-width:110px; }
  .pci-field > b { color:#1c2432; font-weight:800; }
  .pci-link { border:0; background:none; padding:0; font:inherit; font-size:12px; font-weight:800; color:#2563eb; cursor:pointer; text-decoration:underline; text-underline-offset:2px; }
  .pci-exc { margin:10px 0 0; font-size:12.5px; color:#0f766e; background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; padding:8px 12px; }
  .pci-exc span { color:#64748b; }
  .pci-field.wide { grid-column:span 2; }
  .pci-field > b { white-space:nowrap; }
  .pci-diff { white-space:nowrap; font-style:normal; font-size:11px; font-weight:800; color:#b45309; background:#fffbeb; border:1px solid #fde68a; border-radius:6px; padding:2px 7px; }
  .pci-help { margin:10px 0 0; font-size:11.5px; color:#94a3b8; line-height:1.6; }
  .pci-foot { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:14px; padding-top:12px; border-top:1px solid #eef2f7; }
  .pci-admin { display:flex; align-items:center; gap:6px; padding:4px 8px 4px 4px; border:1px dashed #fca5a5; border-radius:10px; background:#fffafa; }
  .pci-admin em { font-style:normal; font-size:11px; font-weight:900; color:#b91c1c; background:#fee2e2; border-radius:6px; padding:3px 7px; }
  .pci-admin .pci-danger { color:#b91c1c; border-color:#fca5a5; }
  .pci-main { display:flex; gap:8px; margin-left:auto; }
  .pci-sec.pci-flash .pci-card { animation:pciFlash 1.2s ease; }
  @keyframes pciFlash { 0% { box-shadow:0 0 0 0 rgba(37,99,235,.5); } 40% { box-shadow:0 0 0 6px rgba(37,99,235,.18); } 100% { box-shadow:0 0 0 0 rgba(37,99,235,0); } }`;
  document.head.appendChild(st);
}

/* ── 종료 신청 · 강제종료 뒤 수주형 프로젝트 상태도 '종료완료'로 ──────────── */
['pcDeclareClose', 'pcForceClose'].forEach(function (name) {
  const before = window[name];
  if (typeof before !== 'function') return;
  window[name] = function (key) {
    const s = (typeof SI_PROJECTS !== 'undefined') ? Object.keys(SI_PROJECTS).map(function (id) { return SI_PROJECTS[id]; }).find(function (x) { return x.code === key; }) : null;
    if (s && typeof siView !== 'undefined' && siView === 'detail') {
      const ex = PROJECT_CLOSE_EXTRA[key];
      const wasClosed = !!(ex && ex.closed);
      const keepRender = renderProjectClose;
      renderProjectClose = function () {};             // 상태를 맞춘 뒤 한 번만 다시 그림
      try { before.apply(this, arguments); } finally { renderProjectClose = keepRender; }
      if (!wasClosed && PROJECT_CLOSE_EXTRA[key] && PROJECT_CLOSE_EXTRA[key].closed) {
        if (s.ifHistory) s.ifHistory.unshift({ date: PC_TODAY + ' 09:00', field: '프로젝트상태', before: s.stage, after: '종료완료', source: '수동' });
        s.stage = '종료완료';
      }
      renderProjectClose();
      return;
    }
    return before.apply(this, arguments);
  };
});

/* ── 계약 종료일 — 프로젝트 종료일(기본정보 프로젝트기간 끝)과 다를 때만 표시 ──────────
   프로젝트 종료일은 기본정보에 있으므로 종료 영역에는 두지 않습니다(2026.11.12). */
function pciContractField(p, esc) {
  const diff = p.contractEnd && p.projectEnd && p.contractEnd !== p.projectEnd;
  return `<div class="pci-field${diff ? ' wide' : ''}"><span>계약 종료일</span><b>${esc(p.contractEnd || '-')}</b>`
    + (diff ? `<em class="pci-diff" title="기본정보의 프로젝트기간 끝(${esc(p.projectEnd)})과 다릅니다">프로젝트 종료일 ${esc(p.projectEnd)}과 다름</em>` : '')
    + '</div>';
}

/* ── 종료연기 — 기본정보 프로젝트기간 끝을 바꾸고 변경이력에 남김 ─────────────────
   원래 pcSaveDelay 는 종료 데이터(PROJECT_CLOSE_EXTRA.projectEnd)만 바꿔 기본정보와 날짜가 갈렸습니다. */
if (typeof pcSaveDelay === 'function') {
  var pcSaveDelayBeforePci = pcSaveDelay;
  pcSaveDelay = function (key) {
    const s = (typeof SI_PROJECTS !== 'undefined') ? Object.keys(SI_PROJECTS).map(function (id) { return SI_PROJECTS[id]; }).find(function (x) { return x.code === key; }) : null;
    if (!s) return pcSaveDelayBeforePci.apply(this, arguments);
    const ex0 = PROJECT_CLOSE_EXTRA[key] && PROJECT_CLOSE_EXTRA[key].projectEnd;
    const keepRender = renderProjectClose, keepToast = window.showToast;
    renderProjectClose = function () {};
    window.showToast = function () {};
    try { pcSaveDelayBeforePci.apply(this, arguments); } finally { renderProjectClose = keepRender; window.showToast = keepToast; }
    const ex = PROJECT_CLOSE_EXTRA[key];
    const dt = ex && ex.projectEnd;
    if (!dt || dt === ex0) return;                     // 검증에 걸려 바뀌지 않음(원래 함수가 안내)
    delete ex.projectEnd;                              // 날짜는 기본정보(SI_PROJECTS.end) 한 곳에서만
    const before = s.end;
    if (!s.contractEnd) s.contractEnd = before;
    s.end = dt;
    const now = new Date(), z = function (n) { return String(n).padStart(2, '0'); };
    const stamp = now.getFullYear() + '-' + z(now.getMonth() + 1) + '-' + z(now.getDate()) + ' ' + z(now.getHours()) + ':' + z(now.getMinutes());
    s.misHistory = s.misHistory || [];
    s.misHistory.unshift({ field: '프로젝트기간', before: s.start + ' ~ ' + before, after: s.start + ' ~ ' + dt, by: (s.pm || 'PM') + ' (종료연기)', date: stamp });
    renderProjectClose();
    if (typeof showToast === 'function') showToast('종료연기 결재가 승인됐다고 보고 프로젝트기간 끝을 ' + dt + '로 바꿨습니다(기본정보 · 변경이력 반영, 목업).');
  };
}

/* ── 종료연기 결재 (2026.12.23) ─────────────────────────────────────────────
   AS-IS: [종료연기] → 결재선을 먼저 만들고 '프로젝트 종료연기' 결재 화면(close/PostClosingCheck.vue)으로 이동
          → 변경 프로젝트 기간 · 종료연기 사유(연장_사유_코드 8개) · 기타 사유(100자) 입력 → [승인요청]
          → 결재 완료 때 서버가 종료일 변경 + 최종인수/검수 예정일 = 새 종료일 + 15일 + ERP 전송 · 영업/WG 기간 맞춤 · 메일
            (its-biz-project ProjectLogic.onApprovalStatusChanged), 반려면 이력만 '반려'.
   목업: 결재 화면 대신 팝업 두 개 — 요청(pciEcForm) · 결재 내용 보기(pciEcView, 결재자 [승인] [반려]).
         진행 중 결재가 있으면 [종료연기]는 새로 요청하지 않고 그 결재를 엽니다(AS-IS goRequestPrjDelay 와 같음).
         결재 건은 업무함(ATB_TASKS)에도 넣고, 승인 · 반려하면 업무함 '완료된 결재'로 옮깁니다.
   데이터: SI_PROJECTS[*].endChanges = [{ ver, bf, af, rsn, etc, msg, by, byOrg, at, apv, status, doneAt, opinion, taskId }] (최근 차수가 앞)
   AS-IS 는 '변경 프로젝트 기간'을 시작~끝으로 받지만 결재 완료 때 바꾸는 건 종료일뿐이라 목업은 종료일만 받습니다. */
var PCI_EXTD_RSN = ['고객 검수지연', 'Over Run(오픈지연, 품질이슈, 추가투입 등)', '매출계약 변경 체결 지연', '(연)후속 계약 체결 지연',
  '분쟁 진행 중', '단순 비용정산 잔존', '고객사 요청(오픈일정 변경)', '기타'];          // AS-IS 연장_사유_코드
// 승인자 후보 — AS-IS 는 어드민 결재선 관리의 '프로젝트 종료연기' 결재선(매출귀속조직 기준)이 정함. 목업은 고를 수 있게 둠
var PCI_EC_APPROVERS = [
  { id: 'm3', name: '김여름', title: '팀장', org: 'NOVA PMO팀' },
  { id: 'm10', name: '정하늘', title: '팀장', org: '스마트워크팀' },
  { id: 'm2', name: '박정우', title: '담당임원', org: 'AX사업담당' },
];

function pciSiByKey(key) {
  if (typeof SI_PROJECTS === 'undefined') return null;
  return Object.keys(SI_PROJECTS).map(function (id) { return SI_PROJECTS[id]; }).find(function (x) { return x.code === key; }) || null;
}
function pciSiIdByKey(key) {
  if (typeof SI_PROJECTS === 'undefined') return '';
  return Object.keys(SI_PROJECTS).find(function (id) { return SI_PROJECTS[id].code === key; }) || '';
}
function pciEcPending(s) { return (s && s.endChanges || []).find(function (x) { return x.status === '결재 대기'; }) || null; }
function pciEcStamp() {
  const now = new Date(), z = function (n) { return String(n).padStart(2, '0'); };
  return now.getFullYear() + '-' + z(now.getMonth() + 1) + '-' + z(now.getDate()) + ' ' + z(now.getHours()) + ':' + z(now.getMinutes());
}
function pciEsc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function pciEcRsnText(r) { return r.rsn === '기타' && r.etc ? '기타 — ' + r.etc : r.rsn; }

// 예시: HR 시스템 개선 2차(수행(임시종료))는 PM 이 종료연기를 올려 결재 대기 — 업무함 t4(김여름 팀장, 대결 중이면 박정우)와 같은 건
(function pciEcSeed() {
  const s = pciSiByKey('30142103-D001');
  if (!s || s.endChanges) return;
  s.endChanges = [{
    ver: 1, bf: s.end, af: '2026-12-31', rsn: '고객 검수지연', etc: '', msg: '고객사 검수 일정이 12월로 밀려 종료일 연장을 요청드립니다.',
    by: s.pm || 'PM', byOrg: s.revOrg || '', at: '2026-12-15 10:20', apv: PCI_EC_APPROVERS[0], status: '결재 대기', taskId: 't4',
  }];
})();

/* [종료연기] — 진행 중 결재가 있으면 그 결재를 열고, 없으면 새 요청 */
if (typeof pcOpenDelay === 'function') {
  var pcOpenDelayBeforePci = pcOpenDelay;
  pcOpenDelay = function (key) {                       // crud N — 종료연기 팝업 열기
    const s = pciSiByKey(key);
    if (!s) return pcOpenDelayBeforePci.apply(this, arguments);
    if (pciEcPending(s)) { pciEcView(key); return; }
    pciEcForm(key);
  };
}

function pciEcModal(html, wide) {
  pcShowModal(html);
  const m = document.querySelector('#pc-ov .pc-modal');
  if (m) { m.classList.add('pci-ec-modal'); m.style.maxWidth = (wide || 600) + 'px'; }
  pciInjectStyle();
}

/* 요청 팝업 */
function pciEcForm(key) {                              // crud N — 종료일 변경 결재 요청 팝업
  const s = pciSiByKey(key);
  if (!s) return;
  const pm = s.pm || 'PM';
  const opts = PCI_EXTD_RSN.map(function (r) { return '<option value="' + pciEsc(r) + '">' + pciEsc(r) + '</option>'; }).join('');
  const apvOpts = PCI_EC_APPROVERS.map(function (a, i) { return '<option value="' + i + '">' + pciEsc(a.name + ' ' + a.title + ' (' + a.org + ')') + '</option>'; }).join('');
  const k = pciEsc(key);
  pciEcModal('<h3>종료일 변경 결재 요청 (종료연기)</h3>'
    + '<p>결재가 승인되면 프로젝트 종료일이 바뀝니다. 결재 중에는 내용을 고칠 수 없습니다.</p>'
    + '<div class="pci-ec-grid">'
    + '<div><label>기존 프로젝트 기간</label><input readonly value="' + pciEsc(s.start + ' ~ ' + s.end) + '"></div>'
    + '<div><label>변경 종료일 <i>*</i></label><input type="date" id="pci-ec-dt" min="' + pciEsc(s.start) + '"></div>'
    + '</div>'
    + '<label>종료연기 사유 <i>*</i></label><select id="pci-ec-rsn" onchange="pciEcRsn(this.value)"><option value="">선택하세요</option>' + opts + '</select>'
    + '<div id="pci-ec-etc-wrap" style="display:none"><label>기타 종료연기 사유 <i>*</i></label>'
    + '<input id="pci-ec-etc" maxlength="100" placeholder="기타 종료연기 사유를 입력해 주세요. (100자까지)"></div>'
    + '<label>결재선</label>'
    + '<table class="pci-ec-line"><thead><tr><th>구분</th><th>결재자</th></tr></thead><tbody>'
    + '<tr><td>기안</td><td>' + pciEsc(pm) + ' PM <span>(' + pciEsc(s.revOrg || '') + ')</span></td></tr>'
    + '<tr><td>승인</td><td><select id="pci-ec-apv">' + apvOpts + '</select></td></tr>'
    + '</tbody></table>'
    + '<label>요청 메시지</label><textarea id="pci-ec-msg" rows="2" placeholder="필요 시 메시지를 남겨주세요."></textarea>'
    + '<ul class="pci-ec-info"><li>위 연기 사유 외 다른 사유로 연장이 필요하면 PMO팀 RM SPoC 담당자와 협의 바랍니다.</li>'
    + '<li>계약변경으로 인한 기간 변경은(TC 프로젝트 제외) 영업 계약을 진행해 주시기 바랍니다.</li></ul>'
    + '<div class="foot"><button class="pc-action-btn ghost" onclick="pcCloseModal()">취소</button>'
    + '<button class="pc-action-btn primary" onclick="pciEcSubmit(\'' + k + '\')">승인요청</button></div>');
}
function pciEcRsn(v) {                                 // crud N — 사유 고르기(기타면 기타 사유 칸)
  const w = document.getElementById('pci-ec-etc-wrap');
  if (w) w.style.display = v === '기타' ? '' : 'none';
  if (v !== '기타') { const e = document.getElementById('pci-ec-etc'); if (e) e.value = ''; }
}
function pciEcSubmit(key) {                            // crud C — 종료일 변경 결재 요청(승인요청)
  const s = pciSiByKey(key);
  if (!s) return;
  const say = function (m) { if (typeof showToast === 'function') showToast(m); else alert(m); };
  const dt = (document.getElementById('pci-ec-dt') || {}).value || '';
  const rsn = (document.getElementById('pci-ec-rsn') || {}).value || '';
  const etc = ((document.getElementById('pci-ec-etc') || {}).value || '').trim();
  const msg = ((document.getElementById('pci-ec-msg') || {}).value || '').trim();
  const apv = PCI_EC_APPROVERS[Number((document.getElementById('pci-ec-apv') || {}).value || 0)] || PCI_EC_APPROVERS[0];
  if (!dt) { say('변경 종료일을 입력하세요.'); return; }
  if (dt <= s.start) { say('변경 종료일은 프로젝트 시작일(' + s.start + ') 뒤여야 합니다.'); return; }
  if (dt === s.end) { say('지금 종료일과 같습니다. 다른 날짜를 고르세요.'); return; }
  if (!rsn) { say('종료연기 사유를 고르세요.'); return; }
  if (rsn === '기타' && !etc) { say('기타 종료연기 사유를 입력하세요.'); return; }
  s.endChanges = s.endChanges || [];
  const ver = s.endChanges.reduce(function (m, r) { return Math.max(m, r.ver || 0); }, 0) + 1;
  const at = pciEcStamp();
  const rec = { ver: ver, bf: s.end, af: dt, rsn: rsn, etc: rsn === '기타' ? etc : '', msg: msg, by: s.pm || 'PM', byOrg: s.revOrg || '',
    at: at, apv: apv, status: '결재 대기', taskId: 'pc-ec-' + s.code + '-' + ver };
  s.endChanges.unshift(rec);
  // 업무함 — 결재자의 '내가 결재할 건'에 넣음
  if (typeof ATB_TASKS !== 'undefined') {
    let drafter = '';
    if (typeof ATB_MEMBERS !== 'undefined') {
      let m = ATB_MEMBERS.find(function (x) { return x.name === rec.by; });
      if (!m) { m = { id: 'pc-' + rec.by, name: rec.by, emp: '', title: 'PM', org: rec.byOrg }; ATB_MEMBERS.push(m); }
      drafter = m.id;
    }
    ATB_TASKS.unshift({ id: rec.taskId, owner: apv.id, box: 'todo', svc: '프로젝트', kind: '프로젝트 종료일 변경', proj: s.name, no: s.code,
      drafter: drafter, req: at.slice(0, 10), go: 'project', siKey: pciSiIdByKey(key) });
    if (typeof atbRefreshRail === 'function') atbRefreshRail();
  }
  pcCloseModal();
  renderProjectClose();
  if (typeof showToast === 'function') showToast('종료일 변경 결재를 올렸습니다. ' + apv.name + ' ' + apv.title + '이(가) 승인하면 종료일이 ' + dt + '로 바뀝니다.');
}

/* 결재 내용 보기 — 결재 대기면 결재자 [승인] [반려] */
function pciEcView(key, ver) {                         // crud R — 종료일 변경 결재 내용 보기
  const s = pciSiByKey(key);
  if (!s || !s.endChanges || !s.endChanges.length) return;
  const r = ver ? s.endChanges.find(function (x) { return x.ver === ver; }) : (pciEcPending(s) || s.endChanges[0]);
  if (!r) return;
  const k = pciEsc(key), wait = r.status === '결재 대기';
  const stCls = wait ? 'wait' : (r.status === '승인' ? 'ok' : 'no');
  const f = function (label, v) { return '<div class="pci-ec-f"><span>' + label + '</span><b>' + pciEsc(v || '-') + '</b></div>'; };
  pciEcModal('<h3>종료일 변경 결재 <span class="pci-ec-st ' + stCls + '">' + pciEsc(r.status) + '</span></h3>'
    + '<p>' + r.ver + '차 · ' + pciEsc(s.code) + ' ' + pciEsc(s.name) + '</p>'
    + '<div class="pci-ec-fs">'
    + f('기존 프로젝트 기간', s.start + ' ~ ' + r.bf)
    + f('변경 프로젝트 기간', s.start + ' ~ ' + r.af)
    + f('종료연기 사유', pciEcRsnText(r))
    + f('요청 메시지', r.msg)
    + '</div>'
    + '<label>결재선</label>'
    + '<table class="pci-ec-line"><thead><tr><th>구분</th><th>결재자</th><th>상태</th><th>처리일시</th><th>의견</th></tr></thead><tbody>'
    + '<tr><td>기안</td><td>' + pciEsc(r.by) + ' PM <span>(' + pciEsc(r.byOrg) + ')</span></td><td>기안</td><td>' + pciEsc(r.at) + '</td><td>' + pciEsc(r.msg || '') + '</td></tr>'
    + '<tr><td>승인</td><td>' + pciEsc(r.apv.name + ' ' + r.apv.title) + ' <span>(' + pciEsc(r.apv.org) + ')</span></td>'
    + '<td><span class="pci-ec-st ' + stCls + '">' + (wait ? '대기' : pciEsc(r.status)) + '</span></td><td>' + pciEsc(r.doneAt || '') + '</td><td>' + pciEsc(r.opinion || '') + '</td></tr>'
    + '</tbody></table>'
    + (wait
      ? '<div class="pci-ec-act"><b>결재자 처리</b><span>결재자(' + pciEsc(r.apv.name + ' ' + r.apv.title) + ')가 업무함에서 이 결재를 열어 누르는 버튼입니다. 목업에서는 여기서 바로 눌러 볼 수 있습니다.</span>'
        + '<label>결재 의견 (반려할 때는 꼭 입력)</label><textarea id="pci-ec-op" rows="2" placeholder="승인 의견 또는 반려 사유를 남겨 주세요."></textarea></div>'
        + '<div class="foot"><button class="pc-action-btn ghost" onclick="pcCloseModal()">닫기</button>'
        + '<button class="pc-action-btn pci-ec-rej" onclick="pciEcDecide(\'' + k + '\', false)">반려</button>'
        + '<button class="pc-action-btn primary" onclick="pciEcDecide(\'' + k + '\', true)">승인</button></div>'
      : '<div class="foot"><button class="pc-action-btn ghost" onclick="pcCloseModal()">닫기</button></div>'), 680);
}

function pciEcDecide(key, ok) {                        // crud U — 결재 승인(종료일 변경 반영) · 반려
  const s = pciSiByKey(key);
  const r = pciEcPending(s);
  if (!r) return;
  const op = ((document.getElementById('pci-ec-op') || {}).value || '').trim();
  if (!ok && !op) { if (typeof showToast === 'function') showToast('반려 사유를 작성해 주세요.'); return; }
  const at = pciEcStamp();
  r.status = ok ? '승인' : '반려';
  r.doneAt = at;
  r.opinion = op;
  let lastMsg = '';
  if (ok) {
    // 서버 처리(ProjectLogic.onApprovalStatusChanged) 흉내 — 종료일 · 최종인수예정일(+15일) · 변경이력
    if (!s.contractEnd) s.contractEnd = s.end;
    s.misHistory = s.misHistory || [];
    s.misHistory.unshift({ field: '프로젝트기간', before: s.start + ' ~ ' + r.bf, after: s.start + ' ~ ' + r.af, by: r.apv.name + ' 승인 (종료연기 ' + r.ver + '차)', date: at });
    s.end = r.af;
    if (s.cur && s.cur.lastYn === 'Y' && s.cur.lastDt) {
      const due = pcAddDays(r.af, 15);
      s.misHistory.unshift({ field: '최종인수예정일', before: s.cur.lastDt, after: due, by: '종료연기 ' + r.ver + '차 (종료일 + 15일)', date: at });
      s.cur.lastDt = due;
      lastMsg = ' 최종인수예정일도 ' + due + '(종료일 + 15일)로 바꿨습니다.';
    }
    if (PROJECT_CLOSE_EXTRA[key]) delete PROJECT_CLOSE_EXTRA[key].projectEnd;   // 날짜는 기본정보 한 곳에서만
  }
  if (typeof ATB_TASKS !== 'undefined') {
    const t = ATB_TASKS.find(function (x) { return x.id === r.taskId; });
    if (t) { t.box = 'done'; t.result = r.status; }
    if (typeof atbRefreshRail === 'function') atbRefreshRail();
  }
  pcCloseModal();
  renderProjectClose();
  if (typeof showToast === 'function') {
    showToast(ok
      ? '승인했습니다. 프로젝트 종료일을 ' + r.af + '로 바꿨습니다.' + lastMsg + ' (실서비스: ERP 전송 · 영업 프로젝트 기간 맞춤 · 종료일 변경 메일, 목업은 생략)'
      : '반려했습니다. PM 이 사유를 보고 다시 요청할 수 있습니다.');
  }
}

/* 종료 영역에 붙이는 줄 — 결재 대기 · 최근 반려 */
function pciEcBar(s, k) {
  const list = s.endChanges || [];
  const r = pciEcPending(s) || (list[0] && list[0].status === '반려' ? list[0] : null);
  if (!r) return '';
  if (r.status === '결재 대기') {
    return '<div class="pci-ec-bar wait"><b>종료일 변경 결재 대기</b><span>' + pciEsc(r.bf) + ' → <b>' + pciEsc(r.af) + '</b> · '
      + pciEsc(pciEcRsnText(r)) + ' · 결재자 ' + pciEsc(r.apv.name + ' ' + r.apv.title) + ' · ' + pciEsc(r.at.slice(0, 10)) + ' ' + pciEsc(r.by) + ' 요청</span>'
      + '<button class="sifr-btn" onclick="pciEcView(\'' + k + '\')">결재 내용 보기</button></div>';
  }
  return '<div class="pci-ec-bar no"><b>종료일 변경 반려</b><span>' + pciEsc(r.bf) + ' → ' + pciEsc(r.af) + ' · 반려 사유: ' + pciEsc(r.opinion)
    + ' (' + pciEsc(r.apv.name) + ' · ' + pciEsc((r.doneAt || '').slice(0, 10)) + ')</span>'
    + '<button class="sifr-btn" onclick="pciEcView(\'' + k + '\', ' + r.ver + ')">결재 내용 보기</button></div>';
}
/* 종료일 변경 이력 — 종료 영역 전체에서만 */
function pciEcHist(s, k) {
  const list = s.endChanges || [];
  if (!list.length) return '';
  const rows = list.map(function (r) {
    const cls = r.status === '결재 대기' ? 'wait' : (r.status === '승인' ? 'ok' : 'no');
    return '<tr><td class="num">' + r.ver + '차</td><td>' + pciEsc(r.bf) + '</td><td><b>' + pciEsc(r.af) + '</b></td><td>' + pciEsc(pciEcRsnText(r)) + '</td>'
      + '<td>' + pciEsc(r.at.slice(0, 10)) + ' ' + pciEsc(r.by) + '</td><td>' + pciEsc(r.apv.name + ' ' + r.apv.title) + '</td>'
      + '<td><span class="pci-ec-st ' + cls + '">' + pciEsc(r.status) + '</span></td>'
      + '<td><button class="pci-link" onclick="pciEcView(\'' + k + '\', ' + r.ver + ')">보기</button></td></tr>';
  }).join('');
  return '<div class="pci-ec-hist"><b>종료일 변경 이력</b><table class="pci-ec-line"><thead><tr><th>차수</th><th>변경 전 종료일</th><th>변경 후 종료일</th>'
    + '<th>종료연기 사유</th><th>요청</th><th>결재자</th><th>상태</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

(function pciEcStyle() {
  if (document.getElementById('pci-ec-style')) return;
  const st = document.createElement('style');
  st.id = 'pci-ec-style';
  st.textContent = `
  .pci-ec-modal { max-height:calc(100vh - 40px); overflow:auto; }
  .pci-ec-modal h3 { display:flex; align-items:center; gap:8px; }
  .pci-ec-modal label i { font-style:normal; color:#dc2626; }
  .pci-ec-modal input[readonly] { background:#f8fafc; color:#475569; }
  .pci-ec-grid { display:grid; grid-template-columns:1fr 1fr; gap:0 12px; }
  .pci-ec-line { width:100%; border-collapse:collapse; font-size:13px; }
  .pci-ec-line th { background:#f1f5f9; color:#475569; font-weight:800; text-align:left; padding:7px 10px; border-bottom:1px solid #e2e8f0; white-space:nowrap; }
  .pci-ec-line td { padding:7px 10px; border-bottom:1px solid #eef2f7; color:#1c2432; vertical-align:middle; }
  .pci-ec-line td span { color:#64748b; }
  .pci-ec-line th, .pci-ec-line td { font-size:13px !important; line-height:1.45 !important; }
  .pci-ec-line th:first-child, .pci-ec-line td:first-child { white-space:nowrap; width:52px; }
  .pci-ec-modal .pci-ec-line td:nth-child(3), .pci-ec-modal .pci-ec-line td:nth-child(4) { white-space:nowrap; }
  .pci-ec-line td.num { white-space:nowrap; }
  .pci-ec-line select { margin:0; }
  .pci-ec-info { margin:12px 0 0; padding:10px 12px 10px 28px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; font-size:12.5px; color:#475569; line-height:1.6; }
  .pci-ec-fs { display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; padding:10px 12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; }
  .pci-ec-f { display:flex; flex-direction:column; gap:2px; font-size:13px; }
  .pci-ec-f span { color:#64748b; font-weight:700; font-size:12px; }
  .pci-ec-f b { color:#1c2432; font-weight:800; }
  .pci-ec-st { font-size:12px; font-weight:800; border-radius:99px; padding:2px 9px; white-space:nowrap; }
  .pci-ec-st.wait { color:#92400e; background:#fef3c7; }
  .pci-ec-st.ok { color:#166534; background:#dcfce7; }
  .pci-ec-st.no { color:#b91c1c; background:#fee2e2; }
  .pci-ec-act { margin-top:14px; padding:12px; border:1px solid #fde68a; background:#fffbeb; border-radius:10px; }
  .pci-ec-act > b { display:block; font-size:13px; color:#78350f; }
  .pci-ec-act > span { display:block; font-size:12.5px; color:#92400e; margin-top:2px; line-height:1.5; }
  .pci-ec-act label { margin-top:8px; }
  .pc-action-btn.pci-ec-rej { color:#b91c1c; border-color:#fca5a5; background:#fff; }
  .pci-ec-bar { display:flex; align-items:center; gap:10px; flex-wrap:wrap; border-radius:10px; padding:9px 12px; margin:0 0 12px; font-size:13px; }
  .pci-ec-bar > span { margin-right:auto; color:#475569; }
  .pci-ec-bar.wait { background:#fffbeb; border:1px solid #fde68a; }
  .pci-ec-bar.wait > b { color:#92400e; }
  .pci-ec-bar.no { background:#fef2f2; border:1px solid #fecaca; }
  .pci-ec-bar.no > b { color:#b91c1c; }
  .pci-mini .pci-ec-bar { margin:8px 0 0; }
  .pci-ec-hist { margin-top:14px; padding-top:12px; border-top:1px dashed #e2e8f0; }
  .pci-ec-hist > b { display:block; font-size:13px; color:#1c2432; margin-bottom:6px; }`;
  document.head.appendChild(st);
})();
