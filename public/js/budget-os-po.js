// ═══════════════════════════════════════════════════════════════════════════
//  수행원가 > 원가조정 > 외주비 — 구매계획 등록: 분기 / 월별 선택                작성: 남주
// ───────────────────────────────────────────────────────────────────────────
// AI GUIDE: 업체 행 아래 [+ 구매계획] 입력(renderAgentOsPoPopFinal · agentOsPoSaveFinal)을 다시 정의합니다.
//   - [분기 | 월별] 단위를 고르고 기간 버튼을 하나 고르면(한 번에 하나 — 다른 걸 누르면 바뀜) 계획 시작 · 종료일에
//     그 기간이 기본값으로 들어갑니다. 날짜는 그대로 고칠 수 있고, 저장은 날짜 칸 값 기준입니다.
//   - 이미 구매계획이 있는 기간은 ✓ 표시만 하고 고를 수 있습니다(같은 기간에 계획 추가 가능 — 이전엔 disabled).
//   - 금액 기본값 = 등록 가능 금액. 금액을 직접 고치면(agos-po-touched=1) 기간을 바꿔도 금액은 그대로.
//   - 팝업(.agv-pop)과 표 안 입력 행(budget-inline-edit.js · tr.bie-row) 어디서든 같은 함수로 동작합니다(id 대신 data-oid 도 찾음).
//   - [2026.11.25] 실투입대상 외주비 표 위 [업체별 소계 보기] — 켜면 업체별로 모으고 업체마다 소계 줄(엑셀 부분합 모양).
//   공유 파일(budget-agent-console.js)은 고치지 않습니다. budget-agent-console.js 뒤에 로드합니다.
// ═══════════════════════════════════════════════════════════════════════════

/* ── 기간 목록 ─────────────────────────────────────────────────────────── */
function bopZ(n) { return ('0' + n).slice(-2); }
function bopOverlap(v, from, to) {
  return (v.pos || []).some(function (x) { return x.start && x.end && x.start <= to && x.end >= from; });
}
// 업체 전체기간과 겹치는 분기(q) · 달(m) — { key, label, year, from, to, taken }
function bopPeriods(v, unit) {
  const out = [];
  if (!v || !v.start || !v.end) return out;
  const y0 = Number(v.start.slice(0, 4)), y1 = Number(v.end.slice(0, 4));
  const multi = y0 !== y1;
  for (let y = y0; y <= y1; y++) {
    const n = unit === 'm' ? 12 : 4;
    for (let k = 1; k <= n; k++) {
      const m1 = unit === 'm' ? k : k * 3 - 2, m2 = unit === 'm' ? k : k * 3;
      const ps = y + '-' + bopZ(m1) + '-01';
      const pe = y + '-' + bopZ(m2) + '-' + bopZ(new Date(y, m2, 0).getDate());
      const from = ps < v.start ? v.start : ps, to = pe > v.end ? v.end : pe;
      if (from > to) continue;
      out.push({
        key: unit === 'm' ? y + '-' + bopZ(k) : y + 'Q' + k,
        label: unit === 'm' ? k + '월' : (multi ? String(y).slice(2) + '년 ' : '') + k + '분기',
        year: y, from: from, to: to, taken: bopOverlap(v, from, to),
      });
    }
  }
  return out;
}
// 원래 이름도 맞춰 둡니다(다른 코드가 분기 목록을 부를 때 ✓ 정보 포함)
agentOsQuartersFinal = function (v) { return bopPeriods(v, 'q'); };

/* ── 입력 칸 찾기(팝업 · 표 안 행 공통) ───────────────────────────────── */
function bopBox(el) { return el ? (el.closest('tr.bie-row') || el.closest('.agv-pop')) : null; }
function bopEl(box, k) { return box ? (box.querySelector('[data-oid="' + k + '"]') || box.querySelector('#' + k)) : null; }

/* ── 동작 ──────────────────────────────────────────────────────────────── */
function bopMulti(box) { return (bopEl(box, 'agos-po-multi') || {}).value === '1'; }
// [분기 | 월별] 전환 — 다른 단위에서 고른 기간은 풉니다(날짜 칸은 그대로)
function agentOsPoUnitFinal(btn, unit) {             // crud N
  const box = bopBox(btn);
  if (!box) return;
  const qs = box.querySelector('.agos-qs');
  if (qs) qs.setAttribute('data-unit', unit);
  const u = bopEl(box, 'agos-po-unit');
  if (u) u.value = unit;
  box.querySelectorAll('.agos-unit button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-unit') === unit); });
  box.querySelectorAll('.agos-q.on').forEach(function (b) { b.classList.remove('on'); });
  bopSync(box);
}
// [여러 기간 한 번에] 켜기/끄기 — 켜면 기간을 여러 개 골라 같은 금액으로 한 번에 등록(2026.11.16). 끄면 처음 고른 하나만 남김
function agentOsPoMultiFinal(btn) {                   // crud N
  const box = bopBox(btn);
  if (!box) return;
  const m = bopEl(box, 'agos-po-multi');
  const on = !(m && m.value === '1');
  if (m) m.value = on ? '1' : '';
  btn.classList.toggle('on', on);
  if (!on) {
    const picked = Array.prototype.slice.call(box.querySelectorAll('.agos-q.on'));
    picked.slice(1).forEach(function (b) { b.classList.remove('on'); });
    if (picked[0]) bopFillDates(box, picked[0]);
  }
  bopSync(box);
}
function bopFillDates(box, btn) {
  const st = bopEl(box, 'agos-po-start'), en = bopEl(box, 'agos-po-end');
  if (st) st.value = btn.getAttribute('data-from');
  if (en) en.value = btn.getAttribute('data-to');
}
// 기간 버튼 — 기본은 하나만(고르면 날짜 기본값, 고칠 수 있음). [여러 기간 한 번에]를 켜면 여러 개
function agentOsPoPickFinal(btn) {                   // crud N
  const box = bopBox(btn);
  if (!box) return;
  const was = btn.classList.contains('on');
  if (bopMulti(box)) {
    btn.classList.toggle('on', !was);
  } else {
    box.querySelectorAll('.agos-q.on').forEach(function (b) { b.classList.remove('on'); });
    if (!was) { btn.classList.add('on'); bopFillDates(box, btn); }
  }
  bopSync(box);
}
// 금액을 직접 고치면 그 뒤로 기본값을 넣지 않습니다
function agentOsPoAmtFinal(el) {                     // crud N
  const box = bopBox(el);
  const t = bopEl(box, 'agos-po-touched');
  if (t) t.value = '1';
  bopSync(box);
}
// 날짜 · 금액 기본값 · 안내 문구
//   하나: 날짜 칸에 그 기간(고칠 수 있음), 금액 = 등록 가능 금액
//   여러 개(2개 이상): 기간마다 한 건씩 등록 → 위 날짜 칸 대신 "기간마다 날짜 줄"(기본값 = 그 기간, 줄마다 고칠 수 있음, 2026.11.16),
//                      금액 = 등록 가능 금액 ÷ 개수(만원 내림)
function bopSync(box) {
  if (!box) return;
  const qs = box.querySelector('.agos-qs');
  const on = Array.prototype.slice.call(box.querySelectorAll('.agos-q.on'));
  const n = on.length, many = bopMulti(box) && n > 1;
  const unitName = (qs && qs.getAttribute('data-unit') === 'm') ? '달' : '분기';
  const st = bopEl(box, 'agos-po-start'), en = bopEl(box, 'agos-po-end'), amt = bopEl(box, 'agos-po-amount');
  bopShowDates(box, !many);
  if (many) bopRenderSpans(box, on, null);
  else {
    bopRenderSpans(box, [], null);
    if (n === 1 && bopMulti(box)) bopFillDates(box, on[0]);
  }
  const room = Number(qs && qs.getAttribute('data-room')) || 0;
  const touched = (bopEl(box, 'agos-po-touched') || {}).value === '1';
  if (amt && !touched && room) amt.value = many ? (Math.floor(room / n / 10000) * 10000 || Math.floor(room / n)) : room;
  const a = Math.abs(parseBudgetAmount((amt || {}).value || 0));
  const total = many ? a * n : a;
  const lab = bopEl(box, 'agos-po-amt-lab');
  if (lab) lab.textContent = many ? unitName + '별 금액(원) — 고른 ' + n + '개 ' + unitName + '에 같은 금액으로 등록' : '계획 금액(원)';
  const hint = bopEl(box, 'agos-po-hint');
  if (hint) {
    const over = !!(room && total > room);
    hint.textContent = many
      ? '합계 ' + fmt(total) + '원 = ' + fmt(a) + '원 × ' + n + '개 ' + unitName + (over ? ' · 등록 가능 ' + fmt(room) + '원 초과' : '')
      : over ? '등록 가능 ' + fmt(room) + '원을 넘습니다'
      : n ? on[0].textContent.replace('✓', '').trim() + ' 기간을 넣었습니다 — 날짜는 고칠 수 있습니다' : '';
    hint.classList.toggle('over', over);
  }
}
// 날짜 칸 하나 숨기기 — 입력칸과 그 이름표만(표 안 행에서는 기간별 날짜 줄이 같은 이름표 묶음에 들어가므로 묶음째 숨기지 않음)
function bopHideDate(x, hide, elementOnly) {
  const wrap = x.closest('label');
  const own = !elementOnly && wrap && !wrap.querySelector('.agos-spans');
  if (own) { wrap.style.display = hide ? 'none' : ''; return; }
  x.style.display = hide ? 'none' : '';
  const cap = x.previousElementSibling;
  if (cap && cap.tagName === 'SPAN') cap.style.display = hide ? 'none' : '';
}
// 위 시작일 · 종료일 칸 보이기/숨기기(여러 기간일 땐 기간마다 날짜 줄을 대신 보여 줌)
function bopShowDates(box, show) {
  [bopEl(box, 'agos-po-start'), bopEl(box, 'agos-po-end')].forEach(function (x) {
    if (!x) return;
    x.disabled = false;
    bopHideDate(x, !show);
  });
}
// 기간마다 날짜 줄 — 입력칸은 data-oid(agos-sp-f-{기간} · agos-sp-t-{기간})로 표 안 행 입력값 저장 · 복원에 실림
//   values: 다시 그릴 때 복원할 값(표 안 행). 없으면 지금 화면의 줄 값을 유지하고, 새 기간은 그 기간으로 채움
function bopRenderSpans(box, on, values, noId) {
  const host = bopEl(box, 'agos-po-spans');
  if (!host) return;
  if (!on.length) { host.innerHTML = ''; host.style.display = 'none'; return; }
  const keep = {};
  host.querySelectorAll('input[data-oid]').forEach(function (i) { keep[i.getAttribute('data-oid')] = i.value; });
  const src = values || keep;
  const inRow = noId || (box.matches && box.matches('tr.bie-row')) || (box.closest && !!box.closest('tr.bie-row'));
  const inp = function (k, val, min, max) {
    return '<input type="date" data-oid="' + k + '"' + (inRow ? '' : ' id="' + k + '"') + ' value="' + val + '" min="' + min + '" max="' + max + '">';
  };
  host.style.display = '';
  host.innerHTML = '<span class="agos-spans-cap">기간마다 날짜(기본값 = 그 기간 · 고칠 수 있음)</span>'
    + on.map(function (b) {
      const q = b.getAttribute('data-q'), f0 = b.getAttribute('data-from'), t0 = b.getAttribute('data-to');
      const fk = 'agos-sp-f-' + q, tk = 'agos-sp-t-' + q;
      return '<div class="agos-span"><b>' + b.textContent.replace('✓', '').trim() + '</b>'
        + '<span class="f">' + inp(fk, src[fk] || f0, f0.slice(0, 4) + '-01-01', t0.slice(0, 4) + '-12-31') + '</span>'
        + '<span class="t"><i>~</i>' + inp(tk, src[tk] || t0, f0.slice(0, 4) + '-01-01', t0.slice(0, 4) + '-12-31') + '</span></div>';
    }).join('');
}
// 표 안 행이 다시 그려진 뒤(입력값 복원 후) 단위 · 여러 기간 · 기간별 날짜 줄을 맞춥니다 — budget-inline-edit.js bieApplyValues 가 부릅니다
function bopRestore(pop, values) {
  const u = bopEl(pop, 'agos-po-unit');
  const qs = pop.querySelector('.agos-qs');
  if (!qs || !u) return;
  const unit = u.getAttribute('value') || u.value || 'q';
  qs.setAttribute('data-unit', unit);
  pop.querySelectorAll('.agos-unit button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-unit') === unit); });
  const m = bopEl(pop, 'agos-po-multi');
  const multi = !!m && (m.getAttribute('value') || m.value) === '1';
  const mb = pop.querySelector('.agos-multi');
  if (mb) mb.classList.toggle('on', multi);
  const on = Array.prototype.slice.call(pop.querySelectorAll('.agos-q.on'));
  if (multi && on.length > 1) {
    [bopEl(pop, 'agos-po-start'), bopEl(pop, 'agos-po-end')].forEach(function (x) { if (x) bopHideDate(x, true, true); });   // 표 안 행으로 옮기기 전 — 입력칸 · 이름표에 직접
    bopRenderSpans(pop, on, values || {}, true);
  }
  const hint = bopEl(pop, 'agos-po-hint');
  if (hint) hint.textContent = '';
}

