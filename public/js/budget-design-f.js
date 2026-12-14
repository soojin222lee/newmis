// ════════════════════════════════════════════════════════════════════════════════
//  수행원가 > 원가조정 — 화면 개편 F안 (시안 브랜치 feature/nj-budget-ui)                    작성: 남주
//  원가조정 파일들(budget-agent-console · flat-layers · design-d · design-e …) 맨 뒤에 로드되어 화면 배치만 새로 그립니다.
//  원본 파일은 고치지 않습니다. 반영 · 택1 · 삭제 · 기안 · 대화 명령 · 계정 상세 표는 원래 함수를 그대로 부릅니다.
//
//   · 위 요약(늘 보임)  : 프로젝트 이름 · 실행예산 버전 · [이력]
//                         [예산 조정안 · Agent (N)] [계정 상세] 전환 탭 + [기안 올리기 →]
//                         CP 총액(아래 반영 후 남는 CP) · 수립 예산 반영 후(아래 결재 끝난 예산) + CP 사용 막대 + 계정 5칸(지금 → 다 반영 시)
//   · 예산 조정안 · Agent : 왼쪽 조정안 목록(넓게) + 오른쪽 Agent와 대화. 높이 고정(600px, 최소 420px), 각자 스크롤
//                         목록 머리: 검토 대기 N건 · [필터 ▾](계정별 › · 날짜별 › 체크 목록) · [제안만 보기] [전부 반영]
//                         카드마다 「바뀌는 곳」 미리보기 + [상세에서 보기 →] + [삭제] [반영]
//   · 계정 상세          : 위 계정 칸을 눌러 계정을 고름. 이 계정에 걸린 조정안 띠(노랑 = 반영 전 · 연두 = 반영함)
//                         [상세에서 보기]로 오면 바뀌는 줄이 노란색(반영하면 연두색). 오른쪽 아래 [Agent에게 묻기] → 대화 서랍
//   · 직책자(결재자) 화면은 바꾸지 않고 원래 화면을 그대로 씁니다.
// ════════════════════════════════════════════════════════════════════════════════

var BFF_ACCTS = ['인건비', '외주비', '재료비', '경비', 'A/S Cost'];
var BFF_COLOR = { '인건비': '#5DA7A2', '외주비': '#D2779C', '재료비': '#C78A3B', '경비': '#8FA347', 'A/S Cost': '#9E88DA' };

var bffFocus = '';            // [상세에서 보기]로 들어온 조정안 id — 그 줄을 노랗게
var bffCompact = (function () { try { return localStorage.getItem('bff-compact') === '1'; } catch (e) { return false; } })();   // [간단히] — 카드 한 장 = 두 줄
var bffOpenCard = {};         // 간단히 보기에서 펼친 카드
var bffFilter = { acct: {}, date: {} };   // 뺀 값 = true (엑셀 필터처럼 체크 해제한 것)
var bffMenu = '';             // '' | 'root' | 'acct' | 'date'
var bffMenuDraft = null;      // 체크 목록에서 [확인] 전까지의 값
// Agent 대화 칸 — 두 화면 공통으로 오른쪽에 붙음. 폭은 끌어서(최소 320px · 최대 화면의 55%), 접으면 얇은 띠
//   폭 0 = 기본 비율(작업 폭의 36%, 340~520px). 접힘은 화면마다 따로 기억 — 조정안은 펼침, 계정 상세는 접힘으로 시작
var BFF_AGENT = { min: 320, maxRatio: 0.55, listMin: 480, ratio: 0.36, defMin: 340, defMax: 520 };
var bffAgent = (function () {
  var d = { w: 0, foldList: false, foldDetail: true };
  try { var o = JSON.parse(localStorage.getItem('bff-agent') || '{}'); return { w: Number(o.w) || 0, foldList: !!o.foldList, foldDetail: o.foldDetail === undefined ? true : !!o.foldDetail }; }
  catch (e) { return d; }
})();
function bffAgentSave() { try { localStorage.setItem('bff-agent', JSON.stringify(bffAgent)); } catch (e) { /* 저장 막힘 */ } }
function bffAgentFolded() { return agentAiSheetFinal ? bffAgent.foldDetail : bffAgent.foldList; }
var bffWhyOpen = {};          // 근거 자세히 펼친 카드
var bffBandsOpen = null;      // 계정 상세 「조정안」 줄 — null = 자동(상세에서 보기로 왔을 때만 펼침)
var bffLastAcct = '인건비';   // [계정 상세] 탭을 눌렀을 때 열 계정

/* ── 조정안 → 화면에 보일 정보 ─────────────────────────────────────────── */
// 바뀌는 곳 경로 · 상세 표에서 찾을 글자(그 줄을 칠함)
// keys: 글자 하나 = 그 글자가 있는 줄 · 배열 = 그 글자가 모두 있는 줄. 계정마다 다르면 { 계정: [...] }
var BFF_WHERE = {
  'ap-01': { path: '인건비 › 실투입인건비', keys: ['김도윤', '박서연'] },
  'ap-02': { path: '인건비 › 실투입인건비', keys: ['이서준', '정하윤'] },
  'ap-03': { path: '외주비 › 아크로디자인랩 4분기', keys: [['아크로디자인랩', 'Q4']] },
  'ap-04': { path: '경비 › 조직운영비(의욕관리비)', keys: ['조직운영비', '의욕관리비'] },
  'ap-05': { path: '재료비 → 외주비 이관', keys: { '외주비': [['아크로디자인랩', 'Q4']], '재료비': [] } },
  'ap-06': { path: '경비 › 7~10월 미사용분', keys: [] }
};
// 계정 색 점 — 앱 공통 계정색(BFL_ACCT_COLOR)을 이름 앞 작은 점에만. 넓은 면에는 쓰지 않음
function bffDot(a) {
  var m = (typeof BFL_ACCT_COLOR !== 'undefined' && BFL_ACCT_COLOR) || BFF_COLOR;
  return '<i class="bff-dot" style="background:' + (m[a] || '#94a3b8') + '" aria-hidden="true"></i>';
}
function bffGroup(id) { return (typeof agentExGroupFinal === 'function') ? agentExGroupFinal(id) : null; }
function bffNet(p) { return (typeof agentNetFinal === 'function') ? agentNetFinal(p) : 0; }
function bffSigned(v) { return v === 0 ? '±0' : (v > 0 ? '+' : '−') + fmt(Math.abs(v)); }
function bffAcctOfCard(p) { var g = bffGroup(p.id); return g ? g.acct : p.acct; }
function bffDateOf(p) {
  var g = bffGroup(p.id);
  var s = (g && g.source && g.source.ifAt) || p.detectedAt || '';
  return String(s).slice(0, 10) || '날짜 없음';
}
function bffTag(p) {
  if (p.sim) return ['sim', '대화로 추가'];
  if (p.hand || p.manual || p.edited) return ['manual', '직접 입력'];
  return ['agent', 'Agent 제안'];
}
function bffSrc(p) { return (typeof ddWhySource === 'function') ? ddWhySource(p) : ''; }
function bffShort(p) {
  if (typeof ddWhyLine === 'function') return ddWhyLine(p);
  return String(p.why || '').split(/(?<=[.다])\s/)[0] || '';
}
// 이 조정안 때문에 상세 표에서 바뀌는 줄을 찾을 글자(acct 계정 상세 기준)
function bffKeys(p, acct) {
  var w = BFF_WHERE[p.id], k = [];
  if (w && w.keys) k = Array.isArray(w.keys) ? w.keys.slice() : (w.keys[acct] || []).slice();
  (p.persons || []).concat(p.leaves || []).forEach(function (x) { if (x.name && k.indexOf(x.name) < 0) k.push(x.name); });
  return k;
}
function bffKeyHit(text, k) {
  return Array.isArray(k) ? k.every(function (t) { return text.indexOf(t) >= 0; }) : text.indexOf(k) >= 0;
}


/* ── 「바뀌는 곳」 — 상세 화면과 같은 모양을 작게 ───────────────────────────
   상세가 표인 것(인력 · 업체 · 항목)  → 같은 열 이름의 작은 표, 바뀌는 줄만, 「지금 → 바뀐 후」
   달만 바뀌는 것(이월 · 월 계획)      → 월별 계획 팝업처럼 달 칸을 가로로
   계정끼리 옮기는 것(이관)            → [내주는 계정 지금 → 후] ── 금액 ──▶ [받는 계정 지금 → 후]
   그 밖(대화로 만든 금액 조정 등)     → 계정 한 줄 「지금 → 바뀐 후」                                  */
var bffRollNow = null;   // 화면 그릴 때의 계정별 수립 금액(이관 · 한 줄 표시에 씀)
// 목업: 상세 표에서 바뀌는 줄의 지금 값 — 실제 연동 때는 조정안 데이터에 행 정보(키 · 지금 값)를 받아야 함
var BFF_TABLE = {
  'ap-03': { cols: ['업체명', '분기', '계획 기간', '계획 금액'], opt: [2],
             rows: [['아크로디자인랩', '2026 Q4', '2026-10-01 ~ 12-31', { from: 12000000, to: 22000000 }]] },
  'ap-04': { cols: ['항목', '월', '월 계획'], opt: [],
             rows: [['조직운영비(의욕관리비)', '2026년 12월', { d: 600000 }]] }
};
function bffYm(s) { var m = String(s || '').match(/(\d{4})-(\d{2})/); return m ? +m[1] * 12 + +m[2] : 0; }
function bffVal(v) {     // 표 칸 금액 — {from,to} = 지금 → 바뀐 후 · {d} = 증감만 · {add} = 신규
  if (v == null || typeof v !== 'object') return escHtml(String(v == null ? '' : v));
  if ('add' in v) return '<span class="nw">신규</span> <b class="up">' + bffSigned(v.add) + '</b>';
  if ('d' in v) return '<b class="' + (v.d > 0 ? 'up' : v.d < 0 ? 'down' : '') + '">' + bffSigned(v.d) + '</b>';
  var d = v.to - v.from;
  return '<s>' + fmt(v.from) + '</s> → <b>' + fmt(v.to) + '</b><i class="' + (d > 0 ? 'up' : 'down') + '">' + bffSigned(d) + '</i>';
}
function bffMiniTable(cols, rows, opt, num) {
  opt = opt || []; num = num || [];
  var cls = function (i) { return (opt.indexOf(i) >= 0 ? 'o' : '') + (num.indexOf(i) >= 0 || i === cols.length - 1 ? ' n' : ''); };
  return '<table class="bff-mt"><thead><tr>' + cols.map(function (c, i) { return '<th class="' + cls(i) + '">' + c + '</th>'; }).join('') + '</tr></thead><tbody>'
    + rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td class="' + cls(i) + '">' + bffVal(v) + '</td>'; }).join('') + '</tr>'; }).join('')
    + '</tbody></table>';
}
function bffPlanOf(acct) {
  var r = bffRollNow && (bffRollNow.rows || []).find(function (x) { return x.acct === acct; });
  return r ? r.plan : null;
}
function bffWhereBody(p) {
  // 인건비 — 실투입인건비 표와 같은 열
  if ((p.persons || []).length) {
    return { note: p.persons.length + '명 추가', html: bffMiniTable(['인력', '역할', '투입기간', '총MM', '금액(계획)'],
      p.persons.map(function (x) {
        return [x.name + ' ' + (x.grade || ''), x.role || '', x.period || '', '+' + (x.mm || 0).toFixed(1) + 'MM', { add: x.amount }];
      }), [1, 2], [3]) };
  }
  if ((p.leaves || []).length) {
    return { note: p.leaves.length + '명 투입 종료 앞당김', html: bffMiniTable(['인력', '역할', '투입기간', '총MM', '금액(계획)'],
      p.leaves.map(function (x) {
        var cur = bffYm(x.end) - bffYm(x.start) + 1, nxt = cur - (x.mm || 0);
        var per = String(x.start || '').slice(0, 7) + ' ~ ' + String(x.end || '').slice(5, 7) + '월 → ' + String(x.newEnd || '').slice(5, 7) + '월';
        return [x.name + ' ' + (x.grade || ''), x.role || '', per, cur.toFixed(1) + ' → ' + nxt.toFixed(1),
          x.unit ? { from: x.unit * cur, to: x.unit * nxt } : { d: -Math.abs(x.amount || 0) }];
      }), [1, 2], [3]) };
  }
  var t = BFF_TABLE[p.id];
  if (t) return { note: t.rows.length + '줄 변경', html: bffMiniTable(t.cols, t.rows, t.opt) };
  var legs = (p.legs || []).filter(function (l) { return l.delta; });
  // 계정 간 이관 — 내주는 쪽 → 받는 쪽
  if (legs.length > 1) {
    var out = legs.filter(function (l) { return l.delta < 0; }), inn = legs.filter(function (l) { return l.delta > 0; });
    var box = function (l) {
      var cur = bffPlanOf(l.acct);
      return '<span class="ac"><b>' + escHtml(l.acct) + '</b>' + (cur != null ? '<span><s>' + fmt(cur) + '</s> → ' + fmt(cur + l.delta) + '</span>' : '') + '</span>';
    };
    var amt = inn.reduce(function (t, l) { return t + l.delta; }, 0);
    return { note: '계정 간 이관 · 총액 변동 없음', html: '<div class="bff-flowx">' + out.map(box).join('')
      + '<span class="ar" aria-label="' + fmt(amt) + '원 옮김"><em>' + fmt(amt) + '원</em><i aria-hidden="true"></i></span>' + inn.map(box).join('') + '</div>' };
  }
  // 달만 바뀜 — 월별 계획 팝업처럼 가로 달 칸
  var mo = p.monthly || [];
  if (mo.length && (legs.length === 0 || mo.length > 1)) {
    var show = mo.slice(0, 6), rest = mo.slice(6);
    var sum = mo.reduce(function (t, x) { return t + x.delta; }, 0);
    return { note: mo.length + '개월 월 계획 변경' + (sum === 0 ? ' · 합계 ±0(달만 옮김)' : ''), html: '<div class="bff-months">'
      + show.map(function (x) {
          return '<div class="mc"><span>' + (+x.m.slice(5, 7)) + '월' + (x.m.slice(0, 4) !== '2026' ? ' <small>' + x.m.slice(2, 4) + '년</small>' : '') + '</span>'
            + '<b class="' + (x.delta > 0 ? 'up' : x.delta < 0 ? 'down' : '') + '">' + bffSigned(x.delta) + '</b></div>';
        }).join('')
      + (rest.length ? '<div class="mc more"><span>외 ' + rest.length + '개월</span><b>' + bffSigned(rest.reduce(function (t, x) { return t + x.delta; }, 0)) + '</b></div>' : '')
      + '</div>' };
  }
  // 그 밖 — 계정 한 줄
  return { note: '', html: '<div class="bff-one">' + (p.legs || []).map(function (l) {
    var cur = bffPlanOf(l.acct);
    return '<div><b>' + escHtml(l.acct) + '</b>' + (cur != null ? '<span>' + fmt(cur) + ' → ' + fmt(cur + l.delta) + '</span>' : '')
      + '<em class="' + (l.delta > 0 ? 'up' : l.delta < 0 ? 'down' : '') + '">' + bffSigned(l.delta) + '</em></div>';
  }).join('') + '</div>' };
}

