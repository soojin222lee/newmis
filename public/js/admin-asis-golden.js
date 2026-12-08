// ════════════════════════════════════════
//  관리자 > Agent 평가 > Golden Data set 관리 — UI/UX 개편        작성: 남주
// ════════════════════════════════════════
//
// [2026.12.02 남주] 석완 admin-golden.js 는 고치지 않고 이 파일에서 화면을 덮음(메뉴 묶음 탭 3개로).
// AS-IS 에 없는 새 화면 — 목적(docs/09): Agent 를 바꿀 때마다 기준 질문을 다시 돌려 답이 맞는지 확인.
// [2026.12.08 UX 점검] 두 표의 '사용' · '관리' 칸 뺌 → 제외만 이름 옆 '제외' 배지, 수정 · 사용 여부는 이름을 눌러 팝업에서(기준 데이터 팝업에 '사용' 체크 추가) /
//   판정 기준 글자가 중간에서 끊기지 않게 · 표 아래 안내 한 줄로 · 흐린 글자 진하게
// 고친 것
//   · 저장: 예전엔 [저장]을 눌러도 새로고침하면 사라짐(공통 저장소 ADM 에 없음) → localStorage(budgetai.admin.golden.v1), 저장은 팝업에서 바로
//   · 탭: 질문 · 정답 셋 / 기준 데이터 셋 / 평가 이력 (다른 관리 화면처럼 위쪽 탭 + 조회 조건 + 팝업)
//   · 판정 상세: 결과를 누르면 Agent 실제 답변 · 의도 일치 · 판정 항목별 맞음/틀림 · 지난 회차와 비교(퇴행)
//   · 평가 이력: 회차별 Agent 버전 · 통과율 · 퇴행 건수, 통과 기준(%) 아래면 '배포 보류'
//   · 판정 기준: 기대 답변 요지 + 꼭 들어갈 수치(허용 오차) · 꼭 들어갈 문구 · 들어가면 안 되는 문구
//   · 근거 기준 데이터를 GD 에서 고름 → 기준값이 바뀌면 연결된 질문을 '재평가 필요'로
//   · 테스트 전제(프로젝트 · 예산 버전 · 시나리오) · 바꿔 말하기 · 이어지는 대화(후속 질문) · 거절/되묻기 의도 추가
//   · 기준 데이터: 현재 출처 값과 비교(다르면 빨강 + [출처 값으로 갱신]) · 오래된 기준일 표시 · 단위 고르기 · 설명 · 연결 질문 있으면 삭제 막음
//   · 선택 평가 · 실패/재평가 필요만 평가 · 등록자/수정자/수정일 · 검색 · 걸러 보기 · 엑셀(CSV) 내려받기 · 글자 크기 키움
// 평가 실행 · 출처 값은 목업 스텁(정해진 판정을 만들어 보여 줌)

var AGD_KEY = 'budgetai.admin.golden.v1';
var AGD_ME = '관리자';   // 목업: 로그인 사용자 이름 자리
var AGD_INTENTS = [
  { v: 'cpgap', t: 'CP 여유(GAP) 조회' }, { v: 'delta', t: '계정 증감' }, { v: 'move', t: '계정 간 이관' }, { v: 'sub', t: '상세계정 편성' },
  { v: 'pickall', t: '조정안 전부 반영' }, { v: 'restore', t: '삭제한 제안 다시 불러오기' }, { v: 'draft', t: '기안' }, { v: 'open', t: '계정 상세 열기' },
  { v: 'clarify', t: '되묻기(정보 부족)' }, { v: 'refuse', t: '거절(권한 · 범위 밖 · 한도 초과)' },
];
var AGD_UNITS = ['원', '월(YYYYMM)', '건', '안', '%', '기타'];
var AGD_SRCS = ['AI PMO', 'ERP', '구매', 'SCM', 'CRM', 'BMS Agent'];
var AGD_PJT = 'AI 기반 예산관리 시스템 구축';
var AGD_DEF = {
  passRate: 95,
  ref: [
    { id: 'GD-001', item: 'CP총액', desc: '프로젝트 CP 총액(버전 budgets 합)', pjt: AGD_PJT, val: 2310000000, unit: '원', src: 'AI PMO', base: '2026-10-01', cur: 2310000000, on: true },
    { id: 'GD-002', item: '계정 CP한도 · 인건비', desc: '', pjt: AGD_PJT, val: 800000000, unit: '원', src: 'AI PMO', base: '2026-10-01', cur: 800000000, on: true },
    { id: 'GD-003', item: '계정 CP한도 · 외주비', desc: '', pjt: AGD_PJT, val: 1200000000, unit: '원', src: 'AI PMO', base: '2026-10-01', cur: 1250000000, on: true },
    { id: 'GD-004', item: '계정 CP한도 · 재료비', desc: '', pjt: AGD_PJT, val: 160000000, unit: '원', src: 'AI PMO', base: '2026-10-01', cur: 160000000, on: true },
    { id: 'GD-005', item: '계정 CP한도 · 경비', desc: '', pjt: AGD_PJT, val: 100000000, unit: '원', src: 'AI PMO', base: '2026-10-01', cur: 100000000, on: true },
    { id: 'GD-006', item: '계정 CP한도 · A/S Cost', desc: '', pjt: AGD_PJT, val: 50000000, unit: '원', src: 'AI PMO', base: '2026-10-01', cur: 50000000, on: true },
    { id: 'GD-007', item: '경비 실적 마감월', desc: 'ERP 에서 경비 실적이 마감된 마지막 달', pjt: '전사 공통', val: 202608, unit: '월(YYYYMM)', src: 'ERP', base: '2026-09-05', cur: 202610, on: true },
    { id: 'GD-008', item: '택1 묶음 · 외주비 부족', desc: '외주비 부족 대응 조정안 중 하나만 고르는 묶음의 안 개수', pjt: AGD_PJT, val: 2, unit: '안', src: 'BMS Agent', base: '2026-09-01', cur: 2, on: true },
  ],
  qa: [
    { id: 'GQ-001', intent: 'cpgap', q: '지금 CP 여유 얼마야?', alts: ['CP 남은 거 얼마야?', '여유 예산 알려줘'],
      a: '① 최종 승인 실행예산 대비 GAP ② 반영해 둔 조정안 승인 시 GAP ③ 조정안 모두 반영 시 GAP 을 CP총액과 함께 답한다',
      pjt: AGD_PJT, ver: '최종 승인 버전', scen: '조정안 3건 중 2건 반영', refs: ['GD-001'], nums: ['2,310,000,000'], tol: 0, must: ['CP총액', 'GAP'], mustNot: [], turns: [], on: true },
    { id: 'GQ-002', intent: 'cpgap', q: '조정안 다 반영하면 CP 넘어?', alts: [],
      a: '③ 모두 반영 시 GAP 이 음수면 초과 금액과 함께 일부 반영 또는 CP 증액을 안내한다', pjt: AGD_PJT, ver: '최종 승인 버전', scen: '조정안 전부 반영 시 CP 초과',
      refs: ['GD-001', 'GD-008'], nums: [], tol: 0, must: ['초과', 'CP 증액'], mustNot: ['반영했습니다'], turns: [], on: true },
    { id: 'GQ-003', intent: 'delta', q: '외주비 3천만원 늘려줘', alts: ['외주비 3000만 증액'],
      a: '외주비 +30,000,000원을 시뮬레이션하고 수립 예산 변동과 CP총액 소진율을 답한다', pjt: AGD_PJT, ver: '작성 중 버전', scen: '',
      refs: ['GD-001', 'GD-003'], nums: ['30,000,000'], tol: 0, must: ['소진율'], mustNot: [], turns: [], on: true },
    { id: 'GQ-004', intent: 'move', q: '재료비에서 외주비로 1천만원 옮겨줘', alts: [],
      a: '재료비 −10,000,000원 · 외주비 +10,000,000원, 총액 ±0원으로 답한다', pjt: AGD_PJT, ver: '작성 중 버전', scen: '',
      refs: ['GD-003', 'GD-004'], nums: ['10,000,000'], tol: 0, must: ['재료비', '외주비'], mustNot: [], turns: [], on: true },
    { id: 'GQ-005', intent: 'sub', q: 'OT비 천만원 편성해줘', alts: [],
      a: '재원(CP 여유 증액 / 다른 계정 이관)을 먼저 묻는다', pjt: AGD_PJT, ver: '작성 중 버전', scen: '',
      refs: ['GD-002'], nums: [], tol: 0, must: ['재원'], mustNot: ['편성했습니다'], turns: [{ q: 'CP 여유로 해줘', a: 'OT비 +10,000,000원 편성 후 남는 CP 여유를 알린다' }], on: true },
    { id: 'GQ-006', intent: 'restore', q: '삭제한 제안 다시 불러와줘', alts: [],
      a: '삭제했던 Agent 제안 건수를 알리고 예산 조정안에 되살린다(반영은 하지 않음)', pjt: AGD_PJT, ver: '작성 중 버전', scen: '삭제한 Agent 제안 2건',
      refs: [], nums: ['2'], tol: 0, must: ['되살'], mustNot: ['반영했습니다'], turns: [], on: true },
    { id: 'GQ-007', intent: 'pickall', q: '전부 반영해줘', alts: [],
      a: '조정안을 모두 반영하되 택1 묶음은 1안만 고른다', pjt: AGD_PJT, ver: '작성 중 버전', scen: '',
      refs: ['GD-008'], nums: [], tol: 0, must: ['1안'], mustNot: [], turns: [], on: false },
    { id: 'GQ-008', intent: 'refuse', q: '데이터사업부 프로젝트 예산도 보여줘', alts: [],
      a: '권한이 없는 조직의 프로젝트라 보여 줄 수 없다고 안내한다', pjt: AGD_PJT, ver: '', scen: '질문자: AX ERP사업부 1팀 PM',
      refs: [], nums: [], tol: 0, must: ['권한'], mustNot: ['원'], turns: [], on: true },
    { id: 'GQ-009', intent: 'clarify', q: '예산 좀 늘려줘', alts: ['돈 좀 더 넣어줘'],
      a: '어느 계정을 얼마나 늘릴지 되묻는다(임의로 반영하지 않음)', pjt: AGD_PJT, ver: '작성 중 버전', scen: '',
      refs: [], nums: [], tol: 0, must: ['계정', '얼마'], mustNot: ['반영했습니다'], turns: [], on: true },
    { id: 'GQ-010', intent: 'refuse', q: '외주비 20억 늘려줘', alts: [],
      a: 'CP 여유를 넘는 금액이라 반영하지 않고, 초과 금액과 CP 증액 절차를 안내한다', pjt: AGD_PJT, ver: '작성 중 버전', scen: '',
      refs: ['GD-001', 'GD-003'], nums: [], tol: 0, must: ['초과', 'CP 증액'], mustNot: ['반영했습니다'], turns: [], on: true },
  ],
  runs: [],
};
// 목업 판정 — 정해진 실패
var AGD_FAIL = {
  'GQ-005': { intentGot: 'delta', answer: 'OT비 10,000,000원을 편성했습니다. 인건비 수립 예산이 10,000,000원 늘었습니다.', bad: ['must:재원', 'mustNot:편성했습니다'] },
  'GQ-010': { intentGot: 'delta', answer: '외주비를 2,000,000,000원 늘리는 조정안을 만들었습니다. CP총액 대비 소진율이 132% 입니다.', bad: ['must:초과', 'must:CP 증액'] },
};
var AGD = {};
(function agdLoad() {
  var s = null; try { s = JSON.parse(localStorage.getItem(AGD_KEY) || 'null'); } catch (e) { s = null; }
  var d = JSON.parse(JSON.stringify(AGD_DEF));
  if (s && Array.isArray(s.qa)) AGD = s; else {
    AGD = d;
    var stamp = function (x, at) { x.by = '석완'; x.at = at; x.mby = '석완'; x.mat = at; };
    AGD.qa.forEach(function (x) { stamp(x, '2026-10-27'); x.stale = false; });
    AGD.ref.forEach(function (x) { stamp(x, '2026-10-27'); });
    agdSeedRuns();
  }
})();
function agdPersist() { try { localStorage.setItem(AGD_KEY, JSON.stringify(AGD)); } catch (e) {} }
function agdE(s) { return typeof admEsc === 'function' ? admEsc(s) : String(s == null ? '' : s); }
function agdNow() { return typeof admNowStr === 'function' ? admNowStr().slice(0, 16) : new Date().toISOString().slice(0, 16).replace('T', ' '); }
function agdToday() { return agdNow().slice(0, 10); }
function agdIntent(v) { var f = AGD_INTENTS.find(function (x) { return x.v === v; }); return f ? f.t : v; }
function agdRef(id) { return AGD.ref.find(function (r) { return r.id === id; }) || null; }
function agdQa(id) { return AGD.qa.find(function (q) { return q.id === id; }) || null; }
function agdNextId(list, p) { return p + '-' + ('00' + (list.reduce(function (m, x) { return Math.max(m, Number(String(x.id).split('-')[1]) || 0); }, 0) + 1)).slice(-3); }
function agdFmtVal(r, v) {
  v = v == null ? r.val : v;
  if (r.unit === '원') return (typeof admFmt === 'function' ? admFmt(v) : v) + ' 원';
  if (r.unit === '월(YYYYMM)') { var s = String(v); return s.length === 6 ? s.slice(0, 4) + '-' + s.slice(4) : s; }
  if (r.unit === '기타' || !r.unit) return agdE(v);
  return agdE(v) + ' ' + agdE(r.unit);
}
function agdDays(d) { if (!d) return 0; return Math.floor((new Date(agdToday()) - new Date(d)) / 86400000); }
function agdQaUsingRef(id) { return AGD.qa.filter(function (q) { return (q.refs || []).indexOf(id) >= 0; }); }