/* ── 입력 양식 ─────────────────────────────────────────────────────────── */
renderAgentOsPoPopFinal = function () {
  const e = agentOsPoEdFinal;
  const v = e ? agentOsFindVendorFinal(e.vid) : null;
  if (!v || agentAiSheetFinal !== '외주비') return '';
  bopInjectStyle();
  const x = e.i >= 0 ? v.pos[e.i] : null;
  const others = (v.pos || []).reduce(function (t, y, k) { return t + (k === e.i ? 0 : (y.amount || 0)); }, 0);
  const room = Math.max((v.budget || 0) - others, 0);
  const d = x ? { from: x.start, to: x.end } : agentOsNextQuarterFinal(v);
  const btns = function (unit) {
    const list = bopPeriods(v, unit);
    const years = [];
    list.forEach(function (p) { if (years.indexOf(p.year) < 0) years.push(p.year); });
    return years.map(function (y) {
      const ps = list.filter(function (p) { return p.year === y; });
      return '<div class="agos-qrow">' + (unit === 'm' && years.length > 1 ? '<b>' + String(y).slice(2) + '년</b>' : '')
        + ps.map(function (p) {
          return '<button type="button" class="agos-q' + (p.taken ? ' taken' : '') + '" data-q="' + p.key + '" data-unit="' + unit + '"'
            + ' data-from="' + p.from + '" data-to="' + p.to + '"'
            + (p.taken ? ' title="이미 구매계획이 있는 기간입니다(추가 등록 가능)"' : '')
            + ' onclick="agentOsPoPickFinal(this)">' + p.label + (p.taken ? ' <i>✓</i>' : '') + '</button>';
        }).join('') + '</div>';
    }).join('');
  };
  const picker = x ? '' : `
    <div class="agos-qs" data-unit="q" data-room="${room}">
      <div class="agos-qhead">
        <span>기간을 고르면 계획 시작 · 종료일이 채워집니다(고칠 수 있음)</span>
        <div class="agos-unit" role="tablist" aria-label="기간 단위">
          <button type="button" class="on" data-unit="q" onclick="agentOsPoUnitFinal(this,'q')">분기</button>
          <button type="button" data-unit="m" onclick="agentOsPoUnitFinal(this,'m')">월별</button>
        </div>
        <button type="button" class="agos-multi" onclick="agentOsPoMultiFinal(this)"
          title="켜면 기간을 여러 개 골라 기간마다 같은 금액으로 한 번에 등록합니다">여러 기간 한 번에</button>
      </div>
      <div class="agos-plist" data-unit="q">${btns('q')}</div>
      <div class="agos-plist" data-unit="m">${btns('m')}</div>
      <input type="hidden" id="agos-po-unit" value="q"><input type="hidden" id="agos-po-touched" value=""><input type="hidden" id="agos-po-multi" value="">
    </div>`;
  return `
    <div class="agv-pop-dim" onclick="if(event.target===this)agentOsPoCloseFinal()">
      <div class="agv-pop" role="dialog" aria-modal="true" aria-label="구매계획 ${x ? '수정' : '등록'}">
        <div class="agv-pop-head">
          <div>
            <strong>${escHtml(v.vendor)} 구매계획 ${x ? '수정' : '등록'}</strong>
            <span>등록 가능 금액 ${fmt(room)}원 (전체기간 예산 ${fmt(v.budget || 0)}원 · ${escHtml(v.start || '')} ~ ${escHtml(v.end || '')})</span>
          </div>
          <button class="agv-pop-x" onclick="agentOsPoCloseFinal()">✕</button>
        </div>
        <div class="agv-pop-body">
          ${picker}
          <div class="aglb-form">
            <label><span>계획 시작일</span><input id="agos-po-start" type="date" value="${escHtml(d.from || '')}"
              min="${escHtml(v.start || '')}" max="${escHtml(v.end || '')}"></label>
            <label><span>계획 종료일</span><input id="agos-po-end" type="date" value="${escHtml(d.to || '')}"
              min="${escHtml(v.start || '')}" max="${escHtml(v.end || '')}"></label>
            <div id="agos-po-spans" class="agos-spans wide" style="display:none"></div>
            <label class="wide"><span id="agos-po-amt-lab">계획 금액(원)</span><input id="agos-po-amount" inputmode="numeric"
              value="${x ? (x.amount || 0) : room}" placeholder="예: 12000000" oninput="agentOsPoAmtFinal(this)">
              <em id="agos-po-hint" class="agos-po-hint"></em></label>
          </div>
        </div>
        <div class="agv-pop-foot">
          <button class="agv-ok" onclick="agentOsPoSaveFinal()">${x ? '수정 저장' : '저장'}</button>
          <button class="agv-cancel" onclick="agentOsPoCloseFinal()">닫음</button>
        </div>
      </div>
    </div>`;
};

/* ── 저장 — 계획 시작 · 종료일 칸 기준(기간 버튼은 날짜 기본값만 넣음) ─────────── */
agentOsPoSaveFinal = function () {
  const e = agentOsPoEdFinal;
  const v = e ? agentOsFindVendorFinal(e.vid) : null;
  if (!v) return;
  const val = function (id) { return ((document.getElementById(id) || {}).value || '').trim(); };
  const amount = Math.abs(parseBudgetAmount(val('agos-po-amount') || 0));
  // 기본: 기간 버튼은 날짜 기본값만 넣고, 저장은 PM이 고친 날짜 칸 값으로(한 건)
  // [여러 기간 한 번에]를 켜고 2개 이상 고르면: 고른 기간마다 같은 금액으로 한 건씩(2026.11.16)
  const multi = val('agos-po-multi') === '1';
  const picked = Array.prototype.slice.call(document.querySelectorAll('.agv-pop .agos-q.on')).map(function (b) { return b.getAttribute('data-q'); });
  const all = bopPeriods(v, 'q').concat(bopPeriods(v, 'm'));
  const ps = all.filter(function (p) { return picked.indexOf(p.key) >= 0; });
  const many = multi && ps.length > 1 && e.i < 0;
  // 여러 기간: 기간마다 날짜 줄(agos-sp-f/t-{기간}) 값 — 비어 있으면 그 기간 그대로
  const spans = many
    ? ps.map(function (p) { return { from: val('agos-sp-f-' + p.key) || p.from, to: val('agos-sp-t-' + p.key) || p.to }; })
    : [{ from: val('agos-po-start'), to: val('agos-po-end') }];
  const sameMonth = function (sp) { return sp.from.slice(0, 7) === sp.to.slice(0, 7); };
  const unitName = many && /-/.test(ps[0].key) ? '달' : '분기';
  for (let k = 0; k < spans.length; k++) {
    const sp = spans[k];
    if (!sp.from || !sp.to) { showToast('계획 시작 · 종료일을 입력하거나 분기 · 달을 골라 주세요.'); return; }
    if (sp.to < sp.from) { showToast('계획 종료일이 시작일보다 앞설 수 없습니다.'); return; }
    if ((v.start && sp.from < v.start) || (v.end && sp.to > v.end)) {
      showToast('계획 기간은 업체 전체기간(' + v.start + ' ~ ' + v.end + ') 안이어야 합니다.'); return;
    }
  }
  if (!amount) { showToast('금액을 입력해 주세요.'); return; }
  const others = (v.pos || []).reduce(function (t, x, k) { return t + (k === e.i ? 0 : (x.amount || 0)); }, 0);
  const room = Math.max((v.budget || 0) - others, 0);
  const need = amount * spans.length;
  if (need > room) {
    showToast(v.vendor + ' 전체기간 예산 ' + fmt(v.budget) + '원 중 남은 금액은 ' + fmt(room) + '원입니다. '
      + (spans.length > 1 ? spans.length + '개 ' + unitName + ' 합계 ' + fmt(need) + '원은' : '그 이상은') + ' 등록할 수 없습니다.');
    return;
  }
  const label = function (sp) { return sameMonth(sp) ? sp.from.slice(0, 7) : agentOsQuarterFinal(sp.from); };
  const before = agentCloneFinal(v);
  let rows = [], what;
  if (e.i >= 0) {
    Object.assign(v.pos[e.i], { start: spans[0].from, end: spans[0].to, amount: amount, plan: {} });
    rows = [v.pos[e.i]];
    what = '구매계획 수정 · ' + v.vendor + ' ' + label(spans[0]) + ' ' + fmt(amount) + '원';
  } else {
    rows = spans.map(function (sp) { return { poNo: '', start: sp.from, end: sp.to, amount: amount, mm: 0, actual: 0, planned: 0, plan: {} }; });
    v.pos = (v.pos || []).concat(rows);
    what = '구매계획 등록 · ' + v.vendor + ' ' + spans.map(label).join(', ') + ' ' + fmt(amount) + '원' + (spans.length > 1 ? ' × ' + spans.length : '');
  }
  agentHandRecordFinal('외주비', '실투입대상 외주비', what,
    agentMonthsDiffFinal(agentOsVendorMonthsFinal(v), agentOsVendorMonthsFinal(before)), rows);
  agentOsPoEdFinal = null;
  agentHandToastFinal(e.i >= 0 ? v.vendor + ' 구매계획을 수정했습니다' : v.vendor + ' 구매계획 ' + rows.length + '건을 등록했습니다');
  renderBudgetPage();
};

function bopInjectStyle() {
  if (document.getElementById('bop-style')) return;
  const st = document.createElement('style');
  st.id = 'bop-style';
  st.textContent = `
  .agos-qs .agos-qhead { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:0 0 6px; }
  .agos-qs .agos-qhead > span { font-size:11.5px; font-weight:800; color:#64748b; }
  .agos-unit { display:inline-flex; gap:2px; padding:2px; background:#f1f5f9; border-radius:8px; }
  .agos-unit button { border:0; background:transparent; border-radius:6px; padding:3px 10px; font:inherit; font-size:11.5px; font-weight:800; color:#64748b; cursor:pointer; }
  .agos-unit button.on { background:#fff; color:#0b1220; box-shadow:0 1px 2px rgba(15,23,42,.12); }
  .agos-multi { border:1px dashed #cbd5e1; background:#fff; color:#64748b; border-radius:8px; padding:3px 10px; font:inherit; font-size:11.5px; font-weight:800; cursor:pointer; }
  .agos-multi.on { border-style:solid; border-color:#2563eb; background:#eff6ff; color:#1d4ed8; }
  .agos-multi.on::before { content:'✓ '; }
  .agos-spans { display:flex; flex-direction:column; gap:4px; margin:2px 0; }
  .agos-spans-cap { font-size:11px; font-weight:800; color:#64748b; white-space:normal; line-height:1.4; }
  .agos-span { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; gap:2px 6px; font-size:12px; padding:3px 0; border-top:1px dashed #e2e8f0; }
  .agos-span > b { grid-row:span 2; color:#1c2432; font-weight:800; white-space:nowrap; }
  .agos-span > span { display:flex; align-items:center; gap:4px; min-width:0; }
  .agos-span > span.f { padding-left:12px; }
  .agos-span i { font-style:normal; color:#94a3b8; width:8px; }
  .agos-span input { border:1px solid #cbd5e1; border-radius:7px; padding:3px 6px; font:inherit; font-size:12px; width:100%; max-width:140px; min-width:0; box-sizing:border-box; }
  .agos-qs[data-unit="q"] .agos-plist[data-unit="m"], .agos-qs[data-unit="m"] .agos-plist[data-unit="q"] { display:none; }
  .agos-plist { display:flex; flex-direction:column; gap:4px; }
  .agos-qrow { display:flex; flex-wrap:wrap; align-items:center; gap:4px; }
  .agos-qrow > b { font-size:11px; color:#94a3b8; min-width:30px; }
  .agos-q.taken { border-style:dashed !important; }
  .agos-q.taken i { font-style:normal; color:#0f9d63; font-weight:900; }
  .agos-q.on.taken i { color:inherit; }
  .agos-po-hint.over { color:#c40025 !important; }
  tr.bie-row .agos-qs .agos-qhead { margin:0 0 2px; }
  tr.bie-row .agos-qs .agos-qhead > span { font-size:10.5px; }
  tr.bie-row .agos-po-hint { white-space:normal; word-break:keep-all; }`;
  document.head.appendChild(st);
}

/* ── 구매계획 목록 — 한 달짜리 계획은 "2026 Q1" 대신 "2026-01"로 ───────────────
   목록의 기간 이름(agentOsQuarterFinal)은 시작일만 보고 분기로 붙입니다. 월별로 등록한 계획(시작 · 종료가 같은 달)은
   달 이름으로 바꾸고, 머리도 "분기 · 월"로 바꿉니다(공유 렌더러 출력만 고침). */
(function () {
  const before = window.renderAgentOutsourceDetailFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOutsourceDetailFinal = function () {
    const html = before.apply(this, arguments);
    if (typeof html !== 'string') return html;
    return html
      .replace(/<th>분기<\/th>(\s*<th>계획 기간<\/th>)/g, '<th>분기 · 월</th>$1')
      .replace(/<b>\d{4} Q\d<\/b><\/td>(\s*)<td>(\d{4}-\d{2})-(\d{2}) ~ (\d{4}-\d{2})-(\d{2})<\/td>/g,
        function (m, sp, a, d1, b, d2) { return a === b ? '<b>' + a + '</b></td>' + sp + '<td>' + a + '-' + d1 + ' ~ ' + b + '-' + d2 + '</td>' : m; });
  };
})();

/* ── [2026.11.25] 실투입대상 외주비 — 업체별 소계 보기 ─────────────────────────────
   회의(2026.11.24) 결정: 구매계획은 PO 1건 = 1줄(플랫)로 두고, 업체별 합계는 "부분합(소계) 조회"로 제공.
   표 위 [업체별 소계 보기]를 켜면 같은 업체 줄끼리 모으고(업체명 가나다순, 업체 안은 시작일순),
   업체가 끝날 때마다 소계 줄(건수 · 계획 금액 · 실적 · 미검수)을 끼워 넣습니다 — 엑셀 부분합과 같은 모양.
   끄면 원래대로 시작일순 1줄 목록. 켜기/끄기는 이 브라우저에 기억합니다(localStorage, 없으면 꺼진 상태).
   공유 렌더러(renderAgentOutsourceDetailFinal) 출력만 고칩니다 — 금액은 화면에 그려진 각 줄의 숫자를 더합니다. */