/* ── 숫자 계산 — 원래 함수(agentCpGapFinal · agentSimReflectFinal)와 같은 규칙 ── */
// 화면에 띄울 카드(택1은 문제 하나 = 카드 하나)
function bffCards() {
  var pend = agentProposalsFinal('pending');
  var seen = {}, cards = [];
  pend.forEach(function (x) {
    var g = bffGroup(x.id);
    if (!g) { cards.push({ p: x, g: null, picked: !!agentMiniSelFinal[x.id] }); return; }
    if (seen[g.key]) return;
    seen[g.key] = true;
    var sel = g.ids.filter(function (y) { return agentMiniSelFinal[y]; })[0] || '';
    cards.push({ p: x, g: g, sel: sel, picked: !!sel });
  });
  return cards;
}
// 계정별 — 다 반영하면(택1은 고른 안, 없으면 1안) · 반영함
function bffByAcct() {
  var all = {}, picked = {};
  bffCards().forEach(function (c) {
    var p = c.g ? agentFindProposalFinal(c.sel || c.g.ids[0]) : c.p;
    if (!p) return;
    (p.legs || []).forEach(function (l) {
      all[l.acct] = (all[l.acct] || 0) + l.delta;
      if (c.picked) picked[l.acct] = (picked[l.acct] || 0) + l.delta;
    });
  });
  return { all: all, picked: picked };
}
function bffSum(o) { return Object.keys(o).reduce(function (t, k) { return t + o[k]; }, 0); }

/* ── 위 요약 ─────────────────────────────────────────────────────────── */
function bffHero(viewData, data, roll) {
  var cards = bffCards();
  var waiting = cards.filter(function (c) { return !c.picked; }).length;
  var by = bffByAcct();
  var cp = roll.cp || 0, plan = roll.plan || 0;
  var pickedNet = bffSum(by.picked), allNet = bffSum(by.all);
  var after = plan + pickedNet, remain = cp - after;       // 큰 숫자 = 반영한 것만(누르면 바로 움직임)
  var allAfter = plan + allNet;                              // 참고 = 조정안을 다 반영하면
  var pct = function (v) { return cp ? Math.max(0, Math.min(100, v / cp * 100)) : 0; };
  // 막대: 진한 칸 = 지금 수립(감액을 반영하면 그만큼 짧아짐) · 초록 = 반영으로 늘어남 · 빗금 = 남은 조정안. 작은 증감은 범례 글자로
  var pPlan = pct(Math.min(plan, after));
  var pPick = pickedNet > 0 ? Math.min(100 - pPlan, pct(pickedNet)) : 0;
  var pCut = 0;
  var restNet = allNet - pickedNet;
  var pRest = restNet > 0 ? Math.max(0, Math.min(100 - pPlan - pPick - pCut, pct(restNet))) : 0;
  var pFree = Math.max(0, 100 - pPlan - pPick - pCut - pRest);
  var wPlan = pct(plan);
  var r1 = function (v) { return v > 0 && v < 1 ? '1% 미만' : Math.round(v) + '%'; };

  var row = (typeof EXEC_BUDGET_PROJECTS !== 'undefined') ? EXEC_BUDGET_PROJECTS.find(function (x) { return x.key === currentBudgetProj; }) : null;
  var name = (row && row.name) || data.projName || '';
  var code = (row && (row.code || row.pjtCode || row.no)) || '';
  var vs = (typeof agentVersionsFinal === 'function') ? agentVersionsFinal() : null;
  var cur = vs && typeof agentVerSelFinal === 'function' ? agentVerSelFinal() : null;
  var conf = vs && typeof agentVerConfirmedFinal === 'function' ? agentVerConfirmedFinal() : null;
  var pend = agentProposalsFinal('pending');
  var selN = agentSelCountFinal(pend.filter(function (x) { return agentMiniSelFinal[x.id]; }).map(function (x) { return x.id; }));
  var past = (typeof agentVerIsPastFinal === 'function') && agentVerIsPastFinal();
  var detail = !!agentAiSheetFinal;

  var accts = (roll.rows || []).map(function (r) {
    var a = r.acct;
    var dAll = by.all[a] || 0, dPick = by.picked[a] || 0, dRest = dAll - dPick;
    var mine = cards.filter(function (c) {
      var p = c.g ? agentFindProposalFinal(c.sel || c.g.ids[0]) : c.p;
      return p && (p.legs || []).some(function (l) { return l.acct === a; });
    });
    var nWait = mine.filter(function (c) { return !c.picked; }).length;
    var badge = nWait ? '<span class="bff-badge">제안 ' + nWait + '</span>'
      : (mine.length ? '<span class="bff-badge ok">반영함</span>' : '');
    var sel = agentAiSheetFinal === a;
    // 칸에는 꼭 필요한 것만 — 반영 후 금액 한 줄 + 반영한 만큼(있을 때만). 남은 제안 금액은 조정안 카드에서 봄
    return '<button type="button" class="bff-acc' + (sel ? ' sel' : '') + '" onclick="bffOpenAcct(\'' + a + '\')"'
      + ' title="' + a + ' 상세 보기 — 지금 수립 ' + fmt(r.plan) + '원' + (dPick ? ' → 반영 후 ' + fmt(r.plan + dPick) + '원' : '') + ' · CP 승인액 ' + fmt(r.cp) + '원">'
      + '<span class="n">' + bffDot(a) + a + badge + '</span>'
      + '<span class="m">' + fmt(r.plan + dPick) + '</span>'
      + '<span class="d">' + (dPick ? '<b class="ok">반영 ' + bffSigned(dPick) + '</b>' : '') + '</span>'
      + '</button>';
  }).join('');

  return ''
    + '<div class="bff-card bff-hero">'
    + '  <div class="bff-h1">'
    + '    <h1 title="' + escHtml(name) + '">' + escHtml(name) + '</h1>'
    + (code ? '<span class="bff-chip">' + escHtml(code) + '</span>' : '')
    + (cur ? '<button type="button" class="bff-ver" onclick="agentVerPopToggleFinal()" title="실행예산 버전 고르기">실행예산 <b>' + escHtml(cur.label) + '</b>'
        + '<em class="' + (cur.status === '작성중' ? 'draft' : '') + '">' + escHtml(cur.status) + '</em><u aria-hidden="true">▾</u></button>' : '')
    + (conf && cur && cur.key !== conf.key ? '<span class="bff-meta">확정 ' + escHtml(conf.label) + '</span>' : '')
    + '    <span class="bff-sp"></span>'
    + '    <button type="button" class="bff-btn" onclick="agentHistOpenFinal(\'approval\')">이력 조회</button>'
    + '  </div>'
    + (typeof agentVerPopFinal !== 'undefined' && agentVerPopFinal && typeof renderAgentVersionBarFinal === 'function'
        ? '<div class="bff-verwrap">' + renderAgentVersionBarFinal() + '</div>' : '')
    + '  <div class="bff-tabs" role="tablist">'
    + '    <button type="button" role="tab" aria-selected="' + !detail + '" class="bff-tab' + (detail ? '' : ' on') + '" onclick="bffView(\'list\')">예산 조정안 · Agent'
    +        (waiting ? '<span class="bff-cnt">' + waiting + '</span>' : '') + '</button>'
    + '    <button type="button" role="tab" aria-selected="' + detail + '" class="bff-tab' + (detail ? ' on' : '') + '" onclick="bffView(\'detail\')">계정 상세</button>'
    + '    <span class="bff-sp"></span>'
    + (past ? '' : bffSaveBtn())
    + (past ? '' : '<button type="button" class="bff-pri" ' + (selN ? '' : 'disabled') + ' onclick="agentSimDraftFinal()"'
        + ' title="' + (selN ? '반영한 조정안 ' + selN + '건을 결재에 올립니다' : '조정안에서 [반영]을 누르면 기안할 수 있습니다') + '">기안 올리기' + (selN ? ' ' + selN + '건' : '') + ' →</button>')
    + '  </div>'
    + '  <div class="bff-scope">프로젝트 전체</div>'
    + '  <div class="bff-stats">'
    + '    <button type="button" class="bff-st link" onclick="openCpTotalPopupFinal()" title="계정별 CP 승인액 보기">'
    + '      <span class="l">CP 총액 (승인) <u>계정별 ▾</u></span><span class="v">' + fmt(cp) + '<small>원</small></span>'
    +        '<span class="s cp' + (remain < 0 ? ' bad' : '') + '" aria-live="polite">'
    +        (remain < 0 ? '반영 후 CP 초과 <b>' + fmt(-remain) + '원</b>' : '반영 후 남는 CP <b>' + fmt(remain) + '원</b>') + '</span></button>'
    // 지금 수립 · 반영 후를 한 칸으로 — 반영 전엔 둘이 같은 숫자라 큰 숫자가 겹쳐 보였음. 큰 숫자 = 반영 후, 지금 수립은 아래 작은 글씨
    + '    <div class="bff-st blue' + (pickedNet ? '' : ' idle') + '" aria-live="polite"><span class="l">수립 예산 · 반영 후 (결재 전)'
    +        (pickedNet ? '<i class="bff-delta">' + bffSigned(pickedNet) + '</i>' : '') + '</span>'
    + '      <span class="v">' + fmt(after) + '<small>원</small></span>'
    + '      <span class="s">' + (pickedNet ? '결재 끝난 예산 ' + fmt(plan) + '원' : '결재 끝난 예산 그대로 · 반영한 조정안 없음') + '</span></div>'
    + '  </div>'
    + '  <div class="bff-gauge" aria-label="CP 사용 막대">'
    + '    <div class="bar"><i class="plan" style="width:' + pPlan + '%"></i>'
    +        (pPick ? '<i class="pick" style="width:' + pPick + '%"></i>' : '')
    +        (pRest ? '<i class="rest" style="width:' + pRest + '%"></i>' : '') + '</div>'
    + '    <div class="lg"><span><b class="plan"></b>지금 수립 ' + r1(wPlan) + '</span>'
    +        (pickedNet ? '<span>' + (pickedNet > 0 ? '<b class="pick"></b>' : '') + '반영 <em class="' + (pickedNet > 0 ? 'up' : 'down') + '">' + bffSigned(pickedNet) + '원</em></span>' : '')
    +        (pRest ? '<span><b class="rest"></b>남은 조정안 ' + r1(pRest) + '</span>' : '')
    +        '<span><b class="free"></b>' + (remain < 0 ? 'CP 초과' : '남는 CP ' + r1(pct(remain))) + '</span></div>'
    + '  </div>'
    + '  <div class="bff-accs">' + accts + '</div>'
    + '</div>';
}

