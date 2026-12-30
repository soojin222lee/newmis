// ═══════════════════════════════════════════════════════════════════════════
//  수행원가 > 원가조정 — 경비 계정 추가(즐겨찾기 일괄 추가) · 리스회계처리 대상 안내   작성: 남주
// ───────────────────────────────────────────────────────────────────────────
// AI GUIDE: 원가조정 경비 상세에서 "여러 계정을 한 번에 넣는" 기능을 모은 전용 파일입니다. (2026.11.24)
//   ※ 재료비 엑셀 일괄 등록은 2026.11.24 취소했습니다.
//
//  ① 경비 [＋ 경비 편성] → "경비 계정 추가" 팝업  (AS-IS: 경비계정 추가 팝업 Account.vue)
//     - 경비 계정이 많아 드롭다운 대신 팝업 목록(검색 · ★즐겨찾기 · 체크)으로 고릅니다.
//     - [즐겨찾기 계정 일괄 추가] / [선택 계정 추가] → 고른 계정마다 표 맨 위에 월 입력 행이 생기고, 표 위 [저장]으로 반영합니다.
//     - 이미 편성된 계정 · 입력 중인 계정은 고를 수 없습니다(AS-IS: 이미 추가된 계정 비활성).
//     - 즐겨찾기는 이 브라우저에만 기억합니다(목업 — 실서비스는 사용자별 즐겨찾기 저장 API, AS-IS bmJsn).
//
//  ② 리스회계처리 대상 안내 팝업  (AS-IS: LeaseAccountingInfo.vue)
//     - 추가한 계정 중 리스 확인 대상 7개 계정(706901 · 711101 · 706904 · 711150 · 625105 · 720150 · 726301)이
//       있으면 안내만 띄웁니다. 저장 · 결재를 막지 않고, 결과를 저장하지도 않습니다(AS-IS와 같음).
//
//  ③ 가용예산 (2026.12.23)  (AS-IS: 경비 자원계획 [가용예산조회] AvailableBudget.vue)
//     - 가용예산은 중계정 단위 — 세부계정(상세) 표의 'ERP 가용' 칸을 빼고 중분류 줄에 '가용예산' 칸을 둡니다. 비통제 중분류는 '비통제'.
//     - 표 위 [가용예산 조회] → 중계정 · 계정코드 · 계정명 · 가용예산 · 이전예산(A) · 현재예산(B) · 차이(B-A) 팝업.
//
//  ① 에 AS-IS 계정 규칙 2개 (2026.12.23)
//     - 제외 계정: 다른 계정에서 편성하는 5개(사내인건비-OT · 기타용역외주비(간접비) · A/S비 · 사업관리비 · 기타용역외주비(경비))는
//       목록에 넣지 않습니다(AS-IS ExecutionBudgetPublicCostLogic excludeAccCdList). 접대비는 2023-04-11부터 IV 프로젝트도 넣을 수 있어 막지 않습니다.
//     - 제안 프로젝트는 인비례성 · WLB 계정 7개를 추가할 수 없습니다(AS-IS Account.vue onAddSelected, 2026-05-21).
//       AS-IS는 고른 뒤 [선택 계정 추가]에서 막지만, 여기서는 프로젝트 유형별 금지 계정을 목록에서 미리 숨깁니다(12/23 결정).
//
//  공유 파일은 고치지 않습니다. budget-inline-edit.js 뒤에 로드합니다.
// ═══════════════════════════════════════════════════════════════════════════

/* ── 공통: 팝업 열고 닫기 ─────────────────────────────────────────────── */
function bbaOpen(html, wide) {
  bbaClose();
  const dim = document.createElement('div');
  dim.id = 'bba-dim';
  dim.className = 'bba-dim';
  dim.setAttribute('onclick', 'if(event.target===this)bbaClose()');
  dim.innerHTML = '<div class="bba-pop' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
  document.body.appendChild(dim);
}
function bbaClose() {
  const d = document.getElementById('bba-dim');
  if (d) d.remove();
}
function bbaEsc(s) { return (typeof escHtml === 'function') ? escHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function bbaToast(m) { if (typeof showToast === 'function') showToast(m); }
if (typeof document !== 'undefined') document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && document.getElementById('bba-dim')) bbaClose();
});