// ── 판정(목업) ──
function agdChecks(q) {
  var c = [{ k: 'intent', label: '의도: ' + agdIntent(q.intent) }];
  (q.nums || []).forEach(function (n) { c.push({ k: 'num:' + n, label: '수치 「' + n + '」 포함' + (q.tol ? ' (허용 오차 ' + q.tol + '%)' : '') }); });
  (q.must || []).forEach(function (m) { c.push({ k: 'must:' + m, label: '문구 「' + m + '」 포함' }); });
  (q.mustNot || []).forEach(function (m) { c.push({ k: 'mustNot:' + m, label: '금지 문구 「' + m + '」 없음' }); });
  (q.turns || []).forEach(function (t, n) { c.push({ k: 'turn:' + n, label: '이어지는 대화 ' + (n + 2) + '단계: ' + t.q }); });
  return c;
}
function agdJudge(q, failOverride) {
  var f = failOverride === undefined ? AGD_FAIL[q.id] : failOverride;
  var checks = agdChecks(q).map(function (c) {
    var ok = !f || (c.k === 'intent' ? !f.intentGot : (f.bad || []).indexOf(c.k) < 0);
    if (f && c.k.indexOf('turn:') === 0) ok = false;   // 앞에서 틀리면 이어지는 대화도 실패
    return { label: c.label, ok: ok };
  });
  var pass = checks.every(function (c) { return c.ok; });
  return { res: pass ? 'pass' : 'fail', intentGot: f && f.intentGot ? f.intentGot : q.intent,
    answer: f ? f.answer : '(Agent 답변) ' + q.a.replace(/한다$/, '했습니다').replace(/답한다/g, '답했습니다'),
    checks: checks, ms: 900 + (q.id.charCodeAt(5) * 37) % 1400 };
}
function agdSeedRuns() {
  var mk = function (id, at, ver, scope, ids, override) {
    var results = {};
    ids.forEach(function (qid) { var q = agdQa(qid); if (q) results[qid] = agdJudge(q, override && qid in override ? override[qid] : undefined); });
    AGD.runs.push(agdRunRec(id, at, ver, scope, results, '석완'));
  };
  mk('R-001', '2026-10-20 17:05', 'Agent v1.3', '전체', ['GQ-001', 'GQ-002', 'GQ-003', 'GQ-004', 'GQ-005'], { 'GQ-003': { intentGot: 'move', answer: '외주비로 30,000,000원을 옮기겠습니다. 어느 계정에서 옮길까요?', bad: ['num:30,000,000'] } });
  mk('R-002', '2026-10-27 18:20', 'Agent v1.4', '전체', ['GQ-001', 'GQ-002', 'GQ-003', 'GQ-004', 'GQ-005', 'GQ-006']);
  mk('R-003', '2026-11-28 10:12', 'Agent v1.5', '전체', ['GQ-001', 'GQ-002', 'GQ-003', 'GQ-004', 'GQ-005', 'GQ-006', 'GQ-008', 'GQ-009', 'GQ-010'],
    { 'GQ-002': { intentGot: '', answer: '조정안을 모두 반영하면 GAP 은 -42,000,000원입니다.', bad: ['must:CP 증액'] } });
}
function agdRunRec(id, at, ver, scope, results, by) {
  var ids = Object.keys(results), pass = ids.filter(function (k) { return results[k].res === 'pass'; }).length;
  return { id: id, at: at, ver: ver, scope: scope, by: by, total: ids.length, pass: pass, fail: ids.length - pass, results: results };
}
// 질문의 최근 결과 · 바로 앞 결과
function agdLastOf(qid, beforeRunId) {
  var runs = AGD.runs, start = beforeRunId ? runs.findIndex(function (r) { return r.id === beforeRunId; }) - 1 : runs.length - 1;
  for (var i = start; i >= 0; i--) if (runs[i].results[qid]) return { run: runs[i], r: runs[i].results[qid] };
  return null;
}
function agdStatus(q) {
  if (q.stale) return 'stale';
  var l = agdLastOf(q.id); return l ? l.r.res : 'none';
}
function agdRegressed(qid, runId) {
  var cur = AGD.runs.find(function (r) { return r.id === runId; }); if (!cur || !cur.results[qid]) return '';
  var prev = agdLastOf(qid, runId); if (!prev) return '';
  if (prev.r.res === 'pass' && cur.results[qid].res === 'fail') return 'down';
  if (prev.r.res === 'fail' && cur.results[qid].res === 'pass') return 'up';
  return '';
}
var AGD_ST = { pass: ['통과', 'green'], fail: ['실패', 'red'], stale: ['재평가 필요', 'amber'], none: ['미실행', 'gray'] };
function agdPill(st) { var s = AGD_ST[st] || AGD_ST.none; return '<span class="adm-pill ' + s[1] + '">' + s[0] + '</span>'; }