var BOP_OS_SUM_KEY = 'bop-os-subtotal';
var bopOsSumOn = (function () { try { return localStorage.getItem(BOP_OS_SUM_KEY) === '1'; } catch (e) { return false; } })();
function bopToggleOsSubtotal(on) {                      // crud N — [건별 | 업체별 소계] 보기 전환
  on = !!on;
  if (on === bopOsSumOn) return;
  bopOsSumOn = on;
  try { localStorage.setItem(BOP_OS_SUM_KEY, bopOsSumOn ? '1' : '0'); } catch (e) {}
  renderBudgetPage();
}
function bopOsNum(td) {
  if (!td) return 0;
  const t = (td.textContent || '').replace(/[^\d-]/g, '');
  return t && t !== '-' ? Number(t) : 0;
}
function bopOsSubtotal(html) {
  if (typeof html !== 'string' || html.indexOf('agos-flat') < 0 || typeof document === 'undefined') return html;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const table = tpl.content.querySelector('table.agos-flat');
  if (!table) return html;
  const wrap = table.closest('.aglb-wrap') || table;

  // 켜기/끄기 버튼 — [＋ 구매계획 등록] 줄이 있으면 그 줄 오른쪽, 없으면(열람 전용) 표 바로 위에 새 줄
  const seg = (on, label) => `<button type="button" class="${bopOsSumOn === on ? 'on' : ''}" aria-pressed="${bopOsSumOn === on}"
    onclick="bopToggleOsSubtotal(${on})">${label}</button>`;
  const btn = `<div class="bop-sum-seg" role="group" aria-label="목록 보기 방식">${seg(false, '건별')}${seg(true, '업체별 소계')}</div>`;
  let bar = null;
  for (let el = wrap.previousElementSibling; el; el = el.previousElementSibling) {
    if (el.classList.contains('aglb-bar')) { bar = el; break; }
  }
  if (bar) bar.insertAdjacentHTML('beforeend', btn);
  else wrap.insertAdjacentHTML('beforebegin', `<div class="aglb-bar bop-sum-bar">${btn}</div>`);

  const tbody = table.tBodies[0];
  if (bopOsSumOn && tbody) {
    const heads = Array.prototype.map.call(table.querySelectorAll('thead th'), th => th.textContent.trim());
    const iPlan = heads.indexOf('계획 금액'), iAct = heads.indexOf('실적(검수)'), iTodo = heads.indexOf('집행예정(미검수)');
    const iPo = heads.indexOf('PO번호');
    const rows = Array.prototype.filter.call(tbody.rows, tr => tr.querySelector('td.agos-vcell'));
    if (iPlan > 0 && rows.length) {
      const groups = new Map();
      rows.forEach(tr => {
        const b = tr.querySelector('td.agos-vcell b');
        const name = b ? b.textContent.trim() : '';
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(tr);
      });
      const names = Array.from(groups.keys()).sort((a, b) => a.localeCompare(b, 'ko'));
      rows.forEach(tr => tr.remove());
      const money = n => (typeof fmt === 'function' ? fmt(n) : String(n)) + '원';
            names.forEach(name => {
        const list = groups.get(name);
        list.forEach(tr => tbody.appendChild(tr));
        const sum = i => list.reduce((t, tr) => t + bopOsNum(tr.cells[i]), 0);
        const nPo = iPo >= 0 ? list.filter(tr => /\d/.test((tr.cells[iPo] || {}).textContent || '')).length : 0;
        const cells = [];
        cells.push(`<td colspan="${iPlan}"><span class="bop-sum-label">위 ${list.length}건 합계</span>${nPo ? `<span class="bop-sum-cnt">PO 발행 ${nPo}건</span>` : ''}</td>`);
        for (let i = iPlan; i < heads.length; i++) {
          if (i === iPlan) cells.push(`<td class="num">${money(sum(i))}</td>`);
          else if (i === iAct || i === iTodo) cells.push(`<td class="num">${nPo ? money(sum(i)) : '<span class="agos-none">–</span>'}</td>`);
          else cells.push('<td></td>');
        }
        tbody.insertAdjacentHTML('beforeend', `<tr class="bop-sum">${cells.join('')}</tr>`);
      });
    }
  }
  return tpl.innerHTML;
}
(function () {
  const before = window.renderAgentOutsourceDetailFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOutsourceDetailFinal = function () {
    return bopOsSubtotal(before.apply(this, arguments));
  };
})();
(function bopOsSumStyle() {
  if (typeof document === 'undefined' || document.getElementById('bop-sum-style')) return;
  const st = document.createElement('style');
  st.id = 'bop-sum-style';
  st.textContent = `
  .bop-sum-bar { display:flex; align-items:center; }
  .aglb-bar .bop-sum-seg { margin-left:auto; }
  /* 보기 전환 — 회색 바탕 안에서 고른 쪽만 흰 칸으로 떠 보임 */
  .bop-sum-seg { display:inline-flex; gap:2px; padding:3px; border-radius:9px; background:#eceef2; }
  .bop-sum-seg > button { height:30px; padding:0 14px; border:0; border-radius:7px; background:transparent;
    color:#4b5563; font-size:14px; font-weight:600; cursor:pointer; }
  .bop-sum-seg > button:hover:not(.on) { color:#1c2432; }
  .bop-sum-seg > button.on { background:#fff; color:#111827; font-weight:800; box-shadow:0 1px 2px rgba(15,23,42,.14); }
  /* 업체 묶음 — 줄은 모두 같은 모양(흐리게 하면 '잠긴 줄'로 보임), 묶음 끝에 소계 줄 + 묶음 사이 여백.
     소계 줄은 옅은 바탕 + "위 N건 합계"(업체명은 다시 쓰지 않음). 합계 표시용 굵은 선은 두지 않음 — 짧은 선 · 진한 선 모두 어색해서 뺌(2026.11.25).
     선은 border 대신 inset box-shadow — border-collapse 표에서 칸 테두리가 그려지지 않는 경우가 있음 */
  table.agos-flat tr.bop-sum > td { background:#f6f7f9 !important; border-top:0 !important; box-shadow:inset 0 1px 0 #e3e6eb !important;
    border-bottom:12px solid #fff !important; color:#111827; font-weight:800; font-size:15px; height:46px; }
  table.agos-flat tr.bop-sum:last-child > td { border-bottom:0 !important; }
  table.agos-flat tr.bop-sum .bop-sum-label { color:#111827; font-weight:800; }
  table.agos-flat tr.bop-sum .bop-sum-cnt { margin-left:10px; color:#5b6576; font-weight:500; font-size:13.5px; }`;
  document.head.appendChild(st);
})();

/* ── [2026.12.15] 실투입대상 외주비 — 월별 계획(도급 업무 비율) ─────────────────────────
   2026.12.08 구매·외주·상품 개편 협의 결정 반영:
   · 월별 실투입 금액 = 계약(PO) 금액 × 그 달 도급 업무 비율. BMS가 이 금액으로 ERP에 실투입을 만듭니다.
   · 기본값은 계약 기간 균등 안분, 전자견적이 있으면 견적 투입 계획. PM이 비율로도 · 금액으로도 고칠 수 있습니다.
   · 도급 업무 비율은 협력사에 공개하지 않습니다.
   · 비율을 바꾸면 = 실행예산 변경 → 저장하면 [예산 조정안]에 수기 입력으로 올라가 결재를 거칩니다(agentHandRecordFinal).
   · 마감된 달(isPastActualMonth — 실투입이 이미 만들어진 달)은 고칠 수 없습니다.
   표의 계획 금액 아래에 [월별 계획 수정 / 조회] 버튼을 붙이고(공유 렌더러 출력만 고침), 팝업은 이 파일이 그립니다. */

// 목업 데이터 — 마감 뒤 달이 남아 있는 PO 예시 1건(2026-09 ~ 2027-02, 6개월 계약). 공유 데이터 파일은 고치지 않고 여기서 넣습니다.
(function bopMpSeed() {
  if (typeof osv3VendorsV3 === 'undefined') return;
  const v = osv3VendorsV3.find(x => x.id === 'v-penta');
  if (!v || v.pos.some(x => x.poNo === '45000118')) return;
  v.pos.push({ poNo: '45000118', fx: 'USD 26,200', start: '2026-09-01', end: '2027-02-28', contract: '백엔드 개발',
    amount: 36000000, mm: 7.2, heads: 1, actual: 18000000, planned: 18000000,   // MM · 인원: 목업(1MM = 500만 원, 12/16)
    plan: { '2026-09': { amount: 6000000, mm: 1.2 }, '2026-10': { amount: 6000000, mm: 1.2 }, '2026-11': { amount: 6000000, mm: 1.2 },
            '2026-12': { amount: 6000000, mm: 1.2 }, '2027-01': { amount: 6000000, mm: 1.2 }, '2027-02': { amount: 6000000, mm: 1.2 } },
    quote: null, lineId: 'pl-' + (typeof osv3LineSeqV3 !== 'undefined' ? ++osv3LineSeqV3 : 'po118') });
  v.pos.sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
  if (typeof agentOsSyncVendorFinal === 'function') agentOsSyncVendorFinal(v);
})();

var bopMp = null;   // { vid, i, rows: { 'YYYY-MM': 금액 } } — 열린 월별 계획 팝업의 고치는 중인 값
function bopMpLine(vid, i) {
  const v = (typeof agentOsFindVendorFinal === 'function') ? agentOsFindVendorFinal(vid) : null;
  return v && v.pos ? { v, x: v.pos[i] } : null;
}
function bopMpMonths(x) { return (typeof bpoMonthRangeByDateV2 === 'function') ? bpoMonthRangeByDateV2(x.start, x.end) : []; }
function bopMpLocked(m) { return typeof isPastActualMonth === 'function' ? isPastActualMonth(m) : m < '2026-07'; }
function bopMpFmt(n) { return (typeof fmt === 'function' ? fmt(n) : String(n)); }
function bopMpPct(amount, total) {
  if (!total) return '0';
  return String(Math.round(amount / total * 10000) / 100);
}
function bopMpOpen(vid, i) {                          // crud R — 월별 계획(도급 업무 비율) 팝업 열기
  const r = bopMpLine(vid, i);
  if (!r || !r.x) return;
  const rows = {};
  bopMpMonths(r.x).forEach(m => { rows[m] = (typeof osv3LineMonthAmountV3 === 'function') ? osv3LineMonthAmountV3(r.x, m) : 0; });
  bopMp = { vid, i, rows };
  renderBudgetPage();
}
function bopMpClose() { bopMp = null; renderBudgetPage(); }   // crud N — 팝업 닫기
// 고칠 수 있는 달(마감 뒤)에 남은 금액을 똑같이 나눕니다. 끝 원 단위는 마지막 달에 맞춥니다.
function bopMpSpread(amounts) {
  const r = bopMpLine(bopMp.vid, bopMp.i); if (!r) return;
  const months = bopMpMonths(r.x), open = months.filter(m => !bopMpLocked(m));
  if (!open.length) { showToast('마감 안 된 달이 없어 바꿀 수 없습니다.'); return; }
  const fixed = months.filter(m => bopMpLocked(m)).reduce((t, m) => t + (bopMp.rows[m] || 0), 0);
  const rest = (r.x.amount || 0) - fixed;
  open.forEach((m, k) => { bopMp.rows[m] = amounts ? amounts[k] : 0; });
  if (!amounts) {
    const unit = Math.floor(rest / open.length);
    open.forEach((m, k) => { bopMp.rows[m] = k === open.length - 1 ? rest - unit * (open.length - 1) : unit; });
  }
  renderBudgetPage();
}
function bopMpEven() { bopMpSpread(null); }           // crud U — [기간 균등 안분] 남은 달에 똑같이
function bopMpQuote() {                               // crud U — [전자견적 투입 계획대로]
  const r = bopMpLine(bopMp.vid, bopMp.i); if (!r || !r.x.quote) return;
  const qm = {}; (r.x.quote.monthly || []).forEach(q => { qm[q.month] = q.amount || 0; });
  bopMpMonths(r.x).filter(m => !bopMpLocked(m)).forEach(m => { if (m in qm) bopMp.rows[m] = qm[m]; });
  renderBudgetPage();
}
// 입력 — 다시 그리지 않고(입력 중 커서 유지) 같은 줄의 다른 칸 · 합계만 바꿉니다
function bopMpInput(el, kind) {                       // crud U — 비율 또는 금액 입력
  const r = bopMpLine(bopMp.vid, bopMp.i); if (!r) return;
  const total = r.x.amount || 0, m = el.dataset.m;
  const tr = el.closest('tr');
  if (kind === 'pct') {
    const p = parseFloat(String(el.value).replace(/[^\d.]/g, '')) || 0;
    bopMp.rows[m] = Math.round(total * p / 100);
    const a = tr.querySelector('input[data-k="amt"]'); if (a) a.value = bopMpFmt(bopMp.rows[m]);
  } else {
    const n = Number(String(el.value).replace(/[^\d]/g, '')) || 0;
    bopMp.rows[m] = n;
    el.value = n ? bopMpFmt(n) : '';
    const p = tr.querySelector('input[data-k="pct"]'); if (p) p.value = bopMpPct(n, total);
  }
  bopMpFoot();
}
function bopMpSums() {
  const r = bopMpLine(bopMp.vid, bopMp.i);
  const months = bopMpMonths(r.x);
  const sum = months.reduce((t, m) => t + (bopMp.rows[m] || 0), 0);
  return { total: r.x.amount || 0, sum, diff: (r.x.amount || 0) - sum, open: months.filter(m => !bopMpLocked(m)) };
}
function bopMpFootHtml() {
  const s = bopMpSums();
  const msg = !s.diff ? '<span class="ok">계약 금액과 맞습니다</span>'
    : Math.abs(s.diff) <= s.open.length ? `<span class="ok">끝 원 단위 ${bopMpFmt(Math.abs(s.diff))}원은 저장할 때 마지막 달에 맞춥니다</span>`
    : s.diff > 0 ? `<span class="bad">계약 금액보다 ${bopMpFmt(s.diff)}원 모자랍니다</span>`
    : `<span class="bad">계약 금액보다 ${bopMpFmt(-s.diff)}원 많습니다</span>`;
  return `<td>합계</td><td class="num">${bopMpPct(s.sum, s.total)}%</td><td class="num">${bopMpFmt(s.sum)}원</td><td>${msg}</td>`;
}
function bopMpFoot() { const f = document.getElementById('bop-mp-foot'); if (f) f.innerHTML = bopMpFootHtml(); }
function bopMpSave() {                                // crud U — 월별 계획 저장(실행예산 변경 · 결재 대상)
  const r = bopMpLine(bopMp.vid, bopMp.i); if (!r) return;
  const s = bopMpSums();
  if (s.diff && Math.abs(s.diff) > s.open.length) {
    showToast(`월별 합계가 계약 금액(${bopMpFmt(s.total)}원)과 ${bopMpFmt(Math.abs(s.diff))}원 다릅니다. 맞춘 뒤 저장해 주세요.`);
    return;
  }
  if (s.diff && s.open.length) { const last = s.open[s.open.length - 1]; bopMp.rows[last] = (bopMp.rows[last] || 0) + s.diff; }
  const months = bopMpMonths(r.x);
  const before = agentOsAllMonthsFinal();
  const changed = months.some(m => (bopMp.rows[m] || 0) !== ((typeof osv3LineMonthAmountV3 === 'function') ? osv3LineMonthAmountV3(r.x, m) : 0));
  if (!changed) { bopMp = null; showToast('바뀐 내용이 없습니다.'); renderBudgetPage(); return; }
  if (!r.x.plan) r.x.plan = {};
  months.forEach(m => {
    const c = r.x.plan[m] || (r.x.plan[m] = { amount: 0, mm: 0 });
    c.amount = bopMp.rows[m] || 0;
  });
  const lb = `${r.v.vendor} ${r.x.poNo ? 'PO ' + r.x.poNo : agentOsPeriodLabelFinal(r.x)}`;
  agentHandRecordFinal('외주비', '실투입대상 외주비', `월별 계획(도급 업무 비율) 변경 · ${lb}`,
    agentMonthsDiffFinal(agentOsAllMonthsFinal(), before), [r.x]);
  r.x.bopMpEdited = true;
  bopMp = null;
  agentHandToastFinal(`월별 계획을 바꿨습니다 (${lb})`);
  renderBudgetPage();
}
function bopMpPopHtml() {
  if (!bopMp) return '';
  const r = bopMpLine(bopMp.vid, bopMp.i);
  if (!r || !r.x) return '';
  const v = r.v, x = r.x, total = x.amount || 0;
  const can = typeof agentCanEditFinal === 'function' ? agentCanEditFinal() : true;
  const months = bopMpMonths(x);
  const code = v.code || (typeof agentVendorCodeFinal === 'function' ? agentVendorCodeFinal(v.vendor) : '');
  const hasOpen = months.some(m => !bopMpLocked(m));
  const body = months.map(m => {
    const a = bopMp.rows[m] || 0, lock = bopMpLocked(m) || !can;
    const label = `${Number(m.slice(0, 4))}년 ${Number(m.slice(5, 7))}월`;
    return `<tr class="${bopMpLocked(m) ? 'lock' : ''}">
      <td><b>${label}</b></td>
      <td class="num">${lock ? bopMpPct(a, total) + '%'
        : `<span class="bop-mp-in"><input data-m="${m}" data-k="pct" inputmode="decimal" value="${bopMpPct(a, total)}" oninput="bopMpInput(this,'pct')" aria-label="${label} 도급 업무 비율"><i>%</i></span>`}</td>
      <td class="num">${lock ? bopMpFmt(a) + '원'
        : `<span class="bop-mp-in amt"><input data-m="${m}" data-k="amt" inputmode="numeric" value="${bopMpFmt(a)}" oninput="bopMpInput(this,'amt')" aria-label="${label} 금액"><i>원</i></span>`}</td>
      <td>${bopMpLocked(m) ? (x.poNo ? '<em class="bop-mp-st done">마감 · 실투입 완료</em>' : '<em class="bop-mp-st done">마감</em>') : '<em class="bop-mp-st">예정</em>'}</td>
    </tr>`;
  }).join('');
  return `
    <div class="agv-pop-dim" onclick="if(event.target===this)bopMpClose()">
      <div class="agv-pop bop-mp" role="dialog" aria-modal="true" aria-label="월별 계획 — 도급 업무 비율">
        <div class="agv-pop-head">
          <div>
            <strong>월별 계획 — 도급 업무 비율</strong>
            <span>${escHtml(v.vendor)}${code ? ` (${escHtml(code)})` : ''} · ${escHtml(x.contract || v.contract || '')}</span>
          </div>
          <button class="agv-pop-x" onclick="bopMpClose()" aria-label="닫기">✕</button>
        </div>
        <div class="agv-pop-body">
          <dl class="bop-mp-info">
            <div><dt>PO번호</dt><dd>${x.poNo ? escHtml(x.poNo) : '<span class="agos-none">아직 없음(계약 대기)</span>'}</dd></div>
            <div><dt>계약 기간</dt><dd>${escHtml(x.start || '')} ~ ${escHtml(x.end || '')}</dd></div>
            <div><dt>계약 금액</dt><dd><b>${bopMpFmt(total)}원</b></dd></div>
          </dl>
          <ul class="bop-mp-rule">
            <li>매달 실투입 금액 = <b>계약 금액 × 그 달 도급 업무 비율</b>. BMS가 이 금액으로 ERP에 실투입을 만듭니다.</li>
            <li>비율과 금액 중 편한 쪽을 입력하면 다른 쪽이 따라 바뀝니다. 마감된 달은 고칠 수 없습니다.</li>
            <li>도급 업무 비율은 <b>협력사에 공개되지 않습니다</b>. 저장하면 실행예산 변경으로 [예산 조정안]에 올라가 결재를 거칩니다.</li>
          </ul>
          ${can && hasOpen ? `<div class="bop-mp-bar">
            <button type="button" class="agos-ed" onclick="bopMpEven()">기간 균등 안분</button>
            ${x.quote && (x.quote.monthly || []).length ? '<button type="button" class="agos-ed" onclick="bopMpQuote()">전자견적 투입 계획대로</button>' : ''}
            <span>마감 안 된 달에 남은 금액을 나눕니다</span>
          </div>` : ''}
          <table class="bop-mp-tb">
            <thead><tr><th>월</th><th class="num">도급 업무 비율</th><th class="num">금액</th><th>상태</th></tr></thead>
            <tbody>${body}</tbody>
            <tfoot><tr id="bop-mp-foot">${bopMpFootHtml()}</tr></tfoot>
          </table>
        </div>
        <div class="agv-pop-foot">
          ${can && hasOpen ? '<button class="agv-ok" onclick="bopMpSave()">저장</button>' : ''}
          <button class="agv-cancel" onclick="bopMpClose()">닫음</button>
        </div>
      </div>
    </div>`;
}
// 표 계획 금액 아래 [월별 계획 수정](마감 안 된 달이 있을 때) / [월별 계획 조회](다 마감 · 열람 전용) 버튼 · 바꾼 줄 표시 + 팝업
/* ── [2026.12.16] 구매계획 등록 · 수정 팝업 — 투입 인원 · 투입 MM 칸 ─────────────────────
   12/15 기록은 'MM 등 인력 세부 칸 추가 안 함'이었으나 12/16 사용자 지시로 바뀜 — 구매계획(PO) 1줄에 투입 인원 · 투입 MM 1개씩.
   금액은 지금처럼 따로 입력하고 MM으로 계산하지 않습니다. 비워 두면 '입력 안 함'(표에 –), 0을 넣으면 0(0과 –는 다름).
   공유 파일(budget-agent-console.js)의 renderAgentOsPlanPopFinal · agentOsPlanSaveFinal 은 고치지 않고 감쌉니다. */