/* ═══ ① 경비 계정 추가 팝업(즐겨찾기 · 일괄 추가) ═══════════════════════ */
// 리스회계처리 대상 확인 계정(AS-IS BodyContent.vue:closeAccountPopup 와 같은 7개)
var BBA_LEASE_CODES = ['706901', '711101', '706904', '711150', '625105', '720150', '726301'];
// [2026.12.23] 제외 계정 — 경비가 아닌 다른 계정에서 편성(AS-IS ExecutionBudgetPublicCostLogic excludeAccCdList). 목록에 넣지 않습니다.
var BBA_EXP_EXCLUDE = [
  { code: '800007', name: '사내인건비-OT' },
  { code: '725910', name: '기타용역외주비(간접비)' },
  { code: '725913', name: 'A/S비' },
  { code: '725915', name: '사업관리비' },
  { code: '725918', name: '기타용역외주비(경비)' },
];
// [2026.12.23] 제안 프로젝트는 인비례성 · WLB 계정을 추가할 수 없음(AS-IS Account.vue onAddSelected — getPrjTpNm == 'PR99')
var BBA_WLB = [
  { code: '705501', name: '의욕관리비' }, { code: '705904', name: '석식대' }, { code: '710301', name: '사무용품비' },
  { code: '710901', name: '전산소모품비' }, { code: '723103', name: '캔미팅' }, { code: '735901', name: '회의비' }, { code: '743901', name: '잡비' },
];
var BBA_PRJ_PROPOSAL = false;   // 목업 프로젝트(예산관리시스템 목업용)는 수주형 — 실서비스는 프로젝트 유형(PR99 = 제안)으로 판단
// 목록에서 숨길 계정 — 제외 계정 + (제안 프로젝트면) 인비례성 · WLB 계정. 고른 뒤 막지 않고 처음부터 안 보이게 함
function bbaHiddenCodes() {
  return BBA_EXP_EXCLUDE.concat(BBA_PRJ_PROPOSAL ? BBA_WLB : []).map(function (x) { return x.code; });
}
// 숨겨서 고를 수 없지만, 다른 경로로 들어와도 한 번 더 막음
function bbaWlbBlocked(codes) {
  if (!BBA_PRJ_PROPOSAL) return false;
  const hit = BBA_WLB.filter(function (w) { return codes.indexOf(w.code) >= 0; });
  if (!hit.length) return false;
  bbaToast('제안 프로젝트는 인비례성/WLB 계정을 추가할 수 없습니다. (' + hit.map(function (w) { return w.name; }).join(' · ') + ')');
  return true;
}
// 경비 계정 목록 = 지금 프로젝트에 있는 세부계정 + 아래 추가 계정(계정번호 · 이름은 AS-IS 기준, 중분류 배정은 목업)
var BBA_EXP_MORE = [
  { code: '705904', name: '석식대',            mid: '조직운영비' },
  { code: '723103', name: '캔미팅',            mid: '조직운영비' },
  { code: '706201', name: '시내교통비',        mid: '일반통제성' },
  { code: '706903', name: '자가차량지원비',    mid: '일반통제성' },
  { code: '706901', name: '승용차량비',        mid: '일반통제성' },
  { code: '710401', name: '인쇄및제본비',      mid: '소모품비' },
  { code: '725916', name: '세미나개최비',      mid: '교육훈련비' },
  { code: '720150', name: '기타광고선전비',    mid: '일반비' },
  { code: '726301', name: '지급수수료',        mid: '일반비통제성' },
  { code: '711101', name: '사무실임차료',      mid: '일반비통제성' },
  { code: '706904', name: '현지숙소임차관리비', mid: '일반비통제성' },
  { code: '711150', name: '기타임차료',        mid: '일반비통제성' },
  { code: '625105', name: 'HW 사용료(임차료)', mid: '일반비통제성' },
];
var BBA_FAV_KEY = 'bba-exp-fav';
var BBA_FAV_DEFAULT = ['705501', '735901', '705904', '706201', '725916'];   // 목업 첫 즐겨찾기(의욕관리비 · 회의비 · 석식대 · 시내교통비 · 세미나개최비)
var BBA_EXP = { q: '', view: 'all', sel: {} };

function bbaFavGet() {
  try { const s = localStorage.getItem(BBA_FAV_KEY); if (s) return JSON.parse(s) || []; } catch (e) {}
  return BBA_FAV_DEFAULT.slice();
}
function bbaFavSet(list) {
  BBA_FAV_MEM = list;
  try { localStorage.setItem(BBA_FAV_KEY, JSON.stringify(list)); } catch (e) {}
}
var BBA_FAV_MEM = null;
function bbaFavs() { if (!BBA_FAV_MEM) BBA_FAV_MEM = bbaFavGet(); return BBA_FAV_MEM; }

function bbaExpRows() { return (typeof EXPENSE_ACCOUNT_ROWS_FINAL !== 'undefined') ? EXPENSE_ACCOUNT_ROWS_FINAL : []; }
function bbaExpMids() { return (typeof EXPENSE_MIDDLE_ACCOUNTS_FINAL !== 'undefined') ? EXPENSE_MIDDLE_ACCOUNTS_FINAL : []; }
function bbaExpFlow() {
  return (typeof BIE_FLOWS !== 'undefined') ? BIE_FLOWS.find(function (f) { return f.open === 'agentExpEdOpenFinal'; }) : null;
}
// 계정 목록 + 상태(편성됨 · 입력 중 · 고를 수 있음)
function bbaExpMaster() {
  const rows = bbaExpRows();
  const seen = {};
  const list = [];
  rows.forEach(function (r) {
    if (seen[r.code]) return;
    seen[r.code] = 1;
    list.push({ code: r.code, name: r.name, mid: r.middleName, controlled: !!r.controlled, row: r });
  });
  BBA_EXP_MORE.forEach(function (m) {
    if (seen[m.code]) return;
    seen[m.code] = 1;
    const mid = bbaExpMids().find(function (x) { return x.name === m.mid; }) || {};
    list.push({ code: m.code, name: m.name, mid: m.mid, controlled: mid.control === '통제', row: null });
  });
  const drafting = {};
  if (typeof BIE_DRAFTS !== 'undefined') BIE_DRAFTS.forEach(function (d) {
    if (d.state && d.state.id && d.flow && d.flow.open === 'agentExpEdOpenFinal') drafting[d.state.id] = 1;
  });
  const favs = bbaFavs();
  list.forEach(function (a) {
    const planned = a.row && ((a.row.monthly || []).some(function (v) { return Number(v || 0) > 0; }) || Number(a.row.actual || 0) > 0);
    a.state = planned ? 'done' : (a.row && drafting[a.row.id]) ? 'draft' : 'free';
    a.fav = favs.indexOf(a.code) >= 0;
    a.lease = BBA_LEASE_CODES.indexOf(a.code) >= 0;
  });
  // 즐겨찾기 먼저, 그다음 계정번호 순 · 제외 계정 · 프로젝트 유형별 금지 계정은 미리 숨김
  const ex = bbaHiddenCodes();
  return list.filter(function (a) { return ex.indexOf(a.code) < 0; }).sort(function (x, y) { return (y.fav - x.fav) || String(x.code).localeCompare(String(y.code)); });
}