/* ── 조정안 카드 ─────────────────────────────────────────────────────── */
function bffCard(c) {
  var p = c.p, g = c.g;
  var cur = (g && c.sel) ? agentFindProposalFinal(c.sel) : p;
  var acct = bffAcctOfCard(p);
  var tag = bffTag(cur);
  var src = bffSrc(cur);
  var net = bffNet(cur);
  var title = g ? g.problem : cur.title;
  var w = BFF_WHERE[cur.id] || {};
  var wb = bffWhereBody(cur);
  var open = !!bffWhyOpen[p.id];
  var date = bffDateOf(p);
  var exec = agentIsExecFinal();
  var past = (typeof agentVerIsPastFinal === 'function') && agentVerIsPastFinal();
  var canAct = !exec && !past;

  var amt = (g && !c.sel)
    ? '<span class="bff-amt hint">' + escHtml(g.detected || '') + '</span>'
    : '<span class="bff-amt ' + (net > 0 ? 'up' : net < 0 ? 'down' : '') + '">' + bffSigned(net) + '<small>원' + (net === 0 ? ' · 달만 옮김' : '') + '</small></span>';

  var where = (!g || c.sel) && wb.html ? ''
    + '<div class="bff-where">'
    + '  <div class="wh">바뀌는 곳<b>' + escHtml(w.path || acct) + '</b>' + (wb.note ? '<span>· ' + escHtml(wb.note) + '</span>' : '')
    + '    <button type="button" class="go" onclick="bffGo(\'' + cur.id + '\')">상세에서 보기 →</button></div>'
    +      wb.html
    + '</div>' : '';

  // 택1 — 같은 부족을 메우는 두 방법 중 하나
  var opts = g ? '<div class="bff-opts">'
    + '<div class="oh">방법을 하나 고르세요 <span>둘 다 반영하면 필요한 금액의 두 배가 됩니다</span></div>'
    + g.ids.map(function (x, i) {
        var o = agentFindProposalFinal(x); var n = bffNet(o); var on = !!agentMiniSelFinal[x];
        return '<button type="button" class="bff-opt' + (on ? ' on' : '') + '" ' + (canAct ? '' : 'disabled')
          + ' onclick="agentAiPickFinal(\'' + x + '\',' + (on ? 'false' : 'true') + ')" aria-pressed="' + on + '">'
          + '<i aria-hidden="true">' + (on ? '✓' : '') + '</i>'
          + '<span class="t"><b>' + (i + 1) + '안</b> ' + escHtml((g.titles || {})[x] || o.title) + '<em>' + escHtml((g.options || {})[x] || '') + '</em></span>'
          + '<span class="a ' + (n > 0 ? 'up' : n < 0 ? 'down' : '') + '">' + (n === 0 && (o.legs || []).length > 1 ? '이관 ±0' : bffSigned(n)) + '</span></button>';
      }).join('') + '</div>' : '';

  var whyBox = open ? '<div class="bff-whybox">'
    + (g && g.why ? '<p class="g">' + escHtml(g.why) + '</p>' : '')
    + '<p>' + escHtml(cur.why || '') + '</p>'
    + ((cur.evidence || []).length ? '<ul>' + cur.evidence.map(function (e) { return '<li>' + escHtml(e) + '</li>'; }).join('') + '</ul>' : '')
    + (cur.impact ? '<p class="imp"><b>영향</b> ' + escHtml(cur.impact) + '</p>' : '')
    + '</div>' : '';

  var delMsg = tag[0] === 'agent' ? '삭제한 Agent 제안은 목록 아래 [다시 불러오기]로 되살릴 수 있습니다.'
    : cur.hand ? '상세 화면에 입력한 값은 그대로 남고 결재에만 올라가지 않습니다.'
    : cur.manual ? '직접 고친 월별 계획이 Agent 초안으로 돌아갑니다.'
    : '대화로 만든 조정 내역이 사라집니다.';
  var delBox = (typeof agentGaDelArmFinal !== 'undefined' && agentGaDelArmFinal === p.id) ? ''
    + '<div class="bff-ask" role="alert"><span><b>이 조정안을 삭제할까요?</b> ' + delMsg + '</span>'
    + '<button type="button" class="bff-btn sm" onclick="agentGaDeleteCancelFinal()">취소</button>'
    + '<button type="button" class="bff-dark sm" onclick="agentGaDeleteFinal(\'' + p.id + '\')">삭제</button></div>' : '';

  var acts = '';
  var asking = !!delBox;
  if (canAct && !asking) {
    if (g) {
      acts = '<button type="button" class="bff-ghost sm" onclick="agentGaDeleteAskFinal(\'' + p.id + '\')">삭제</button>'
        + (c.sel ? '<button type="button" class="bff-btn sm" onclick="agentAiPickFinal(\'' + c.sel + '\',false)">되돌리기</button>' : '');
    } else if (c.picked) {
      acts = '<span class="bff-done">✓ 반영함 · 결재 전</span>'
        + '<button type="button" class="bff-btn sm" onclick="agentAiPickFinal(\'' + p.id + '\',false)">되돌리기</button>';
    } else {
      acts = '<button type="button" class="bff-ghost sm" onclick="agentGaDeleteAskFinal(\'' + p.id + '\')">삭제</button>'
        + '<button type="button" class="bff-go sm" onclick="agentAiPickFinal(\'' + p.id + '\',true)">반영</button>';
    }
  }

  if (bffCompact && !bffOpenCard[p.id]) {
    var mini = acts;
    if (canAct && !asking && g && !c.sel) mini = '<button type="button" class="bff-ghost sm" onclick="agentGaDeleteAskFinal(\'' + p.id + '\')">삭제</button>'
      + '<button type="button" class="bff-btn sm" onclick="bffCardOpen(\'' + p.id + '\')">방법 고르기 ▾</button>';
    if (canAct && !asking && g && c.sel) mini = '<span class="bff-done">✓ ' + (g.ids.indexOf(c.sel) + 1) + '안 반영함</span>'
      + '<button type="button" class="bff-btn sm" onclick="agentAiPickFinal(\'' + c.sel + '\',false)">되돌리기</button>';
    if (c.picked && !g) mini = mini.replace('✓ 반영함 · 결재 전', '✓ 반영함');
    return ''
      + '<div class="bff-pc mini' + (c.picked ? ' on' : '') + '" data-pid="' + p.id + '">'
      + '  <div class="r1"><span class="an">' + bffDot(acct) + acct + '</span><span class="bff-ai ' + tag[0] + '">' + tag[1] + '</span>'
      +      (src && src !== 'Agent' ? '<span class="bff-src">' + escHtml(src) + '</span>' : '')
      +      '<span class="dt">' + escHtml(date) + '</span>' + amt + '</div>'
      + '  <div class="r2"><div class="tx"><button type="button" class="tt" onclick="bffCardOpen(\'' + p.id + '\')" aria-expanded="false" title="바뀌는 곳 · 근거까지 펼쳐 보기">' + escHtml(title) + ' <u aria-hidden="true">▾</u></button>'
      +      '<div class="why">' + escHtml(bffShort(g && !c.sel ? p : cur)) + '</div></div>'
      + '    <span class="bff-sp"></span>' + mini + '</div>'
      +    delBox
      + '</div>';
  }
  return ''
    + '<div class="bff-pc' + (c.picked ? ' on' : '') + '" data-pid="' + p.id + '">'
    + '  <div class="r1"><span class="an">' + bffDot(acct) + acct + '</span><span class="bff-ai ' + tag[0] + '">' + tag[1] + '</span>'
    +      (src && src !== 'Agent' ? '<span class="bff-src">' + escHtml(src) + '</span>' : '')
    +      '<span class="dt">' + escHtml(date) + '</span>' + amt + '</div>'
    + '  <div class="tt">' + escHtml(title) + '</div>'
    + '  <div class="why">' + escHtml(bffShort(g && !c.sel ? p : cur)) + '</div>'
    +    opts + where + delBox + whyBox
    + '  <div class="act"><button type="button" class="bff-link" onclick="bffWhyToggle(\'' + p.id + '\')" aria-expanded="' + open + '">근거 ' + (open ? '접기 ▴' : '자세히 ▾') + '</button>'
    +      (bffCompact ? '<button type="button" class="bff-link mute" onclick="bffCardOpen(\'' + p.id + '\')">두 줄로 접기 ▴</button>' : '')
    + '    <span class="bff-sp"></span>' + acts + '</div>'
    + '</div>';
}

/* ── 필터 메뉴 (엑셀처럼 버튼 하나 → 계정별 › · 날짜별 ›) ─────────────── */
function bffFilterOn() {
  return Object.keys(bffFilter.acct).some(function (k) { return bffFilter.acct[k]; })
    || Object.keys(bffFilter.date).some(function (k) { return bffFilter.date[k]; });
}
function bffPass(c) {
  if (bffFilter.acct[bffAcctOfCard(c.p)]) return false;
  if (bffFilter.date[bffDateOf(c.p)]) return false;
  return true;
}
function bffMenuHtml(cards) {
  if (!bffMenu) return '';
  var vals = function (k) {
    var seen = {}, out = [];
    cards.forEach(function (c) { var v = k === 'acct' ? bffAcctOfCard(c.p) : bffDateOf(c.p); if (!seen[v]) { seen[v] = 1; out.push(v); } });
    if (k === 'acct') out.sort(function (a, b) { return BFF_ACCTS.indexOf(a) - BFF_ACCTS.indexOf(b); });
    else out.sort().reverse();
    return out;
  };
  var sub = '';
  if (bffMenu === 'acct' || bffMenu === 'date') {
    var list = vals(bffMenu), d = bffMenuDraft || {};
    var allOn = list.every(function (v) { return !d[v]; });
    sub = '<div class="bff-fsub" role="group" aria-label="' + (bffMenu === 'acct' ? '계정' : '날짜') + ' 고르기">'
      + '<label class="ck"><input type="checkbox" ' + (allOn ? 'checked' : '') + ' onchange="bffMenuAll(this.checked)">(모두 선택)</label>'
      + list.map(function (v) {
          return '<label class="ck"><input type="checkbox" ' + (d[v] ? '' : 'checked') + ' onchange="bffMenuPick(\'' + v + '\',this.checked)">'
            + (bffMenu === 'acct' ? bffDot(v) : '') + escHtml(v) + '</label>';
        }).join('')
      + '<div class="ft"><button type="button" class="bff-btn sm" onclick="bffMenuClose()">취소</button>'
      + '<button type="button" class="bff-dark sm" onclick="bffMenuOk()">확인</button></div></div>';
  }
  var cnt = function (k) { var n = Object.keys(bffFilter[k]).filter(function (x) { return bffFilter[k][x]; }).length; return n ? '<em>' + n + '개 뺌</em>' : ''; };
  return '<div class="bff-fmenu" role="menu">'
    + '<button type="button" role="menuitem" class="it' + (bffMenu === 'acct' ? ' hov' : '') + '" onclick="bffMenuGo(\'acct\')">계정별 ' + cnt('acct') + '<span>›</span></button>'
    + '<button type="button" role="menuitem" class="it' + (bffMenu === 'date' ? ' hov' : '') + '" onclick="bffMenuGo(\'date\')">날짜별 ' + cnt('date') + '<span>›</span></button>'
    + (bffFilterOn() ? '<button type="button" role="menuitem" class="it clr" onclick="bffFilterClear()">필터 모두 풀기</button>' : '')
    + sub + '</div>';
}

/* ── 조정안 목록 ─────────────────────────────────────────────────────── */
function bffList() {
  var exec = agentIsExecFinal();
  var past = (typeof agentVerIsPastFinal === 'function') && agentVerIsPastFinal();
  var cards = bffCards();
  var shown = cards.filter(bffPass);
  var nOn = cards.filter(function (c) { return c.picked; }).length;
  var dismissed = agentProposalsFinal('dismissed');
  var subD = agentDraftsFinal('submitted'), confD = agentDraftsFinal('confirmed'), retD = agentDraftsFinal('returned');
  var allPicked = cards.length && nOn === cards.length;

  var pendIds = agentProposalsFinal('pending').filter(function (x) { return agentMiniSelFinal[x.id]; }).map(function (x) { return x.id; });
  var cpPick = (!exec && !past && pendIds.length && typeof agentCpCheckFinal === 'function') ? agentCpCheckFinal(pendIds).imp : null;
  var cpWarn = (cpPick && cpPick.overTotal) ? '<div class="bff-warn" role="alert"><b>반영한 대로 기안하면 CP 총액을 ' + fmt(-cpPick.remainAfter) + '원 넘습니다.</b>'
    + '<span>기안 전에 반영을 되돌리거나 금액을 줄이시거나, AI PMO에서 CP 증액 승인을 먼저 받아 주세요.</span></div>' : '';

  var body;
  if (past) body = '<div class="bff-empty">과거 확정 버전에는 처리할 조정안이 없습니다.</div>';
  else if (!cards.length) body = '<div class="bff-empty">검토가 필요한 조정안이 없습니다.<br>Agent가 구매 PO · SCM 투입계획 · ERP 가용예산 · 월 마감을 계속 보고 있습니다.</div>';
  else if (!shown.length) body = '<div class="bff-empty">필터에 맞는 조정안이 없습니다.<br><button type="button" class="bff-link" onclick="bffFilterClear()">필터 모두 풀기</button></div>';
  else body = shown.map(bffCard).join('')
    + (shown.length < cards.length ? '<div class="bff-hidden">필터로 숨긴 조정안 ' + (cards.length - shown.length) + '건 · <button type="button" class="bff-link" onclick="bffFilterClear()">모두 보기</button></div>' : '');

  var flow = (subD.length || confD.length || retD.length) ? '<div class="bff-flow"><div class="fh">기안 · 결재</div>'
    + retD.map(function (d) { return '<div class="fr bad"><span>' + escHtml(d.no) + ' 반려</span><button type="button" class="bff-btn sm" onclick="agentDraftRedraftFinal(\'' + d.id + '\')">재기안</button></div>'; }).join('')
    + subD.map(function (d) { return '<div class="fr sub"><span>' + escHtml(d.no) + ' 결재 대기</span><em>' + bffSigned(agentDraftNetFinal(d)) + '원</em></div>'; }).join('')
    + confD.map(function (d) { return '<div class="fr ok"><span>' + escHtml(d.no) + ' 승인됨</span><em>' + bffSigned(agentDraftNetFinal(d)) + '원</em></div>'; }).join('')
    + '</div>' : '';

  var restore = (!exec && !past && dismissed.length) ? '<div class="bff-restore"><span>삭제한 Agent 제안 <b>' + dismissed.length + '</b>건</span>'
    + '<button type="button" class="bff-link" onclick="agentGaRestoreBtnFinal()">다시 불러오기</button></div>' : '';

  return ''
    + '<div class="bff-list" data-bff-scroll="list">'
    + '  <div class="bff-lh">'
    + '    <b>검토 대기 ' + (cards.length - nOn) + '건</b><span class="bff-meta">반영 ' + nOn + ' · 삭제 ' + dismissed.length + '</span>'
    + '    <span class="bff-fbtn"><button type="button" class="bff-btn sm' + (bffMenu || bffFilterOn() ? ' on' : '') + '" onclick="bffMenuToggle()" aria-haspopup="menu" aria-expanded="' + !!bffMenu + '">필터' + (bffFilterOn() ? ' 적용 중' : '') + ' ▾</button>' + bffMenuHtml(cards) + '</span>'
    + '    <span class="bff-sp"></span>'
    + ((!exec && !past && cards.length) ? ''
        + '<span class="bff-seg" role="group" aria-label="보기 방식">'
        +   '<button type="button" class="' + (bffCompact ? '' : 'on') + '" aria-pressed="' + !bffCompact + '" onclick="bffCompactSet(false)" title="바뀌는 곳까지 다 봅니다">자세히</button>'
        +   '<button type="button" class="' + (bffCompact ? 'on' : '') + '" aria-pressed="' + bffCompact + '" onclick="bffCompactSet(true)" title="조정안 한 건을 두 줄로 봅니다">간단히</button></span>'
        + (allPicked
            ? '<button type="button" class="bff-btn sm" onclick="agentPickClearBtnFinal()">전부 되돌리기</button>'
            : '<button type="button" class="bff-btn sm" onclick="agentPickAllBtnFinal()" title="택1 조정안은 1안으로 반영합니다">전부 반영</button>') : '')
    + '  </div>'
    +    cpWarn + body + restore + flow
    + '</div>';
}