function bopInpRead() {                                // 팝업 칸 값 읽기 + 검사 — 잘못이면 null
  const v = id => ((document.getElementById(id) || {}).value || '').replace(/,/g, '').trim();
  const ht = v('agos-pl-heads'), mt = v('agos-pl-mm');
  const heads = ht === '' ? null : Number(ht), mm = mt === '' ? null : Number(mt);
  if (heads !== null && !(Number.isInteger(heads) && heads >= 0)) { showToast('투입 인원은 0 이상의 정수(명)로 입력해 주세요.'); return null; }
  if (mm !== null && !(isFinite(mm) && mm >= 0)) { showToast('투입 MM은 0 이상의 숫자로 입력해 주세요. (예: 6.0)'); return null; }
  return { heads, mm: mm === null ? null : Math.round(mm * 100) / 100 };
}
(function () {
  if (typeof renderAgentOsPlanPopFinal !== 'function' || typeof agentOsPlanSaveFinal !== 'function') return;
  const renderBefore = renderAgentOsPlanPopFinal, saveBefore = agentOsPlanSaveFinal;
  renderAgentOsPlanPopFinal = function () {
    const html = renderBefore.apply(this, arguments);
    const e = agentOsPlanEdFinal;
    if (!html || !e) return html;
    const v = e.vid ? agentOsFindVendorFinal(e.vid) : null, x = v ? v.pos[e.i] : null;
    const hv = x && x.heads != null ? x.heads : '';
    const mv = x && x.mm != null && (x.mm || x.mmSet) ? x.mm : '';
    const add = `
            <label><span>투입 인원(명)</span><input id="agos-pl-heads" inputmode="numeric" value="${hv}" placeholder="예: 2"></label>
            <label><span>투입 MM</span><input id="agos-pl-mm" inputmode="decimal" value="${mv}" placeholder="예: 6.0"></label>`;
    return html.replace(/(<label class="wide"><span>계획 금액\(원\)<\/span><input id="agos-pl-amount"[^>]*><\/label>)/, '$1' + add);
  };
  agentOsPlanSaveFinal = function () {                 // crud C/U — 구매계획 저장(+ 투입 인원 · MM)
    const e = agentOsPlanEdFinal;
    if (!e) return saveBefore.apply(this, arguments);
    const inp = bopInpRead();
    if (!inp) return;
    const all = () => (osv3VendorsV3 || []).reduce((t, v) => t.concat(v.pos || []), []);
    const old = e.vid ? agentOsFindVendorFinal(e.vid) : null, line = old ? old.pos[e.i] : null;
    const was = all();
    const r = saveBefore.apply(this, arguments);
    if (agentOsPlanEdFinal) return r;                  // 저장 안 됨(원래 함수가 토스트로 막음)
    const row = line || all().find(x => was.indexOf(x) < 0);
    if (row) { row.heads = inp.heads; row.mm = inp.mm; row.mmSet = inp.mm !== null; renderBudgetPage(); }
    return r;
  };
})();

function bopMpDecorate(html) {
  if (typeof html !== 'string' || html.indexOf('agos-flat') < 0 || typeof document === 'undefined') return html;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const table = tpl.content.querySelector('table.agos-flat');
  if (!table || !table.tBodies[0]) return html;
  const heads = Array.prototype.map.call(table.querySelectorAll('thead th'), th => th.textContent.trim());
  const iPo = heads.indexOf('PO번호'), iSt = heads.indexOf('상태'), iPer = heads.indexOf('분기 · 월'), iAmt = heads.indexOf('계획 금액'), iSpan = heads.indexOf('계획 기간');
  const can = typeof agentCanEditFinal === 'function' ? agentCanEditFinal() : true;
  const lineOf = new Map();                            // 줄(tr) → 구매계획(x) — 아래 투입 칸에서 씀
  Array.prototype.forEach.call(table.tBodies[0].rows, tr => {
    if (!tr.querySelector('td.agos-vcell')) return;
    let vid = '', idx = -1;
    const ed = tr.querySelector('button.agos-ed[onclick*="agentOsPlanOpenFinal"]');
    const mm = ed && /agentOsPlanOpenFinal\('([^']+)',(\d+)\)/.exec(ed.getAttribute('onclick'));
    if (mm) { vid = mm[1]; idx = Number(mm[2]); }
    else if (iPo >= 0) {
      const po = ((tr.cells[iPo] || {}).firstChild || {}).textContent;
      const no = String(po || '').trim();
      (osv3VendorsV3 || []).some(v => (v.pos || []).some((x, k) => { if (x.poNo && x.poNo === no) { vid = v.id; idx = k; return true; } return false; }));
    }
    if (!vid) return;
    const x = (bopMpLine(vid, idx) || {}).x;
    // 분기 하나 · 달 하나로 안 떨어지는 계약(예: 9월~이듬해 2월)은 "2026 Q3" 대신 "6개월"
    if (x && iPer >= 0 && tr.cells[iPer]) {
      const ms = bopMpMonths(x), q0 = Number(String(x.start).slice(5, 7));
      const oneQ = ms.length === 3 && q0 % 3 === 1 && String(x.start).slice(0, 4) === String(x.end).slice(0, 4);
      if (ms.length > 1 && !oneQ) tr.cells[iPer].innerHTML = '<b>' + ms.length + '개월</b>';
    }
    if (x) lineOf.set(tr, x);
    // 버튼은 계획 금액 바로 아래 — 표가 넓어 [관리] 칸은 가로로 밀려 안 보이는 경우가 많음(1440px · 조정안 패널 펼침)
    const cell = tr.cells[iAmt];
    if (!cell) return;
    cell.insertAdjacentHTML('beforeend', `<button type="button" class="bop-mp-btn" onclick="event.stopPropagation();bopMpOpen('${vid}',${idx})">${can && x && bopMpMonths(x).some(m => !bopMpLocked(m)) ? '월별 계획 수정' : '월별 계획 조회'}</button>`);
    const last = tr.cells[tr.cells.length - 1];
    const lock = last && last.querySelector('.agos-lock'); if (lock) lock.textContent = '–';
    if (x && x.bopMpEdited && x.poNo && iSt >= 0 && tr.cells[iSt] && typeof agentHandOpenFinal === 'function' && agentHandOpenFinal(x.handPid)) {
      tr.cells[iSt].insertAdjacentHTML('beforeend', '<em class="aglb-st hand bop-mp-mark">월별 계획 변경(결재전)</em>');
    }
  });
  bopInpColumn(table, iPer, iSpan, lineOf);
  return tpl.innerHTML + bopMpPopHtml();
}
/* [2026.12.16] 투입 MM · 인원 칸 — 인건비 화면처럼 따로 칸(위 N.NMM 굵게 · 아래 MD · MH · 인원).
   표가 이미 테두리보다 넓어서 칸 수는 늘리지 않음: [분기 · 월]을 [계획 기간] 칸 첫 줄로 합치고 그 자리에 [투입 MM · 인원].
   MD · MH 는 1MM = 21일 · 1일 = 8시간(인건비 화면과 같은 목업 환산). 비워 둔 값은 '–', 0을 넣으면 0. */