function bbaExpOpen() {
  BBA_EXP = { q: '', view: 'all', sel: {} };
  bbaExpRender();
}
function bbaExpRender(keepFocus) {
  const all = bbaExpMaster();
  const q = BBA_EXP.q.trim().toLowerCase();
  const shown = all.filter(function (a) {
    if (BBA_EXP.view === 'fav' && !a.fav) return false;
    return !q || (a.name + ' ' + a.code + ' ' + a.mid).toLowerCase().indexOf(q) >= 0;
  });
  const favN = all.filter(function (a) { return a.fav; }).length;
  const favFree = all.filter(function (a) { return a.fav && a.state === 'free'; }).length;
  const selN = Object.keys(BBA_EXP.sel).filter(function (k) { return BBA_EXP.sel[k]; }).length;
  const tag = { done: '<span class="bba-st">편성됨</span>', draft: '<span class="bba-st draft">입력 중</span>', free: '' };
  bbaOpen(`
    <div class="bba-head">
      <div><strong>경비 계정 추가</strong>
        <span>편성할 계정을 고르세요. 고른 계정은 표 맨 위에 입력 행으로 추가되고, 월별 금액을 넣은 뒤 [저장]하면 반영됩니다.</span></div>
      <button class="bba-x" onclick="bbaClose()" title="닫기">✕</button>
    </div>
    <div class="bba-body">
      <div class="bba-tools">
        <input id="bba-exp-q" class="bba-search" placeholder="계정명 또는 계정번호로 검색" value="${bbaEsc(BBA_EXP.q)}" oninput="bbaExpSearch(this.value)">
        <div class="bba-seg">
          <button class="${BBA_EXP.view === 'all' ? 'on' : ''}" onclick="bbaExpView('all')">전체 ${all.length}</button>
          <button class="${BBA_EXP.view === 'fav' ? 'on' : ''}" onclick="bbaExpView('fav')">★ 즐겨찾기 ${favN}</button>
        </div>
      </div>
      <div class="bba-tbl-wrap tall">
        <table class="bba-tbl pick">
          <thead><tr><th class="c">선택</th><th class="c">즐겨찾기</th><th>계정번호</th><th>계정명</th><th>중분류</th><th>상태</th></tr></thead>
          <tbody>${shown.length ? shown.map(function (a) {
            const free = a.state === 'free';
            return `
            <tr class="${free ? '' : 'off'} ${BBA_EXP.sel[a.code] ? 'on' : ''}" ${free ? `onclick="bbaExpToggle('${a.code}')"` : ''}>
              <td class="c"><input type="checkbox" ${BBA_EXP.sel[a.code] ? 'checked' : ''} ${free ? '' : 'disabled'} onclick="event.stopPropagation();bbaExpToggle('${a.code}')"></td>
              <td class="c"><button class="bba-star ${a.fav ? 'on' : ''}" title="${a.fav ? '즐겨찾기 해제' : '즐겨찾기에 넣기'}" onclick="event.stopPropagation();bbaExpFav('${a.code}')">${a.fav ? '★' : '☆'}</button></td>
              <td class="code">${bbaEsc(a.code)}</td>
              <td><b>${bbaEsc(a.name)}</b>${a.lease ? '<i class="bba-lease" title="추가하면 리스회계처리 대상인지 확인 안내가 나옵니다">리스 확인</i>' : ''}</td>
              <td>${bbaEsc(a.mid)}<span class="bba-ctl">${a.controlled ? '통제' : '비통제'}</span></td>
              <td>${tag[a.state]}</td>
            </tr>`; }).join('') : `<tr><td colspan="6" class="bba-none">${BBA_EXP.view === 'fav' && !favN ? '즐겨찾기한 계정이 없습니다. 목록에서 ☆를 눌러 넣어 두세요.' : '찾는 계정이 없습니다.'}</td></tr>`}</tbody>
        </table>
      </div>
      <p class="bba-note">☆를 눌러 자주 쓰는 계정을 즐겨찾기에 넣어 두면, 다음부터 [즐겨찾기 계정 일괄 추가]로 한 번에 넣을 수 있습니다. 이미 편성된 계정은 표에서 [수정]으로 고치세요.</p>
      <div class="bba-rule">
        <p><b>목록에 없는 계정</b> ${BBA_EXP_EXCLUDE.map(function (x) { return bbaEsc(x.name); }).join(' · ')} — 경비가 아닌 다른 계정에서 편성합니다.</p>
        <p><b>제안 프로젝트</b> 인비례성 · WLB 계정(${BBA_WLB.map(function (x) { return bbaEsc(x.name); }).join(' · ')})은 목록에 나오지 않습니다${BBA_PRJ_PROPOSAL ? ' — 이 프로젝트는 제안 프로젝트라 숨겼습니다' : ''}.</p>
      </div>
    </div>
    <div class="bba-foot">
      <span class="bba-cnt">${selN ? `<b>${selN}개</b> 선택` : '선택한 계정 없음'}</span>
      <button class="bba-cancel" onclick="bbaClose()">닫기</button>
      <button class="bba-sub" onclick="bbaExpAddFav()" ${favFree ? '' : 'disabled'} title="즐겨찾기 중 아직 편성하지 않은 계정을 모두 추가합니다">★ 즐겨찾기 계정 일괄 추가${favFree ? ` (${favFree})` : ''}</button>
      <button class="bba-ok" onclick="bbaExpAddSel()" ${selN ? '' : 'disabled'}>선택 계정 추가${selN ? ` (${selN})` : ''}</button>
    </div>`, true);
  if (keepFocus) {
    const el = document.getElementById('bba-exp-q');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  }
}
function bbaExpSearch(v) { BBA_EXP.q = v || ''; bbaExpRender(true); }
function bbaExpView(v) { BBA_EXP.view = v; bbaExpRender(); }
function bbaExpToggle(code) { BBA_EXP.sel[code] = !BBA_EXP.sel[code]; bbaExpRender(); }
function bbaExpFav(code) {
  const f = bbaFavs().slice();
  const i = f.indexOf(code);
  if (i >= 0) f.splice(i, 1); else f.push(code);
  bbaFavSet(f);
  bbaExpRender();
}
function bbaExpAddFav() {
  const codes = bbaExpMaster().filter(function (a) { return a.fav && a.state === 'free'; }).map(function (a) { return a.code; });
  if (!codes.length) { bbaToast('추가할 즐겨찾기 계정이 없습니다(모두 편성됐거나 입력 중).'); return; }
  if (bbaWlbBlocked(codes)) return;
  bbaExpAdd(codes);
}
function bbaExpAddSel() {
  const codes = Object.keys(BBA_EXP.sel).filter(function (k) { return BBA_EXP.sel[k]; });
  if (!codes.length) { bbaToast('추가할 계정을 골라 주세요.'); return; }
  if (bbaWlbBlocked(codes)) return;
  bbaExpAdd(codes);
}
// 고른 계정마다 세부계정 행을 준비하고(없으면 0원으로 만듦) 표 맨 위에 월 입력 행을 엽니다
function bbaExpAdd(codes) {
  const F = bbaExpFlow();
  if (!F || typeof BIE_DRAFTS === 'undefined') { bbaToast('경비 입력 행을 열 수 없습니다.'); return; }
  const master = bbaExpMaster();
  const rows = bbaExpRows();
  const n = (typeof EXPENSE_PLAN_MONTHS !== 'undefined') ? EXPENSE_PLAN_MONTHS.length : 0;
  const ctx = (typeof bieCtx === 'function') ? bieCtx() : '';
  const ids = [];
  const lease = [];
  if (typeof bieCapture === 'function') bieCapture();
  codes.forEach(function (code) {
    const a = master.find(function (x) { return x.code === code; });
    if (!a || a.state !== 'free') return;
    let row = a.row;
    if (!row) {
      const mid = bbaExpMids().find(function (x) { return x.name === a.mid; }) || {};
      row = { id: 'exf-a' + code, middleCode: mid.code || '', middleName: a.mid, controlled: a.controlled, code: a.code, name: a.name,
        carried: 0, actual: 0, erpAvailable: a.controlled ? 0 : null, monthly: new Array(n).fill(0) };
      rows.push(row);
    }
    const d = { id: 'd' + (++bieDraftSeq), flow: F, state: { id: row.id }, isNew: true, values: null, err: false, ctx: ctx };
    BIE_DRAFTS.push(d);
    ids.push(d.id);
    if (a.lease) lease.push(a.code);
  });
  bbaClose();
  if (!ids.length) { bbaToast('추가할 수 있는 계정이 없습니다.'); return; }
  renderBudgetPage();
  if (typeof bieFocusRow === 'function') bieFocusRow(ids[ids.length - 1]);
  bbaToast(`${ids.length}개 계정을 표 맨 위에 추가했습니다. 월별 금액을 넣고 표 위 [저장]을 누르세요.`);
  if (lease.length) bbaLeaseOpen(lease);
}