/* ── 대화 기록 — 지난 대화를 날짜별로 · 검색 (목업: 지난 대화 내용은 상수) ── */
var BFF_CHAT_HIST = [
  { id: 'now', grp: '오늘', title: '오늘의 업무 대화', when: '지금', live: true },
  { id: 'h1', grp: '오늘', title: '외주비 아크로디자인랩 4분기 견적 확인', when: '오늘 09:20', msgs: [
    { who: 'pm', text: '아크로디자인랩 4분기 견적 얼마로 확정됐어?' },
    { who: 'agent', text: '구매시스템 기준 30,000,000원(2026-10-01 ~ 12-31)으로 확정됐습니다. 지금 외주비 계획은 20,000,000원이라 10,000,000원이 모자랍니다.' } ] },
  { id: 'h2', grp: '지난주', title: '인건비 SCM 확정 인력 2명 편성', when: '12-12 (목)', msgs: [
    { who: 'pm', text: 'SCM에서 확정된 인력 누구야?' },
    { who: 'agent', text: '김도윤 P4(6.0MM)와 박서연 P3(5.0MM)입니다. 인건비에 70,000,000원을 더 편성해야 합니다.' } ] },
  { id: 'h3', grp: '지난주', title: '경비 연말 행사비 600,000원 확보', when: '12-09 (월)', msgs: [
    { who: 'pm', text: '연말 행사비 왜 안 써져?' },
    { who: 'agent', text: '의욕관리비 잔여 가용이 10,300,000원인데 9~12월 필요액이 10,900,000원이라 600,000원이 모자랍니다. 먼저 확보해야 12월 집행이 승인됩니다.' } ] },
  { id: 'h4', grp: '지난달', title: '11월 마감 실적 확인', when: '11-28 (금)', msgs: [
    { who: 'pm', text: '11월 마감 실적 요약해줘' },
    { who: 'agent', text: '11월 실적은 확정 기준 41,200,000원입니다. 인건비가 33,800,000원으로 가장 큽니다.' } ] }
];
var bffHistOpen = false;      // 대화 기록 팝업
var bffHistSel = 'now';       // 보고 있는 대화 — now = 지금 대화
function bffHistToggle() { bffHistOpen = !bffHistOpen; renderBudgetPage(); if (bffHistOpen) setTimeout(function () { var i = document.getElementById('bff-hist-q'); if (i) i.focus({ preventScroll: true }); }, 30); }   // crud R — [대화 기록] 열기/닫기
function bffHistPick(id) { bffHistSel = id; bffHistOpen = false; renderBudgetPage(); }   // crud R — 지난 대화 하나 조회(읽기만)
function bffHistSearch(q) {                   // crud R — 대화 기록 검색(제목 · 내용) — 다시 그리지 않고 목록만 거름
  q = String(q || '').trim();
  var n = 0;
  document.querySelectorAll('#s-budget .bff-hist [data-hq]').forEach(function (el) {
    var hit = !q || el.getAttribute('data-hq').indexOf(q) >= 0;
    el.style.display = hit ? '' : 'none'; if (hit) n += 1;
  });
  document.querySelectorAll('#s-budget .bff-hist .g').forEach(function (g) {
    var any = false, el = g.nextElementSibling;
    while (el && !el.classList.contains('g')) { if (el.style.display !== 'none' && el.hasAttribute('data-hq')) any = true; el = el.nextElementSibling; }
    g.style.display = any ? '' : 'none';
  });
  var e = document.querySelector('#s-budget .bff-hist .none'); if (e) e.style.display = n ? 'none' : '';
}
function bffHistHtml() {
  if (!bffHistOpen) return '';
  var last = '', out = '';
  BFF_CHAT_HIST.forEach(function (h) {
    if (h.grp !== last) { out += '<div class="g">' + h.grp + '</div>'; last = h.grp; }
    var text = h.title + ' ' + (h.msgs || AGENT_CHAT_FINAL).map(function (m) { return m.text; }).join(' ');
    out += '<button type="button" class="it' + (bffHistSel === h.id ? ' on' : '') + '" data-hq="' + escHtml(text) + '" onclick="bffHistPick(\'' + h.id + '\')">'
      + '<b>' + escHtml(h.title) + '</b><span>' + escHtml(h.when) + '</span></button>';
  });
  return '<div class="bff-hist" role="dialog" aria-label="대화 기록">'
    + '<div class="hh"><b>대화 기록</b><button type="button" class="bff-x" onclick="bffHistToggle()" aria-label="대화 기록 닫기">✕</button></div>'
    + '<input id="bff-hist-q" type="search" placeholder="대화 내용 검색" aria-label="대화 내용 검색" oninput="bffHistSearch(this.value)">'
    + '<div class="ls">' + out + '<div class="none" style="display:none">찾는 대화가 없습니다</div></div></div>';
}

/* ── Agent와 대화 (오른쪽 칸 · 계정 상세에서는 서랍) ─────────────────── */
function bffChat(drawer) {
  var on = typeof agentSimActiveFinal === 'function' && agentSimActiveFinal();
  var ref = agentSimReflectFinal();
  var items = on
    ? [['기안해줘', 1], ['방안 저장해줘', 1], ['되돌려줘', 1]]
    : ref.cnt
      ? [['지금 CP 여유 얼마야?', 1], ['기안해줘', 1], ['전부 해제해줘', 1], ['외주비 3천만원 늘려줘', 0]]
      : [['지금 CP 여유 얼마야?', 1], ['전부 반영해줘', 1], ['외주비 3천만원 늘려줘', 0], ['경비 300만원 줄여줘', 0]];
  var hs = bffHistSel !== 'now' ? BFF_CHAT_HIST.filter(function (h) { return h.id === bffHistSel; })[0] : null;
  var msgs = (hs ? hs.msgs : AGENT_CHAT_FINAL).map(function (d) {
    if (d.who === 'pm') return '<div class="me">' + escHtml(d.text) + '</div>';
    return '<div class="ag"><div class="av" aria-hidden="true">A</div><div class="bw"><div class="bub' + (d.pending ? ' pending' : '') + '">' + escHtml(d.text) + '</div>'
      + (hs ? '' : renderAgentChatActionFinal(d)) + '</div></div>';
  }).join('');
  return ''
    + '<div class="bff-chat">'
    + '  <div class="ch"><b>Agent와 대화하기</b>' + (on ? '<span class="bff-simtag">지시 반영 중 ' + bffSigned(agentSimNetFinal()) + '</span>' : '')
    + '    <span class="bff-sp"></span>'
    +      '<span class="bff-histwrap"><button type="button" class="bff-ghost sm' + (bffHistOpen ? ' on' : '') + '" onclick="bffHistToggle()" aria-haspopup="dialog" aria-expanded="' + bffHistOpen + '">대화 기록</button>' + bffHistHtml() + '</span>'
    +      '<button type="button" class="bff-ghost sm" onclick="bffAgentFold(true)" aria-expanded="true" title="대화 칸을 접고 왼쪽을 넓게 봅니다">접기 ›</button>'
    + '  </div>'
    + (hs ? '<div class="bff-histbar"><span><b>' + escHtml(hs.title) + '</b> · ' + escHtml(hs.when) + ' — 지난 대화는 읽기만 할 수 있습니다</span>'
        + '<button type="button" class="bff-btn sm" onclick="bffHistPick(\'now\')">지금 대화로</button></div>' : '')
    + '  <div class="msgs" data-bff-scroll="chat">' + msgs + '</div>'
    + (hs ? '' : '  <div class="sug">' + items.map(function (x) {
           return '<button type="button" onclick="agentSimAskFinal(\'' + x[0] + '\',' + x[1] + ')">' + escHtml(x[0]) + '</button>';
         }).join('') + '</div>'
    + '  <div class="inp"><input id="agent-chat-input" type="text" aria-label="Agent에게 보낼 말"'
    + '     placeholder="무엇이든 말씀하세요 — 금액 조정 · 계정 조회 · 기안까지" onkeydown="if(event.key===\'Enter\') agentChatSendFinal()">'
    + '    <button type="button" class="bff-dark" onclick="agentChatSendFinal()">보내기</button></div>')
    + '</div>';
}

/* ── 계정 상세 ───────────────────────────────────────────────────────── */
// 이 계정에 걸린 조정안(택1은 고른 안, 없으면 상세에서 보기로 고른 안 · 1안)
function bffAcctProps(acct) {
  var out = [];
  bffCards().forEach(function (c) {
    var p;
    if (c.g) p = agentFindProposalFinal(c.sel || (c.g.ids.indexOf(bffFocus) >= 0 ? bffFocus : c.g.ids[0]));
    else p = c.p;
    if (!p) return;
    if ((p.legs || []).some(function (l) { return l.acct === acct; })) out.push({ p: p, c: c });
  });
  return out;
}
function bffBanner(x, acct) {
  var p = x.p, c = x.c, picked = !!agentMiniSelFinal[p.id];
  var leg = (p.legs || []).filter(function (l) { return l.acct === acct; }).reduce(function (t, l) { return t + l.delta; }, 0);
  var title = c.g ? (c.g.titles || {})[p.id] || p.title : p.title;
  var exec = agentIsExecFinal();
  var asking = typeof agentGaDelArmFinal !== 'undefined' && agentGaDelArmFinal === c.p.id;
  var acts = exec ? '' : asking
    ? '<span class="ask">이 조정안을 삭제할까요?</span><button type="button" class="bff-btn sm" onclick="agentGaDeleteCancelFinal()">취소</button>'
      + '<button type="button" class="bff-dark sm" onclick="agentGaDeleteFinal(\'' + c.p.id + '\')">삭제</button>'
    : picked
    ? '<button type="button" class="bff-btn sm" onclick="bffPickRow(\'' + p.id + '\',false)">되돌리기</button>'
    : '<button type="button" class="bff-ghost sm" onclick="agentGaDeleteAskFinal(\'' + (c.p.id) + '\')">삭제</button>'
      + '<button type="button" class="bff-go sm" onclick="bffPickRow(\'' + p.id + '\',true)">반영</button>';
  return '<div class="bff-band' + (picked ? ' ok' : '') + '" data-pid="' + p.id + '">'
    + '<span class="bff-rtag ' + (picked ? 'dn' : 'p') + '">' + (picked ? '반영함' : '제안') + '</span>'
    + '<span class="t">' + (c.g ? (c.g.ids.indexOf(p.id) + 1) + '안 · ' : '') + escHtml(title) + '</span>'
    + '<span class="a">' + bffSigned(leg) + '원</span>'
    + '<span class="bff-sp"></span>' + acts + '</div>';
}
function bffDetail(viewData, data, roll) {
  var acct = agentAiSheetFinal;
  var r = (roll.rows || []).find(function (x) { return x.acct === acct; }) || { plan: 0, done: 0, cp: 0 };
  var by = bffByAcct();
  var props = bffAcctProps(acct);
  // 미리보기 — [상세에서 보기]로 온 인건비 조정안은 반영 전이라도 표에 줄을 넣어 보여 줌(노란 줄). 그리고 나서 원래대로
  var preview = [];
  if (acct === '인건비') {
    props.forEach(function (x) {
      if (x.p.id === bffFocus && !agentMiniSelFinal[x.p.id] && !x.c.g) { agentMiniSelFinal[x.p.id] = true; preview.push(x.p.id); }
    });
  }
  var body;
  try {
    body = acct === '인건비' ? renderAgentLaborDetailFinal(viewData, roll)
      : acct === '외주비' ? renderAgentOutsourceDetailFinal(viewData, roll)
      : acct === '재료비' ? renderAgentMaterialDetailFinal(viewData, roll)
      : acct === '경비' ? renderAgentExpenseDetailFinal(viewData, roll)
      : acct === 'A/S Cost' ? renderAgentAsDetailFinal(viewData, roll)
      : renderBudgetAccountEditor(viewData, acct);
  } finally {
    preview.forEach(function (id) { agentMiniSelFinal[id] = false; });
  }
  // 조정안 띠 — 상세에서 보기로 고른 것을 맨 위로
  props.sort(function (a, b) { return (b.p.id === bffFocus) - (a.p.id === bffFocus); });
  return ''
    + '<div class="bff-card bff-detail">'
    + '  <div class="bff-dh"><b>' + bffDot(acct) + escHtml(acct) + ' 예산내역</b>'
    + '    <span class="bff-meta">실적 ' + fmt(r.done) + ' · CP 승인액 ' + fmt(r.cp) + '</span>'
    + '    <span class="bff-sp"></span>'
    + '    <button type="button" class="bff-btn sm" onclick="agentAcctMonthlySetFinal(\'' + acct + '\')">월별 계획/실적 조회</button></div>'
    + (props.length ? (function () {
        var nP = props.filter(function (x) { return !agentMiniSelFinal[x.p.id]; }).length, nD = props.length - nP;
        var open = bffBandsOpen === null ? !!bffFocus : bffBandsOpen;
        return '<div class="bff-bands' + (open ? ' open' : '') + '">'
          + '<button type="button" class="bh" onclick="bffBandsToggle()" aria-expanded="' + open + '">'
          +   '<b>이 계정 조정안 ' + props.length + '건</b>'
          +   (nP ? '<span class="bff-rtag p">제안 ' + nP + '</span>' : '') + (nD ? '<span class="bff-rtag dn">반영 ' + nD + '</span>' : '')
          +   '<span class="hint">표에서 노란 줄 = 제안 · 초록 줄 = 반영</span><span class="bff-sp"></span><u>' + (open ? '접기 ▴' : '펼치기 ▾') + '</u></button>'
          + (open ? props.map(function (x) { return bffBanner(x, acct); }).join('') : '') + '</div>';
      })() : '')
    + '  <div class="agga-col detail acc bff-dbody" data-preview="' + preview.join(',') + '"><div class="agga-col-body detail">' + body + '</div></div>'
    +    renderAgentAcctMonthlyPopFinal(viewData, acct)
    + '</div>';
}


/* ── 저장 — 계정 상세 표에서 [＋ 등록] · [수정] · [선택삭제] 한 것을 저장(원래 표 위 [저장]과 같은 함수 bieSaveAll) ──
   저장 단위는 원래 규칙 그대로: 지금 보고 있는 표(경비는 연도 탭 묶음). 다른 계정 · 다른 탭에 저장 안 한 행이 있으면
   [저장]이 그 표로 옮겨 준다. 여러 계정을 한 번에 저장하는 「전체 저장」은 저장 단위 결정(budget-inline-edit.js '논의 중') 후. */
function bffUnsaved() {
  var d = (typeof BIE_DRAFTS !== 'undefined' ? BIE_DRAFTS : []).map(function (x) { return x.ctx; });
  var x = (typeof BIE_DELS !== 'undefined' ? BIE_DELS : []).map(function (y) { return y.ctx; });
  return d.concat(x).filter(Boolean);
}
function bffSaveBtn(bar) {
  var all = bffUnsaved();
  var n = all.length;
  return '<button type="button" class="bff-save' + (n ? '' : ' off') + '" onclick="bffSave()" ' + (n ? '' : 'aria-disabled="true"')
    + ' title="' + (n ? '계정 상세 표에서 입력 · 수정 · 삭제한 ' + n + '건을 저장합니다' : '계정 상세 표에서 [＋ 등록] · [수정] · [선택삭제] 한 뒤 저장할 수 있습니다') + '">저장' + (n ? ' <em>' + n + '</em>' : '') + '</button>';
}
function bffSave() {                         // crud U — [저장] 계정 상세 표의 입력 · 수정 · 삭제를 저장
  var all = bffUnsaved();
  if (!all.length) { if (typeof showToast === 'function') showToast('저장할 변경이 없습니다. 계정 상세 표에서 [＋ 등록] · [수정] · [선택삭제] 뒤 저장해 주세요.'); return; }
  var here = agentAiSheetFinal && document.querySelector('#s-budget .bff-dbody .bie-savebar:not(.off)');
  if (here && typeof bieSaveAll === 'function') { bieSaveAll(); return; }
  // 지금 표에는 없음 → 저장 안 한 행이 있는 표로 옮김
  var c = String(all[0]).split('|'), acct = c[0], sub = c[1];
  if (acct === '인건비' && typeof agentLabKindFinal !== 'undefined' && sub) agentLabKindFinal = sub;
  else if (acct === '경비' && typeof agentExpYearFinal !== 'undefined' && sub) agentExpYearFinal = sub;
  else if (typeof agentAcctKindFinal !== 'undefined' && sub !== undefined) agentAcctKindFinal[acct] = +sub || 0;
  bffOpenAcct(acct);
  if (typeof showToast === 'function') showToast(acct + ' 표에 저장하지 않은 입력이 있습니다. 확인하고 [저장]을 한 번 더 눌러 주세요.');
}
// 스크롤해서 위 요약이 안 보이면 아래에 고정 줄(반영 후 · 남는 CP · [저장] · [기안 올리기])
function bffDockHtml(roll) {
  var by = bffByAcct(), cp = roll.cp || 0, plan = roll.plan || 0, after = plan + bffSum(by.picked), remain = cp - after;
  var pend = agentProposalsFinal('pending');
  var selN = agentSelCountFinal(pend.filter(function (x) { return agentMiniSelFinal[x.id]; }).map(function (x) { return x.id; }));
  var past = (typeof agentVerIsPastFinal === 'function') && agentVerIsPastFinal();
  return '<div class="bff-dock" aria-hidden="true">'
    + '<span class="k">반영 후</span><b class="v ok">' + fmt(after) + '<small>원</small></b>'
    + '<span class="k">' + (remain < 0 ? 'CP 초과' : '남는 CP') + '</span><b class="v' + (remain < 0 ? ' bad' : '') + '">' + fmt(Math.abs(remain)) + '<small>원</small></b>'
    + '<span class="bff-sp"></span>'
    + (past ? '' : bffSaveBtn(true) + '<button type="button" class="bff-pri" ' + (selN ? '' : 'disabled') + ' onclick="agentSimDraftFinal()">기안 올리기' + (selN ? ' ' + selN + '건' : '') + ' →</button>')
    + '<button type="button" class="bff-ghost sm" onclick="window.scrollTo({top:0,behavior:\'smooth\'})" title="맨 위로">맨 위 ↑</button>'
    + '</div>';
}
(function bffDockWatch() {
  if (typeof window === 'undefined' || window.__bffDock) return;
  window.__bffDock = true;
  var tick = function () {
    var d = document.querySelector('#s-budget .bff-dock'), t = document.querySelector('#s-budget .bff-tabs');
    if (!d || !t) return;
    var show = t.getBoundingClientRect().bottom < 0;
    d.classList.toggle('show', show); d.setAttribute('aria-hidden', String(!show));
  };
  window.addEventListener('scroll', tick, { passive: true });
  window.__bffDockTick = tick;
})();