// 목업 — 기존 구매계획에 투입 인원이 없어 보여 주기용으로 채움(12/16 사용자 요청): MM ÷ 계약 개월 수 반올림, 최소 1명.
// MM이 없는 줄(입력 안 함)은 그대로 '–'. 실제 값 아님.
(function bopInpSeed() {
  if (typeof osv3VendorsV3 === 'undefined') return;
  osv3VendorsV3.forEach(v => (v.pos || []).forEach(x => {
    if (x.heads != null || !(Number(x.mm) > 0)) return;
    const n = (typeof bpoMonthRangeByDateV2 === 'function' ? bpoMonthRangeByDateV2(x.start, x.end) : []).length || 1;
    x.heads = Math.max(1, Math.round(Number(x.mm) / n));
  }));
})();
function bopInpMmShown(x) { return x && x.mm != null && (Number(x.mm) > 0 || x.mmSet || !!x.poNo); }
function bopInpMd(mm) { const d = Math.round(mm * 21 * 10) / 10; return { md: d, mh: Math.round(d * 8) }; }
function bopInpCell(mm, heads, nMm) {                  // 칸 안 글자 — mm: 숫자 또는 null, heads: 명 또는 null
  if (mm === null && heads === null) return '<span class="agos-none">–</span>';
  const f = n => (typeof fmt === 'function' ? fmt(n) : String(n));
  const t = bopInpMd(mm || 0);
  return `<div class="bop-inp-c">${mm === null ? '<b class="none">MM –</b>' : `<b>${Number(mm).toFixed(1)}MM</b><span class="md">${f(t.md)}MD · ${f(t.mh)}MH</span>`}`
    + `<span>인원 ${heads === null ? '–' : f(heads) + '명'}</span>${nMm ? `<span class="cnt">${nMm}</span>` : ''}</div>`;
}
function bopInpSplit(tr, col, html) {                  // colspan 칸이 col 을 덮으면 1칸 줄이고 col 자리에 새 칸
  let at = 0;
  for (let k = 0; k < tr.cells.length; k++) {
    const c = tr.cells[k], n = c.colSpan || 1;
    if (col >= at && col < at + n) {
      if (n === 1) { c.innerHTML = html; c.className = 'num bop-inp-td'; return; }
      if (col !== at + n - 1) return;                  // 덮은 칸의 끝이 아니면 건드리지 않음
      c.colSpan = n - 1;
      c.insertAdjacentHTML('afterend', `<td class="num bop-inp-td">${html}</td>`);
      return;
    }
    at += n;
  }
}
function bopInpColumn(table, iPer, iSpan, lineOf) {
  if (iPer < 0 || iSpan !== iPer + 1) return;
  const hr = table.tHead && table.tHead.rows[0];
  if (hr && hr.cells[iPer] && hr.cells[iSpan]) {
    hr.cells[iPer].textContent = '계획 기간';
    hr.cells[iSpan].textContent = '투입 MM · 인원';
    hr.cells[iSpan].classList.add('num');
  }
  const sumOf = list => {
    const withMm = list.filter(bopInpMmShown), withH = list.filter(x => x.heads != null);
    return { mm: withMm.length ? Math.round(withMm.reduce((t, x) => t + Number(x.mm || 0), 0) * 100) / 100 : null,
      heads: withH.length ? withH.reduce((t, x) => t + Number(x.heads || 0), 0) : null };
  };
  let group = [];
  const all = [];
  Array.prototype.forEach.call(table.tBodies[0].rows, tr => {
    if (tr.querySelector('td.agos-vcell') && tr.cells[iSpan]) {
      const per = tr.cells[iPer].innerHTML;
      const span = tr.cells[iSpan].innerHTML.replace(/^\s*(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})\s*$/, '<span>$1 ~</span><span>$2</span>');
      tr.cells[iPer].innerHTML = `<div class="bop-per">${per}</div><div class="bop-span">${span}</div>`;
      tr.cells[iPer].classList.add('bop-per-td');
      const x = lineOf.get(tr);
      if (x) { group.push(x); all.push(x); }
      bopInpSplit(tr, iSpan, x ? bopInpCell(bopInpMmShown(x) ? Number(x.mm) : null, x.heads != null ? Number(x.heads) : null) : '<span class="agos-none">–</span>');
    } else if (tr.classList.contains('bop-sum')) {     // 업체별 소계 줄
      const t = sumOf(group);
      bopInpSplit(tr, iSpan, bopInpCell(t.mm, t.heads));
      group = [];
    }
  });
  if (table.tFoot) Array.prototype.forEach.call(table.tFoot.rows, tr => {
    const t = sumOf(all);
    bopInpSplit(tr, iSpan, bopInpCell(t.mm, t.heads));
  });
}
(function () {
  const before = window.renderAgentOutsourceDetailFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOutsourceDetailFinal = function () {
    return bopMpDecorate(before.apply(this, arguments));
  };
})();
(function bopMpStyle() {
  if (typeof document === 'undefined' || document.getElementById('bop-mp-style')) return;
  const st = document.createElement('style');
  st.id = 'bop-mp-style';
  st.textContent = `
  .agv-pop.bop-mp { width:min(720px, calc(100vw - 48px)); }
  .bop-mp .agv-pop-head span { font-size:14px; }
  .bop-mp-info { display:flex; gap:28px; margin:0 0 12px; padding:12px 16px; background:#f6f7f9; border-radius:8px; }
  .bop-mp-info div { display:flex; flex-direction:column; gap:2px; }
  .bop-mp-info dt { font-size:13px; color:#5b6576; }
  .bop-mp-info dd { margin:0; font-size:15px; color:#111827; font-variant-numeric:tabular-nums; }
  .bop-mp-rule { margin:0 0 14px; padding-left:18px; font-size:13.5px; line-height:1.65; color:#374151; }
  .bop-mp-rule b { color:#111827; }
  .bop-mp-bar { display:flex; align-items:center; gap:8px; margin:0 0 10px; }
  .bop-mp-bar > span { font-size:13px; color:#5b6576; }
  .bop-mp-tb { width:100%; border-collapse:collapse; font-size:14px; font-variant-numeric:tabular-nums; }
  .agv-pop.bop-mp .bop-mp-tb tbody td, .agv-pop.bop-mp .bop-mp-tb tfoot td { font-size:14px; line-height:1.4; }
  .agv-pop.bop-mp .bop-mp-tb tbody td b { font-weight:700; }
  .bop-mp-tb th { text-align:left; font-size:13px; font-weight:700; color:#4b5563; background:#f6f7f9; padding:8px 12px; border-bottom:1px solid #e3e6eb; }
  .bop-mp-tb td { padding:7px 12px; border-bottom:1px solid #eef0f3; height:40px; }
  .bop-mp-tb .num { text-align:right; }
  .bop-mp-tb tr.lock td { color:#6b7280; background:#fafafa; }
  .bop-mp-tb tfoot td { font-weight:800; color:#111827; background:#f6f7f9; border-bottom:0; }
  .bop-mp-tb tfoot .ok { font-weight:600; color:#0f7a4d; font-size:13px; }
  .bop-mp-tb tfoot .bad { font-weight:700; color:#c40025; font-size:13px; }
  .bop-mp-in { display:inline-flex; align-items:center; gap:4px; }
  .bop-mp-in input { width:80px; height:32px; padding:0 8px; border:1px solid #cbd5e1; border-radius:6px; font:inherit; font-size:14px; text-align:right; font-variant-numeric:tabular-nums; }
  .bop-mp-in.amt input { width:130px; }
  .bop-mp-in input:focus { outline:2px solid #3b5fa6; outline-offset:0; border-color:#3b5fa6; }
  .bop-mp-in i { font-style:normal; color:#5b6576; font-size:13px; }
  .bop-mp-st { font-style:normal; font-size:13px; color:#1d4ed8; font-weight:600; }
  .bop-mp-st.done { color:#6b7280; font-weight:500; }
  table.agos-flat .bop-per-td .bop-per { margin-bottom:3px; }
  table.agos-flat .bop-per-td .bop-span { color:#334155; }
  table.agos-flat td.bop-inp-td { min-width:118px; }
  table.agos-flat td.bop-per-td { min-width:96px; }
  table.agos-flat .bop-per-td .bop-span > span { display:block; white-space:nowrap; }
  table.agos-flat .bop-inp-c span.md { white-space:nowrap; }
  table.agos-flat .bop-inp-c { display:flex; flex-direction:column; align-items:flex-end; gap:2px; line-height:1.35; }
  table.agos-flat .bop-inp-c b { font-size:14.5px; font-weight:700; color:#0f172a; }
  table.agos-flat .bop-inp-c b.none { font-weight:600; color:#64748b; }
  table.agos-flat .bop-inp-c span { font-size:13px; color:#475569; }
  table.agos-flat .bop-mp-btn { display:block; margin:6px 0 0 auto; height:28px; padding:0 10px; border:1px solid #c7d2e3; border-radius:6px;
    background:#fff; color:#1f3f7a; font-size:13px; font-weight:600; white-space:nowrap; cursor:pointer; }
  table.agos-flat .bop-mp-btn:hover { background:#f1f5fb; border-color:#3b5fa6; }
  table.agos-flat .bop-mp-mark { display:inline-block; margin-top:4px; }`;
  document.head.appendChild(st);
})();

/* ── [2026.12.15] 원가현황 > 예산 확정 화면 — [실투입 생성] (외주 · 상품, BMS → ERP) ─────────────────────
   2026.12.08 구매·외주·상품 개편 협의 TO-BE (2026.12.15 사용자 확인):
   · POP의 "실투입 생성 요청" 절차는 없어지고, BMS가 확정된 월별 계획으로 외주 · 상품의 실투입을 계산 · 생성합니다.
       외주(실투입대상 외주비) = PO 계약 금액 × 그 달 도급 업무 비율(월별 계획 금액, osv3LineMonthAmountV3)
       상품(상품재료비)       = 그 달 검수 예정 금액(POP 월별 납품 예정 금액 → BMS 월별 검수 예정 금액, 목업은 agentMatGoodsSpreadFinal)
   · PM이 대상 월과 PO를 골라 생성을 실행하면, BMS가 PO별 · 월별 실투입 금액을 ERP로 보내고 전표 생성을 요청,
     응답으로 받은 전표번호 · 처리 상태를 그 실투입 건에 반영합니다(이후 POP에 제공 — 화면 밖).
   · 위치: 사용자 지시(12/15)로 일단 원가현황 > [예산 확정 화면 →] 의 아래 버튼 줄(회의 화면 제안의 후보는 '전체 현황' 화면).
     [실투입 생성]을 누르면 PO 목록을 열고,
     생성 · 취소 라디오(기본 = 생성). 생성을 고르면 생성할 수 있는 PO만, 취소를 고르면 취소할 수 있는 PO만 보여 줍니다.
   · 취소 = ERP에 마이너스 전표(89) 요청. 취소한 건은 다시 "생성할 수 있는 PO"로 돌아옵니다(재생성).
   버튼은 예산 확정 화면을 다시 그리는 budget-status-view.js 가 둡니다(공유 budget-status-3.js 는 안 고침).
   목업: 실투입 이력은 PO 줄 · 상품 품목 객체의 ri[월] = [{ type:'create'|'cancel', amount, slip, at }] (새로고침하면 사라짐). */