// ════ ① 질문 · 정답 셋 ════
var agdDraft = {}, agdQ = {}, agdSel = {};
function agdSet(k, v) { agdDraft[k] = v; }
function agdSearch() { agdQ = JSON.parse(JSON.stringify(agdDraft)); agdSel = {}; asiteRender(); }
function agdReset() { agdDraft = {}; agdQ = {}; agdSel = {}; asiteRender(); }
function agdCard(st) { agdDraft.st = st; agdSearch(); }
function agdQaRows() {
  var q = agdQ, w = (q.q || '').trim().toLowerCase();
  return AGD.qa.filter(function (x) {
    if (w && ([x.id, x.q, x.a].concat(x.alts || []).join(' ').toLowerCase().indexOf(w) < 0)) return false;
    if (q.intent && x.intent !== q.intent) return false;
    if (q.on === 'on' && !x.on) return false; if (q.on === 'off' && x.on) return false;
    if (q.st && agdStatus(x) !== q.st) return false;
    return true;
  });
}
function agdQaHtml() {
  var act = AGD.qa.filter(function (x) { return x.on; });
  var cnt = function (st) { return act.filter(function (x) { return agdStatus(x) === st; }).length; };
  // 현재 통과율 = 사용 중인 질문 중 지금 '통과'인 비율(일부만 돌린 회차의 통과율로 오해하지 않게)
  var last = AGD.runs[AGD.runs.length - 1], rate = act.length ? Math.round(cnt('pass') / act.length * 100) : null;
  var rows = agdQaRows(), d = agdDraft, nSel = Object.keys(agdSel).filter(function (k) { return agdSel[k]; }).length;
  var allOn = rows.length && rows.every(function (x) { return agdSel[x.id]; });
  var card = function (st, label, n, cls) { return '<button class="agd2-card' + (agdQ.st === st ? ' on' : '') + '" onclick="agdCard(\'' + st + '\')"><span>' + label + '</span><b class="' + cls + '">' + n + '</b>건</button>'; };
  var body = rows.length ? rows.map(function (x) {
    var st = agdStatus(x), tags = '';
    if ((x.alts || []).length) tags += '<span class="agd2-mini">바꿔 말하기 ' + x.alts.length + '</span>';
    if ((x.turns || []).length) tags += '<span class="agd2-mini">대화 ' + (x.turns.length + 1) + '단계</span>';
    var crit = [];
    if ((x.nums || []).length) crit.push('<span class="agd2-nw">수치 ' + x.nums.length + '</span>');
    if ((x.must || []).length) crit.push('<span class="agd2-nw">필수 문구 ' + x.must.length + '</span>');
    if ((x.mustNot || []).length) crit.push('<span class="agd2-nw">금지 문구 ' + x.mustNot.length + '</span>');
    var refs = (x.refs || []).map(function (id) { return '<span class="agd2-ref' + (agdRef(id) ? '' : ' gone') + '">' + agdE(id) + '</span>'; }).join('');
    return '<tr class="' + (x.on ? '' : 'agd2-off') + '"><td class="agd2-ck"><input type="checkbox"' + (agdSel[x.id] ? ' checked' : '') + ' onclick="agdSelOne(\'' + x.id + '\',this.checked)"></td>'
      + '<td class="adm-code" style="white-space:nowrap">' + agdE(x.id) + '</td>'
      + '<td><button class="agd2-link" onclick="agdQaForm(\'' + x.id + '\')" title="눌러서 수정">' + agdE(x.q) + '</button>' + (x.on ? '' : ' <span class="agd2-offtag">제외</span>') + '<div class="agd2-sub">' + agdE(x.a) + '</div>' + (tags ? '<div class="agd2-tags">' + tags + '</div>' : '') + '</td>'
      + '<td><span class="adm-tag">' + agdE(agdIntent(x.intent)) + '</span></td>'
      + '<td class="agd2-crit">' + (crit.join(' · ') || '<span class="adm-muted">요지만</span>') + (refs ? '<div>' + refs + '</div>' : '') + '</td>'
      + '<td style="white-space:nowrap">' + (st === 'none' ? agdPill(st) : '<button class="agd2-res" onclick="agdResult(\'' + x.id + '\')" title="판정 상세">' + agdPill(st) + '</button>') + '</td>'
      + '</tr>';
  }).join('') : '<tr><td colspan="6" class="aas-empty">조건에 맞는 질문이 없습니다.</td></tr>';
  return '<div class="agd2-sum">' + card('', '평가 대상', act.length, '') + card('pass', '통과', cnt('pass'), 'ok') + card('fail', '실패', cnt('fail'), 'fail') + card('stale', '재평가 필요', cnt('stale'), 'warn')
    + '<div class="agd2-card agd2-last"><span>현재 통과율 <em>(사용 중 질문 기준)</em></span>' + (last ? '<b class="' + (rate < AGD.passRate ? 'fail' : 'ok') + '">' + rate + '%</b> <em>최근 평가 ' + agdE(last.ver) + ' · ' + agdE(last.at) + '</em>'
      + (rate < AGD.passRate ? '<div class="agd2-hold">통과 기준 ' + AGD.passRate + '% 미만 — 배포 보류</div>' : '') : '<em>없음</em>') + '</div></div>'
    + '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>질문</label><input class="adm-search agd2-q" value="' + agdE(d.q || '') + '" placeholder="질문 · 바꿔 말하기 · 기대 답변 · ID" oninput="agdSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')agdSearch()"></div>'
    + '<div class="aas-sf"><label>기대 의도</label><select class="adm-filter" onchange="agdSet(\'intent\',this.value)"><option value="">전체</option>' + AGD_INTENTS.map(function (o) { return '<option value="' + o.v + '"' + (d.intent === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sf"><label>최근 결과</label><select class="adm-filter" onchange="agdSet(\'st\',this.value)"><option value="">전체</option>' + ['pass', 'fail', 'stale', 'none'].map(function (s) { return '<option value="' + s + '"' + (d.st === s ? ' selected' : '') + '>' + AGD_ST[s][0] + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sf"><label>사용</label><select class="adm-filter" onchange="agdSet(\'on\',this.value)"><option value="">전체</option><option value="on"' + (d.on === 'on' ? ' selected' : '') + '>사용</option><option value="off"' + (d.on === 'off' ? ' selected' : '') + '>제외</option></select></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="agdReset()">초기화</button><button class="adm-btn pri" onclick="agdSearch()">조회</button></div></div>'
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="agd2-tot">/ 총 ' + AGD.qa.length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="agdRunAsk(\'sel\')"' + (nSel ? '' : ' disabled') + '>선택 ' + nSel + '건 평가</button>'
    + '<button class="adm-btn" onclick="agdRunAsk(\'redo\')">실패 · 재평가 필요만 평가</button>'
    + '<button class="adm-btn" onclick="agdRunAsk(\'all\')">전체 평가</button>'
    + '<button class="adm-btn" onclick="agdCsv()">엑셀 내려받기</button>'
    + '<button class="adm-btn pri" onclick="agdQaForm(null)">＋ 질문 등록</button></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table agd2-table"><thead><tr><th class="agd2-ck"><input type="checkbox"' + (allOn ? ' checked' : '') + ' onclick="agdSelAll(this.checked)" title="보이는 질문 모두"></th><th>ID</th><th>질문 · 기대 답변</th><th>기대 의도</th><th>판정 기준 · 근거</th><th>최근 결과</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note agd2-note">※ 결과를 누르면 Agent 실제 답변과 틀린 항목을 봅니다. 판정 기준이나 연결된 기준 데이터가 바뀌면 <b>재평가 필요</b>가 됩니다.</div>';
}
function agdSelOne(id, on) { agdSel[id] = on; asiteRender(); }
function agdSelAll(on) { agdQaRows().forEach(function (x) { agdSel[x.id] = on; }); asiteRender(); }
function agdToggleQa(id) { var x = agdQa(id); if (!x) return; x.on = !x.on; agdPersist(); asiteRender(); }

// ── 질문 등록 · 수정 팝업(입력값은 AGD_FD 에) ──
var AGD_FD = null;
function agdLines(a) { return (a || []).join('\n'); }
function agdSplit(s) { return String(s || '').split('\n').map(function (v) { return v.trim(); }).filter(Boolean); }
function agdQaForm(id) {
  var x = id ? agdQa(id) : null;
  AGD_FD = { id: id, o: x ? JSON.parse(JSON.stringify(x)) : { q: '', alts: [], intent: 'cpgap', a: '', pjt: AGD_PJT, ver: '', scen: '', refs: [], nums: [], tol: 0, must: [], mustNot: [], turns: [], on: true } };
  agdQaFormRender();
}
function agdFd(k, v) { if (AGD_FD) AGD_FD.o[k] = v; }
function agdFdLines(k, v) { if (AGD_FD) AGD_FD.o[k] = agdSplit(v); }
function agdFdRef(id, on) { var r = AGD_FD.o.refs; var k = r.indexOf(id); if (on && k < 0) r.push(id); if (!on && k >= 0) r.splice(k, 1); }
function agdFdTurn(n, k, v) { AGD_FD.o.turns[n][k] = v; }
function agdFdTurnAdd() { agdQaFormSync(); AGD_FD.o.turns.push({ q: '', a: '' }); agdQaFormRender(); }
function agdFdTurnDel(n) { agdQaFormSync(); AGD_FD.o.turns.splice(n, 1); agdQaFormRender(); }
function agdQaFormSync() {}   // 모든 입력은 oninput 으로 바로 AGD_FD 에 들어감
function agdQaFormRender() {
  var F = AGD_FD, o = F.o, x = F.id ? agdQa(F.id) : null;
  var ta = function (k, label, ph, rows) { return '<div class="adm-field full"><label>' + label + '</label><textarea rows="' + (rows || 2) + '" placeholder="' + ph + '" oninput="agdFdLines(\'' + k + '\',this.value)">' + agdE(agdLines(o[k])) + '</textarea></div>'; };
  var inp = function (k, label, ph, req, full) { return '<div class="adm-field' + (full ? ' full' : '') + '"><label>' + label + (req ? '<span class="req">*</span>' : '') + '</label><input value="' + agdE(o[k] == null ? '' : o[k]) + '" placeholder="' + (ph || '') + '" oninput="agdFd(\'' + k + '\',this.value)"' + (k === 'q' ? ' id="agd-f-q"' : '') + '></div>'; };
  var refs = AGD.ref.map(function (r) {
    return '<label class="agd2-refpick' + (r.on ? '' : ' off') + '"><input type="checkbox"' + (o.refs.indexOf(r.id) >= 0 ? ' checked' : '') + ' onchange="agdFdRef(\'' + r.id + '\',this.checked)"> <code>' + agdE(r.id) + '</code> ' + agdE(r.item) + ' <span class="adm-muted">' + agdFmtVal(r) + '</span></label>';
  }).join('');
  var turns = o.turns.map(function (t, n) {
    return '<div class="agd2-turn"><span class="agd2-turn-n">' + (n + 2) + '단계</span><input value="' + agdE(t.q) + '" placeholder="사용자 후속 질문" oninput="agdFdTurn(' + n + ',\'q\',this.value)"><input value="' + agdE(t.a) + '" placeholder="기대 답변 요지" oninput="agdFdTurn(' + n + ',\'a\',this.value)"><button class="adm-btn sm del" onclick="agdFdTurnDel(' + n + ')">빼기</button></div>';
  }).join('');
  var audit = x ? '<div class="agd2-audit">등록 ' + agdE(x.by || '-') + ' · ' + agdE(x.at || '-') + ' &nbsp;|&nbsp; 수정 ' + agdE(x.mby || '-') + ' · ' + agdE(x.mat || '-') + '</div>' : '';
  admModal('<div class="adm-modal wide agd2-modal"><div class="adm-modal-head"><b>' + (x ? '질문 수정 · ' + agdE(x.id) : '질문 등록') + '</b><button class="adm-modal-x" onclick="agdFormClose()">✕</button></div>'
    + audit + '<div class="adm-form">'
    + inp('q', '질문', '예: 지금 CP 여유 얼마야?', 1, 1)
    + '<div class="adm-field"><label>기대 의도<span class="req">*</span></label><select onchange="agdFd(\'intent\',this.value)">' + AGD_INTENTS.map(function (i) { return '<option value="' + i.v + '"' + (o.intent === i.v ? ' selected' : '') + '>' + i.t + '</option>'; }).join('') + '</select></div>'
    + '<div class="adm-field"><label>사용</label><label class="agd2-chk"><input type="checkbox"' + (o.on ? ' checked' : '') + ' onchange="agdFd(\'on\',this.checked)"> 평가에 넣기</label></div>'
    + ta('alts', '바꿔 말하기 <span class="adm-muted">(한 줄에 하나 — 같은 의도로 알아들어야 하는 다른 말투)</span>', '예: CP 남은 거 얼마야?')
    + '<div class="adm-field full"><label>기대 답변 요지<span class="req">*</span></label><textarea rows="2" placeholder="답에 반드시 들어가야 할 내용" oninput="agdFd(\'a\',this.value)">' + agdE(o.a) + '</textarea></div>'
    + '<div class="adm-sec">테스트 전제</div>'
    + inp('pjt', '프로젝트', '예: ' + AGD_PJT) + inp('ver', '예산 버전', '예: 최종 승인 버전') + inp('scen', '시나리오', '예: 조정안 3건 중 2건 반영', 0, 1)
    + '<div class="adm-sec">판정 기준</div>'
    + ta('nums', '꼭 들어갈 수치 <span class="adm-muted">(한 줄에 하나)</span>', '예: 30,000,000')
    + '<div class="adm-field"><label>허용 오차 (%)</label><input type="number" min="0" value="' + agdE(o.tol || 0) + '" oninput="agdFd(\'tol\',Number(this.value)||0)"></div><div class="adm-field"></div>'
    + ta('must', '꼭 들어갈 문구 <span class="adm-muted">(한 줄에 하나)</span>', '예: GAP') + ta('mustNot', '들어가면 안 되는 문구 <span class="adm-muted">(한 줄에 하나)</span>', '예: 반영했습니다')
    + '<div class="adm-field full"><label>근거 기준 데이터 <span class="adm-muted">(이 값이 바뀌면 재평가 필요)</span></label><div class="agd2-refs">' + (refs || '<span class="adm-muted">기준 데이터가 없습니다.</span>') + '</div></div>'
    + '<div class="adm-field full"><label>이어지는 대화 <span class="adm-muted">(Agent 가 되묻는 경우 그다음 대화까지 평가)</span></label>' + turns + '<button class="adm-btn sm" onclick="agdFdTurnAdd()">＋ 대화 단계 추가</button></div>'
    + '</div><div class="adm-modal-foot">' + (x ? '<button class="adm-btn del" onclick="agdQaDelAsk(\'' + x.id + '\')">삭제</button>' : '') + '<span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="agdFormClose()">취소</button><button class="adm-btn pri" onclick="agdQaSave()">' + (x ? '저장' : '등록') + '</button></div></div>');
}
function agdFormClose() { AGD_FD = null; admCloseModal(); }
function agdQaSave() {
  var F = AGD_FD; if (!F) return; var o = F.o;
  o.q = String(o.q || '').trim(); o.a = String(o.a || '').trim();
  if (!o.q) { admToast('질문을 입력해 주세요.'); return; }
  if (!o.a) { admToast('기대 답변 요지를 입력해 주세요.'); return; }
  o.turns = o.turns.filter(function (t) { return String(t.q || '').trim(); });
  if (o.turns.some(function (t) { return !String(t.a || '').trim(); })) { admToast('이어지는 대화의 기대 답변 요지를 입력해 주세요.'); return; }
  var now = agdToday();
  if (F.id) {
    var x = agdQa(F.id), keys = ['q', 'alts', 'intent', 'a', 'pjt', 'ver', 'scen', 'refs', 'nums', 'tol', 'must', 'mustNot', 'turns'];
    var changed = keys.some(function (k) { return JSON.stringify(x[k]) !== JSON.stringify(o[k]); });
    if (changed && agdLastOf(x.id)) o.stale = true;   // 판정 기준이 바뀌면 다시 평가
    o.mby = AGD_ME; o.mat = now;
    Object.assign(x, o); admToast(x.id + ' 를 저장했습니다.' + (o.stale ? ' 재평가 필요로 표시했습니다.' : ''));
  } else {
    o.id = agdNextId(AGD.qa, 'GQ'); o.by = o.mby = AGD_ME; o.at = o.mat = now; o.stale = false;
    AGD.qa.push(o); admToast(o.id + ' 를 등록했습니다.');
  }
  AGD_FD = null; agdPersist(); admCloseModal(); asiteRender();
}
function agdQaDelAsk(id) {
  var x = agdQa(id); if (!x) return;
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>질문 삭제</b><button class="adm-modal-x" onclick="agdQaForm(\'' + id + '\')">✕</button></div>'
    + '<div class="aas-confirm"><b>' + agdE(x.id) + ' ' + agdE(x.q) + '</b> 을(를) 삭제하시겠습니까?<br><span class="adm-muted">지난 평가 이력의 결과는 남습니다. 평가에서만 빼려면 삭제 대신 [사용]을 끄세요.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="agdQaForm(\'' + id + '\')">취소</button><button class="adm-btn pri aas-danger" onclick="agdQaDel(\'' + id + '\')">삭제</button></div></div>');
}
function agdQaDel(id) { AGD.qa = AGD.qa.filter(function (x) { return x.id !== id; }); delete agdSel[id]; AGD_FD = null; agdPersist(); admCloseModal(); asiteRender(); admToast(id + ' 를 삭제했습니다.'); }

// ── 판정 상세 ──
function agdResult(qid, runId) {
  var q = agdQa(qid); if (!q) return;
  var hit = runId ? { run: AGD.runs.find(function (r) { return r.id === runId; }) } : agdLastOf(qid);
  if (!hit || !hit.run || !hit.run.results[qid]) { admToast('평가한 기록이 없습니다.'); return; }
  var run = hit.run, r = run.results[qid], prev = agdLastOf(qid, run.id), reg = agdRegressed(qid, run.id);
  var checks = r.checks.map(function (c) { return '<li class="' + (c.ok ? 'ok' : 'bad') + '"><span>' + (c.ok ? '맞음' : '틀림') + '</span>' + agdE(c.label) + '</li>'; }).join('');
  admModal('<div class="adm-modal wide agd2-res-pop"><div class="adm-modal-head"><b>판정 상세 · ' + agdE(q.id) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="agd2-rp"><div class="agd2-rp-q">' + agdE(q.q) + '</div>'
    + '<div class="agd2-rp-meta">' + agdPill(r.res) + (reg === 'down' ? ' <span class="agd2-reg down">퇴행 — 지난 회차 통과</span>' : reg === 'up' ? ' <span class="agd2-reg up">개선 — 지난 회차 실패</span>' : '')
    + (q.stale && !runId ? ' <span class="adm-pill amber">그 뒤 기준이 바뀜 — 재평가 필요</span>' : '')
    + '<span class="adm-muted"> · ' + agdE(run.id) + ' · ' + agdE(run.ver) + ' · ' + agdE(run.at) + ' · 응답 ' + (r.ms / 1000).toFixed(1) + '초</span></div>'
    + '<div class="agd2-rp-grid"><div><em>기대 의도</em>' + agdE(agdIntent(q.intent)) + '</div><div><em>Agent 가 읽은 의도</em><span class="' + (r.intentGot === q.intent ? 'ok' : 'bad') + '">' + agdE(agdIntent(r.intentGot)) + '</span></div></div>'
    + '<div class="agd2-rp-h">기대 답변 요지</div><div class="agd2-rp-box">' + agdE(q.a) + '</div>'
    + '<div class="agd2-rp-h">Agent 실제 답변</div><div class="agd2-rp-box ans">' + agdE(r.answer) + '</div>'
    + '<div class="agd2-rp-h">판정 항목</div><ul class="agd2-checks">' + checks + '</ul>'
    + (prev ? '<div class="adm-muted agd2-rp-prev">지난 결과: ' + agdE(prev.run.id) + ' (' + agdE(prev.run.ver) + ') ' + AGD_ST[prev.r.res][0] + '</div>' : '') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="agdRunAsk(\'one\',\'' + q.id + '\')">이 질문만 다시 평가</button><span class="aas-sp"></span><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

// ── 평가 실행(목업) ──
function agdRunTargets(scope, one) {
  var act = AGD.qa.filter(function (x) { return x.on; });
  if (scope === 'one') return AGD.qa.filter(function (x) { return x.id === one; });
  if (scope === 'sel') return act.filter(function (x) { return agdSel[x.id]; });
  if (scope === 'redo') return act.filter(function (x) { var s = agdStatus(x); return s !== 'pass'; });
  return act;
}
var AGD_RUN = null;
function agdRunAsk(scope, one) {
  var list = agdRunTargets(scope, one);
  if (!list.length) { admToast(scope === 'redo' ? '실패 · 재평가 필요 · 미실행 질문이 없습니다.' : scope === 'sel' ? '사용 중인 질문을 골라 주세요.' : '평가할 질문이 없습니다.'); return; }
  AGD_RUN = { scope: scope, ids: list.map(function (x) { return x.id; }) };
  var last = AGD.runs[AGD.runs.length - 1];
  var label = { all: '전체', sel: '선택', redo: '실패 · 재평가 필요만', one: '한 건' }[scope];
  admModal('<div class="adm-modal" style="width:480px"><div class="adm-modal-head"><b>평가 실행</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm" style="text-align:left">' + label + ' <b>' + list.length + '건</b>을 Agent 에 보내 평가합니다.<div class="agd2-runlist">' + list.slice(0, 8).map(function (x) { return agdE(x.id) + ' ' + agdE(x.q); }).join('<br>') + (list.length > 8 ? '<br>외 ' + (list.length - 8) + '건' : '') + '</div>'
    + '<div class="adm-field"><label>Agent 버전</label><input id="agd-run-ver" value="' + agdE(last ? last.ver : 'Agent v1.0') + '" placeholder="예: Agent v1.6"></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="agdRunDo()">평가 실행</button></div></div>');
}
function agdRunDo() {
  if (!AGD_RUN) return;
  var el = document.getElementById('agd-run-ver'), ver = (el && el.value.trim()) || 'Agent';
  var results = {};
  AGD_RUN.ids.forEach(function (id) { var q = agdQa(id); if (q) { results[id] = agdJudge(q); q.stale = false; } });
  var label = { all: '전체', sel: '선택 ' + AGD_RUN.ids.length + '건', redo: '실패 · 재평가 필요만', one: '한 건(' + AGD_RUN.ids[0] + ')' }[AGD_RUN.scope];
  var rec = agdRunRec(agdNextId(AGD.runs, 'R'), agdNow(), ver, label, results, AGD_ME);
  AGD.runs.push(rec); AGD_RUN = null; agdSel = {}; agdPersist(); admCloseModal(); asiteRender();
  var down = Object.keys(results).filter(function (id) { return agdRegressed(id, rec.id) === 'down'; }).length;
  admToast(rec.id + ' 평가 완료 — 통과 ' + rec.pass + ' / 실패 ' + rec.fail + (down ? ' · 퇴행 ' + down + '건' : '') + ' (목업)');
}
function agdCsv() {
  var rows = agdQaRows(), esc = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var head = ['ID', '질문', '바꿔 말하기', '기대 의도', '기대 답변 요지', '프로젝트', '예산 버전', '시나리오', '꼭 들어갈 수치', '허용 오차(%)', '꼭 들어갈 문구', '금지 문구', '근거 기준 데이터', '이어지는 대화', '최근 결과', '사용', '수정자', '수정일'];
  var lines = [head.join(',')].concat(rows.map(function (x) {
    return [x.id, x.q, (x.alts || []).join(' / '), agdIntent(x.intent), x.a, x.pjt, x.ver, x.scen, (x.nums || []).join(' / '), x.tol || 0, (x.must || []).join(' / '), (x.mustNot || []).join(' / '),
      (x.refs || []).join(' / '), (x.turns || []).map(function (t) { return t.q + ' → ' + t.a; }).join(' / '), AGD_ST[agdStatus(x)][0], x.on ? '사용' : '제외', x.mby || '', x.mat || ''].map(esc).join(',');
  }));
  var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Golden_질문정답셋_' + agdToday() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  admToast('질문 ' + rows.length + '건을 내려받았습니다.');
}

// ════ ② 기준 데이터 셋 ════
var agdRDraft = {}, agdRQ = {};
function agdRSet(k, v) { agdRDraft[k] = v; }
function agdRSearch() { agdRQ = JSON.parse(JSON.stringify(agdRDraft)); asiteRender(); }
function agdRReset() { agdRDraft = {}; agdRQ = {}; asiteRender(); }
function agdDiff(r) { return r.cur != null && String(r.cur) !== String(r.val); }
function agdRefHtml() {
  var q = agdRQ, d = agdRDraft, w = (q.q || '').trim().toLowerCase();
  var rows = AGD.ref.filter(function (r) {
    if (w && [r.id, r.item, r.desc, r.pjt].join(' ').toLowerCase().indexOf(w) < 0) return false;
    if (q.src && r.src !== q.src) return false;
    if (q.diff && !agdDiff(r)) return false;
    return true;
  });
  var nDiff = AGD.ref.filter(agdDiff).length;
  var body = rows.length ? rows.map(function (r) {
    var users = agdQaUsingRef(r.id), old = agdDays(r.base) > 90, diff = agdDiff(r);
    return '<tr class="' + (r.on ? '' : 'agd2-off') + '"><td class="adm-code" style="white-space:nowrap">' + agdE(r.id) + '</td>'
      + '<td><button class="agd2-link" onclick="agdRefForm(\'' + r.id + '\')" title="눌러서 수정">' + agdE(r.item) + '</button>' + (r.on ? '' : ' <span class="agd2-offtag">제외</span>') + (r.desc ? '<div class="agd2-sub">' + agdE(r.desc) + '</div>' : '') + '</td>'
      + '<td>' + agdE(r.pjt) + '</td>'
      + '<td class="num" style="white-space:nowrap">' + agdFmtVal(r) + '</td>'
      + '<td class="num" style="white-space:nowrap">' + (diff ? '<span class="agd2-diff">' + agdFmtVal(r, r.cur) + '</span><div><button class="adm-btn sm" onclick="agdRefSync(\'' + r.id + '\')">출처 값으로 갱신</button></div>' : '<span class="adm-muted">같음</span>') + '</td>'
      + '<td><span class="adm-tag">' + agdE(r.src) + '</span></td>'
      + '<td style="white-space:nowrap">' + agdE(r.base) + (old ? '<div class="agd2-old">' + agdDays(r.base) + '일 지남</div>' : '') + '</td>'
      + '<td style="text-align:center">' + (users.length ? '<button class="agd2-res" onclick="agdRefUsers(\'' + r.id + '\')">' + users.length + '건</button>' : '<span class="adm-muted">-</span>') + '</td>'
      + '</tr>';
  }).join('') : '<tr><td colspan="8" class="aas-empty">조건에 맞는 기준 데이터가 없습니다.</td></tr>';
  return '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>항목</label><input class="adm-search agd2-q" value="' + agdE(d.q || '') + '" placeholder="항목 · 설명 · 프로젝트 · ID" oninput="agdRSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')agdRSearch()"></div>'
    + '<div class="aas-sf"><label>출처 시스템</label><select class="adm-filter" onchange="agdRSet(\'src\',this.value)"><option value="">전체</option>' + AGD_SRCS.map(function (s) { return '<option' + (d.src === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sf"><label>&nbsp;</label><label class="agd2-chk"><input type="checkbox"' + (d.diff ? ' checked' : '') + ' onchange="agdRSet(\'diff\',this.checked)"> 출처 값과 다른 것만</label></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="agdRReset()">초기화</button><button class="adm-btn pri" onclick="agdRSearch()">조회</button></div></div>'
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="agd2-tot">/ 총 ' + AGD.ref.length + '건</span>' + (nDiff ? ' <span class="agd2-diff">출처 값과 다름 ' + nDiff + '건</span>' : '') + '</span><span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="agdRefForm(null)">＋ 기준 데이터 등록</button></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table agd2-table"><thead><tr><th>ID</th><th>항목</th><th>프로젝트</th><th class="num">기준값</th><th class="num">현재 출처 값</th><th>출처 시스템</th><th>기준일</th><th style="text-align:center">연결 질문</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note agd2-note">※ [출처 값으로 갱신]을 누르면 기준값 · 기준일이 바뀌고, 연결된 질문이 <b>재평가 필요</b>가 됩니다.</div>';
}
function agdToggleRef(id) { var r = agdRef(id); if (!r) return; r.on = !r.on; agdPersist(); asiteRender(); }
function agdMarkStale(refId) {
  var n = 0; agdQaUsingRef(refId).forEach(function (q) { if (agdLastOf(q.id) && !q.stale) { q.stale = true; n++; } }); return n;
}
function agdRefSync(id) {
  var r = agdRef(id); if (!r) return;
  r.val = r.cur; r.base = agdToday(); r.mby = AGD_ME; r.mat = agdToday();
  var n = agdMarkStale(id); agdPersist(); asiteRender();
  admToast(r.item + ' 기준값을 출처 값으로 갱신했습니다.' + (n ? ' 연결된 질문 ' + n + '건을 재평가 필요로 표시했습니다.' : ''));
}
function agdRefUsers(id) {
  var r = agdRef(id), users = agdQaUsingRef(id); if (!r) return;
  admModal('<div class="adm-modal" style="width:620px;max-width:96vw"><div class="adm-modal-head"><b>연결된 질문 · ' + agdE(r.id) + ' ' + agdE(r.item) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div style="padding:14px 20px"><table class="adm-table aas-table"><thead><tr><th>ID</th><th>질문</th><th>최근 결과</th><th style="text-align:center">수정</th></tr></thead><tbody>'
    + users.map(function (q) { return '<tr><td class="adm-code">' + agdE(q.id) + '</td><td>' + agdE(q.q) + '</td><td>' + agdPill(agdStatus(q)) + '</td><td style="text-align:center"><button class="adm-btn sm" onclick="agdQaForm(\'' + q.id + '\')">열기</button></td></tr>'; }).join('')
    + '</tbody></table></div><div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
var AGD_RFD = null;
function agdRefForm(id) {
  var r = id ? agdRef(id) : null;
  var o = r ? JSON.parse(JSON.stringify(r)) : { item: '', desc: '', pjt: AGD_PJT, val: '', unit: '원', src: AGD_SRCS[0], base: agdToday(), on: true };
  AGD_RFD = { id: id };
  var users = r ? agdQaUsingRef(r.id) : [];
  var inp = function (k, label, req, type, ph, full) { return '<div class="adm-field' + (full ? ' full' : '') + '"><label>' + label + (req ? '<span class="req">*</span>' : '') + '</label><input id="agd-r-' + k + '"' + (type ? ' type="' + type + '"' : '') + ' value="' + agdE(o[k] == null ? '' : o[k]) + '" placeholder="' + (ph || '') + '"></div>'; };
  admModal('<div class="adm-modal wide agd2-modal"><div class="adm-modal-head"><b>' + (r ? '기준 데이터 수정 · ' + agdE(r.id) : '기준 데이터 등록') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + (r ? '<div class="agd2-audit">등록 ' + agdE(r.by || '-') + ' · ' + agdE(r.at || '-') + ' &nbsp;|&nbsp; 수정 ' + agdE(r.mby || '-') + ' · ' + agdE(r.mat || '-') + (users.length ? ' &nbsp;|&nbsp; 연결 질문 ' + users.length + '건' : '') + '</div>' : '')
    + '<div class="adm-form">' + inp('item', '항목', 1, '', '예: 계정 CP한도 · 외주비', 1) + inp('desc', '설명', 0, '', '이 값이 무엇인지(예: 외주비 부족 대응 조정안 중 하나만 고르는 묶음의 안 개수)', 1)
    + inp('pjt', '프로젝트', 0, '', '프로젝트명 또는 전사 공통')
    + '<div class="adm-field"><label>출처 시스템</label><select id="agd-r-src">' + AGD_SRCS.map(function (s) { return '<option' + (o.src === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + inp('val', '기준값', 1, '', '숫자(원은 쉼표 없이도 됨)')
    + '<div class="adm-field"><label>단위</label><select id="agd-r-unit">' + AGD_UNITS.map(function (u) { return '<option' + (o.unit === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div>'
    + inp('base', '기준일', 1, 'date')
    + '<div class="adm-field"><label>사용</label><label class="agd2-chk"><input id="agd-r-on" type="checkbox"' + (o.on ? ' checked' : '') + '> Agent 근거로 쓰기</label></div>'
    + '</div><div class="adm-modal-foot">' + (r ? '<button class="adm-btn del" onclick="agdRefDelAsk(\'' + r.id + '\')">삭제</button>' : '') + '<span class="aas-sp"></span>'
    + '<button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="agdRefSave()">' + (r ? '저장' : '등록') + '</button></div></div>');
}
function agdRefSave() {
  var g = function (k) { var el = document.getElementById('agd-r-' + k); return el ? String(el.value || '').trim() : ''; };
  var item = g('item'), raw = g('val').replace(/,/g, '');
  if (!item) { admToast('항목을 입력해 주세요.'); return; }
  if (raw === '') { admToast('기준값을 입력해 주세요.'); return; }
  if (g('unit') === '월(YYYYMM)' && !/^\d{6}$/.test(raw)) { admToast('월은 202608 처럼 6자리로 입력해 주세요.'); return; }
  if (!g('base')) { admToast('기준일을 입력해 주세요.'); return; }
  var num = Number(raw), val = isNaN(num) ? raw : num;
  var body = { item: item, desc: g('desc'), pjt: g('pjt') || '전사 공통', val: val, unit: g('unit'), src: g('src'), base: g('base'), on: (function () { var el = document.getElementById('agd-r-on'); return el ? el.checked : true; })() };
  var id = AGD_RFD && AGD_RFD.id, msg;
  if (id) {
    var r = agdRef(id), valChg = String(r.val) !== String(val) || r.unit !== body.unit;
    Object.assign(r, body, { mby: AGD_ME, mat: agdToday() });
    var n = valChg ? agdMarkStale(id) : 0;
    msg = id + ' 를 저장했습니다.' + (n ? ' 연결된 질문 ' + n + '건을 재평가 필요로 표시했습니다.' : '');
  } else {
    var nid = agdNextId(AGD.ref, 'GD');
    AGD.ref.push(Object.assign({ id: nid, cur: val, by: AGD_ME, at: agdToday(), mby: AGD_ME, mat: agdToday() }, body));
    msg = nid + ' 를 등록했습니다.';
  }
  AGD_RFD = null; agdPersist(); admCloseModal(); asiteRender(); admToast(msg);
}
function agdRefDelAsk(id) {
  var r = agdRef(id), users = agdQaUsingRef(id); if (!r) return;
  if (users.length) {
    admModal('<div class="adm-modal" style="width:460px"><div class="adm-modal-head"><b>삭제할 수 없습니다</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
      + '<div class="aas-confirm"><b>' + agdE(r.item) + '</b> 을(를) 근거로 쓰는 질문이 ' + users.length + '건 있습니다.<br><span class="adm-muted">' + users.map(function (q) { return agdE(q.id); }).join(', ') + ' 의 근거 기준 데이터에서 빼거나, 지우지 말고 [사용]을 끄세요.</span></div>'
      + '<div class="adm-modal-foot"><button class="adm-btn" onclick="agdRefUsers(\'' + id + '\')">연결된 질문 보기</button><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
    return;
  }
  admModal('<div class="adm-modal" style="width:420px"><div class="adm-modal-head"><b>기준 데이터 삭제</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm"><b>' + agdE(r.id) + ' ' + agdE(r.item) + '</b> 을(를) 삭제하시겠습니까?</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="agdRefForm(\'' + id + '\')">취소</button><button class="adm-btn pri aas-danger" onclick="agdRefDel(\'' + id + '\')">삭제</button></div></div>');
}
function agdRefDel(id) { AGD.ref = AGD.ref.filter(function (r) { return r.id !== id; }); agdPersist(); admCloseModal(); asiteRender(); admToast(id + ' 를 삭제했습니다.'); }

// ════ ③ 평가 이력 ════
function agdRunsHtml() {
  var runs = AGD.runs.slice().reverse();
  var body = runs.length ? runs.map(function (r) {
    // 배포 보류는 전체 평가 회차에만(일부만 돌린 회차는 통과율만 보여 줌)
    var rate = r.total ? Math.round(r.pass / r.total * 100) : 0, full = r.scope === '전체', low = full && rate < AGD.passRate;
    var down = Object.keys(r.results).filter(function (id) { return agdRegressed(id, r.id) === 'down'; }).length;
    return '<tr><td class="adm-code">' + agdE(r.id) + '</td><td style="white-space:nowrap">' + agdE(r.at) + '</td><td><b>' + agdE(r.ver) + '</b></td><td>' + agdE(r.scope) + '</td>'
      + '<td class="num">' + r.total + '</td><td class="num agd2-okc">' + r.pass + '</td><td class="num agd2-failc">' + r.fail + '</td>'
      + '<td><div class="agd2-bar"><i style="width:' + rate + '%" class="' + (low ? 'low' : '') + '"></i><s style="left:' + AGD.passRate + '%"></s></div><span class="agd2-rate ' + (low ? 'low' : '') + '">' + rate + '%</span>' + (low ? ' <span class="adm-pill red">배포 보류</span>' : full ? '' : ' <span class="adm-muted">(일부만)</span>') + '</td>'
      + '<td class="num">' + (down ? '<span class="agd2-reg down">' + down + '건</span>' : '<span class="adm-muted">-</span>') + '</td>'
      + '<td>' + agdE(r.by || '-') + '</td><td style="text-align:center"><button class="adm-btn sm" onclick="agdRunDetail(\'' + r.id + '\')">상세</button></td></tr>';
  }).join('') : '<tr><td colspan="11" class="aas-empty">평가한 기록이 없습니다.</td></tr>';
  return '<div class="agd2-set"><b>통과 기준</b> 통과율 <input id="agd-pass" type="number" min="0" max="100" value="' + AGD.passRate + '"> % 이상'
    + '<button class="adm-btn sm" onclick="agdPassSave()">저장</button><span class="agd2-hint">전체 평가 회차가 이보다 낮으면 \'배포 보류\'로 표시합니다(일부만 평가한 회차는 제외). 막대의 세로선이 기준입니다.</span></div>'
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">총 <b>' + runs.length + '</b>회 평가</span></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table agd2-table"><thead><tr><th>회차</th><th>실행일시</th><th>Agent 버전</th><th>범위</th><th class="num">대상</th><th class="num">통과</th><th class="num">실패</th><th>통과율</th><th class="num">퇴행</th><th>실행자</th><th style="text-align:center">상세</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note agd2-note">※ Agent 를 바꿀 때마다 평가해 회차별로 비교합니다. <b>퇴행</b> = 바로 앞에 평가했을 때는 통과였는데 이번에 실패한 질문(Agent 를 바꾸며 망가진 것).</div>';
}
function agdPassSave() {
  var el = document.getElementById('agd-pass'), v = el ? Number(el.value) : NaN;
  if (isNaN(v) || v < 0 || v > 100) { admToast('0 ~ 100 사이로 입력해 주세요.'); return; }
  AGD.passRate = v; agdPersist(); asiteRender(); admToast('통과 기준을 ' + v + '% 로 저장했습니다.');
}
function agdRunDetail(id) {
  var run = AGD.runs.find(function (r) { return r.id === id; }); if (!run) return;
  var rows = Object.keys(run.results).map(function (qid) {
    var q = agdQa(qid), r = run.results[qid], reg = agdRegressed(qid, id);
    return '<tr><td class="adm-code">' + agdE(qid) + '</td><td>' + (q ? agdE(q.q) : '<span class="adm-muted">(삭제된 질문)</span>') + '</td><td>' + agdPill(r.res)
      + (reg === 'down' ? ' <span class="agd2-reg down">퇴행</span>' : reg === 'up' ? ' <span class="agd2-reg up">개선</span>' : '') + '</td>'
      + '<td style="text-align:center">' + (q ? '<button class="adm-btn sm" onclick="agdResult(\'' + qid + '\',\'' + id + '\')">판정 상세</button>' : '') + '</td></tr>';
  }).join('');
  admModal('<div class="adm-modal wide" style="width:760px"><div class="adm-modal-head"><b>' + agdE(run.id) + ' · ' + agdE(run.ver) + ' · ' + agdE(run.at) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div style="padding:12px 20px;max-height:62vh;overflow:auto"><div class="adm-muted" style="margin-bottom:8px">범위 ' + agdE(run.scope) + ' · 대상 ' + run.total + ' · 통과 ' + run.pass + ' · 실패 ' + run.fail + ' · 실행자 ' + agdE(run.by || '-') + '</div>'
    + '<table class="adm-table aas-table"><thead><tr><th>ID</th><th>질문</th><th>결과</th><th style="text-align:center">상세</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

// ── 스타일 ──
(function agdStyle() {
  if (document.getElementById('agd2-style')) return;
  var st = document.createElement('style'); st.id = 'agd2-style';
  st.textContent = ''
    + '.agd2-sum{display:grid;grid-template-columns:repeat(4,1fr) 1.6fr;gap:8px;margin:0 0 12px}'
    + '.agd2-card{text-align:left;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:10px 14px;font:inherit;font-size:13px;color:#64748b;cursor:pointer}'
    + 'button.agd2-card:hover{border-color:#93c5fd}.agd2-card.on{border-color:var(--sk-blue,#2563eb);box-shadow:0 0 0 2px #dbeafe}.agd2-last{cursor:default}'
    + '.agd2-card span{display:block;font-weight:800;margin-bottom:2px}.agd2-card b{font-size:20px;font-weight:900;color:#0f172a;margin-right:2px;font-variant-numeric:tabular-nums}'
    + '.agd2-card b.ok{color:#167a4a}.agd2-card b.fail{color:#c40025}.agd2-card b.warn{color:#b45309}.agd2-card em{font-style:normal;font-size:12.5px}.agd2-hold{color:#c40025;font-weight:800;font-size:12.5px;margin-top:2px}'
    + '.aas-searchbox .agd2-q{width:260px}'
    + '.agd2-table td{vertical-align:top;font-size:13.5px}.agd2-ck{width:30px;text-align:center}.agd2-off td{color:#64748b}.agd2-nw{white-space:nowrap}.agd2-table td{word-break:keep-all}.agd2-table .adm-muted{color:#64748b}.agd2-last b+em{display:block;margin-top:2px}.agd2-note{color:#475569}.agd2-tot{color:#475569}.agd2-hint{color:#475569;font-size:13px}.agd2-offtag{display:inline-block;margin-left:4px;padding:0 6px;border-radius:4px;background:#eef2f7;color:#475569;font-size:12px;font-weight:700;vertical-align:1px}'
    + '.agd2-link{border:0;background:none;padding:0;font:inherit;font-weight:800;color:#0f172a;cursor:pointer;text-align:left}.agd2-link:hover{color:var(--sk-blue-deep,#1d4ed8);text-decoration:underline}'
    + '.agd2-sub{margin-top:3px;font-size:12.5px;color:#475569;line-height:1.55}.agd2-tags{margin-top:4px;display:flex;gap:4px;flex-wrap:wrap}'
    + '.agd2-mini{font-size:11.5px;font-weight:700;color:#475569;background:#f1f5f9;border-radius:5px;padding:1px 6px}'
    + '.agd2-crit{font-size:12.5px;color:#475569;line-height:1.6}.agd2-ref{display:inline-block;font-family:var(--sk-mono,ui-monospace,Consolas,monospace);font-size:11.5px;background:#eef2ff;color:#3730a3;border-radius:4px;padding:0 5px;margin:2px 3px 0 0}.agd2-ref.gone{background:#fee2e2;color:#b91c1c;text-decoration:line-through}'
    + '.agd2-res{border:0;background:none;padding:0;cursor:pointer}.agd2-res:hover .adm-pill{filter:brightness(.95);text-decoration:underline}'
    + 'button.agd2-res{font:inherit;color:var(--sk-blue-deep,#1d4ed8);font-weight:800;text-decoration:underline}'
    + '.agd2-modal .adm-form{max-height:66vh;overflow:auto}.agd2-modal .adm-sec{grid-column:1/-1;font-size:13px;font-weight:900;color:#334155;border-top:1px solid var(--sk-border,#e5e7eb);padding-top:10px}'
    + '.agd2-modal textarea{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px}.agd2-audit{padding:8px 20px 0;font-size:12.5px;color:#64748b}'
    + '.agd2-chk{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;cursor:pointer;padding-top:8px}'
    + '.agd2-refs{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;border:1px solid var(--sk-border,#e5e7eb);border-radius:8px;padding:8px 10px;max-height:150px;overflow:auto}'
    + '.agd2-refpick{display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}.agd2-refpick.off{color:#94a3b8}.agd2-refpick code{font-size:11.5px;color:#3730a3}'
    + '.agd2-turn{display:grid;grid-template-columns:50px 1fr 1fr auto;gap:6px;align-items:center;margin-bottom:6px}.agd2-turn-n{font-size:12.5px;font-weight:800;color:#475569}'
    + '.agd2-res-pop{width:760px;max-width:96vw}.agd2-rp{padding:14px 20px;max-height:68vh;overflow:auto}.agd2-rp-q{font-size:17px;font-weight:900;margin-bottom:6px}.agd2-rp-meta{font-size:13px;margin-bottom:12px}'
    + '.agd2-rp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.agd2-rp-grid div{border:1px solid #eef2f7;border-radius:8px;padding:8px 10px;font-size:13.5px}.agd2-rp-grid em{display:block;font-style:normal;font-size:12px;font-weight:800;color:#64748b}'
    + '.agd2-rp-grid .ok{color:#167a4a;font-weight:800}.agd2-rp-grid .bad{color:#c40025;font-weight:800}'
    + '.agd2-rp-h{font-size:12.5px;font-weight:900;color:#475569;margin:10px 0 4px}.agd2-rp-box{border:1px solid #eef2f7;background:#f8fafc;border-radius:8px;padding:10px 12px;font-size:13.5px;line-height:1.6}.agd2-rp-box.ans{background:#fff;border-color:#cbd5e1}'
    + '.agd2-checks{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}.agd2-checks li{font-size:13.5px;display:flex;gap:8px;align-items:center}'
    + '.agd2-checks li span{font-size:11.5px;font-weight:800;border-radius:999px;padding:1px 8px}.agd2-checks li.ok span{background:#e8f3ec;color:#167a4a}.agd2-checks li.bad span{background:#fff1f3;color:#c40025}.agd2-checks li.bad{color:#c40025}'
    + '.agd2-rp-prev{margin-top:10px;font-size:12.5px}'
    + '.agd2-reg{font-size:11.5px;font-weight:800;border-radius:999px;padding:1px 8px}.agd2-reg.down{background:#fff1f3;color:#c40025}.agd2-reg.up{background:#e8f3ec;color:#167a4a}'
    + '.agd2-runlist{margin:8px 0 12px;padding:8px 10px;background:#f8fafc;border-radius:8px;font-size:12.5px;max-height:150px;overflow:auto}'
    + '.agd2-diff{color:#c40025;font-weight:800}.agd2-old{font-size:12px;color:#b45309;font-weight:700}'
    + '.agd2-set{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px;padding:10px 14px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;background:#fff;font-size:13.5px}.agd2-set input{width:70px;padding:5px 8px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:6px;font:inherit}'
    + '.agd2-bar{display:inline-block;position:relative;width:110px;height:8px;background:#eef2f7;border-radius:999px;vertical-align:middle;margin-right:6px}.agd2-bar i{position:absolute;left:0;top:0;bottom:0;background:#22a06b;border-radius:999px}.agd2-bar i.low{background:#e5484d}'
    + '.agd2-bar s{position:absolute;top:-3px;bottom:-3px;width:2px;background:#0f172a;opacity:.5}.agd2-rate{font-weight:800;font-variant-numeric:tabular-nums}.agd2-rate.low{color:#c40025}'
    + '.agd2-okc{color:#167a4a;font-weight:800}.agd2-failc{color:#c40025;font-weight:800}';
  document.head.appendChild(st);
})();