// [＋ 경비 편성] → 계정 추가 팝업 / 기존 행 [수정] 은 원래대로(그 행 아래 월 입력칸)
if (typeof agentExpEdOpenFinal === 'function') {
  var bbaExpEdOpenBefore = agentExpEdOpenFinal;
  agentExpEdOpenFinal = function (id) {
    if (!id) { bbaExpOpen(); return; }
    return bbaExpEdOpenBefore.apply(this, arguments);
  };
}

/* ═══ ② 리스회계처리 대상 안내(AS-IS LeaseAccountingInfo.vue 문구 · 기준 그대로) ═══ */
var BBA_LEASE_ROWS = [
  { code: '706901', name: '승용차량비', yes: '업무용으로 렌트하는 차량, 사무실, 현지숙소 중 계약기간이 1년 초과인 경우', no: '1년 이하 단기계약 제외', span: 3 },
  { code: '711101', name: '사무실임차료' },
  { code: '706904', name: '현지숙소임차관리비' },
  { code: '711150', name: '기타임차료', yes: '창고, 서버공간, 500만 원 초과의 고가 장비/복합기/가구 임대 건 중 계약기간이 1년 초과인 경우', no: '개당 판매가 500만 원 이하의 소액리스 (예: 정수기, 안마기, 비데, 노트북, 태블릿, 빔, 프린터)' },
  { code: '625105', name: 'HW 사용료(임차료)', yes: '판매가격이 개당 500만 원 초과이고 계약기간이 1년 초과인 경우', no: '판매가격 개당 500만 원 이하이거나 1년 이하 단기 제외' },
  { code: '720150', name: '기타광고선전비', yes: '1년 초과 옥외 전광판 광고 등', no: '웹 사이트 배너광고, 1년 이하 단기 제외' },
  { code: '726301', name: '지급수수료', yes: '실체가 있는 자산(500만 원 초과)을 1년을 초과하여 임차하는 계약일 경우', no: '1회성 비용이나 단순 서비스 수수료' },
];
function bbaLeaseOpen(codes) {
  const pick = codes || [];
  const names = BBA_LEASE_ROWS.filter(function (r) { return pick.indexOf(r.code) >= 0; }).map(function (r) { return r.name; });
  bbaOpen(`
    <div class="bba-head">
      <div><strong>리스회계처리 대상 확인</strong>
        <span>${names.length ? `추가한 계정 중 <b>${bbaEsc(names.join(' · '))}</b>은(는) 리스회계처리 대상인지 확인이 필요합니다.` : '비용의 성격이 리스회계처리 대상인지 확인이 필요합니다.'}</span></div>
      <button class="bba-x" onclick="bbaClose()" title="닫기">✕</button>
    </div>
    <div class="bba-body">
      <div class="bba-lease-box">
        <b>아래 기준에 해당하면 재무담당(구 회계팀)에 계약서 등 관련 정보를 보내 주세요.</b>
        <ul>
          <li>현업은 기존과 같이 AP 처리하면 되며, 관련 회계처리는 재무담당 부서에서 진행합니다.</li>
          <li>리스회계 대상: 당사가 '식별되는 자산'을 사용료를 내고, 자산의 사용통제권을 일정 기간 이전받는 계약 (예: 사무실, 차량 렌트 등)</li>
          <li>단, 판매단가가 500만 원 이하이거나 계약기간이 1년 이하인 경우에는 제외할 수 있습니다.</li>
        </ul>
      </div>
      <div class="bba-tbl-wrap free">
        <table class="bba-tbl lease">
          <thead><tr><th>계정번호</th><th>계정명</th><th>리스회계처리 대상</th><th>리스회계 대상 아님</th></tr></thead>
          <tbody>${BBA_LEASE_ROWS.map(function (r) {
            const me = pick.indexOf(r.code) >= 0;
            return `
            <tr class="${me ? 'me' : ''}">
              <td class="code">${r.code}</td>
              <td><b>${bbaEsc(r.name)}</b>${me ? '<i class="bba-mine">추가한 계정</i>' : ''}</td>
              ${r.yes ? `<td ${r.span ? `rowspan="${r.span}"` : ''}>${bbaEsc(r.yes)}</td><td ${r.span ? `rowspan="${r.span}"` : ''}>${bbaEsc(r.no)}</td>` : ''}
            </tr>`; }).join('')}</tbody>
        </table>
      </div>
    </div>
    <div class="bba-foot">
      <button class="bba-ok" onclick="bbaClose()">확인</button>
    </div>`, true);
}