// 목업 데이터 — 마감 전 당월(12월)에 걸친 외주 PO 1건 더(인젠트, 2026-11 ~ 2027-01). 11월은 마감 · 실투입 완료.
(function bopRiSeed() {
  if (typeof osv3VendorsV3 === 'undefined') return;
  const v = osv3VendorsV3.find(x => x.id === 'v-injent');
  if (!v || v.pos.some(x => x.poNo === '45000121')) return;
  v.pos.push({ poNo: '45000121', fx: 'USD 10,900', start: '2026-11-01', end: '2027-01-31', contract: '데이터 마이그레이션 2차',
    amount: 15000000, mm: 3.0, heads: 1, actual: 4500000, planned: 10500000,   // MM · 인원: 목업(1MM = 500만 원, 12/16)
    plan: { '2026-11': { amount: 4500000, mm: 0.9 }, '2026-12': { amount: 6000000, mm: 1.2 }, '2027-01': { amount: 4500000, mm: 0.9 } },
    quote: null, lineId: 'pl-' + (typeof osv3LineSeqV3 !== 'undefined' ? ++osv3LineSeqV3 : 'po121') });
  v.pos.sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
  if (typeof agentOsSyncVendorFinal === 'function') agentOsSyncVendorFinal(v);
})();
var bopRi = null;   // 열린 실투입 팝업 { ym, mode: 'create'|'cancel', pick: { key: true }, done: 방금 처리 결과 }
function bopRiCur() { return typeof CUR_YM !== 'undefined' ? CUR_YM : '2026-12'; }
function bopRiYmLabel(m) { return `${Number(m.slice(0, 4))}년 ${Number(m.slice(5, 7))}월`; }
function bopRiLog(o, m) { return (o && o.ri && o.ri[m]) || []; }
function bopRiLast(o, m) { const l = bopRiLog(o, m); return l[l.length - 1] || null; }
function bopRiNow() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function bopRiSlip(head, key, n) {                     // 목업 전표번호 — ERP 응답 대신 PO · 월 · 횟수로 고정값
  let h = 7; const s = key + '#' + n;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000000;
  return head + String(h).padStart(8, '0');
}
// 대상 — PO가 있는 외주 계획 줄 + 상품 품목. 월별 금액: 외주 = 계약 × 도급 업무 비율, 상품 = 검수 예정 금액
function bopRiTargets(m) {
  const out = [];
  (typeof osv3VendorsV3 !== 'undefined' ? osv3VendorsV3 : []).forEach(v => (v.pos || []).forEach(x => {
    if (!x.poNo) return;
    const amt = typeof osv3LineMonthAmountV3 === 'function' ? osv3LineMonthAmountV3(x, m) : 0;
    out.push({ key: 'os|' + x.poNo, kind: '외주', obj: x, vendor: v.vendor, item: x.contract || v.contract || '', po: x.poNo,
      total: x.amount || 0, amount: amt, basis: bopMpPct(amt, x.amount || 0) + '%', basisLabel: '도급 업무 비율' });
  }));
  const mats = typeof agentMatGoodsFinal === 'function' ? agentMatGoodsFinal() : [];
  mats.forEach(r => {
    if (!r.poNo) return;
    const sp = typeof agentMatGoodsSpreadFinal === 'function' ? agentMatGoodsSpreadFinal(r) : {};
    out.push({ key: 'mat|' + r.poNo, kind: '상품', obj: r, vendor: r.vendor || r.manufacturer || '', item: r.productDetail || r.small || '',
      po: r.poNo, total: r.purchase || r.amount || 0, amount: Number(sp[m] || 0), basis: '검수 예정', basisLabel: '검수 예정 금액' });
  });
  out.forEach(t => { t.last = bopRiLast(t.obj, m); t.sent = !!(t.last && t.last.type === 'create'); });
  return out;
}
// 고를 수 있는 달 — 마감 전 당월부터, 대상 PO에 금액이 있는 달(제 해석: 마감된 달은 실투입이 끝난 달로 봄)
function bopRiMonths() {
  const cur = bopRiCur(), set = {};
  (typeof osv3VendorsV3 !== 'undefined' ? osv3VendorsV3 : []).forEach(v => (v.pos || []).forEach(x => {
    if (x.poNo) bopMpMonths(x).forEach(m => { if (m >= cur) set[m] = 1; });
  }));
  (typeof agentMatGoodsFinal === 'function' ? agentMatGoodsFinal() : []).forEach(r => {
    if (r.poNo) Object.keys(agentMatGoodsSpreadFinal(r) || {}).forEach(m => { if (m >= cur) set[m] = 1; });
  });
  set[cur] = 1;
  return Object.keys(set).sort();
}
function bopRiList() {                                 // 지금 라디오에 맞는 줄만 — 생성: 금액 있고 안 보낸 것 / 취소: 보낸 것
  const all = bopRiTargets(bopRi.ym);
  return bopRi.mode === 'create' ? all.filter(t => t.amount > 0 && !t.sent) : all.filter(t => t.sent);
}
function bopRiOpen() { bopRi = { ym: bopRiCur(), mode: 'create', pick: {} }; bopRiRender(); }   // crud R — [실투입 생성] 팝업 열기
function bopRiClose() { bopRi = null; bopRiRender(); }                                          // crud N — 닫기
function bopRiMode(mode) { bopRi.mode = mode; bopRi.pick = {}; bopRi.done = null; bopRiRender(); }                // crud N — 생성 · 취소 라디오
function bopRiMonth(m) { bopRi.ym = m; bopRi.pick = {}; bopRi.done = null; bopRiRender(); }                       // crud R — 대상 월 고르기
function bopRiToggle(key, on) { if (on) bopRi.pick[key] = true; else delete bopRi.pick[key]; bopRiRender(); }   // crud N — 줄 고르기
function bopRiToggleAll(on) { bopRi.pick = {}; if (on) bopRiList().forEach(t => { bopRi.pick[t.key] = true; }); bopRiRender(); }   // crud N — 모두 고르기
function bopRiPicked() { return bopRiList().filter(t => bopRi.pick[t.key]); }
function bopRiRun() {                                  // crud C(생성) / D(취소) — 고른 PO 실행
  const p = bopRiPicked();
  if (!p.length) { showToast(bopRi.mode === 'create' ? '실투입을 생성할 PO를 골라 주세요.' : '생성을 취소할 PO를 골라 주세요.'); return; }
  const m = bopRi.ym, create = bopRi.mode === 'create';
  const sum = p.reduce((t, x) => t + (create ? x.amount : x.last.amount), 0);
  if (!confirm(create
    ? `${bopRiYmLabel(m)} 실투입 ${p.length}건, 합계 ${bopMpFmt(sum)}원을 생성합니다.\nPO별 금액을 ERP로 보내고 전표 생성을 요청합니다.`
    : `${bopRiYmLabel(m)} 실투입 ${p.length}건, 합계 ${bopMpFmt(sum)}원의 생성을 취소합니다.\nERP에 같은 금액의 마이너스 전표(89)를 요청합니다.`)) return;
  p.forEach(t => {
    const o = t.obj; if (!o.ri) o.ri = {};
    const log = o.ri[m] || (o.ri[m] = []);
    log.push({ type: create ? 'create' : 'cancel', amount: create ? t.amount : t.last.amount,
      slip: bopRiSlip(create ? '88' : '89', t.key + m, log.length), state: create ? '전표 생성 완료' : '취소 전표 생성 완료', at: bopRiNow() });
  });
  bopRi.pick = {};
  // 처리한 줄은 목록에서 빠지므로, 팝업 안에 결과를 남겨 둡니다(토스트만으로는 사라진 줄을 찾게 됨)
  bopRi.done = { create, n: p.length, sum, rows: p.map(t => ({ vendor: t.vendor, po: t.po, slip: bopRiLast(t.obj, m).slip })) };
  showToast(create ? `실투입 ${p.length}건(${bopMpFmt(sum)}원)을 생성했습니다 — ERP 전표번호를 받았습니다.`
    : `실투입 ${p.length}건(${bopMpFmt(sum)}원)의 생성을 취소했습니다 — ERP 마이너스 전표번호를 받았습니다.`);
  bopRiRender();
}
function bopRiRowsHtml(list) {
  const create = bopRi.mode === 'create';
  if (!list.length) return `<tr><td colspan="${create ? 8 : 9}" class="bop-ri-empty">${bopRiYmLabel(bopRi.ym)}에 ${create ? '실투입을 생성할 수 있는 PO가 없습니다.' : '생성을 취소할 수 있는 PO가 없습니다. 생성한 PO만 여기에 나옵니다.'}</td></tr>`;
  return list.map(t => {
    const hist = bopRiLog(t.obj, bopRi.ym), nCancel = hist.filter(e => e.type === 'cancel').length;
    return `<tr>
      <td class="ck"><input type="checkbox" ${bopRi.pick[t.key] ? 'checked' : ''} onchange="bopRiToggle('${t.key}',this.checked)" aria-label="${escHtml(t.vendor)} PO ${escHtml(t.po)} 고르기"></td>
      <td><em class="bop-ri-kind ${t.kind === '외주' ? 'os' : 'mat'}">${t.kind}</em></td>
      <td><b>${escHtml(t.vendor)}</b><i>${escHtml(t.item)}</i></td>
      <td>${escHtml(t.po)}</td>
      <td class="num">${bopMpFmt(t.total)}원</td>
      <td class="num">${t.kind === '외주' ? t.basis : '<span class="bop-ri-sub">검수 예정</span>'}</td>
      <td class="num"><b>${bopMpFmt(create ? t.amount : t.last.amount)}원</b>${create && nCancel ? `<i>취소한 뒤 다시 생성</i>` : ''}</td>
      ${create ? `<td>${t.last ? `<span class="bop-ri-st cancel">생성 취소함</span><i>${escHtml(t.last.at)}</i>` : '<span class="bop-ri-st ready">생성 전</span>'}</td>`
        : `<td>${escHtml(t.last.slip)}</td><td><span class="bop-ri-st sent">${escHtml(t.last.state)}</span><i>${escHtml(t.last.at)} 생성</i></td>`}
    </tr>`;
  }).join('');
}
function bopRiPopHtml() {
  if (!bopRi) return '';
  const create = bopRi.mode === 'create', list = bopRiList(), picked = list.filter(t => bopRi.pick[t.key]);
  const sum = picked.reduce((t, x) => t + (create ? x.amount : x.last.amount), 0);
  const all = bopRiTargets(bopRi.ym);
  const nReady = all.filter(t => t.amount > 0 && !t.sent).length, nSent = all.filter(t => t.sent).length;
  const months = bopRiMonths();
  const head = create
    ? '<th class="num">그 달 비율</th><th class="num">실투입 금액</th><th>상태</th>'
    : '<th class="num">그 달 비율</th><th class="num">실투입 금액</th><th>전표번호</th><th>처리 상태</th>';
  return `
    <div class="agv-pop-dim" onclick="if(event.target===this)bopRiClose()">
      <div class="agv-pop bop-ri" role="dialog" aria-modal="true" aria-label="실투입 생성">
        <div class="agv-pop-head">
          <div><strong>실투입 생성</strong><span>외주 · 상품 PO의 그 달 실투입을 BMS가 계산해 ERP로 보내고 전표를 받습니다</span></div>
          <button class="agv-pop-x" onclick="bopRiClose()" aria-label="닫기">✕</button>
        </div>
        <div class="agv-pop-body">
          <div class="bop-ri-ctl">
            <label class="bop-ri-month"><span>대상 월</span>
              <select onchange="bopRiMonth(this.value)" aria-label="대상 월">${months.map(m => `<option value="${m}" ${m === bopRi.ym ? 'selected' : ''}>${bopRiYmLabel(m)}${m === bopRiCur() ? ' (마감 전 당월)' : ''}</option>`).join('')}</select>
            </label>
            <div class="bop-ri-radio" role="radiogroup" aria-label="처리">
              <label class="${create ? 'on' : ''}"><input type="radio" name="bop-ri-mode" ${create ? 'checked' : ''} onchange="bopRiMode('create')"> 생성 <em>${nReady}건</em></label>
              <label class="${!create ? 'on' : ''}"><input type="radio" name="bop-ri-mode" ${!create ? 'checked' : ''} onchange="bopRiMode('cancel')"> 생성 취소 <em>${nSent}건</em></label>
            </div>
          </div>
          <ul class="bop-mp-rule">
            ${create
              ? `<li>실투입 금액 — 외주 = <b>PO 계약 금액 × 그 달 도급 업무 비율</b>, 상품 = <b>그 달 검수 예정 금액</b>(확정된 월별 계획 기준).</li>
                 <li>생성하면 PO별 금액을 ERP로 보내고 전표 생성을 요청합니다. 받은 전표번호 · 처리 상태는 [생성 취소]를 고르면 볼 수 있습니다.</li>`
              : `<li>생성한 PO만 나옵니다. 취소하면 ERP에 같은 금액의 마이너스 전표(89)를 요청합니다.</li>
                 <li>생성을 취소한 PO는 [생성]으로 돌아가 다시 생성할 수 있습니다.</li>`}
          </ul>
          ${bopRi.done ? `<div class="bop-ri-done ${bopRi.done.create ? '' : 'cancel'}" role="status">
            <b>${bopRi.done.create ? `${bopRi.done.n}건 실투입을 생성했습니다` : `${bopRi.done.n}건 생성을 취소했습니다`} · ${bopMpFmt(bopRi.done.sum)}원</b>
            <span>${bopRi.done.rows.map(r => `${escHtml(r.vendor)} PO ${escHtml(r.po)} → 전표 ${escHtml(r.slip)}`).join(' · ')}</span>
            <span>${bopRi.done.create ? '생성한 PO는 [생성 취소]를 고르면 전표번호 · 처리 상태와 함께 보입니다.' : '취소한 PO는 [생성]에서 다시 생성할 수 있습니다.'}</span>
          </div>` : ''}
          <table class="bop-ri-tb">
            <thead><tr>
              <th class="ck">${list.length ? `<input type="checkbox" onchange="bopRiToggleAll(this.checked)" aria-label="모두 고르기" ${picked.length && picked.length === list.length ? 'checked' : ''}>` : ''}</th>
              <th>구분</th><th>업체 · 내용</th><th>PO번호</th><th class="num">계약 · 구매 금액</th>${head}
            </tr></thead>
            <tbody>${bopRiRowsHtml(list)}</tbody>
            ${list.length ? `<tfoot><tr><td></td><td colspan="5">목록 합계 ${list.length}건</td><td class="num">${bopMpFmt(list.reduce((t, x) => t + (create ? x.amount : x.last.amount), 0))}원</td><td colspan="${create ? 1 : 2}"></td></tr></tfoot>` : ''}
          </table>
        </div>
        <div class="agv-pop-foot">
          <button class="${create ? 'agv-ok' : 'agv-ok bop-ri-cancel'}" onclick="bopRiRun()">${picked.length
            ? (create ? `고른 ${picked.length}건 실투입 생성 (${bopMpFmt(sum)}원)` : `고른 ${picked.length}건 생성 취소 (${bopMpFmt(sum)}원)`)
            : (create ? '고른 PO 실투입 생성' : '고른 PO 생성 취소')}</button>
          <button class="agv-cancel" onclick="bopRiClose()">닫음</button>
        </div>
      </div>
    </div>`;
}
function bopRiRender() {                               // 팝업만 다시 그림(전체 현황 표는 그대로)
  if (typeof document === 'undefined') return;
  let root = document.getElementById('bop-ri-root');
  if (!root) { root = document.createElement('div'); root.id = 'bop-ri-root'; document.body.appendChild(root); }
  root.innerHTML = bopRiPopHtml();
}
// [실투입 생성] 버튼은 예산 확정 화면을 다시 그리는 budget-status-view.js(renderBudgetConfirmScreen)가 아래 버튼 줄 왼쪽에 둡니다.
(function bopRiStyle() {
  if (typeof document === 'undefined' || document.getElementById('bop-ri-style')) return;
  const st = document.createElement('style');
  st.id = 'bop-ri-style';
  st.textContent = `
  .bcp-actions .bop-ri-open { margin-right:auto; height:36px; padding:0 16px; border:1px solid #1f3f7a; border-radius:8px;
    background:#fff; color:#1f3f7a; font-size:14px; font-weight:700; cursor:pointer; white-space:nowrap; }
  .bcp-actions .bop-ri-open:hover { background:#f1f5fb; }
  .agv-pop.bop-ri { width:min(1100px, calc(100vw - 48px)); }
  .bop-ri .agv-pop-head span { font-size:14px; }
  .bop-ri-ctl { display:flex; align-items:center; gap:24px; margin:0 0 12px; padding:12px 16px; background:#f6f7f9; border-radius:8px; }
  .bop-ri-month { display:flex; align-items:center; gap:10px; font-size:14px; color:#374151; font-weight:700; }
  .bop-ri-month select { height:36px; padding:0 10px; border:1px solid #cbd5e1; border-radius:6px; font:inherit; font-size:14px; font-weight:600; background:#fff; }
  .bop-ri-radio { display:inline-flex; gap:2px; padding:3px; border-radius:9px; background:#e5e8ed; }
  .bop-ri-radio label { display:inline-flex; align-items:center; gap:6px; height:32px; padding:0 14px; border-radius:7px; font-size:14px; font-weight:600; color:#4b5563; cursor:pointer; }
  .bop-ri-radio label.on { background:#fff; color:#111827; font-weight:800; box-shadow:0 1px 2px rgba(15,23,42,.14); }
  .bop-ri-radio input { margin:0; width:16px; height:16px; }
  .bop-ri-radio em { font-style:normal; font-size:13px; color:#5b6576; font-weight:600; }
  .bop-ri .bop-mp-rule { margin:0 0 12px; padding-left:18px; font-size:13.5px; line-height:1.65; color:#374151; }
  .bop-ri-tb { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; }
  .bop-ri-tb th { text-align:left; font-size:13px; font-weight:700; color:#4b5563; background:#f6f7f9; padding:8px 10px; border-bottom:1px solid #e3e6eb; white-space:nowrap; }
  .agv-pop.bop-ri .bop-ri-tb tbody td { font-size:14px; line-height:1.4; padding:9px 10px; border-bottom:1px solid #eef0f3; vertical-align:middle; }
  .bop-ri-tb .num { text-align:right; white-space:nowrap; }
  .bop-ri-tb th.num { text-align:right; }
  .bop-ri-tb .ck { width:36px; text-align:center; }
  .bop-ri-tb .ck input { width:18px; height:18px; cursor:pointer; }
  .bop-ri-tb td i { display:block; font-style:normal; font-size:12.5px; color:#6b7280; margin-top:2px; }
  .bop-ri-kind { display:inline-block; padding:2px 8px; border-radius:5px; font-style:normal; font-size:12.5px; font-weight:700; }
  .bop-ri-kind.os { background:#fbeef3; color:#9d3a63; }
  .bop-ri-kind.mat { background:#f8f0e3; color:#8a5a17; }
  .bop-ri-sub { color:#6b7280; font-size:13px; }
  .bop-ri-st { font-size:13.5px; font-weight:700; }
  .bop-ri-st.ready { color:#1d4ed8; }
  .bop-ri-st.sent { color:#0f7a4d; }
  .bop-ri-st.cancel { color:#b45309; }
  .bop-ri-tb tfoot td { padding:9px 10px; font-size:14px; font-weight:800; color:#111827; background:#f6f7f9; }
  .bop-ri-done { display:flex; flex-direction:column; gap:3px; margin:0 0 12px; padding:10px 14px; border:1px solid #b7e1c8; border-radius:8px; background:#f0faf4; }
  .bop-ri-done b { font-size:14.5px; color:#0f5d3b; }
  .bop-ri-done span { font-size:13px; color:#374151; line-height:1.5; }
  .bop-ri-done.cancel { border-color:#f1d3a8; background:#fff8ee; }
  .bop-ri-done.cancel b { color:#8a4a0b; }
  .bop-ri-empty { text-align:center; color:#6b7280; padding:28px 0 !important; }
  .bop-ri .agv-pop-foot { justify-content:flex-end; }
  .bop-ri .agv-pop-foot > button { flex:0 0 auto; width:auto; min-height:42px; padding:10px 22px; }
  .bop-ri .agv-pop-foot > button:disabled { background:#fff; color:#6b7280; border-color:#cbd5e1; cursor:not-allowed; }
  .bop-ri .agv-pop-foot > .bop-ri-cancel:not(:disabled) { background:#fff; color:#c40025; border-color:#c40025; }`;
  document.head.appendChild(st);
})();


/* ── [2026.12.15] 상품재료비 — 월별 검수 예정 금액 (외주 월별 계획과 같은 방식) ─────────────────────
   2026.12.08 협의 · 12.15 사용자 확인: POP에서 상품 확정 견적과 월별 납품 예정 금액을 받아 BMS의 월별 검수 예정 금액으로 쓰고,
   외주와 마찬가지로 PM이 월별로 고칠 수 있게 합니다(외주 · 상품 모두 월별 수정 필요). 실투입(상품) 금액 = 그 달 검수 예정 금액.
   · 상품은 비율 없이 금액만 입력. 합계 = 계획 금액, 마감된 달은 못 고침, 저장 = 실행예산 변경 → 수기 입력 조정안(결재).
   · 기본값: [검수 주기대로 나누기](기존 검수 주기 칸 — 없애지 않음) / POP 확정 견적이 있으면 [POP 납품 예정대로].
   · 고친 월별 값은 r.mgMonthly 에 두고, 그 때의 계획 금액 · 납품 기간 · 검수 주기를 함께 적어 둡니다(r.mgKey).
     구매계획 수정에서 셋 중 하나라도 바뀌면 고친 월별 값은 쓰지 않고 다시 검수 주기대로 나눕니다.
   공유 파일은 고치지 않습니다 — agentMatGoodsSpreadFinal 을 감싸고, 재료비 상세 렌더러 출력에 버튼만 붙입니다. */

// 목업 — POP 확정 견적의 월별 납품 예정 금액(라이선스플러스 PO 4500241031, 5,200만 원)
(function bopMgSeed() {
  if (typeof AGENT_MAT_PO_SEED_FINAL === 'undefined' || !AGENT_MAT_PO_SEED_FINAL['mi-1001']) return;
  AGENT_MAT_PO_SEED_FINAL['mi-1001'].popPlan = { '2026-09': 10400000, '2026-12': 13900000, '2027-03': 13900000, '2027-06': 13800000 };
})();
function bopMgKey(r) { return [r.amount || 0, r.deliveryStart || '', r.deliveryEnd || '', r.inspectCycle || '월별'].join('|'); }
function bopMgMonths(r) { return typeof monthRangeByDate === 'function' ? monthRangeByDate(r.deliveryStart || '', r.deliveryEnd || '') : []; }
(function () {
  const before = typeof agentMatGoodsSpreadFinal === 'function' ? agentMatGoodsSpreadFinal : null;
  if (!before) return;
  window.bopMgSpreadAuto = before;                       // 검수 주기대로 나눈 값(원래 계산)
  agentMatGoodsSpreadFinal = function (x) {
    if (x && x.mgMonthly && x.mgKey === bopMgKey(x)) {
      const out = {};
      Object.keys(x.mgMonthly).forEach(m => { if (x.mgMonthly[m]) out[m] = x.mgMonthly[m]; });
      return out;
    }
    return before.apply(this, arguments);
  };
})();