/* ── 화면 전체 ───────────────────────────────────────────────────────── */
var bffBefore = renderAgentGaViewFinal;
renderAgentGaViewFinal = function (viewData, data, projInfo, roll) {
  if (agentIsExecFinal()) return bffBefore.apply(this, arguments);   // 직책자 화면은 그대로
  bffRollNow = roll;
  bffInjectStyle();
  agentSimFixScrollerFinal();
  agentManualSyncAllFinal();
  if (agentAiSheetFinal) bffLastAcct = agentAiSheetFinal;
  var folded = bffAgentFolded();
  var left = agentAiSheetFinal ? bffDetail(viewData, data, roll) : '<div class="bff-card bff-work">' + bffList() + '</div>';
  var right = folded
    ? '<button type="button" class="bff-rail" onclick="bffAgentFold(false)" title="Agent와 대화 칸 펼치기" aria-label="Agent와 대화 칸 펼치기" aria-expanded="false">'
      + '<span class="av" aria-hidden="true">A</span><span class="t">Agent와 대화</span><span class="o" aria-hidden="true">‹</span></button>'
    : '<div class="bff-split" role="separator" aria-orientation="vertical" tabindex="0" aria-label="대화 칸 폭 조절 — 끌거나 ← → 키, 두 번 누르면 기본 폭"'
      + ' title="끌어서 폭 조절 · 두 번 누르면 기본 폭" onpointerdown="bffSplitStart(event)" ondblclick="bffSplitReset()" onkeydown="bffSplitKey(event)"><i></i></div>'
      + '<div class="bff-card bff-aside">' + bffChat(false) + '</div>';
  var main = '<div class="bff-row ' + (agentAiSheetFinal ? 'detail' : 'list') + (folded ? ' folded' : '') + '"'
    + (bffAgent.w ? ' style="--bff-aw:' + bffAgent.w + 'px"' : '') + '>'
    + '<div class="bff-main">' + left + '</div>' + right + '</div>';
  return ''
    + '<div class="agent-shell bff' + (agentAiSheetFinal ? ' is-detail' : '') + '">'
    +    bffHero(viewData, data, roll)
    +    renderAgentRiskFocusFinal(roll)
    +    main
    +    bffDockHtml(roll)
    + '</div>'
    + (agentApprovalPopupFinal.length ? renderAgentApprovalPopupFinal() : '')
    + renderAgentReturnNoticeFinal()
    + renderAgentRejectAskFinal()
    + renderAgentCpPopFinal(data, roll)
    + renderAgentCpOverPopFinal()
    + renderAgentHistPopFinal();
};