/* ═══ ③ 경비 가용예산 — 중분류(중계정) 줄로 옮김 · [가용예산 조회] 팝업 (2026.12.23) ═══════════
   AS-IS: 가용예산은 중계정 단위입니다(AvailableBudget.vue — 중계정 · 가용예산 · 차이(B-A)를 중계정마다 한 칸으로 합침).
     · 세부계정(상세) 표의 'ERP 가용' 칸은 빼고, 중분류 줄에 '가용예산' 칸을 둡니다(비통제 중분류는 '비통제').
     · 표 위에 [가용예산 조회] 버튼 — AS-IS 경비 자원계획 [가용예산조회]와 같은 칸의 팝업을 엽니다(권한 · 편집 모드와 상관없이 보임).
   공유 렌더러(budget-agent-console.js renderAgentExpenseDetailFinal)는 고치지 않고, 그린 HTML을 바깥에서 고칩니다.
   inline-edit(입력 행) · 반영 줄이 이미 칸 수(colspan)를 정해 두므로, 칸을 빼고 넣을 때 colspan 도 함께 맞춥니다. */
function bbaMidCtl(name) {
  const m = bbaExpMids().find(function (x) { return x.name === name; });
  return m ? m.control === '통제' : false;
}
function bbaRowPlan(r) { return (r.monthly || []).reduce(function (t, v) { return t + Number(v || 0); }, 0); }
// 중계정 묶음 — 가용예산 = 묶음 안 세부계정 가용예산 합(같은 중계정은 한 통을 함께 씀)
function bbaAvailGroups() {
  const out = [];
  bbaExpRows().forEach(function (r) {
    let g = out.find(function (x) { return x.name === r.middleName; });
    if (!g) {
      const mid = bbaExpMids().find(function (x) { return x.name === r.middleName; }) || {};
      g = { name: r.middleName, code: r.middleCode || mid.code || '', ctl: bbaMidCtl(r.middleName), avail: 0, before: 0, now: 0, rows: [] };
      out.push(g);
    }
    const a = { code: r.code, name: r.name, avail: Number(r.erpAvailable || 0), before: Number(r.carried || 0), now: bbaRowPlan(r) };
    g.rows.push(a);
    g.avail += a.avail; g.before += a.before; g.now += a.now;
  });
  out.forEach(function (g) { g.diff = g.now - g.before; g.over = g.ctl && g.diff > g.avail; });
  return out;
}
function bbaWon(v) { return (typeof fmt === 'function' ? fmt(v) : String(v)) + '원'; }
function bbaSpan(row) { return Array.prototype.reduce.call(row.cells, function (t, c) { return t + (c.colSpan || 1); }, 0); }