var bopMg = null;   // { id, rows: { 'YYYY-MM': 금액 } }
function bopMgRow(id) { return (typeof agentMatGoodsFinal === 'function' ? agentMatGoodsFinal() : []).find(r => r.id === id) || null; }
function bopMgOpen(id) {                               // crud R — 월별 검수 예정 팝업 열기
  const r = bopMgRow(id); if (!r) return;
  const sp = agentMatGoodsSpreadFinal(r), rows = {};
  bopMgMonths(r).forEach(m => { rows[m] = Number(sp[m] || 0); });
  bopMg = { id, rows };
  renderBudgetPage();
}
function bopMgClose() { bopMg = null; renderBudgetPage(); }   // crud N — 닫기
function bopMgFill(src) {                              // 마감 안 된 달만 src 값으로 채움
  const r = bopMgRow(bopMg.id); if (!r) return;
  bopMgMonths(r).filter(m => !bopMpLocked(m)).forEach(m => { bopMg.rows[m] = Number(src[m] || 0); });
  renderBudgetPage();
}
function bopMgCycle() {                                // crud U — [검수 주기대로 나누기]
  const r = bopMgRow(bopMg.id); if (!r) return;
  const auto = window.bopMgSpreadAuto ? window.bopMgSpreadAuto(r) : {};
  // 마감된 달 금액은 그대로 두고, 남은 금액을 검수 주기 달에 다시 나눔
  const ms = bopMgMonths(r), open = ms.filter(m => !bopMpLocked(m)).filter(m => auto[m]);
  const fixed = ms.filter(m => bopMpLocked(m)).reduce((t, m) => t + (bopMg.rows[m] || 0), 0);
  const rest = (r.amount || 0) - fixed, out = {};
  if (!open.length) { showToast('검수 주기에 맞는 마감 안 된 달이 없습니다. 금액을 직접 넣어 주세요.'); return; }
  const unit = Math.floor(rest / open.length);
  open.forEach((m, k) => { out[m] = k === open.length - 1 ? rest - unit * (open.length - 1) : unit; });
  bopMgFill(out);
}
function bopMgPop() { const r = bopMgRow(bopMg.id); if (r && r.popPlan) bopMgFill(r.popPlan); }   // crud U — [POP 납품 예정대로]
function bopMgInput(el) {                              // crud U — 검수 예정 금액 입력(다시 그리지 않음)
  const n = Number(String(el.value).replace(/[^\d]/g, '')) || 0;
  bopMg.rows[el.dataset.m] = n;
  el.value = n ? bopMpFmt(n) : '';
  const f = document.getElementById('bop-mg-foot'); if (f) f.innerHTML = bopMgFootHtml();
}
function bopMgSums() {
  const r = bopMgRow(bopMg.id), ms = bopMgMonths(r);
  const sum = ms.reduce((t, m) => t + (bopMg.rows[m] || 0), 0);
  return { total: r.amount || 0, sum, diff: (r.amount || 0) - sum };
}
function bopMgFootHtml() {
  const s = bopMgSums();
  const msg = !s.diff ? '<span class="ok">계획 금액과 맞습니다</span>'
    : s.diff > 0 ? `<span class="bad">계획 금액보다 ${bopMpFmt(s.diff)}원 모자랍니다</span>`
    : `<span class="bad">계획 금액보다 ${bopMpFmt(-s.diff)}원 많습니다</span>`;
  return `<td>합계</td><td class="num">${bopMpFmt(s.sum)}원</td><td>${msg}</td>`;
}
function bopMgSave() {                                 // crud U — 월별 검수 예정 저장(실행예산 변경 · 결재 대상)
  const r = bopMgRow(bopMg.id); if (!r) return;
  const s = bopMgSums();
  if (s.diff) { showToast(`월별 합계가 계획 금액(${bopMpFmt(s.total)}원)과 ${bopMpFmt(Math.abs(s.diff))}원 다릅니다. 맞춘 뒤 저장해 주세요.`); return; }
  const before = agentMatGoodsSpreadFinal(r);
  const ms = bopMgMonths(r);
  if (!ms.some(m => (bopMg.rows[m] || 0) !== Number(before[m] || 0))) { bopMg = null; showToast('바뀐 내용이 없습니다.'); renderBudgetPage(); return; }
  const prev = JSON.parse(JSON.stringify(r));
  r.mgMonthly = {}; ms.forEach(m => { r.mgMonthly[m] = bopMg.rows[m] || 0; });
  r.mgKey = bopMgKey(r);
  if (typeof agentMatDeltaAddFinal === 'function') agentMatDeltaAddFinal('goods', '상품재료비', prev, r);
  const lb = `${r.productDetail || r.small || ''}${r.poNo ? ' PO ' + r.poNo : ''}`;
  agentHandRecordFinal('재료비', '상품재료비', `월별 계획(검수 예정 금액) 변경 · ${lb}`,
    agentMonthsDiffFinal(agentMatGoodsSpreadFinal(r), before), [r]);
  r.bopMgEdited = true;
  bopMg = null;
  agentHandToastFinal(`월별 계획을 바꿨습니다 (${lb})`);
  renderBudgetPage();
}
function bopMgPopHtml() {
  if (!bopMg) return '';
  const r = bopMgRow(bopMg.id); if (!r) return '';
  const can = typeof agentCanEditFinal === 'function' ? agentCanEditFinal() : true;
  const ms = bopMgMonths(r), hasOpen = ms.some(m => !bopMpLocked(m));
  const pop = r.popPlan || null;
  const body = ms.map(m => {
    const a = bopMg.rows[m] || 0, lock = bopMpLocked(m) || !can;
    const label = `${Number(m.slice(0, 4))}년 ${Number(m.slice(5, 7))}월`;
    return `<tr class="${bopMpLocked(m) ? 'lock' : ''}">
      <td><b>${label}</b></td>
      <td class="num">${lock ? bopMpFmt(a) + '원'
        : `<span class="bop-mp-in amt"><input data-m="${m}" inputmode="numeric" value="${a ? bopMpFmt(a) : ''}" placeholder="0" oninput="bopMgInput(this)" aria-label="${label} 검수 예정 금액"><i>원</i></span>`}</td>
      <td>${bopMpLocked(m) ? '<em class="bop-mp-st done">마감</em>' : pop && pop[m] ? `<span class="bop-mg-pop">POP 납품 예정 ${bopMpFmt(pop[m])}원</span>` : '<em class="bop-mp-st">예정</em>'}</td>
    </tr>`;
  }).join('');
  return `
    <div class="agv-pop-dim" onclick="if(event.target===this)bopMgClose()">
      <div class="agv-pop bop-mp" role="dialog" aria-modal="true" aria-label="월별 계획 — 검수 예정 금액">
        <div class="agv-pop-head">
          <div><strong>월별 계획 — 검수 예정 금액</strong><span>${escHtml(r.productDetail || r.small || '')} · ${escHtml(r.vendor || r.manufacturer || '')}</span></div>
          <button class="agv-pop-x" onclick="bopMgClose()" aria-label="닫기">✕</button>
        </div>
        <div class="agv-pop-body">
          <dl class="bop-mp-info">
            <div><dt>PO번호</dt><dd>${r.poNo ? escHtml(r.poNo) : '<span class="agos-none">아직 없음(계약 대기)</span>'}</dd></div>
            <div><dt>납품 기간</dt><dd>${escHtml(r.deliveryStart || '')} ~ ${escHtml(r.deliveryEnd || '')}</dd></div>
            <div><dt>검수 주기</dt><dd>${escHtml(r.inspectCycle || '월별')}</dd></div>
            <div><dt>계획 금액</dt><dd><b>${bopMpFmt(r.amount || 0)}원</b></dd></div>
          </dl>
          <ul class="bop-mp-rule">
            <li>그 달 검수 예정 금액이 그 달 <b>상품 실투입 금액</b>이 됩니다. POP 확정 견적의 월별 납품 예정 금액을 받아 기본값으로 씁니다.</li>
            <li>달마다 금액을 고칠 수 있습니다. 합계는 계획 금액과 같아야 하고, 마감된 달은 고칠 수 없습니다.</li>
            <li>저장하면 실행예산 변경으로 [예산 조정안]에 올라가 결재를 거칩니다. 구매계획에서 금액 · 납품 기간 · 검수 주기를 바꾸면 다시 검수 주기대로 나뉩니다.</li>
          </ul>
          ${can && hasOpen ? `<div class="bop-mp-bar">
            <button type="button" class="agos-ed" onclick="bopMgCycle()">검수 주기대로 나누기</button>
            ${pop ? '<button type="button" class="agos-ed" onclick="bopMgPop()">POP 납품 예정대로</button>' : ''}
            <span>마감 안 된 달만 바뀝니다</span>
          </div>` : ''}
          <table class="bop-mp-tb">
            <thead><tr><th>월</th><th class="num">검수 예정 금액</th><th>참고</th></tr></thead>
            <tbody>${body}</tbody>
            <tfoot><tr id="bop-mg-foot">${bopMgFootHtml()}</tr></tfoot>
          </table>
        </div>
        <div class="agv-pop-foot">
          ${can && hasOpen ? '<button class="agv-ok" onclick="bopMgSave()">저장</button>' : ''}
          <button class="agv-cancel" onclick="bopMgClose()">닫음</button>
        </div>
      </div>
    </div>`;
}
// 상품재료비 표 — 계획 금액 아래 [월별 계획 수정 / 조회](12/22 이름을 외주비와 맞춤) · 바꾼 줄 표시 + 팝업
function bopMgDecorate(html) {
  if (typeof html !== 'string' || html.indexOf('agmg') < 0 || typeof document === 'undefined') return html;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const table = tpl.content.querySelector('table.agmg');
  if (!table || !table.tBodies[0]) return html;
  const heads = Array.prototype.map.call(table.querySelectorAll('thead th'), th => th.textContent.trim());
  const iAmt = heads.indexOf('계획 금액'), iPo = heads.indexOf('PO번호'), iSt = heads.indexOf('상태');
  const can = typeof agentCanEditFinal === 'function' ? agentCanEditFinal() : true;
  const list = typeof agentMatGoodsFinal === 'function' ? agentMatGoodsFinal() : [];
  Array.prototype.forEach.call(table.tBodies[0].rows, tr => {
    let r = null;
    const ed = tr.querySelector('button[onclick*="agentMatGoodsOpenFinal"]');
    const mm = ed && /agentMatGoodsOpenFinal\('([^']+)'\)/.exec(ed.getAttribute('onclick'));
    if (mm) r = list.find(x => x.id === mm[1]);
    else if (iPo >= 0 && tr.cells[iPo]) {
      const no = String((tr.cells[iPo].firstChild || {}).textContent || '').trim();
      r = no ? list.find(x => x.poNo === no) : null;
    }
    if (!r || !tr.cells[iAmt]) return;
    const open = bopMgMonths(r).some(m => !bopMpLocked(m));
    tr.cells[iAmt].insertAdjacentHTML('beforeend', `<button type="button" class="bop-mp-btn" onclick="event.stopPropagation();bopMgOpen('${r.id}')">${can && open ? '월별 계획 수정' : '월별 계획 조회'}</button>`);
    if (r.bopMgEdited && iSt >= 0 && tr.cells[iSt] && typeof agentHandOpenFinal === 'function' && agentHandOpenFinal(r.handPid)) {
      tr.cells[iSt].insertAdjacentHTML('beforeend', '<em class="aglb-st hand bop-mp-mark">월별 계획 변경(결재전)</em>');
    }
  });
  return tpl.innerHTML + bopMgPopHtml();
}
(function () {
  const before = window.renderAgentMaterialDetailFinal;
  if (typeof before !== 'function') return;
  window.renderAgentMaterialDetailFinal = function () { return bopMgDecorate(before.apply(this, arguments)); };
})();
(function bopMgStyle() {
  if (typeof document === 'undefined' || document.getElementById('bop-mg-style')) return;
  const st = document.createElement('style');
  st.id = 'bop-mg-style';
  st.textContent = `
  table.agmg .bop-mp-btn { display:block; margin:6px 0 0 auto; height:28px; padding:0 10px; border:1px solid #c7d2e3; border-radius:6px;
    background:#fff; color:#1f3f7a; font-size:13px; font-weight:600; white-space:nowrap; cursor:pointer; }
  table.agmg .bop-mp-btn:hover { background:#f1f5fb; border-color:#3b5fa6; }
  table.agmg .bop-mp-mark { display:inline-block; margin-top:4px; }
  .bop-mg-pop { font-size:13px; color:#5b6576; }`;
  document.head.appendChild(st);
})();

/* ── [2026.12.17] 외주비 › 이관외주비 — PO번호 칸 없앰 ─────────────────────────────
   이관은 프로젝트끼리 원가를 옮기는 것이라 구매(POP)에서 PO가 발행되지 않습니다.
   표의 [PO번호] 열과 등록 · 수정 칸의 [PO번호] 입력을 뺍니다(원본: budget-agent-console.js
   renderAgentOsSubFinal · renderAgentOsEdPopFinal, 다른 담당 파일이라 여기서 덮어씀).
   PO번호 입력칸이 없으면 저장(agentOsEdSaveFinal)은 빈 값으로 읽어 PO 없이 저장합니다. */
function bopTrNoPoTable(html) {
  return String(html || '')
    .replace('<th>PO번호</th>', '')
    .replace(/<td class="agos-po">[\s\S]*?<\/td>/g, '')
    .replace(/colspan="(\d+)" class="aglb-empty"/, (m, n) => `colspan="${Number(n) - 1}" class="aglb-empty"`)
    // PM 지시 행 — 빈 칸 하나를 상태 칸 앞으로 옮겨 [계획] 열에 금액이 오게 맞춤
    .replace(/(<tr class="aglb-dir">[\s\S]*?)<td><\/td>([\s\S]*?)(<td><em class="aglb-st dir">)/, '$1$2<td></td>$3')
    // 합계 행 — PO번호 열 몫의 빈 칸 하나 뺌
    .replace(/(<tfoot><tr>\s*<td>합계[^<]*<\/td>)<td><\/td>/, '$1');
}
(function () {
  const before = window.renderAgentOsSubFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOsSubFinal = function (subName) {
    const html = before.apply(this, arguments);
    return (typeof agentOsIsTrFinal === 'function' && agentOsIsTrFinal(subName)) ? bopTrNoPoTable(html) : html;
  };
})();
(function () {
  const before = window.renderAgentOsEdPopFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOsEdPopFinal = function () {
    const html = before.apply(this, arguments);
    if (html.indexOf('id="agos-ed-type"') < 0) return html;      // 이관외주비 등록 · 수정 칸일 때만
    return html.replace(/<label><span>PO번호<\/span><input id="agos-ed-po"[^>]*><\/label>/, '');
  };
})();

/* ── [2026.12.22 남주] PO번호는 어디서도 고칠 수 없음 ─────────────────────────
   PO번호는 구매시스템에서 PO가 발행되면 들어오는 값이라 원가조정에서 입력 · 수정하지 않습니다.
   - 외주비 소계정 항목 등록 · 수정 칸(agos-ed-po, 원본 budget-agent-console.js renderAgentOsEdPopFinal)
   - 상품재료비 입력 칸(material-po-no, 원본 budget-status-5.js renderMaterialItemForm)
   입력칸은 지우지 않고 읽기 전용으로 둡니다 — 저장(agentOsEdSaveFinal 등)이 이 칸 값을 읽으므로
   지우면 이미 연결된 PO번호가 빈 값으로 덮입니다. 표 안 입력 행(budget-inline-edit.js)도 같은 칸을 옮겨 쓰므로 함께 막힙니다. */