/* ── 동작 ────────────────────────────────────────────────────────────── */
function bffDisarm() { if (typeof agentGaDelArmFinal !== 'undefined') agentGaDelArmFinal = ''; }
function bffView(v) {                         // crud N — [예산 조정안 · Agent] / [계정 상세] 전환
  bffDisarm();
  bffMenu = '';
  if (v === 'list') agentAiSheetFinal = '';
  else if (!agentAiSheetFinal) agentAiSheetFinal = bffLastAcct || '인건비';
  renderBudgetPage();
  bffTop();
}
function bffOpenAcct(acct) {                  // crud R — 위 계정 칸을 눌러 그 계정 상세 조회
  bffMenu = ''; bffDisarm();
  if (agentAiSheetFinal !== acct) bffFocus = '';
  agentAiSheetFinal = acct;
  renderBudgetPage();
}
function bffGo(pid) {                         // crud R — 조정안의 [상세에서 보기] → 그 계정 상세, 바뀌는 줄 노란색
  var p = agentFindProposalFinal(pid);
  if (!p) return;
  var g = bffGroup(pid);
  bffFocus = pid;
  bffMenu = ''; bffDisarm();
  agentAiSheetFinal = (p.legs || []).length > 1 && g ? g.acct : p.acct;
  if (agentAiSheetFinal === '인건비' && typeof agentLabKindFinal !== 'undefined') agentLabKindFinal = 'direct';
  renderBudgetPage();
  setTimeout(function () {
    bffSeekTab(pid);
    var hit = document.querySelector('#s-budget .bff-dbody tr[data-bff-pid="' + pid + '"]') || document.querySelector('#s-budget .bff-dbody tr.bff-hl, #s-budget .bff-dbody tr.bff-dn');
    var band = document.querySelector('#s-budget .bff-band[data-pid="' + pid + '"]');
    var el = hit || band;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    if (hit) { hit.classList.add('bff-flash'); setTimeout(function () { hit.classList.remove('bff-flash'); }, 1900); }
  }, 60);
}
function bffPickRow(pid, on) {                // crud U — 계정 상세 띠에서 [반영] / [되돌리기] → 표의 그 줄로 가서 잠깐 노랗게
  agentAiPickFinal(pid, on);
  setTimeout(function () { bffFlashRow(pid); }, 30);
}
// 그 조정안이 바꾸는 줄이 지금 세부 탭(예: 외주비 공사MA)에 없으면 줄이 있는 세부 탭으로 옮김. 어느 탭에도 없으면 보던 탭 그대로
function bffSeekTab(pid) {
  var sel = '#s-budget .bff-dbody tr[data-bff-pid="' + pid + '"]';
  if (document.querySelector(sel)) return true;
  var tabs = function () { return document.querySelectorAll('#s-budget .bff-dbody .aglb-tabs > button'); };
  var list = tabs(), n = list.length, back = -1;
  for (var k = 0; k < n; k++) if (list[k].classList.contains('on')) back = k;
  for (var i = 0; i < n; i++) {
    if (i === back) continue;
    var t = tabs()[i];
    if (!t) break;
    t.click();
    if (document.querySelector(sel)) return true;
  }
  if (back >= 0 && tabs()[back]) tabs()[back].click();
  return false;
}
function bffFlashRow(pid) {
  bffSeekTab(pid);
  var rows = document.querySelectorAll('#s-budget .bff-dbody tr[data-bff-pid="' + pid + '"]');
  if (!rows.length) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var r = rows[0].getBoundingClientRect();
  var vh = window.innerHeight || document.documentElement.clientHeight;
  if (r.top < 80 || r.bottom > vh - 90) rows[0].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  Array.prototype.forEach.call(rows, function (tr) {
    tr.classList.remove('bff-flash'); void tr.offsetWidth; tr.classList.add('bff-flash');
    setTimeout(function () { tr.classList.remove('bff-flash'); }, 1900);
  });
}
function bffBandsToggle() {                   // crud R — 계정 상세 「이 계정 조정안」 줄 펼치기/접기
  var cur = bffBandsOpen === null ? !!bffFocus : bffBandsOpen;
  bffBandsOpen = !cur; renderBudgetPage();
}
function bffWhyToggle(id) { bffWhyOpen[id] = !bffWhyOpen[id]; renderBudgetPage(); }   // crud R — 근거 자세히 펼치기/접기
function bffCompactSet(on) {                 // crud R — 조정안 보기 방식 [자세히] / [간단히](한 건 = 두 줄)
  bffCompact = !!on; bffOpenCard = {};
  try { localStorage.setItem('bff-compact', on ? '1' : '0'); } catch (e) { /* 저장 막힘 */ }
  renderBudgetPage();
}
function bffCardOpen(id) { bffOpenCard[id] = !bffOpenCard[id]; renderBudgetPage(); }   // crud R — 간단히 보기에서 카드 하나 펼치기/접기
function bffAgentFold(on) {                   // crud N — Agent 대화 칸 접기/펼치기(화면마다 따로 기억)
  if (agentAiSheetFinal) bffAgent.foldDetail = !!on; else bffAgent.foldList = !!on;
  bffAgentSave(); renderBudgetPage();
  if (!on) setTimeout(function () { var i = document.getElementById('agent-chat-input'); if (i) i.focus({ preventScroll: true }); }, 30);
}
function bffChatSet(on) { bffAgentFold(!on); }   // 예전 이름(대화 서랍) — 펼치기와 같음
// 대화 칸 폭 — 최소 320px · 최대 줄 폭의 55% · 왼쪽은 최소 480px
function bffAgentClamp(row, w) {
  var W = row.getBoundingClientRect().width;
  var max = Math.min(W * BFF_AGENT.maxRatio, W - BFF_AGENT.listMin);
  return Math.round(Math.max(BFF_AGENT.min, Math.min(w, Math.max(BFF_AGENT.min, max))));
}
function bffSplitStart(ev) {                  // crud N — 경계를 끌어 대화 칸 폭 조절
  var row = ev.target.closest('.bff-row'); if (!row) return;
  ev.preventDefault();
  var right = row.getBoundingClientRect().right;
  var bar = ev.currentTarget; bar.classList.add('drag');
  document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
  var move = function (e) { bffAgent.w = bffAgentClamp(row, right - e.clientX - 6); row.style.setProperty('--bff-aw', bffAgent.w + 'px'); };
  var up = function () {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
    bar.classList.remove('drag'); document.body.style.cursor = ''; document.body.style.userSelect = '';
    bffAgentSave();
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
}
function bffSplitReset() { bffAgent.w = 0; bffAgentSave(); renderBudgetPage(); }   // crud N — 기본 폭(비율)으로
function bffSplitKey(e) {                     // crud N — 키보드로 폭 조절(← 넓게 · → 좁게)
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  var row = e.target.closest('.bff-row'), aside = row && row.querySelector('.bff-aside'); if (!aside) return;
  e.preventDefault();
  bffAgent.w = bffAgentClamp(row, aside.getBoundingClientRect().width + (e.key === 'ArrowLeft' ? 32 : -32));
  row.style.setProperty('--bff-aw', bffAgent.w + 'px'); bffAgentSave();
}
function bffMenuToggle() { bffMenu = bffMenu ? '' : 'root'; bffMenuDraft = null; renderBudgetPage(); }   // crud N — [필터 ▾] 메뉴 열기/닫기
function bffMenuGo(k) { bffMenu = k; bffMenuDraft = Object.assign({}, bffFilter[k]); renderBudgetPage(); }   // crud N — 계정별 › / 날짜별 › 체크 목록 열기
function bffMenuPick(v, on) { bffMenuDraft = bffMenuDraft || {}; bffMenuDraft[v] = !on; renderBudgetPage(); }   // crud N — 체크 하나
function bffMenuAll(on) {                     // crud N — (모두 선택)
  var cards = bffCards(), d = {};
  cards.forEach(function (c) { var v = bffMenu === 'acct' ? bffAcctOfCard(c.p) : bffDateOf(c.p); d[v] = !on; });
  bffMenuDraft = d; renderBudgetPage();
}
function bffMenuOk() {                        // crud R — 필터 [확인] → 고른 것만 조회
  if (bffMenu === 'acct' || bffMenu === 'date') bffFilter[bffMenu] = Object.assign({}, bffMenuDraft || {});
  bffMenu = ''; bffMenuDraft = null; renderBudgetPage();
}
function bffMenuClose() { bffMenu = ''; bffMenuDraft = null; renderBudgetPage(); }   // crud N — 필터 [취소]
function bffFilterClear() { bffFilter = { acct: {}, date: {} }; bffMenu = ''; bffMenuDraft = null; renderBudgetPage(); }   // crud R — 필터 모두 풀기
function bffTop() {
  var h = document.querySelector('#s-budget .bff-hero');
  if (h && h.getBoundingClientRect().top < 0) window.scrollTo({ top: window.scrollY + h.getBoundingClientRect().top - 70 });
}

// 메뉴 밖을 누르면 닫기 · Esc 로 닫기
(function bffOutside() {
  if (typeof document === 'undefined' || window.__bffOutside) return;
  window.__bffOutside = true;
  document.addEventListener('mousedown', function (e) {
    if (bffHistOpen && !(e.target.closest && e.target.closest('.bff-histwrap'))) { bffHistOpen = false; renderBudgetPage(); return; }
    if (!bffMenu) return;
    if (e.target.closest && e.target.closest('.bff-fbtn')) return;
    bffMenu = ''; bffMenuDraft = null; renderBudgetPage();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (bffMenu) { bffMenu = ''; bffMenuDraft = null; renderBudgetPage(); }
    else if (bffHistOpen) { bffHistOpen = false; renderBudgetPage(); }
  });
})();

/* ── 다시 그릴 때 — 목록 · 대화 스크롤 지키기, 바뀌는 줄 칠하기 ────────── */
var bffChatSig = '';
if (typeof renderBudgetPage === 'function') {
  var bffRenderBefore = renderBudgetPage;
  renderBudgetPage = function () {
    var keep = {};
    document.querySelectorAll('#s-budget [data-bff-scroll]').forEach(function (el) { keep[el.getAttribute('data-bff-scroll')] = el.scrollTop; });
    var r = bffRenderBefore.apply(this, arguments);
    try { bffAfter(keep); } catch (e) { /* 화면에 없으면 무시 */ }
    return r;
  };
}
function bffAfter(keep) {
  var root = document.querySelector('#s-budget .bff');
  if (!root) return;
  var list = root.querySelector('[data-bff-scroll="list"]');
  if (list && keep.list) list.scrollTop = keep.list;
  var chat = root.querySelector('[data-bff-scroll="chat"]');
  if (chat) {
    var last = AGENT_CHAT_FINAL[AGENT_CHAT_FINAL.length - 1] || {};
    var sig = AGENT_CHAT_FINAL.length + '|' + String(last.text || '').length + '|' + (root.classList.contains('is-detail') ? 'd' : 'l');
    if (sig !== bffChatSig || keep.chat === undefined) chat.scrollTop = chat.scrollHeight;
    else chat.scrollTop = keep.chat;
    bffChatSig = sig;
  }
  bffPaintRows(root);
  if (window.__bffDockTick) window.__bffDockTick();
}
// 상세 표에서 조정안이 바꾸는 줄 — 반영 전 노랑(상태 '제안') · 반영함 연두(상태 '반영함 · 결재 전')
function bffPaintRows(root) {
  var dbody = root.querySelector('.bff-dbody');
  if (!dbody) return;
  var acct = agentAiSheetFinal;
  var preview = (dbody.getAttribute('data-preview') || '').split(',').filter(Boolean);
  var rows = Array.prototype.slice.call(dbody.querySelectorAll('table tbody tr, table tr')).filter(function (tr) { return !tr.querySelector('th'); });
  var subHits = {};
  bffAcctProps(acct).forEach(function (x) {
    var p = x.p, picked = !!agentMiniSelFinal[p.id];
    var isPrev = preview.indexOf(p.id) >= 0;
    var keys = bffKeys(p, acct);
    if (!keys.length) return;
    var n = 0;
    rows.forEach(function (tr) {
      if (tr.classList.contains('bff-hl') || tr.classList.contains('bff-dn')) return;
      var first = tr.cells && tr.cells.length ? Array.prototype.slice.call(tr.cells, 0, 4).map(function (td) { return td.textContent; }).join(' ') : '';
      if (!keys.some(function (k) { return bffKeyHit(first, k); })) return;
      tr.classList.add(picked ? 'bff-dn' : 'bff-hl');
      tr.setAttribute('data-bff-pid', p.id);
      n += 1;
      if (tr.querySelector('.bff-rtag')) return;
      var tag = document.createElement('span');
      tag.className = 'bff-rtag ' + (picked ? 'dn' : 'p');
      tag.textContent = picked ? '반영' : '제안';
      tag.title = picked ? '반영함 — 결재 전' : '아직 반영하지 않은 제안';
      // 인건비 상태 칸(td.aglb-state) — 원래 「반영(결재전)」 글씨를 이 표시로 바꿈. 아래 줄(신규 +MM 금액)은 그대로
      var cell = tr.querySelector('td.aglb-state');
      if (cell) {
        var em = cell.querySelector(':scope > em');
        if (em) em.replaceWith(tag);
        else { if (cell.textContent.trim() === '–') cell.textContent = ''; cell.insertBefore(tag, cell.firstChild); }
        return;
      }
      var st = tr.querySelector('.aglb-st, .agos-st');
      var td = st ? st.closest('td') : tr.cells[tr.cells.length - 1];
      if (td) td.appendChild(tag);
    });
    if (n) subHits[picked ? 'dn' : 'p'] = (subHits[picked ? 'dn' : 'p'] || 0) + n;
  });
  // 인건비 세부 탭(실투입인건비)에 표시
  var tabs = dbody.querySelectorAll('.aglb-tabs button, .aglb-tabs .aglb-tab');
  if (tabs.length && (subHits.p || subHits.dn)) {
    var t = tabs[0];
    for (var i = 0; i < tabs.length; i++) if (/실투입|업체|품목|경비/.test(tabs[i].textContent)) { t = tabs[i]; break; }
    if (!t.querySelector('.bff-tb')) {
      var b = document.createElement('span');
      b.className = 'bff-tb' + (subHits.p ? '' : ' ok');   // 글자 대신 점 하나 — 반영할 때 탭 폭이 바뀌지 않게
      b.setAttribute('aria-label', [subHits.p ? '제안 ' + subHits.p + '줄' : '', subHits.dn ? '반영함 ' + subHits.dn + '줄' : ''].filter(Boolean).join(' · '));
      b.title = [subHits.p ? '제안 ' + subHits.p + '줄' : '', subHits.dn ? '반영함(결재 전) ' + subHits.dn + '줄' : ''].filter(Boolean).join(' · ');
      t.appendChild(b);
    }
  }
}

/* ── 스타일 ──────────────────────────────────────────────────────────── */
function bffInjectStyle() {
  if (document.getElementById('bff-style')) return;
  var st = document.createElement('style');
  st.id = 'bff-style';
  st.textContent = `
  #s-budget .bff{--ink:#111827;--ink2:#374151;--mute:#5f6673;--mute2:#8b929e;--line:#e7e9ee;--line2:#f0f1f4;--blue:#2563eb;--green:#059669;
    --ok:#2f7a5a;--ok-bg:#eef5f1;--ok-line:#cfe2d7;--ok-row:#f3f8f5;--ok-bar:#5a9a7c;
    --prop:#8a5a14;--prop-bg:#f6eedf;--prop-row:#fcf8ee;--prop-line:#c9a46a;
    --up:#b4473b;--down:#3b5fa6;--bad:#b83a2e;
    font-family:Pretendard,'Malgun Gothic',sans-serif;color:var(--ink);font-size:14px;font-feature-settings:'tnum';-webkit-font-smoothing:antialiased;
    display:flex;flex-direction:column;gap:16px;padding-bottom:24px}
  #s-budget .bff *{box-sizing:border-box}
  #s-budget .bff button{font-family:inherit}
  .bff-sp{flex:1}
  #s-budget .bff .bff-card{background:#fff !important;border-radius:16px !important;border:0 !important;box-shadow:0 0 0 1px var(--line),0 1px 3px rgba(16,24,40,.06) !important}
  .bff-meta{font-size:13px;color:var(--mute)}
  .bff-btn{height:34px;padding:0 13px;border-radius:8px;border:1px solid #e2e5ea;background:#fff;font-weight:600;font-size:13px;color:var(--ink2);box-shadow:0 1px 2px rgba(16,24,40,.04);
    display:inline-flex;align-items:center;gap:6px;white-space:nowrap;cursor:pointer}
  .bff-btn:hover{background:#f6f7f9;border-color:#cfd3da}
  .bff-btn.on{border-color:var(--blue);color:var(--blue);background:#eff6ff}
  .bff-pri{height:36px;padding:0 16px;border-radius:9px;border:0;background:var(--blue);color:#fff;font-weight:700;font-size:13.5px;white-space:nowrap;cursor:pointer}
  .bff-pri:hover{background:#1d4ed8}
  .bff-pri[disabled]{background:#c7d2fe;cursor:not-allowed}
  .bff-dark{height:34px;padding:0 15px;border-radius:9px;border:0;background:var(--ink);color:#fff;font-weight:700;font-size:13px;white-space:nowrap;cursor:pointer}
  .bff-dark:hover{background:#000}
  .bff-btn.sm,.bff-dark.sm,.bff-go.sm,.bff-ghost.sm{height:30px;padding:0 12px;font-size:12.5px;border-radius:7px}
  /* 반영 = 초록 채움(누르면 초록 '반영함'이 됨) · 삭제 · 접기 같은 보조 = 테두리 없는 가벼운 버튼 */
  .bff-go{height:34px;padding:0 16px;border-radius:8px;border:0;background:var(--ok);color:#fff;font-weight:700;font-size:13px;white-space:nowrap;cursor:pointer}
  .bff-go:hover{background:#276a4d}
  .bff-ghost{height:34px;padding:0 10px;border-radius:8px;border:0;background:transparent;color:var(--mute);font-weight:600;font-size:13px;white-space:nowrap;cursor:pointer}
  .bff-ghost:hover,.bff-ghost.on{background:#eef0f3;color:var(--ink)}
  .bff-link.mute{color:var(--mute);margin-left:14px}
  /* 보기 방식 [자세히 | 간단히] */
  .bff-seg{display:inline-flex;background:#f0f1f4;border-radius:8px;padding:2px}
  .bff-seg button{height:26px;padding:0 11px;border:0;background:transparent;border-radius:6px;font-size:12.5px;font-weight:600;color:var(--mute);cursor:pointer}
  .bff-seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(16,24,40,.08)}
  /* 간단히 보기 — 한 건 = 두 줄 */
  .bff-pc.mini{padding:12px 18px;margin-top:8px}
  .bff-pc.mini .r2{display:flex;align-items:center;gap:8px;margin-top:4px}
  .bff-pc.mini .r2 .tx{display:flex;flex-direction:column;align-items:flex-start;min-width:0;flex:0 1 auto}
  .bff-pc.mini .r2 .tx .tt{max-width:100%}
  .bff-pc.mini .r2 .why{margin-top:2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bff-pc.mini .tt{margin:0;border:0;background:none;padding:0;text-align:left;cursor:pointer;font-family:inherit;font-size:14.5px;font-weight:700;color:var(--ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bff-pc.mini .tt:hover{text-decoration:underline;text-decoration-color:#c5c9d1;text-underline-offset:4px}
  .bff-pc.mini .tt u{text-decoration:none;color:var(--mute2);font-size:11px;margin-left:2px}
  .bff-pc.mini .bff-amt{font-size:16px}
  /* 대화 기록 */
  .bff-histwrap{position:relative}
  .bff-hist{position:absolute;right:0;top:36px;width:300px;max-height:420px;display:flex;flex-direction:column;background:#fff;border-radius:12px;box-shadow:0 0 0 1px #e5e7eb,0 14px 32px rgba(16,24,40,.16);padding:12px;z-index:20}
  .bff-hist .hh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
  .bff-hist .hh b{font-size:14px}
  .bff-hist input{height:34px;border:1px solid #d9dce2;border-radius:8px;padding:0 10px;font:inherit;font-size:13px;outline:0}
  .bff-hist input:focus{border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,.12)}
  .bff-hist .ls{overflow-y:auto;margin-top:8px;min-height:0}
  .bff-hist .g{font-size:12px;font-weight:600;color:var(--mute2);padding:10px 6px 4px}
  .bff-hist .it{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;border:0;background:none;text-align:left;padding:8px 8px;border-radius:8px;cursor:pointer;font-family:inherit}
  .bff-hist .it:hover{background:#f3f4f6}
  .bff-hist .it.on{background:#f0f1f4}
  .bff-hist .it b{font-size:13.5px;font-weight:600;color:var(--ink)}
  .bff-hist .it span{font-size:12px;color:var(--mute)}
  .bff-hist .none{padding:18px 6px;font-size:13px;color:var(--mute);text-align:center}
  .bff-histbar{display:flex;align-items:center;gap:8px;margin:4px 20px 0;padding:9px 12px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:12.5px;color:var(--mute)}
  .bff-histbar span{flex:1;min-width:0}
  .bff-histbar b{color:var(--ink)}
  .bff-link{border:0;background:none;padding:0;color:var(--blue);font-weight:700;font-size:13px;cursor:pointer}
  .bff-link:hover{text-decoration:underline}
  #s-budget .bff button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}

  /* 위 요약 */
  .bff-hero{padding:24px 28px 22px}
  .bff-h1{display:flex;align-items:center;gap:10px;min-width:0}
  .bff-h1 h1{font-size:21px;font-weight:700;letter-spacing:-.3px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .bff-chip{display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:6px;background:#f3f4f6;color:var(--ink2);font-size:12.5px;font-weight:600;white-space:nowrap}
  .bff-ver{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:8px;border:1px solid #dfe2e8;background:#fff;font-size:12.5px;color:var(--mute);cursor:pointer;white-space:nowrap}
  .bff-ver b{color:var(--ink);font-weight:700}
  .bff-ver em{font-style:normal;font-weight:700;color:var(--mute);background:#f3f4f6;border-radius:5px;padding:1px 6px}
  .bff-ver em.draft{color:#1d4ed8;background:#eff6ff}
  .bff-ver u{text-decoration:none;color:var(--mute2)}
  .bff-verwrap{margin-top:12px}
  .bff-tabs{display:flex;align-items:center;gap:4px;height:54px;margin:12px -28px 0;padding:0 28px;border-bottom:1px solid #eceef2}
  .bff-tab{height:54px;display:flex;align-items:center;gap:8px;padding:0 6px;margin-right:18px;border:0;background:none;border-bottom:2.5px solid transparent;
    font-size:15px;font-weight:600;color:var(--mute);cursor:pointer}
  .bff-tab:hover{color:var(--ink)}
  .bff-tab.on{color:var(--ink);font-weight:700;border-color:var(--ink)}
  .bff-cnt{font-size:12px;font-weight:700;color:var(--prop);background:var(--prop-bg);border-radius:99px;padding:1px 8px;line-height:18px}
  .bff-scope{margin-top:16px;font-size:13px;font-weight:700;color:var(--mute)}
  .bff-stats{display:grid;grid-template-columns:1fr 2fr;margin-top:6px}
  .bff-st{display:flex;flex-direction:column;align-items:flex-start;padding:0 clamp(10px,1.4vw,20px) 0 0;text-align:left;border:0;background:none;min-width:0}
  .bff-st+.bff-st{padding-left:clamp(14px,1.7vw,24px);border-left:1px solid var(--line2)}
  .bff-st.link{cursor:pointer;border-radius:10px}
  .bff-st.link:hover .v{text-decoration:underline;text-decoration-color:#d1d5db;text-underline-offset:5px}
  .bff-st .l{font-size:13px;color:var(--mute);font-weight:500}
  .bff-st .l u{text-decoration:none;color:var(--blue);font-weight:700;font-size:12px;margin-left:4px}
  .bff-st .v{font-size:clamp(22px,1.95vw,27px);font-weight:700;letter-spacing:-.6px;margin-top:6px;color:var(--ink);white-space:nowrap}
  .bff-st .v small{font-size:14px;color:var(--mute2);font-weight:600;margin-left:3px}
  .bff-st .s{margin-top:4px;font-size:12.5px;color:var(--mute);font-weight:600;white-space:nowrap}
  .bff-st .s.bad{color:var(--bad)}
  .bff-st .s.cp{font-size:13px;color:var(--ink2)}
  .bff-st .s.cp b{font-weight:700;color:var(--ink)}
  .bff-st .s.cp.bad,.bff-st .s.cp.bad b{color:var(--bad)}
  .bff-st.idle .v{color:var(--ink2)}
  .bff-acc .d b{font-weight:700;margin-right:8px;white-space:nowrap}
  .bff-acc .d b.ok{color:var(--ok)}
  .bff-st.blue .v{color:var(--ok)}
  .bff-st.blue.idle .v{color:var(--ink2)}
  .bff-st.red .v{color:var(--bad)}
  .bff-delta{display:inline-flex;margin-left:6px;font-style:normal;font-size:12px;font-weight:700;color:var(--ok);background:var(--ok-bg);border-radius:6px;padding:1px 7px;vertical-align:1px}
  .bff-gauge{margin-top:16px}
  .bff-gauge .bar{height:10px;border-radius:99px;background:#eef0f3;display:flex;overflow:hidden}
  .bff-gauge .bar i{display:block;height:100%;transition:width .25s ease}
  .bff-gauge .plan{background:var(--ink)}
  .bff-gauge .pick{background:var(--ok-bar);min-width:10px}
  .bff-gauge .bar .rest{min-width:4px}
  .bff-gauge .lg b.pick{background:var(--ok-bar) !important}
  .bff-gauge .lg em{font-style:normal;font-weight:700}
  #s-budget .bff .bff-gauge .lg em.up{color:var(--up) !important}
  #s-budget .bff .bff-gauge .lg em.down{color:var(--down) !important}
  .bff-gauge .rest{background:repeating-linear-gradient(135deg,#9aa3b0 0 4px,#d5dae1 4px 8px)}
  .bff-gauge .lg{display:flex;gap:18px;margin-top:8px;font-size:12.5px;color:var(--mute);flex-wrap:wrap}
  .bff-gauge .lg b{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:-1px}
  .bff-gauge .lg b.free{background:#eef0f3;box-shadow:inset 0 0 0 1px #dfe2e8}
  .bff-gauge .lg b.rest{background:repeating-linear-gradient(135deg,#9aa3b0 0 2px,#d5dae1 2px 4px)}
  .bff-accs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:16px}
  .bff-acc{display:flex;flex-direction:column;align-items:stretch;text-align:left;border-radius:12px;padding:10px 16px;min-height:72px;background:#f8f9fb;border:1.5px solid transparent;cursor:pointer;min-width:0}
  .bff-acc:hover{background:#f1f3f6}
  .bff-acc .n{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:var(--ink2)}
  .bff-acc .dot,.bff-dh .dot,.bff-fsub .dot{width:8px;height:8px;border-radius:50%;flex:none;display:inline-block}
  .bff-acc .m{margin-top:6px;font-size:16px;font-weight:700;color:var(--ink);letter-spacing:-.2px;display:flex;flex-wrap:wrap;column-gap:5px;line-height:1.4}
  .bff-acc .m>span{white-space:nowrap}
  .bff-acc .m em{font-style:normal;color:var(--ink);font-weight:700}
  .bff-acc .d{font-size:12.5px;color:var(--mute);font-weight:600;margin-top:2px}
  .bff-acc .d.up{color:var(--blue);font-weight:700}
  .bff-acc .d.down{color:#dc2626;font-weight:700}
  .bff-acc.sel{background:#fff;border-color:var(--ink);box-shadow:0 2px 6px rgba(16,24,40,.08)}
  .bff-badge{margin-left:auto;font-size:12px;font-weight:700;color:var(--prop);background:var(--prop-bg);border-radius:99px;padding:2px 8px;white-space:nowrap}
  .bff-badge.ok{color:var(--ok);background:var(--ok-bg)}

  /* 조정안 + 대화 */
  /* [왼쪽] [경계 12px] [Agent 칸] — 칸 폭 기본 = 작업 폭의 36%(340~520px), 끌면 --bff-aw */
  .bff-row{--bff-h:clamp(420px,calc(100vh - 220px),600px);display:grid;grid-template-columns:minmax(0,1fr) 12px clamp(320px,var(--bff-aw,clamp(340px,36%,520px)),min(55%,calc(100% - 492px)));align-items:start}
  .bff-row.folded{grid-template-columns:minmax(0,1fr) 56px;column-gap:12px}
  .bff-main{min-width:0}
  .bff-row.list .bff-work{height:var(--bff-h);display:flex;overflow:hidden}
  .bff-aside{height:var(--bff-h);display:flex;overflow:hidden}
  .bff-row.detail .bff-aside{position:sticky;top:16px;height:min(calc(100vh - 32px),820px)}
  .bff-aside .bff-chat{flex:1;border-radius:16px}
  .bff-split{align-self:stretch;cursor:col-resize;display:flex;justify-content:center;outline:0}
  .bff-row.detail .bff-split{position:sticky;top:16px;height:min(calc(100vh - 32px),820px)}
  .bff-split i{width:4px;height:44px;margin-top:calc(var(--bff-h) / 2 - 22px);border-radius:4px;background:#d6d9df;transition:background .15s}
  .bff-row.detail .bff-split i{margin-top:120px}
  .bff-split:hover i,.bff-split.drag i,.bff-split:focus-visible i{background:var(--blue)}
  .bff-rail{position:sticky;top:16px;height:var(--bff-h);width:56px;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px 0;border:0;cursor:pointer;
    background:#fff;border-radius:16px;box-shadow:0 0 0 1px var(--line),0 1px 3px rgba(16,24,40,.06);color:var(--ink2)}
  .bff-row.detail .bff-rail{height:240px}
  .bff-rail:hover{box-shadow:0 0 0 1.5px var(--blue)}
  .bff-rail .av{width:30px;height:30px;border-radius:8px;background:var(--ink);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
  .bff-rail .t{writing-mode:vertical-rl;font-size:13.5px;font-weight:700;letter-spacing:1px}
  .bff-rail .o{font-size:16px;color:var(--mute)}
  .bff-list{flex:1;overflow-y:auto;padding:0 22px 18px;min-height:0}
  .bff-list::-webkit-scrollbar,.bff-chat .msgs::-webkit-scrollbar{width:8px}
  .bff-list::-webkit-scrollbar-thumb,.bff-chat .msgs::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:8px}
  .bff-lh{position:sticky;top:0;background:#fff;z-index:3;display:flex;align-items:center;gap:10px;padding:14px 0 12px;border-bottom:1px solid var(--line2)}
  .bff-lh>b{font-size:15px}
  .bff-fbtn{position:relative}
  .bff-fmenu{position:absolute;top:36px;left:0;width:220px;background:#fff;border-radius:12px;box-shadow:0 0 0 1px #e5e7eb,0 12px 28px rgba(16,24,40,.16);padding:6px;z-index:10}
  .bff-fmenu .it{display:flex;align-items:center;gap:6px;width:100%;padding:9px 11px;border:0;background:none;border-radius:8px;font-size:13.5px;font-weight:600;color:var(--ink2);cursor:pointer;text-align:left}
  .bff-fmenu .it:hover,.bff-fmenu .it.hov{background:#f3f4f6}
  .bff-fmenu .it em{font-style:normal;font-size:11.5px;color:var(--blue);font-weight:700}
  .bff-fmenu .it span{margin-left:auto;color:var(--mute2)}
  .bff-fmenu .it.clr{color:var(--blue);border-top:1px solid var(--line2);border-radius:0 0 8px 8px;margin-top:4px}
  .bff-fsub{position:absolute;top:0;left:226px;width:220px;background:#fff;border-radius:12px;box-shadow:0 0 0 1px #e5e7eb,0 12px 28px rgba(16,24,40,.16);padding:8px}
  .bff-fsub .ck{display:flex;align-items:center;gap:9px;padding:7px 8px;font-size:13.5px;color:var(--ink2);cursor:pointer;border-radius:6px}
  .bff-fsub .ck:hover{background:#f6f7f9}
  .bff-fsub .ck input{width:16px;height:16px;margin:0;accent-color:var(--blue);cursor:pointer}
  .bff-fsub .ft{display:flex;gap:6px;justify-content:flex-end;border-top:1px solid var(--line2);margin-top:6px;padding-top:8px}
  .bff-pc{border-radius:14px;border:1px solid var(--line);padding:18px 20px;margin-top:14px;position:relative;background:#fff}
  .bff-pc.on{border-color:var(--ok-line);background:#fbfdfc}
  .bff-pc .r1{display:flex;align-items:center;gap:8px}
  .bff-ai{font-size:12.5px;font-weight:600;color:var(--mute)}
  .bff-ai:before{content:'·';margin-right:8px;color:var(--mute2)}
  .bff-src{font-size:12.5px;font-weight:600;color:var(--mute)}
  .bff-src:before{content:'·';margin-right:8px;color:var(--mute2)}
  .bff-pc .dt:before{content:'·';margin-right:8px;color:var(--mute2)}
  .bff-pc .dt{font-size:12.5px;color:var(--mute)}
  .bff-amt{margin-left:auto;font-size:18px;font-weight:700;letter-spacing:-.3px;white-space:nowrap}
  .bff-amt small{font-size:13px;color:var(--mute2);margin-left:2px;font-weight:600}
  /* 금액은 부호(+ −)로만 구분 — 색은 반영(파랑) · 제안(호박) · CP 초과(빨강)에만 씀 */
  /* 금액 증감 — 앱 공통 규칙(증액 + 빨강 · 감액 − 파랑)을 차분한 톤으로 */
  #s-budget .bff .bff-amt.up,#s-budget .bff .bff-opt .a.up{color:var(--up) !important}
  #s-budget .bff .bff-amt.down,#s-budget .bff .bff-opt .a.down{color:var(--down) !important}
  #s-budget .bff .bff-opt .a{color:var(--ink)}
  /* 이 화면에서는 맨 위 화면 탭(app-tabbar)이 스크롤을 따라오지 않게 — 공용 파일은 그대로 */
  body:has(#s-budget.active .bff) .app-tabbar{position:static !important}
  .bff-amt.hint{font-size:13px;color:var(--prop);background:var(--prop-bg);border-radius:6px;padding:3px 8px;letter-spacing:0}
  .bff-pc .tt{margin-top:7px;font-size:15.5px;font-weight:700;letter-spacing:-.2px;line-height:1.45}
  .bff-pc .why{margin-top:4px;font-size:13px;color:var(--mute);line-height:1.5}
  .bff-where{margin-top:14px;border-top:1px solid var(--line2);padding:4px 0 0}
  .bff-where .wh{display:flex;align-items:center;gap:4px;padding:10px 0 4px;font-size:12.5px;color:var(--mute)}
  .bff-where .wh b{color:var(--ink);font-weight:700;margin:0 2px 0 6px}
  .bff-where .go{margin-left:auto;border:0;background:none;color:var(--blue);font-weight:700;font-size:13px;cursor:pointer;padding:2px 0}
  .bff-where .go:hover{text-decoration:underline}
  .bff-opts{margin-top:12px;display:flex;flex-direction:column;gap:8px}
  .bff-opts .oh{font-size:13px;font-weight:700;color:var(--ink2)}
  .bff-opts .oh span{font-weight:500;color:var(--mute);margin-left:6px}
  .bff-opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid #dfe2e8;background:#fff;border-radius:10px;padding:10px 14px;cursor:pointer}
  .bff-opt:hover{border-color:#9ca3af;background:#fafafa}
  .bff-opt i{width:18px;height:18px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1.5px #cbd5e1;font-style:normal;font-size:11px;color:#fff;display:flex;align-items:center;justify-content:center}
  .bff-opt.on{border-color:var(--ok-line);background:#fbfdfc}
  .bff-opt.on i{background:var(--ok);box-shadow:none}
  .bff-opt .t{flex:1;font-size:13.5px;color:var(--ink);line-height:1.45}
  .bff-opt .t em{display:block;font-style:normal;color:var(--mute);font-size:12.5px;margin-top:2px}
  .bff-opt .a{font-weight:700;white-space:nowrap}
  .bff-pc .act{display:flex;align-items:center;gap:8px;margin-top:12px}
  .bff-done{font-size:12.5px;font-weight:700;color:var(--ok);background:var(--ok-bg);border-radius:7px;padding:5px 9px}
  .bff-whybox{margin-top:10px;padding:12px 14px;border-radius:10px;background:#fafafa;border:1px solid var(--line2);font-size:13px;color:var(--ink2);line-height:1.6}
  .bff-whybox p+p,.bff-whybox ul+p{margin-top:6px}
  .bff-whybox p.g{color:var(--mute)}
  .bff-whybox ul{margin:6px 0 0 18px;padding:0}
  .bff-whybox li{margin:2px 0}
  .bff-whybox .imp b{color:var(--ink);margin-right:4px}
  .bff-ask{display:flex;align-items:center;gap:8px;margin-top:14px;padding:10px 12px 10px 14px;border-radius:10px;background:#f8f9fb;border:1px solid #d9dce2;font-size:13px;color:var(--ink2)}
  .bff-ask b{color:var(--ink)}
  .bff-ask span{flex:1}
  .bff-warn{margin-top:12px;padding:12px 14px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d;font-size:13px;display:flex;flex-direction:column;gap:2px}
  .bff-empty{padding:56px 0;text-align:center;color:var(--mute);font-size:14px;line-height:1.7}
  .bff-hidden{margin-top:14px;text-align:center;font-size:13px;color:var(--mute)}
  .bff-restore{display:flex;align-items:center;gap:10px;margin-top:14px;padding:10px 14px;border-radius:10px;background:#f8f9fb;font-size:13px;color:var(--mute)}
  .bff-flow{margin-top:16px;border-top:1px solid var(--line2);padding-top:12px}
  .bff-flow .fh{font-size:13px;font-weight:700;color:var(--ink2);margin-bottom:6px}
  .bff-flow .fr{display:flex;align-items:center;gap:10px;padding:7px 0;font-size:13px;color:var(--ink2)}
  .bff-flow .fr em{margin-left:auto;font-style:normal;font-weight:700}
  .bff-flow .fr.bad span{color:#b91c1c;font-weight:700}
  .bff-flow .fr.ok span{color:var(--ink);font-weight:700}

  .bff-chat{display:flex;flex-direction:column;background:#f6f7f9;border-radius:16px;min-height:0;min-width:0;overflow:hidden}
  .bff-chat .ch{display:flex;align-items:center;gap:8px;padding:16px 20px 6px}
  .bff-chat .ch b{font-size:14px}
  .bff-simtag{font-size:11.5px;font-weight:700;color:#1d4ed8;background:#eff6ff;border-radius:6px;padding:2px 7px}
  .bff-chat .msgs{padding:10px 20px;display:flex;flex-direction:column;gap:14px;flex:1;overflow-y:auto;min-height:0}
  .bff-chat .ag{display:flex;gap:10px;align-items:flex-start}
  .bff-chat .av{width:28px;height:28px;border-radius:8px;background:var(--ink);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
  .bff-chat .bw{min-width:0;flex:1}
  .bff-chat .bub{background:#fff;border:1px solid #eceef2;border-radius:4px 12px 12px 12px;padding:10px 13px;font-size:13.5px;line-height:1.6;color:#1f2937;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}
  .bff-chat .bub.pending{color:var(--mute)}
  .bff-chat .me{align-self:flex-end;background:var(--ink);color:#fff;border-radius:12px 4px 12px 12px;padding:9px 13px;font-size:13.5px;line-height:1.55;max-width:82%;white-space:pre-wrap}
  .bff-chat .agc-act{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
  .bff-chat .agc-act button{height:30px;padding:0 10px;border-radius:7px;border:0;background:#eff6ff;color:var(--blue);font-weight:700;font-size:12.5px;cursor:pointer}
  .bff-chat .agc-act button:not(.agc-act-go){background:#f3f4f6;color:var(--ink2)}
  /* 상세 표: 세부 탭 배지 한 줄 · 상태 칸 아래 줄(신규 +MM 금액)은 좁을 때 줄바꿈 */
  #s-budget .bff .bff-tb{white-space:nowrap !important}
  #s-budget .bff .bff-dbody td.aglb-state, #s-budget .bff .bff-dbody td.aglb-state *{white-space:normal !important;word-break:keep-all}
  #s-budget .bff .bff-dbody td.aglb-state .bff-rtag{white-space:nowrap !important}
  /* 대화 답변 아래 CP 여유 3단계 표 — 좁은 칸에서 이름 한 줄 · 금액 한 줄로 */
  #s-budget .bff-chat .agcpg{max-width:100%;margin-top:8px}
  #s-budget .bff-chat .agcpg-row{grid-template-columns:22px minmax(0,1fr) auto;row-gap:2px}
  #s-budget .bff-chat .agcpg-row span{grid-column:2 / 4}
  #s-budget .bff-chat .agcpg-row b{grid-column:2;text-align:left;white-space:nowrap}
  #s-budget .bff-chat .agcpg-row em{grid-column:3;min-width:0;white-space:nowrap}
  .bff-chat .sug{display:flex;gap:6px;flex-wrap:wrap;padding:8px 20px 10px}
  .bff-chat .sug button{font-size:12.5px;color:var(--ink2);background:#fff;border:1px solid #e5e7eb;border-radius:99px;padding:5px 11px;cursor:pointer}
  .bff-chat .sug button:hover{border-color:#9ca3af;color:var(--ink)}
  .bff-chat .inp{margin:0 20px 18px;display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #d9dce2;border-radius:12px;padding:6px 6px 6px 14px}
  .bff-chat .inp:focus-within{border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,.12)}
  .bff-chat .inp input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:13.5px;color:var(--ink)}
  .bff-chat .inp input::placeholder{color:#7b8392}
  .bff-x{width:30px;height:30px;border-radius:8px;border:0;background:none;color:var(--mute);font-size:14px;cursor:pointer}
  .bff-x:hover{background:#f3f4f6;color:var(--ink)}


  /* 바뀌는 곳 — 작은 표 · 달 칸 · 이관 흐름 · 한 줄 */
  .bff-work{container-type:inline-size}
  .bff-mt{width:100%;border-collapse:collapse;margin:4px 0 2px;font-size:13px;table-layout:auto}
  .bff-mt th{font-size:12px;font-weight:600;color:var(--mute);text-align:left;padding:6px 10px;background:#f6f7f9;white-space:nowrap}
  #s-budget .bff .bff-mt td,#s-budget .bff .bff-mt th{font-size:13px !important;line-height:1.45 !important;height:auto !important}
  #s-budget .bff .bff-mt th{font-size:12px !important}
  .bff-mt th:first-child{border-radius:6px 0 0 6px}.bff-mt th:last-child{border-radius:0 6px 6px 0}
  .bff-mt td{padding:8px 10px;border-bottom:1px solid var(--line2);color:var(--ink2);vertical-align:top}
  .bff-mt tr:last-child td{border-bottom:0}
  .bff-mt td:first-child{font-weight:700;color:var(--ink);white-space:nowrap}
  .bff-mt .n{text-align:right;white-space:nowrap}
  .bff-mt td.n b{font-weight:700;color:var(--ink)}
  .bff-mt s{color:var(--mute2);text-decoration:none}
  .bff-mt i{display:block;font-style:normal;font-size:12px;font-weight:700;margin-top:1px}
  .bff-mt .nw{font-size:11.5px;font-weight:700;color:var(--mute);background:#f0f1f4;border-radius:4px;padding:1px 5px}
  @container (max-width:600px){ .bff-mt .o{display:none} }
  .bff-months{display:flex;gap:6px;margin:6px 0 2px;flex-wrap:wrap}
  .bff-months .mc{min-width:96px;flex:1;max-width:150px;border:1px solid var(--line);border-radius:8px;overflow:hidden;text-align:right}
  .bff-months .mc span{display:block;background:#f6f7f9;font-size:12px;font-weight:600;color:var(--mute);padding:5px 10px;text-align:center}
  .bff-months .mc b{display:block;font-size:13.5px;font-weight:700;color:var(--ink);padding:7px 10px}
  .bff-flowx{display:flex;align-items:center;gap:10px;margin:6px 0 2px;flex-wrap:wrap}
  .bff-flowx .ac{display:flex;flex-direction:column;gap:2px;border:1px solid var(--line);border-radius:8px;padding:8px 12px;min-width:150px}
  .bff-flowx .ac b{font-size:13px;color:var(--ink)}
  .bff-flowx .ac span{font-size:13px;color:var(--ink2);white-space:nowrap}
  .bff-flowx .ac s{color:var(--mute2);text-decoration:none}
  .bff-flowx .ar{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:110px}
  .bff-flowx .ar em{font-style:normal;font-size:13px;font-weight:700;color:var(--ink)}
  .bff-flowx .ar i{display:block;width:100%;height:2px;background:var(--mute2);position:relative}
  .bff-flowx .ar i:after{content:'';position:absolute;right:-1px;top:-4px;border:5px solid transparent;border-left:7px solid var(--mute2);border-right:0}
  .bff-one>div{display:flex;align-items:baseline;gap:12px;padding:6px 0;font-size:13px;color:var(--ink2)}
  .bff-one b{color:var(--ink);min-width:60px}
  .bff-one em{margin-left:auto;font-style:normal;font-weight:700}
  #s-budget .bff .bff-mt .up,#s-budget .bff .bff-months .up,#s-budget .bff .bff-one .up{color:var(--up) !important}
  #s-budget .bff .bff-mt .down,#s-budget .bff .bff-months .down,#s-budget .bff .bff-one .down{color:var(--down) !important}

  /* 계정 상세 안의 원래 버튼도 이 화면에서는 차분하게 — 공용 CSS는 그대로, 이 화면 안에서만 */
  #s-budget .bff .bff-dbody .bxe-btn:not(.aglb-scm-btn){background:#fff !important;color:var(--ink2) !important;border:1px solid #d9dce2 !important;box-shadow:none !important}
  #s-budget .bff .bff-dbody .bxe-btn:not(.aglb-scm-btn):hover{background:#f6f7f9 !important;border-color:#c5c9d1 !important}
  #s-budget .bff .bff-dbody .aglb-scm-btn{background:#2f4f8f !important;border-color:#2f4f8f !important;color:#fff !important}
  #s-budget .bff .bff-dbody .bie-delsel{color:var(--bad) !important;border-color:#e3c4c0 !important;background:#fff !important}
  #s-budget .bff .bff-dbody .agos-hint{background:#f6f7f9 !important;border-color:var(--line) !important;color:var(--ink2) !important}

  /* 계정 색 점 */
  .bff-dot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none;margin-right:7px;vertical-align:0}
  .bff-acc .n .bff-dot{margin-right:0}
  .bff-pc .an{display:inline-flex;align-items:center;font-size:13.5px;font-weight:700;color:var(--ink)}
  .bff-dh b{display:inline-flex;align-items:center}

  /* 계정 상세 안 세부 탭 — 회색 바탕 띠 안에서 고른 탭만 흰 칸 + 굵은 글씨(뚜렷하게) · 번호 숨김 · 한 줄 */
  #s-budget .bff .bff-dbody .aglb-tabs{display:flex !important;flex-wrap:nowrap !important;overflow-x:auto;scrollbar-width:thin;gap:4px !important;grid-template-columns:none !important;
    background:#eef0f3 !important;border:0 !important;border-radius:12px !important;padding:4px !important;margin:6px 0 14px !important;box-shadow:none !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button{flex:1 0 auto !important;justify-content:center !important;width:auto !important;min-width:0 !important;height:auto !important;display:inline-flex !important;align-items:baseline !important;gap:6px !important;
    padding:10px 12px !important;margin:0 !important;background:transparent !important;border:0 !important;border-radius:9px !important;box-shadow:none !important;color:#4b5563 !important;cursor:pointer;white-space:nowrap}
  #s-budget .bff .bff-dbody .aglb-tabs>button:hover{color:var(--ink) !important;background:rgba(255,255,255,.55) !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button.on{color:var(--ink) !important;background:#fff !important;box-shadow:0 1px 3px rgba(16,24,40,.12),0 0 0 1px rgba(16,24,40,.06) !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button em{display:none !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button .aglb-tabname{font-size:14px !important;font-weight:600 !important;color:inherit !important;max-width:none !important;overflow:visible !important;text-overflow:clip !important;white-space:nowrap !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button.on .aglb-tabname{font-weight:800 !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button i{font-style:normal !important;font-size:12.5px !important;font-weight:500 !important;color:var(--mute) !important;background:none !important;padding:0 !important}
  #s-budget .bff .bff-dbody .aglb-tabs>button:before,#s-budget .bff .bff-dbody .aglb-tabs>button:after{display:none !important}

  /* [저장] — 위 [기안 올리기] 옆 · 아래 고정 줄 */
  .bff-save{height:36px;padding:0 14px;margin-right:8px;border-radius:9px;border:1px solid #c9cfd8;background:#fff;color:var(--ink);font-weight:700;font-size:13.5px;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .bff-save:hover{background:#f6f7f9}
  .bff-save em{font-style:normal;font-size:12px;font-weight:700;color:#fff;background:var(--ink);border-radius:99px;padding:0 7px;line-height:18px}
  .bff-save.off{color:var(--mute2);border-color:#e2e5ea;cursor:default}
  .bff-save.off:hover{background:#fff}
  #s-budget .bff .bff-dbody .bie-savebar{display:none !important}
  .bff-dock{position:sticky;bottom:14px;z-index:30;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 22px;border-radius:14px;background:#fff;
    box-shadow:0 0 0 1px var(--line),0 10px 28px rgba(16,24,40,.16);opacity:0;transform:translateY(10px);pointer-events:none;transition:opacity .18s ease,transform .18s ease}
  .bff-dock.show{opacity:1;transform:none;pointer-events:auto}
  .bff-dock .k{font-size:13px;color:var(--mute);font-weight:600}
  .bff-dock .v{font-size:18px;font-weight:800;letter-spacing:-.3px;margin-right:18px;color:var(--ink)}
  .bff-dock .v.ok{color:var(--ok)}
  .bff-dock .v.bad{color:var(--bad)}
  .bff-dock .v small{font-size:12.5px;color:var(--mute2);margin-left:2px;font-weight:600}
  @media (prefers-reduced-motion: reduce){ .bff-dock{transition:none} }
  html:has(#s-budget.active .bff){scrollbar-gutter:stable}

  /* 계정 상세 */
  .bff-detail{padding:0 0 10px;overflow:visible}
  .bff-dh{display:flex;align-items:center;gap:10px;padding:18px 24px;border-bottom:1px solid #eceef2;flex-wrap:wrap}
  .bff-dh b{font-size:16px}
  .bff-dh .num{font-size:14px;font-weight:600;color:var(--mute)}
  .bff-dh .num em{font-style:normal;color:var(--ink);font-weight:700}
  .bff-dh .num i{font-style:normal;font-weight:700;font-size:12.5px;margin-left:4px;color:var(--ok) !important}
  .bff-bands{margin:14px 24px 2px;border-radius:12px;background:#f8f9fb;padding:0 16px}
  .bff-bands.open{background:#fff;box-shadow:0 0 0 1px var(--line)}
  .bff-bands .bh{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;padding:11px 0;cursor:pointer;font-family:inherit;text-align:left}
  .bff-bands .bh b{font-size:13.5px;color:var(--ink)}
  .bff-bands .bh .hint{font-size:12.5px;color:var(--mute);margin-left:6px}
  .bff-bands .bh u{text-decoration:none;font-size:13px;font-weight:700;color:var(--blue)}
  #s-budget .bff .bff-bands .bh .bff-rtag{margin:0}
  .bff-band{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line2);font-size:13.5px;color:var(--ink2);min-height:48px}
  .bff-band .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bff-band .a{font-weight:700;color:var(--ink);white-space:nowrap}
  #s-budget .bff .bff-band .bff-rtag{margin:0}
  .bff-band .ask{font-size:13px;font-weight:700;color:var(--ink)}
  #s-budget .bff .bff-dbody{margin:6px 8px 0;border:0 !important;box-shadow:none !important;background:transparent !important;
    height:auto !important;max-height:none !important;min-height:0 !important;overflow:visible !important;display:block !important}
  #s-budget .bff .bff-dbody>.agga-col-body.detail{padding:0 14px 8px;overflow:visible !important;max-height:none !important;height:auto !important}
  .bff-dbody tr.bff-hl>td{background:var(--prop-row) !important}
  .bff-dbody tr.bff-hl>td:first-child{box-shadow:inset 3px 0 0 #eab308}
  .bff-dbody tr.bff-dn>td{background:var(--ok-row) !important}
  .bff-dbody tr.bff-dn>td:first-child{box-shadow:inset 3px 0 0 var(--ok-bar)}
  .bff-dbody tr.bff-flash>td{animation:bffFlash 1.4s ease}
  @keyframes bffFlash{0%,55%{background:#f6df9f !important}100%{}}
  @media (prefers-reduced-motion: reduce){
    .bff-gauge .bar i{transition:none}
    .bff-dbody tr.bff-flash>td{animation:none}
  }
  #s-budget .bff .bff-rtag{display:inline-block !important;width:auto !important;min-width:38px;text-align:center;margin:0 4px 2px 0;font-size:12px;font-weight:700;border-radius:6px;padding:2px 7px;white-space:nowrap;vertical-align:1px}
  .bff-rtag.p{color:var(--prop);background:var(--prop-bg)}
  .bff-rtag.dn{color:var(--ok);background:var(--ok-bg)}
  .bff-tb{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--prop-line);margin-left:2px;align-self:center}
  .bff-tb.ok{background:var(--ok-bar)}
  #s-budget:has(.bff) > #budget-body > .mc-back-btn{top:-24px !important}
  /* 이 화면에서는 예전 AI 패널 버튼을 숨김(대화는 화면 안에 있음) */
  body:has(#s-budget.active .bff) #dde-ai-btn,body:has(#s-budget.active .bff) #dde-ai{display:none !important}
  body:has(#s-budget.active .bff).dde-ai-dock{padding-right:0 !important}
  `;
  document.head.appendChild(st);
}