function bbaAvailTransform(html) {
  if (typeof document === 'undefined' || !html) return html;
  const t = document.createElement('template');
  t.innerHTML = html;
  const main = t.content.querySelector('table.agex');
  if (!main || !main.tHead || !main.tHead.rows[0]) return html;

  // (1) 세부계정 표 — 'ERP 가용' 칸 빼기
  Array.prototype.forEach.call(main.querySelectorAll('table.agos-lines'), function (tb) {
    if (!tb.tHead || !tb.tHead.rows[0]) return;
    const hs = Array.prototype.slice.call(tb.tHead.rows[0].cells);
    const k = hs.findIndex(function (c) { return c.textContent.trim() === 'ERP 가용'; });
    if (k < 0) return;
    const n = hs.length;
    Array.prototype.forEach.call(tb.rows, function (r) {
      if (r.cells.length === n && !Array.prototype.some.call(r.cells, function (c) { return c.colSpan > 1; })) r.deleteCell(k);
      else Array.prototype.forEach.call(r.cells, function (c) { if (c.colSpan === n) c.colSpan = n - 1; });
    });
  });

  // (2) 중분류 표 — '상태' 앞에 '가용예산' 칸
  const hr = main.tHead.rows[0];
  const hs = Array.prototype.slice.call(hr.cells);
  const k = hs.findIndex(function (c) { return c.textContent.trim() === '상태'; });
  if (k < 0) return t.innerHTML;
  const oldN = bbaSpan(hr);
  const th = document.createElement('th');
  th.className = 'num';
  th.textContent = '가용예산';
  hr.insertBefore(th, hs[k]);
  const G = bbaAvailGroups();
  let tot = 0;
  Array.prototype.forEach.call(main.rows, function (r) {
    if (r === hr) return;
    if (r.classList.contains('agex-row')) {
      const m = String(r.getAttribute('onclick') || '').match(/agentExpToggleFinal\('(.*)'\)/);
      const name = m ? m[1].replace(/&amp;/g, '&') : '';
      const g = G.find(function (x) { return x.name === name; });
      const td = document.createElement('td');
      td.className = 'num bba-av';
      if (!g || !g.ctl) td.innerHTML = '<span class="bba-av-nc">비통제</span>';
      else {
        tot += g.avail;
        td.innerHTML = `<b>${bbaWon(g.avail)}</b>${g.over ? `<span class="bba-av-over">차이 ${bbaWon(g.diff)} 초과</span>` : ''}`;
      }
      r.insertBefore(td, r.cells[k] || null);
      return;
    }
    if (bbaSpan(r) !== oldN) return;
    const wide = Array.prototype.find.call(r.cells, function (c) { return c.colSpan > 1; });
    if (wide) { wide.colSpan += 1; return; }
    const td = document.createElement('td');
    td.className = 'num bba-av';
    if (/^\s*합계/.test(r.cells[0] ? r.cells[0].textContent : '')) td.innerHTML = '<b data-bba-avtot></b>';
    r.insertBefore(td, r.cells[k] || null);
  });
  const totCell = main.querySelector('[data-bba-avtot]');
  if (totCell) { totCell.textContent = bbaWon(tot); totCell.removeAttribute('data-bba-avtot'); }

  // (3) 표 위 [가용예산 조회]
  const bar = t.content.querySelector('.agex-bar');
  if (bar && !bar.querySelector('.bba-av-btn')) {
    const b = document.createElement('button');
    b.className = 'aglb-add bba-av-btn';
    b.setAttribute('onclick', 'bbaAvailOpen()');
    b.textContent = '가용예산 조회';
    const add = Array.prototype.find.call(bar.querySelectorAll('button'), function (x) { return /agentExpEdOpenFinal/.test(x.getAttribute('onclick') || ''); });
    if (add) bar.insertBefore(b, add); else bar.appendChild(b);
  }
  return t.innerHTML;
}
if (typeof renderAgentExpenseDetailFinal === 'function') {
  var bbaExpDetailBefore = renderAgentExpenseDetailFinal;
  renderAgentExpenseDetailFinal = function () {
    const html = bbaExpDetailBefore.apply(this, arguments);
    try { return bbaAvailTransform(html); } catch (e) { return html; }
  };
}

// [수정] 입력 칸 머리 — 'ERP 가용(세부계정)' 대신 중분류 가용예산을 보입니다(가용예산은 중계정 단위)
if (typeof renderAgentExpEdPopFinal === 'function') {
  var bbaExpEdPopBefore = renderAgentExpEdPopFinal;
  renderAgentExpEdPopFinal = function () {
    const html = bbaExpEdPopBefore.apply(this, arguments);
    const id = (typeof agentExpEdFinal !== 'undefined' && agentExpEdFinal) ? agentExpEdFinal.id : '';
    const row = id ? bbaExpRows().find(function (r) { return r.id === id; }) : null;
    const g = row ? bbaAvailGroups().find(function (x) { return x.name === row.middleName; }) : null;
    if (!html || !g) return html;
    return html.replace(/통제 계정 · ERP 가용 [\d,]+원/, '통제 계정 · 중분류 가용예산 ' + bbaWon(g.avail));
  };
}