const BOP_PO_RO_PH = 'PO 발행 후 구매시스템에서 연결';
function bopPoReadonly(html, id) {
  const re = new RegExp('<input id="' + id + '"([^>]*)>');
  return String(html || '').replace(re, function (m, attrs) {
    const a = attrs.replace(/\s(readonly|maxlength="\d+"|inputmode="\w+")/g, '').replace(/\splaceholder="[^"]*"/, '');
    return '<input id="' + id + '"' + a + ' readonly tabindex="-1" class="bop-po-ro" aria-readonly="true" placeholder="' + BOP_PO_RO_PH + '">';
  });
}
(function () {
  const before = window.renderAgentOsEdPopFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOsEdPopFinal = function () { return bopPoReadonly(before.apply(this, arguments), 'agos-ed-po'); };
})();
(function () {
  if (typeof renderMaterialItemForm !== 'function') return;
  const before = renderMaterialItemForm;
  renderMaterialItemForm = function () { return bopPoReadonly(before.apply(this, arguments), 'material-po-no'); };
})();
(function bopPoRoStyle() {
  if (typeof document === 'undefined' || document.getElementById('bop-po-ro-style')) return;
  const st = document.createElement('style');
  st.id = 'bop-po-ro-style';
  st.textContent = 'input.bop-po-ro{background:#f1f5f9 !important;color:#334155 !important;border-color:#e2e8f0 !important;cursor:default;box-shadow:none !important}'
    + 'input.bop-po-ro::placeholder{color:#64748b}'
    // [12/22] 소계정 표(table.aglb) [월별 계획 수정] — 실투입대상 외주비 표(table.agos-flat)의 같은 버튼과 똑같이
    + 'table.aglb .bop-mp-btn{display:block;margin:6px 0 0 auto;height:28px;padding:0 10px;border:1px solid #c7d2e3;border-radius:6px;background:#fff;color:#1f3f7a;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer}'
    + 'table.aglb .bop-mp-btn:hover{background:#f1f5fb;border-color:#3b5fa6}';
  document.head.appendChild(st);
})();

/* ── [2026.12.22 남주] 외주비 소계정 항목 — PO번호가 있으면 월별 계획(도급 업무 비율) ─────────────
   실투입대상 외주비(업체 PO 줄)에만 있던 월별 계획을 PO번호가 있는 다른 소계정 항목에도 붙입니다
   (전문직수수료/제안/기타 · 외주출장비 · 공사MA · 기타외주비. 이관외주비는 PO가 없어 제외).
   · 공사MA는 금액만 입력(도급 업무 비율 칸 없음).
   · 원래 항목 금액은 기간에 균등 배분(budget-agent-console.js agentOsItemMonthsFinal) — 월별 계획을 저장하면
     그 항목은 저장한 달별 금액(x.bopMiPlan)을 씁니다. 공유 파일은 고치지 않고 함수만 감쌉니다.
   · 저장 = 실행예산 변경 → [예산 조정안]에 수기 입력으로 올라감(agentHandRecordFinal). 마감된 달은 못 고침. */
var bopMi = null;   // { sub, id, rows: { 'YYYY-MM': 금액 } }
function bopMiAmtOnly(name) { return /공사\s*MA/i.test(String(name || '')); }
function bopMiFind(sub, id) {
  const name = (typeof agentOsSubNamesFinal === 'function') ? agentOsSubNamesFinal()[sub] : '';
  const x = name ? agentOsItemsFinal(name).find(r => r.id === id) : null;
  return x ? { name, x } : null;
}
function bopMiMonths(x) { return (typeof monthRangeByDate === 'function') ? monthRangeByDate(x.start || '', x.end || '') : []; }
(function () {
  if (typeof agentOsItemMonthsFinal !== 'function') return;
  const before = agentOsItemMonthsFinal;
  agentOsItemMonthsFinal = function (subName, x) {
    if (x && x.bopMiPlan && x.poNo && !(typeof agentOsIsTrFinal === 'function' && agentOsIsTrFinal(subName))) {
      const out = {};
      Object.keys(x.bopMiPlan).forEach(m => { if (x.bopMiPlan[m]) out[m] = x.bopMiPlan[m]; });
      return out;
    }
    return before.apply(this, arguments);
  };
})();
function bopMiCanEdit(f) {
  const can = typeof agentCanEditFinal === 'function' ? agentCanEditFinal() : true;
  return can && f.x.status !== '집행완료' && bopMiMonths(f.x).some(m => !bopMpLocked(m));
}
function bopMiOpen(sub, id) {                          // crud R — 소계정 항목 월별 계획 팝업 열기
  const f = bopMiFind(sub, id); if (!f) return;
  const now = agentOsItemMonthsFinal(f.name, f.x), rows = {};
  bopMiMonths(f.x).forEach(m => { rows[m] = now[m] || 0; });
  bopMi = { sub, id, rows };
  renderBudgetPage();
}
function bopMiClose() { bopMi = null; renderBudgetPage(); }   // crud N — 팝업 닫기
function bopMiEven() {                                 // crud U — [기간 균등 안분] 마감 안 된 달에 남은 금액을 똑같이
  const f = bopMiFind(bopMi.sub, bopMi.id); if (!f) return;
  const months = bopMiMonths(f.x), open = months.filter(m => !bopMpLocked(m));
  if (!open.length) { showToast('마감 안 된 달이 없어 바꿀 수 없습니다.'); return; }
  const rest = (f.x.amount || 0) - months.filter(bopMpLocked).reduce((t, m) => t + (bopMi.rows[m] || 0), 0);
  const unit = Math.floor(rest / open.length);
  open.forEach((m, k) => { bopMi.rows[m] = k === open.length - 1 ? rest - unit * (open.length - 1) : unit; });
  renderBudgetPage();
}
function bopMiInput(el, kind) {                        // crud U — 비율 또는 금액 입력(다시 그리지 않음)
  const f = bopMiFind(bopMi.sub, bopMi.id); if (!f) return;
  const total = f.x.amount || 0, m = el.dataset.m, tr = el.closest('tr');
  if (kind === 'pct') {
    const p = parseFloat(String(el.value).replace(/[^\d.]/g, '')) || 0;
    bopMi.rows[m] = Math.round(total * p / 100);
    const a = tr.querySelector('input[data-k="amt"]'); if (a) a.value = bopMpFmt(bopMi.rows[m]);
  } else {
    const n = Number(String(el.value).replace(/[^\d]/g, '')) || 0;
    bopMi.rows[m] = n;
    el.value = n ? bopMpFmt(n) : '';
    const p = tr.querySelector('input[data-k="pct"]'); if (p) p.value = bopMpPct(n, total);
  }
  const ft = document.getElementById('bop-mi-foot'); if (ft) ft.innerHTML = bopMiFootHtml();
}
function bopMiSums() {
  const f = bopMiFind(bopMi.sub, bopMi.id), months = bopMiMonths(f.x);
  const sum = months.reduce((t, m) => t + (bopMi.rows[m] || 0), 0);
  return { total: f.x.amount || 0, sum, diff: (f.x.amount || 0) - sum, open: months.filter(m => !bopMpLocked(m)), amtOnly: bopMiAmtOnly(f.name) };
}
function bopMiFootHtml() {
  const s = bopMiSums();
  const msg = !s.diff ? '<span class="ok">PO 금액과 맞습니다</span>'
    : Math.abs(s.diff) <= s.open.length ? `<span class="ok">끝 원 단위 ${bopMpFmt(Math.abs(s.diff))}원은 저장할 때 마지막 달에 맞춥니다</span>`
    : s.diff > 0 ? `<span class="bad">PO 금액보다 ${bopMpFmt(s.diff)}원 모자랍니다</span>`
    : `<span class="bad">PO 금액보다 ${bopMpFmt(-s.diff)}원 많습니다</span>`;
  return `<td>합계</td>${s.amtOnly ? '' : `<td class="num">${bopMpPct(s.sum, s.total)}%</td>`}<td class="num">${bopMpFmt(s.sum)}원</td><td>${msg}</td>`;
}
function bopMiSave() {                                 // crud U — 월별 계획 저장(실행예산 변경 · 결재 대상)
  const f = bopMiFind(bopMi.sub, bopMi.id); if (!f) return;
  const s = bopMiSums();
  if (s.diff && Math.abs(s.diff) > s.open.length) {
    showToast(`월별 합계가 PO 금액(${bopMpFmt(s.total)}원)과 ${bopMpFmt(Math.abs(s.diff))}원 다릅니다. 맞춘 뒤 저장해 주세요.`);
    return;
  }
  if (s.diff && s.open.length) { const last = s.open[s.open.length - 1]; bopMi.rows[last] = (bopMi.rows[last] || 0) + s.diff; }
  const before = agentOsItemMonthsFinal(f.name, f.x);
  const months = bopMiMonths(f.x);
  if (!months.some(m => (bopMi.rows[m] || 0) !== (before[m] || 0))) { bopMi = null; showToast('바뀐 내용이 없습니다.'); renderBudgetPage(); return; }
  f.x.bopMiPlan = {};
  months.forEach(m => { f.x.bopMiPlan[m] = bopMi.rows[m] || 0; });
  const what = s.amtOnly ? '월별 계획(금액)' : '월별 계획(도급 업무 비율)';
  const lb = `${f.x.name} PO ${f.x.poNo}`;
  agentHandRecordFinal('외주비', f.name, `${what} 변경 · ${lb}`, agentMonthsDiffFinal(agentOsItemMonthsFinal(f.name, f.x), before), [f.x]);
  bopMi = null;
  agentHandToastFinal(`월별 계획을 바꿨습니다 (${lb})`);
  renderBudgetPage();
}
function bopMiPopHtml() {
  if (!bopMi) return '';
  const f = bopMiFind(bopMi.sub, bopMi.id); if (!f) return '';
  const x = f.x, total = x.amount || 0, amtOnly = bopMiAmtOnly(f.name);
  const edit = bopMiCanEdit(f), months = bopMiMonths(x);
  const title = amtOnly ? '월별 계획 — 금액' : '월별 계획 — 도급 업무 비율';
  const body = months.map(m => {
    const a = bopMi.rows[m] || 0, lock = bopMpLocked(m) || !edit;
    const label = `${Number(m.slice(0, 4))}년 ${Number(m.slice(5, 7))}월`;
    return `<tr class="${bopMpLocked(m) ? 'lock' : ''}">
      <td><b>${label}</b></td>
      ${amtOnly ? '' : `<td class="num">${lock ? bopMpPct(a, total) + '%'
        : `<span class="bop-mp-in"><input data-m="${m}" data-k="pct" inputmode="decimal" value="${bopMpPct(a, total)}" oninput="bopMiInput(this,'pct')" aria-label="${label} 도급 업무 비율"><i>%</i></span>`}</td>`}
      <td class="num">${lock ? bopMpFmt(a) + '원'
        : `<span class="bop-mp-in amt"><input data-m="${m}" data-k="amt" inputmode="numeric" value="${bopMpFmt(a)}" oninput="bopMiInput(this,'amt')" aria-label="${label} 금액"><i>원</i></span>`}</td>
      <td>${bopMpLocked(m) ? '<em class="bop-mp-st done">마감</em>' : '<em class="bop-mp-st">예정</em>'}</td>
    </tr>`;
  }).join('');
  return `
    <div class="agv-pop-dim" onclick="if(event.target===this)bopMiClose()">
      <div class="agv-pop bop-mp" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="agv-pop-head">
          <div><strong>${title}</strong><span>${escHtml(f.name)} · ${escHtml(x.name || '')} · ${escHtml(x.party || '')}</span></div>
          <button class="agv-pop-x" onclick="bopMiClose()" aria-label="닫기">✕</button>
        </div>
        <div class="agv-pop-body">
          <dl class="bop-mp-info">
            <div><dt>PO번호</dt><dd>${escHtml(x.poNo)}</dd></div>
            <div><dt>기간</dt><dd>${escHtml(x.start || '')} ~ ${escHtml(x.end || '')}</dd></div>
            <div><dt>PO 금액</dt><dd><b>${bopMpFmt(total)}원</b></dd></div>
          </dl>
          <ul class="bop-mp-rule">
            ${amtOnly
              ? '<li>공사MA는 <b>달마다 금액만</b> 입력합니다(도급 업무 비율 없음).</li>'
              : '<li>매달 금액 = <b>PO 금액 × 그 달 도급 업무 비율</b>. 비율과 금액 중 편한 쪽을 입력하면 다른 쪽이 따라 바뀝니다.</li>'}
            <li>마감된 달은 고칠 수 없습니다. 저장하면 실행예산 변경으로 [예산 조정안]에 올라가 결재를 거칩니다.</li>
          </ul>
          ${edit ? `<div class="bop-mp-bar">
            <button type="button" class="agos-ed" onclick="bopMiEven()">기간 균등 안분</button>
            <span>마감 안 된 달에 남은 금액을 나눕니다</span>
          </div>` : ''}
          <table class="bop-mp-tb">
            <thead><tr><th>월</th>${amtOnly ? '' : '<th class="num">도급 업무 비율</th>'}<th class="num">금액</th><th>상태</th></tr></thead>
            <tbody>${body}</tbody>
            <tfoot><tr id="bop-mi-foot">${bopMiFootHtml()}</tr></tfoot>
          </table>
        </div>
        <div class="agv-pop-foot">
          ${edit ? '<button class="agv-ok" onclick="bopMiSave()">저장</button>' : ''}
          <button class="agv-cancel" onclick="bopMiClose()">닫음</button>
        </div>
      </div>
    </div>`;
}
// 소계정 표 — PO번호가 있는 줄의 금액 아래에 [월별 계획 수정 / 조회] 버튼, 표 뒤에 팝업
(function () {
  const before = window.renderAgentOsSubFinal;
  if (typeof before !== 'function') return;
  window.renderAgentOsSubFinal = function (subName, idx) {
    const html = before.apply(this, arguments);
    if (typeof agentOsIsTrFinal === 'function' && agentOsIsTrFinal(subName)) return html;
    const byPo = {};
    agentOsItemsFinal(subName).forEach(x => { if (x.poNo) byPo[x.poNo] = x; });
    let out = String(html || '');
    if (Object.keys(byPo).length && typeof document !== 'undefined') {
      const tpl = document.createElement('template');
      tpl.innerHTML = out;
      const table = tpl.content.querySelector('table.aglb');
      if (table && table.tBodies[0]) {
        const heads = Array.prototype.map.call(table.querySelectorAll('thead th'), th => th.textContent.trim());
        const iAmt = heads.indexOf('금액');
        Array.prototype.forEach.call(table.tBodies[0].rows, tr => {
          const po = tr.querySelector('td.agos-po'), x = po && byPo[po.textContent.trim()];
          if (!x || iAmt < 0 || !tr.cells[iAmt]) return;
          const lab = bopMiCanEdit({ name: subName, x }) ? '월별 계획 수정' : '월별 계획 조회';
          tr.cells[iAmt].insertAdjacentHTML('beforeend', `<button type="button" class="bop-mp-btn" onclick="event.stopPropagation();bopMiOpen(${idx},'${x.id}')">${lab}</button>`);
        });
        out = tpl.innerHTML;
      }
    }
    return out + (bopMi && bopMi.sub === idx ? bopMiPopHtml() : '');
  };
})();