// [가용예산 조회] 팝업 — AS-IS AvailableBudget.vue 칸 그대로: 중계정 · 계정코드 · 계정명 · 가용예산 · 이전예산(A) · 현재예산(B) · 차이(B-A)
//   중계정 · 가용예산 · 차이(B-A)는 중계정마다 한 칸으로 합칩니다. 통제 중계정 중 금액이 있는 세부계정만 보입니다(목업 기준 — 제 해석).
function bbaAvailOpen() {
  const G = bbaAvailGroups().filter(function (g) { return g.ctl; }).map(function (g) {
    const rows = g.rows.filter(function (a) { return a.before || a.now || a.avail; });
    return Object.assign({}, g, { rows: rows });
  }).filter(function (g) { return g.rows.length; });
  const body = G.map(function (g) {
    const n = g.rows.length;
    return g.rows.map(function (a, i) {
      return `
        <tr class="${i === 0 ? 'bba-av-first' : ''}">
          ${i === 0 ? `<td rowspan="${n}"><b>${bbaEsc(g.name)}</b></td>` : ''}
          <td class="code">${bbaEsc(a.code)}</td>
          <td>${bbaEsc(a.name)}</td>
          ${i === 0 ? `<td rowspan="${n}" class="n"><b>${bbaWon(g.avail)}</b></td>` : ''}
          <td class="n">${bbaWon(a.before)}</td>
          <td class="n">${bbaWon(a.now)}</td>
          ${i === 0 ? `<td rowspan="${n}" class="n ${g.over ? 'bba-av-bad' : ''}"><b>${bbaWon(g.diff)}</b>${g.over ? '<span class="bba-av-over">가용예산 초과</span>' : ''}</td>` : ''}
        </tr>`;
    }).join('');
  }).join('');
  bbaOpen(`
    <div class="bba-head">
      <div><strong>가용예산 조회</strong>
        <span>각 중계정별 차이금액(현재예산 − 이전예산)이 가용예산금액을 넘지 않아야 합니다.</span></div>
      <button class="bba-x" onclick="bbaClose()" title="닫기">✕</button>
    </div>
    <div class="bba-body">
      <div class="bba-tbl-wrap tall">
        <table class="bba-tbl bba-av-tbl">
          <thead><tr><th>중계정</th><th>계정코드</th><th>계정명</th><th class="n">가용예산</th><th class="n">이전예산(A)</th><th class="n">현재예산(B)</th><th class="n">차이(B-A)</th></tr></thead>
          <tbody>${body || '<tr><td colspan="7" class="bba-none">조회할 가용예산이 없습니다.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
    <div class="bba-foot">
      <button class="bba-cancel" onclick="bbaClose()">닫기</button>
    </div>`, true);
}

/* ── 스타일(이 화면 전용 · bba- 접두사) ─────────────────────────────── */
(function bbaInjectStyle() {
  if (typeof document === 'undefined' || !document.head || document.getElementById('bba-style')) return;
  const st = document.createElement('style');
  st.id = 'bba-style';
  st.textContent = `
  .bba-dim { position:fixed; inset:0; z-index:120; display:flex; align-items:center; justify-content:center;
    background:rgba(15,23,42,.42); padding:20px; }
  .bba-pop { width:min(620px,100%); max-height:calc(100vh - 40px); display:flex; flex-direction:column; background:#fff;
    border:1px solid #e2e8f0; border-radius:16px; box-shadow:0 24px 60px -28px rgba(15,23,42,.5); overflow:hidden; }
  .bba-pop.wide { width:min(980px,100%); }
  .bba-head { display:flex; align-items:flex-start; gap:12px; padding:18px 22px; border-bottom:1px solid #eef2f7; }
  .bba-head strong { display:block; font-size:18px; font-weight:800; color:#0f172a; }
  .bba-head span { display:block; margin-top:4px; font-size:14px; color:#64748b; line-height:1.55; }
  .bba-head span b { color:#0f172a; }
  .bba-x { margin-left:auto; border:0; background:transparent; color:#94a3b8; font-size:18px; cursor:pointer; padding:2px 6px; }
  .bba-body { flex:1 1 auto; min-height:0; overflow-y:auto; padding:18px 22px; }
  .bba-foot { display:flex; align-items:center; justify-content:flex-end; gap:8px; padding:14px 22px; border-top:1px solid #eef2f7; background:#fbfcfe; }
  .bba-foot button { border-radius:10px; padding:10px 18px; font:inherit; font-size:14.5px; font-weight:700; cursor:pointer; }
  .bba-foot button:disabled { opacity:.45; cursor:not-allowed; }
  .bba-cnt { margin-right:auto; font-size:14px; color:#64748b; }
  .bba-cnt b { color:#0f172a; }
  .bba-ok { border:1px solid #2563eb; background:#2563eb; color:#fff; }
  .bba-ok:not(:disabled):hover { background:#1d4ed8; }
  .bba-sub { border:1px solid #f59e0b; background:#fffbeb; color:#92400e; }
  .bba-sub:not(:disabled):hover { background:#fef3c7; }
  .bba-cancel { border:1px solid #cbd5e1; background:#fff; color:#475569; }
  .bba-tbl-wrap { border:1px solid #e2e8f0; border-radius:12px; overflow:auto; max-height:340px; }
  .bba-tbl-wrap.tall { max-height:420px; }
  .bba-tbl { width:100%; border-collapse:collapse; font-size:14px; }
  .bba-tbl th { position:sticky; top:0; z-index:1; background:#f1f5f9; color:#475569; font-size:13px; font-weight:700; text-align:left;
    padding:10px 12px; border-bottom:1px solid #e2e8f0; white-space:nowrap; }
  .bba-tbl td { padding:10px 12px; border-bottom:1px solid #f1f5f9; color:#334155; vertical-align:middle; font-size:14px !important; }
  .bba-tbl tr:last-child td { border-bottom:0; }
  .bba-tbl .c { text-align:center; }
  .bba-tbl .n { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .bba-tbl .code { color:#64748b; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .bba-tbl b { color:#0f172a; font-weight:700; }
  .bba-tbl.pick tbody tr { cursor:pointer; }
  .bba-tbl.pick tbody tr:hover td { background:#f8fafc; }
  .bba-tbl.pick tbody tr.on td { background:#eff6ff; }
  .bba-tbl.pick tbody tr.off { cursor:default; }
  .bba-tbl.pick tbody tr.off td { color:#94a3b8; background:#fff; }
  .bba-tbl.pick tbody tr.off b { color:#94a3b8; }
  .bba-tbl input[type=checkbox] { width:17px; height:17px; cursor:pointer; }
  .bba-tbl-wrap.free { max-height:none; }
  .bba-tbl.lease td { line-height:1.55; }
  .bba-tbl.lease td:nth-child(2) { white-space:nowrap; }
  .bba-tbl.lease td[rowspan], .bba-tbl.lease tr:not(:has(td[rowspan])) td:nth-child(n+3) { width:36%; }
  .bba-tbl.lease tr.me > td:nth-child(-n+2) { background:#fffbeb; }
  .bba-st { display:inline-block; border-radius:999px; padding:2px 9px; font-size:12.5px; font-weight:700; background:#f1f5f9; color:#64748b; white-space:nowrap; }
  .bba-st.ok { background:#ecfdf5; color:#047857; }
  .bba-st.draft { background:#eff6ff; color:#1d4ed8; }
  .bba-star { border:0; background:none; font-size:19px; line-height:1; color:#cbd5e1; cursor:pointer; padding:2px 6px; }
  .bba-star.on { color:#f59e0b; }
  .bba-star:hover { color:#f59e0b; }
  .bba-lease, .bba-mine { display:inline-block; margin-left:7px; font-style:normal; font-size:12px; font-weight:700; border-radius:6px; padding:1px 7px; }
  .bba-lease { background:#f1f5f9; color:#64748b; }
  .bba-mine { background:#fef3c7; color:#92400e; }
  .bba-ctl { margin-left:6px; font-size:12px; color:#94a3b8; }
  .bba-none { text-align:center; color:#94a3b8; padding:28px 12px !important; }
  .bba-tools { display:flex; gap:10px; align-items:center; margin-bottom:12px; }
  .bba-search { flex:1 1 auto; border:1px solid #cbd5e1; border-radius:10px; padding:9px 13px; font:inherit; font-size:14.5px; }
  .bba-search:focus { outline:none; border-color:#2563eb; }
  .bba-seg { display:flex; border:1px solid #cbd5e1; border-radius:10px; overflow:hidden; flex:0 0 auto; }
  .bba-seg button { border:0; background:#fff; color:#475569; padding:9px 14px; font:inherit; font-size:14px; font-weight:700; cursor:pointer; white-space:nowrap; }
  .bba-seg button + button { border-left:1px solid #cbd5e1; }
  .bba-seg button.on { background:#0f172a; color:#fff; }
  .bba-note { margin:12px 0 0; font-size:13.5px; color:#64748b; line-height:1.6; }
  .bba-lease-box { border:1px solid #fde68a; background:#fffbeb; border-radius:12px; padding:13px 16px; margin-bottom:14px; }
  .bba-lease-box b { font-size:15px; color:#78350f; }
  .bba-lease-box ul { margin:8px 0 0; padding-left:18px; font-size:14px; color:#57534e; line-height:1.7; }
  .bba-rule { margin-top:10px; border:1px solid #e2e8f0; background:#f8fafc; border-radius:10px; padding:10px 14px; }
  .bba-rule p { margin:0; font-size:13.5px; color:#475569; line-height:1.7; }
  .bba-rule b { color:#0f172a; margin-right:6px; }
  td.bba-av { white-space:nowrap; }
  .bba-av-nc { color:#64748b; font-size:13.5px; font-weight:600; }
  .bba-av-over { display:block; margin-top:2px; font-size:12.5px; font-weight:700; color:#dc2626; }
  .bba-av-tbl td[rowspan] { background:#fbfcfe; border-right:1px solid #eef2f7; }
  .bba-av-tbl tr.bba-av-first td { border-top:1px solid #e2e8f0; }
  .bba-av-tbl tbody tr:first-child td { border-top:0; }
  .bba-av-tbl td.bba-av-bad b { color:#dc2626; }
  @media (max-width:720px) { .bba-tools { flex-wrap:wrap; } }`;
  document.head.appendChild(st);
})();
