// ════════════════════════════════════════════════════════════════════════════════
//  수행원가 > 원가조정 — 화면 개편 F안 (시안 브랜치 feature/nj-budget-ui)                    작성: 남주
//  원가조정 파일들(budget-agent-console · flat-layers · design-d · design-e …) 맨 뒤에 로드되어 화면 배치만 새로 그립니다.
//  원본 파일은 고치지 않습니다. 반영 · 택1 · 삭제 · 기안 · 대화 명령 · 계정 상세 표는 원래 함수를 그대로 부릅니다.
//
//  [2026.12.16] 레나님 「MAIN SHOW 예산」 디자인을 바탕으로 다시 그림 + 남주 요청 8가지
//   · 위 요약 카드(우리 목업과 같은 정보) : 프로젝트 이름 · 실행예산 버전 · [이력 조회] [저장] [기안 올리기]
//                         CP 총액(아래 남은 CP) · 수립 예산(확정 → 반영 후) · CP 사용 막대(반영 금액 함께)
//   · 계정 카드(탭 모양) : 고른 카드가 아래 예산내역 칸과 이어짐. 스크롤하면 작게 줄어 위에 붙고,
//                         그때 오른쪽 끝에 [저장] [기안 올리기]가 함께 붙음(아래 고정 줄은 없앰 — 한 곳에만)
//   · 계정 예산내역      : [‹ 전체 조정안] · 제목(옆 금액 없음) · [월별 계획/실적 조회]
//                         왼쪽 표 + 오른쪽 「예산 조정안」 칸(접으면 머리에 [예산 조정안 N] 버튼)
//                         조정안 칸: [(계정) 전부 반영] [(계정) 전부 해제](보이는 것만) · 전체 보기 / 반영한 것만 보기 · [자세히]를 펼치면 근거 표
//                         [반영]하면 표의 그 줄로 옮겨 잠깐 노랗게(반영 + 신규 금액은 원래 표 그대로)
//   · 계정을 고르지 않으면(‹ 전체 조정안) 조정안 목록이 전체 폭
//   · AI 에이전트        : 화면 오른쪽 위 [AI 에이전트] 버튼 → 오른쪽에 붙는 칸(화면이 그만큼 좁아짐)
//                         머리의 [창 띄우기]로 떠 있는 창(끌어 옮기기 · 모서리로 크기 조절) ↔ [오른쪽에 붙이기]
//                         닫을 때 붙임/띄움 · 창 위치 · 크기 · 보던 대화 · 스크롤을 기억했다가 다시 열면 그대로
//   · 직책자(결재자) 화면은 바꾸지 않고 원래 화면을 그대로 씁니다.
// ════════════════════════════════════════════════════════════════════════════════

var BFF_ACCTS = ['인건비', '외주비', '재료비', '경비', 'A/S Cost'];
var BFF_COLOR = { '인건비': '#5DA7A2', '외주비': '#D2779C', '재료비': '#C78A3B', '경비': '#8FA347', 'A/S Cost': '#9E88DA' };

// 기억해 두는 화면 상태(localStorage bff-agent)
//   ppFold = 예산 조정안 칸 접음
//   ai = AI 에이전트 열림 · win = 떠 있는 창 · dw = 붙인 칸 폭 · x y w h = 떠 있는 창 위치 · 크기
//   hist = 보던 대화(now = 지금 대화) · sc = 대화 스크롤 위치
var BFF_AI = { def: 420, min: 380, max: 680, top: 52, winMinW: 360, winMinH: 380 };
var bffAgent = (function () {
  var o = {};
  try { o = JSON.parse(localStorage.getItem('bff-agent') || '{}') || {}; } catch (e) { o = {}; }
  var n = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };
  return { ppFold: !!o.ppFold, ai: !!o.ai, win: !!o.win, dw: Number(o.dw) || 0,
    x: n(o.x), y: n(o.y), w: Number(o.w) || 0, h: Number(o.h) || 0, hist: o.hist || 'now', sc: n(o.sc) };
})();
function bffAgentSave() { try { localStorage.setItem('bff-agent', JSON.stringify(bffAgent)); } catch (e) { /* 저장 막힘 */ } }
var bffWhyOpen = {};          // 근거 자세히 펼친 카드
var bffPP = { all: false, done: false };   // 예산 조정안 칸 — 전체 보기(다른 계정 것도) · 반영한 것만 보기
var bffLastAcct = '';         // 마지막으로 본 계정 — 처음엔 제안이 있는 첫 계정
var bffIsHome = false;        // [‹ 전체 조정안] — 계정을 고르지 않고 조정안 목록만 볼 때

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
/* ── [2026.12.16] 목업 조정안 더 — 남주 요청 「예산 조정안 더 많이 만들어놔봐」 ──────────────
   공유 파일(budget-agent-console.js)의 조정안 목록은 고치지 않고 여기서 뒤에 붙입니다(id ap-f1 ~ ap-f7).
   모두 각 계정 상세 표에 실제로 있는 줄을 대상으로 해서, [반영]하면 그 줄로 옮겨 칠해집니다.        */
// [12/16 검토] AI 첫 인사 · 예시 대화의 숫자가 화면과 달랐음(5건 · 견적 24,500,000원) → 지금 조정안 · ap-03 근거와 맞춤.
//   공유 파일 글을 고치지 않고 처음 그대로일 때만 바꿈
(function bffChatSeedFix() {
  if (typeof AGENT_CHAT_FINAL === 'undefined' || !AGENT_CHAT_FINAL.length) return;
  var c0 = AGENT_CHAT_FINAL[0], c2 = AGENT_CHAT_FINAL[2];
  if (c0 && /변경 5건/.test(c0.text)) c0.bffSeed = true;
  if (c2 && /24,500,000원/.test(c2.text))
    c2.text = '지금 예산으로는 확정된 견적 30,000,000원대로 계약할 수 없습니다. 10,000,000원이 모자라서, 예산을 먼저 올려야 구매가 진행됩니다.';
})();
function bffChatSeedText() {          // 첫 인사 — 지금 검토 대기 조정안 수 · 계정별 건수(카드 기준, 택1은 1건)
  var by = {}, n = 0;
  bffCards().forEach(function (c) { var a = bffAcctOfCard(c.p); by[a] = (by[a] || 0) + 1; n++; });
  var parts = BFF_ACCTS.filter(function (a) { return by[a]; }).map(function (a) { return a + ' ' + by[a] + '건'; });
  return '오늘 4개 소스를 점검했습니다. PM 확인이 필요한 변경 ' + n + '건을 예산 조정안에 정리해 두었습니다. ' + parts.join(', ') + '입니다.';
}
// [12/16] 외주비 세부 탭(전문직수수료 · 외주출장비 · 공사MA · 기타외주비 · 이관외주비) [수정] 줄이 깨지던 것 —
//   입력 양식에 PO번호 칸(agos-ed-po)이 새로 생겼는데 표 안 배치표(budget-inline-edit.js BIE_FORMS)에는 자리가 없어서
//   PO 칸이 항목 칸에 끼고 뒤 칸이 한 칸씩 밀렸음(기간 → PO번호 열, 금액 → 기간 열, [취소] → 상태 열).
//   공유 파일은 고치지 않고 배치표만 표 열 순서(… 거래처 · PO번호 · 기간 · 금액 …)에 맞게 바꿔 둠
(function bffBieFormFix() {
  if (typeof BIE_FORMS === 'undefined' || !Array.isArray(BIE_FORMS)) return;
  BIE_FORMS.forEach(function (f) {
    var flat = JSON.stringify(f.cols || '') || '';
    if (!f.cols || flat.indexOf('agos-ed-po') >= 0) return;          // 이미 PO 자리가 있으면 그대로
    if (f.probe === '#agos-ed-name')
      f.cols = [['agos-ed-name'], ['agos-ed-party'], ['agos-ed-po'], ['agos-ed-start', 'agos-ed-end'], ['agos-ed-amount'], 'k', 'k', 'k', 'a'];
    // [12/17] 이관외주비는 PO가 발행되지 않아 PO번호 열 · 입력을 뺐음(budget-os-po.js) — 원래 배치표(구분 · 월 · 내용 · 금액) 그대로
  });
})();

var BFF_MORE = [
  { id: 'ap-f1', acct: '인건비', status: 'pending', confidence: 0.92,
    detectedAt: '2026-08-28 10:20', trigger: 'SCM 인력 확정(승인) 수신',
    title: 'SCM에서 추가 확정된 테스트 인력 1명을 인건비에 편성해야 합니다',
    short: '테스트 인력 1명 · 3.0MM이 SCM에서 추가 확정됨',
    legs: [{ acct: '인건비', delta: 15000000 }],
    why: 'SCM에서 통합테스트 인력 1명 · 3.0MM이 확정(승인)되어 I/F로 수신되었습니다. 인건비 예산에 등록하지 않으면 11월 투입 때 집행할 예산이 없습니다.',
    evidence: ['최유진 P3 · 3.0MM · 2026-11 ~ 2027-01 · 단가 5,000,000원 → 15,000,000원', 'SCM 확정 상태 · 승인일 2026-08-27 · I/F 수신 2026-08-28 10:12'],
    persons: [{ name: '최유진', grade: 'P3', org: 'AX 품질팀', role: '통합테스트', mm: 3.0, period: '2026-11 ~ 2027-01', unit: 5000000, amount: 15000000 }],
    monthly: [{ m: '2026-11', delta: 5000000 }, { m: '2026-12', delta: 5000000 }, { m: '2027-01', delta: 5000000 }],
    impact: '인건비 CP한도(800,000,000원) 이내입니다.' },
  { id: 'ap-f2', acct: '외주비', status: 'pending', confidence: 0.9,
    detectedAt: '2026-08-29 14:05', trigger: '구매 계약 변경 요청 수신',
    title: '펜타시스템테크놀러지 백엔드 개발 계약이 1개월 연장됩니다',
    short: '백엔드 개발 계약 2027-02 → 2027-03 연장 요청',
    legs: [{ acct: '외주비', delta: 6000000 }],
    why: '구매시스템에서 펜타시스템테크놀러지 백엔드 개발 계약의 종료일을 2027-02-28 → 2027-03-31로 바꾸는 변경 요청이 들어왔습니다. 월 6,000,000원 계약이라 3월분 예산을 먼저 올려야 변경 계약을 진행할 수 있습니다.',
    evidence: ['계약 변경 요청 · 2026-08-29 13:58 · 종료일 2027-02-28 → 2027-03-31', '월 계약 금액 6,000,000원 × 1개월 = 6,000,000원'],
    monthly: [{ m: '2027-03', delta: 6000000 }],
    impact: '외주비 CP한도(1,200,000,000원) 이내입니다.' },
  { id: 'ap-f3', acct: '외주비', status: 'pending', confidence: 0.95,
    detectedAt: '2026-08-30 09:40', trigger: '구매 계약 변경 요청 수신',
    title: '(주)인젠트 데이터 마이그레이션 2차 범위가 줄어 3,000,000원을 줄일 수 있습니다',
    short: '이관 대상 테이블 축소 — 계약 15,000,000원 → 12,000,000원',
    legs: [{ acct: '외주비', delta: -3000000 }],
    why: '고객사 결정으로 2차 이관 대상 테이블이 줄어 계약 금액을 15,000,000원 → 12,000,000원으로 바꾸는 변경 요청이 들어왔습니다. 남는 3,000,000원을 줄여 두면 CP 여유로 돌아가 다른 계정에서 쓸 수 있습니다.',
    evidence: ['계약 변경 요청 · 2026-08-30 09:31 · (주)인젠트 15,000,000원 → 12,000,000원 (PO 45000121)', '남은 계획 10,500,000원에서 3,000,000원 감액'],
    monthly: [{ m: '2026-11', delta: -1000000 }, { m: '2026-12', delta: -1000000 }, { m: '2027-01', delta: -1000000 }],
    impact: '감액분 3,000,000원은 CP총액 여유로 돌아갑니다.' },
  { id: 'ap-f4', acct: '재료비', status: 'pending', confidence: 0.88,
    detectedAt: '2026-08-30 11:15', trigger: '구매견적 수신 (PO 발행 전)',
    title: '운영 모니터링 도구 라이선스 견적이 3,500,000원 올랐습니다',
    short: '라이선스 단가 인상 — 견적이 계획보다 3,500,000원 많음',
    legs: [{ acct: '재료비', delta: 3500000 }],
    why: '데이터웍스에서 MON-ENT-50 라이선스 견적을 다시 보내왔습니다. 2027년 단가 인상으로 계획보다 3,500,000원이 많아 예산을 올려야 1월에 구매할 수 있습니다.',
    evidence: ['견적 MQ-202612-014 재수신 · 2026-08-30 11:02 · 데이터웍스 MON-ENT-50 1식 22,800,000원', '계획 19,300,000원 대비 +3,500,000원 (2027년 단가 인상)'],
    monthly: [{ m: '2027-01', delta: 3500000 }],
    impact: '재료비 CP한도(160,000,000원) 이내입니다.' },
  { id: 'ap-f5', acct: '재료비', status: 'pending', confidence: 0.81,
    detectedAt: '2026-08-31 09:10', trigger: '집행 추세 분석 (월 마감 실적)',
    title: '개발/테스트 솔루션 라이선스 사용자 수를 줄이면 2,000,000원을 아낄 수 있습니다',
    short: 'DEV-CLOUD-PRO 20명 계약 중 12명만 사용 중',
    legs: [{ acct: '재료비', delta: -2000000 }],
    why: '라이선스플러스 DEV-CLOUD-PRO는 20명으로 계약했는데 6~8월 실제 사용자는 12명입니다. 마지막 분기(2027-05 ~ 07) 갱신 때 사용자 수를 줄이면 2,000,000원이 CP 여유로 돌아갑니다. 인원이 다시 늘 계획이면 삭제하세요.',
    evidence: ['사용자 접속 기록 · 2026-06 ~ 08 · 20명 중 12명 사용', '마지막 분기 갱신분 중 8명분 2,000,000원 (PO 4500241031)'],
    monthly: [{ m: '2027-05', delta: -2000000 }],
    impact: '감액분 2,000,000원은 CP총액 여유로 돌아갑니다.' },
  { id: 'ap-f6', acct: '경비', status: 'pending', confidence: 0.86,
    detectedAt: '2026-08-31 09:10', trigger: 'ERP 가용예산 체크 (집행 전)',
    title: '개발 PC 소모품 교체로 소모품비 800,000원이 모자랍니다',
    short: '10월 키보드 · 모니터 케이블 등 교체 요청 접수',
    legs: [{ acct: '경비', delta: 800000 }],
    why: '개발팀에서 10월 소모품 교체 요청(키보드 · 모니터 케이블 등)이 들어왔습니다. 소모품비 남은 가용 1,300,000원으로는 모자라 800,000원을 먼저 확보해야 10월에 집행할 수 있습니다.',
    evidence: ['소모품 교체 요청 접수 · 2026-08-30 · 2,100,000원', '소모품비 계획 1,400,000원 − 실적 100,000원 = 남은 가용 1,300,000원 → 부족 800,000원'],
    monthly: [{ m: '2026-10', delta: 800000 }],
    impact: '경비 CP한도(100,000,000원) 이내입니다.' },
  { id: 'ap-f7', acct: 'A/S Cost', status: 'pending', confidence: 0.84,
    detectedAt: '2026-08-31 15:30', trigger: '하자보수 계획 수신',
    title: '오픈 뒤 하자보수 인력 0.5MM을 A/S 비용에 편성해야 합니다',
    short: '2027-02 오픈 뒤 하자보수 기간 0.5MM 편성 필요',
    legs: [{ acct: 'A/S Cost', delta: 9435748 }],
    why: '계약서상 오픈 뒤 3개월 하자보수 의무가 있는데, A/S 비용에는 프로젝트 관리 1.454MM만 잡혀 있습니다. 하자보수 인력 0.5MM(9,435,748원)을 더 편성해야 합니다.',
    evidence: ['계약서 하자보수 조항 · 오픈 후 3개월', '하자보수 0.5MM × 단가 18,871,496원 = 9,435,748원'],
    monthly: [{ m: '2027-03', delta: 3145250 }, { m: '2027-04', delta: 3145249 }, { m: '2027-05', delta: 3145249 }],
    impact: 'A/S Cost CP한도 이내입니다.' }
];
BFF_MORE.forEach(function (p) {
  if (typeof AGENT_PROPOSALS_FINAL === 'undefined') return;
  if (!AGENT_PROPOSALS_FINAL.some(function (x) { return x.id === p.id; })) AGENT_PROPOSALS_FINAL.push(p);
});
BFF_WHERE['ap-f1'] = { path: '인건비 › 실투입인건비', keys: ['최유진'] };
BFF_WHERE['ap-f2'] = { path: '외주비 › 펜타시스템테크놀러지 6개월', keys: [['펜타시스템테크놀러지', '6개월']] };
BFF_WHERE['ap-f3'] = { path: '외주비 › (주)인젠트 마이그레이션 2차', keys: [['인젠트', '2차']] };
BFF_WHERE['ap-f4'] = { path: '재료비 › 운영 모니터링 도구 라이선스', keys: ['MON-ENT-50'] };
BFF_WHERE['ap-f5'] = { path: '재료비 › 개발/테스트 솔루션 라이선스', keys: ['DEV-CLOUD-PRO'] };
BFF_WHERE['ap-f6'] = { path: '경비 › 소모품비', keys: ['소모품비'] };
BFF_WHERE['ap-f7'] = { path: 'A/S Cost › 프로젝트 관리', keys: ['프로젝트 관리'] };
BFF_TABLE['ap-f2'] = { cols: ['업체명', '계약', '계약 기간', '계획 금액'], opt: [2],
  rows: [['펜타시스템테크놀러지(주)', '백엔드 개발 6개월', '~ 2027-02-28 → 2027-03-31', { from: 36000000, to: 42000000 }]] };
BFF_TABLE['ap-f3'] = { cols: ['업체명', '계약', '계약 기간', '계획 금액'], opt: [2],
  rows: [['(주)인젠트', '데이터 마이그레이션 2차', '2026-11-01 ~ 2027-01-31', { from: 15000000, to: 12000000 }]] };
BFF_TABLE['ap-f4'] = { cols: ['항목', '모델', '업체', '계획 금액'], opt: [1],
  rows: [['운영 모니터링 도구 라이선스', 'MON-ENT-50', '데이터웍스', { from: 19300000, to: 22800000 }]] };
BFF_TABLE['ap-f5'] = { cols: ['항목', '모델', '업체', '계획 금액'], opt: [1],
  rows: [['개발/테스트 솔루션 라이선스', 'DEV-CLOUD-PRO', '라이선스플러스', { from: 52000000, to: 50000000 }]] };
BFF_TABLE['ap-f6'] = { cols: ['항목', '월', '월 계획'], opt: [],
  rows: [['소모품비', '2026년 10월', { d: 800000 }]] };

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
  var by = bffByAcct();
  var cp = roll.cp || 0, plan = roll.plan || 0;
  var pickedNet = bffSum(by.picked), allNet = bffSum(by.all);
  var after = plan + pickedNet, remain = cp - after;       // 큰 숫자 = 반영한 것만(누르면 바로 움직임)
  var pct = function (v) { return cp ? Math.max(0, Math.min(100, v / cp * 100)) : 0; };
  // 막대: 진한 칸 = 지금 수립(감액을 반영하면 그만큼 짧아짐) · 초록 = 반영으로 늘어남 · 빗금 = 남은 조정안
  var pPlan = pct(Math.min(plan, after));
  var pPick = pickedNet > 0 ? Math.min(100 - pPlan, pct(pickedNet)) : 0;
  var restNet = allNet - pickedNet;
  var pRest = restNet > 0 ? Math.max(0, Math.min(100 - pPlan - pPick, pct(restNet))) : 0;
  var wPlan = pct(plan);
  var r1 = function (v) { return v > 0 && v < 1 ? '1% 미만' : Math.round(v) + '%'; };

  var row = (typeof EXEC_BUDGET_PROJECTS !== 'undefined') ? EXEC_BUDGET_PROJECTS.find(function (x) { return x.key === currentBudgetProj; }) : null;
  var name = (row && row.name) || data.projName || '';
  var code = (row && (row.code || row.pjtCode || row.no)) || '';
  var vs = (typeof agentVersionsFinal === 'function') ? agentVersionsFinal() : null;
  var cur = vs && typeof agentVerSelFinal === 'function' ? agentVerSelFinal() : null;
  var conf = vs && typeof agentVerConfirmedFinal === 'function' ? agentVerConfirmedFinal() : null;
  var past = bffPast();

  return ''
    + '<div class="bff-card bff-hero">'
    + '  <div class="bff-h1">'
    + '    <h1>' + escHtml(name) + '</h1>'
    + (code ? '<span class="bff-chip">' + escHtml(code) + '</span>' : '')
    + (cur ? '<button type="button" class="bff-ver" onclick="agentVerPopToggleFinal()">실행예산 <b>' + escHtml(cur.label) + '</b>'
        + '<em class="' + (cur.status === '작성중' ? 'draft' : '') + '">' + escHtml(bffVerStatus(cur)) + '</em><u aria-hidden="true">▾</u></button>' : '')
    + (conf && cur && cur.key !== conf.key ? '<span class="bff-meta">승인완료 ' + escHtml(conf.label) + '</span>' : '')
    + '    <span class="bff-sp"></span>'
    +      bffFlowHtml()
    + '    <button type="button" class="bff-btn" onclick="agentHistOpenFinal(\'approval\')">이력 조회</button>'
    + (bffPendNo() ? bffActBtns() : past ? bffNewVerBtn(cur, vs) : bffActBtns())
    + '  </div>'
    + (bffPendNo() ? '<p class="bff-draft-hint">기안 ' + escHtml(bffPendNo()) + ' 승인요청 중입니다. 승인 또는 반려될 때까지 수정하거나 새 기안을 올릴 수 없습니다.</p>'
        : past ? (bffNewVerBtn(cur, vs) ? '<p class="bff-draft-hint">' + (cur.status === '반려' ? '반려된 버전은 수정할 수 없습니다. [자원변경]을 눌러 새 버전을 만들고, 고친 뒤 다시 기안을 올립니다.' : '승인완료된 버전은 수정할 수 없습니다. [자원변경]을 누르면 새 버전이 작성중으로 만들어집니다.') + '</p>' : '')
        : bffSelN() ? '' : '<p class="bff-draft-hint">조정안을 [반영]하면 [기안 올리기]를 누를 수 있습니다.</p>')
    + (typeof agentVerPopFinal !== 'undefined' && agentVerPopFinal && typeof renderAgentVersionBarFinal === 'function'
        ? '<div class="bff-verwrap">' + renderAgentVersionBarFinal() + '</div>' : '')
    + '  <div class="bff-scope">프로젝트 전체</div>'
    + '  <div class="bff-stats">'
    + '    <button type="button" class="bff-st link" onclick="openCpTotalPopupFinal()">'
    + '      <span class="l">CP 총액 (승인) <u>계정별 ▾</u></span><span class="v">' + fmt(cp) + '<small>원</small></span>'
    +        '<span class="s cp' + (remain < 0 ? ' bad' : '') + '" aria-live="polite">'
    +        (remain < 0 ? 'CP 초과 <b>' + fmt(-remain) + '원</b>' : '남은 CP <b>' + fmt(remain) + '원</b>') + '</span></button>'
    + '    <div class="bff-st bff-plan" aria-live="polite"><div class="bff-cmp">'
    + '      <div class="c"><span class="l">수립 예산 (승인완료)</span><span class="v">' + fmt(plan) + '<small>원</small></span></div>'
    + (pickedNet ? '<span class="ar" aria-hidden="true">→</span><div class="c after"><span class="l">반영 후 <i class="bff-delta">' + bffSigned(pickedNet) + '</i></span>'
        + '<span class="v">' + fmt(after) + '<small>원</small></span></div>' : '')
    + '    </div></div>'
    + '  </div>'
    + '  <div class="bff-gauge" aria-label="CP 사용 막대">'
    + '    <div class="bar"><i class="plan" style="width:' + pPlan + '%"></i>'
    +        (pPick ? '<i class="pick" style="width:' + pPick + '%"></i>' : '')
    +        (pRest ? '<i class="rest" style="width:' + pRest + '%"></i>' : '') + '</div>'
    + '    <div class="lg"><span><b class="plan"></b>지금 수립 ' + r1(wPlan) + '</span>'
    +        (pickedNet ? '<span>' + (pickedNet > 0 ? '<b class="pick"></b>' : '') + '반영 <em class="' + (pickedNet > 0 ? 'up' : 'down') + '">' + bffSigned(pickedNet) + '원</em></span>' : '')
    +        (pRest ? '<span><b class="rest"></b>남은 조정안 ' + r1(pRest) + '</span>' : '')
    +        '<span><b class="free"></b>' + (remain < 0 ? 'CP 초과' : '남은 CP ' + r1(pct(remain))) + '</span></div>'
    + '  </div>'
    + '</div>';
}
function bffPast() { return (typeof agentVerIsPastFinal === 'function') && agentVerIsPastFinal(); }
// [2026.12.30] 기안 하나 = 버전 하나 (12/30 회의 3.4) — 상태 글자 · 승인요청 중 잠금 · 승인완료 뒤 [자원변경]
//   규칙은 budget-status-view.js (bvhPending · bvhStatusOf · bvhCanNewVer · bvhNewVersion)
function bffPendNo() { var p = (typeof bvhPending === 'function') ? bvhPending() : null; return p ? (p.no || '기안') : ''; }
function bffVerStatus(v) { return (typeof bvhStatusOf === 'function') ? bvhStatusOf(v) : v.status; }
function bffNewVerBtn(cur, vs) {
  if (!cur || !vs || vs[0] !== cur || typeof bvhCanNewVer !== 'function' || !bvhCanNewVer()) return '';
  return '<button type="button" class="bff-pri" onclick="bvhNewVersion()">자원변경</button>';
}
// [저장] [기안 올리기] — 위 요약 오른쪽 위. 스크롤해서 계정 카드가 위에 붙으면 그 줄 오른쪽 끝으로(한 곳에만 보임)
function bffSelN() {
  var pend = agentProposalsFinal('pending');
  return agentSelCountFinal(pend.filter(function (x) { return agentMiniSelFinal[x.id]; }).map(function (x) { return x.id; }));
}
function bffActBtns() {
  if (bffPendNo()) return '<span class="bff-meta">승인요청 중 · 수정 불가</span>';
  var selN = bffSelN();
  return bffSaveBtn()
    + '<button type="button" class="bff-pri" ' + (selN ? '' : 'disabled') + ' onclick="agentSimDraftFinal()">기안 올리기' + (selN ? ' ' + selN + '건' : '') + ' →</button>';
}
/* ── 계정 카드(탭 모양) — 고른 카드가 아래 예산내역 칸과 이어짐. 스크롤하면 작게 줄어 위에 붙음 ── */
function bffTabs(roll) {
  var cards = bffCards(), by = bffByAcct();
  var tabs = (roll.rows || []).map(function (r) {
    var a = r.acct;
    var dPick = by.picked[a] || 0;
    var mine = cards.filter(function (c) {
      var p = c.g ? agentFindProposalFinal(c.sel || c.g.ids[0]) : c.p;
      return p && (p.legs || []).some(function (l) { return l.acct === a; });
    });
    var nWait = mine.filter(function (c) { return !c.picked; }).length;
    var badge = nWait ? '<span class="bff-badge">제안 ' + nWait + '건</span>'
      : (mine.length ? '<span class="bff-badge ok">반영함</span>' : '');
    var sel = !bffIsHome && agentAiSheetFinal === a;
    return '<button type="button" class="bff-tab' + (sel ? ' sel' : '') + '" onclick="bffOpenAcct(\'' + a + '\')" aria-pressed="' + sel + '">'
      + '<span class="n">' + bffDot(a) + '<b>' + a + '</b>' + badge + '</span>'
      + '<span class="m">' + fmt(r.plan + dPick) + '<small>원</small></span>'
      + '<span class="d">' + (dPick ? '<em class="' + (dPick > 0 ? 'up' : 'down') + '">반영 ' + bffSigned(dPick) + '원</em>' : '') + '</span>'
      + '</button>';
  }).join('');
  return '<div class="bff-tabs' + (bffIsHome ? ' home' : '') + '" role="group" aria-label="계정 고르기">'
    + '<div class="bff-tabrow">' + tabs + '</div>'
    + (bffPast() ? '' : '<div class="bff-tabact">' + bffActBtns() + '</div>')
    + '</div>';
}

/* ── 근거 — 조정안 줄의 [근거 ▾]를 펼치면: 이유 · 바뀌는 곳(작은 표) · 근거 목록 · 영향 · 출처 ── */
function bffWhyBox(p, g) {
  var wb = bffWhereBody(p), src = bffSrc(p), tag = bffTag(p);
  return '<div class="bff-whybox">'
    + (g && g.why ? '<p class="g">' + escHtml(g.why) + '</p>' : '')
    + (p.why ? '<p>' + escHtml(p.why) + '</p>' : '')
    + (wb.html ? '<div class="wh">' + (wb.note ? '<span>' + escHtml(wb.note) + '</span>' : '') + wb.html + '</div>' : '')
    + ((p.evidence || []).length ? '<ul>' + p.evidence.map(function (e) { return '<li>' + escHtml(e) + '</li>'; }).join('') + '</ul>' : '')
    + (p.impact ? '<p class="imp"><b>영향</b> ' + escHtml(p.impact) + '</p>' : '')
    + '<p class="src">' + tag[1] + (src && src !== 'Agent' ? ' · ' + escHtml(src) : '') + ' · ' + escHtml(bffDateOf(p)) + '</p>'
    + '</div>';
}
/* ── 기안 · 결재 진행 — [이력 조회] 옆. 반려는 [재기안] ── */
function bffFlowHtml() {
  if (typeof agentDraftsFinal !== 'function') return '';
  var ret = agentDraftsFinal('returned'), sub = agentDraftsFinal('submitted'), conf = agentDraftsFinal('confirmed');
  if (!ret.length && !sub.length) return '';
  var tip = function (list) { return list.map(function (d) { return d.no + ' ' + bffSigned(agentDraftNetFinal(d)) + '원'; }).join(' · '); };
  return '<span class="bff-fl" role="group" aria-label="기안 · 결재 진행">'
    + ret.map(function (d) {
        return '<span class="f bad">' + escHtml(d.no) + ' 반려</span><button type="button" class="bff-btn sm" onclick="agentDraftRedraftFinal(\'' + d.id + '\')">재기안</button>';
      }).join('')
    // [2026.12.30] 기안 하나 = 버전 하나 — 결재 대기는 기안번호로, 승인된 기안은 그 버전이 승인완료가 되므로 여기엔 안 보임(이력 조회에서 봄)
    + (sub.length ? '<span class="f sub" title="' + escHtml(tip(sub)) + '">기안 ' + escHtml(sub[0].no) + ' 결재 대기</span>' : '')
    + '</span>';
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
var bffHistSel = bffAgent.hist || 'now';   // 보고 있는 대화 — now = 지금 대화(AI 에이전트를 닫았다 열어도 그대로)
function bffHistToggle() { bffHistOpen = !bffHistOpen; renderBudgetPage(); if (bffHistOpen) setTimeout(function () { var i = document.getElementById('bff-hist-q'); if (i) i.focus({ preventScroll: true }); }, 30); }   // crud R — [대화 기록] 열기/닫기
function bffHistPick(id) { bffHistSel = id; bffAgent.hist = id; bffAgent.sc = null; bffAgentSave(); bffHistOpen = false; renderBudgetPage(); }   // crud R — 지난 대화 하나 조회(읽기만)
function bffHistSearch(q) {                   // crud R — 대화 기록 검색(제목 · 내용) — 다시 그리지 않고 목록만 거름
  q = String(q || '').trim();
  var n = 0;
  document.querySelectorAll('#bff-ai .bff-hist [data-hq]').forEach(function (el) {
    var hit = !q || el.getAttribute('data-hq').indexOf(q) >= 0;
    el.style.display = hit ? '' : 'none'; if (hit) n += 1;
  });
  document.querySelectorAll('#bff-ai .bff-hist .g').forEach(function (g) {
    var any = false, el = g.nextElementSibling;
    while (el && !el.classList.contains('g')) { if (el.style.display !== 'none' && el.hasAttribute('data-hq')) any = true; el = el.nextElementSibling; }
    g.style.display = any ? '' : 'none';
  });
  var e = document.querySelector('#bff-ai .bff-hist .none'); if (e) e.style.display = n ? 'none' : '';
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

/* ── AI 에이전트 대화 — 칸 안쪽(머리는 AI 에이전트 칸이 그림) ─────────── */
function bffChat() {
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
    return '<div class="ag"><div class="av" aria-hidden="true">A</div><div class="bw"><div class="bub' + (d.pending ? ' pending' : '') + '">' + escHtml(d.bffSeed && !hs ? bffChatSeedText() : d.text) + '</div>'
      + (hs ? '' : renderAgentChatActionFinal(d)) + '</div></div>';
  }).join('');
  return ''
    + '<div class="bff-chat">'
    + (on ? '<div class="bff-simbar"><span class="bff-simtag">지시 반영 중 ' + bffSigned(agentSimNetFinal()) + '</span></div>' : '')
    + (hs ? '<div class="bff-histbar"><span><b>' + escHtml(hs.title) + '</b> · ' + escHtml(hs.when) + ' — 지난 대화는 읽기만 할 수 있습니다</span>'
        + '<button type="button" class="bff-btn sm" onclick="bffHistPick(\'now\')">지금 대화로</button></div>' : '')
    + '  <div class="msgs" data-bff-scroll="chat">' + msgs + '</div>'
    + (hs ? '' : '  <div class="sug">' + items.map(function (x) {
           return '<button type="button" onclick="agentSimAskFinal(\'' + x[0] + '\',' + x[1] + ')">' + escHtml(x[0]) + '</button>';
         }).join('') + '</div>'
    + '  <div class="inp"><input id="agent-chat-input" type="text" aria-label="AI 에이전트에게 보낼 말"'
    + '     placeholder="무엇이든 말씀하세요 — 금액 조정 · 계정 조회 · 기안까지" onkeydown="if(event.key===\'Enter\') agentChatSendFinal()">'
    + '    <button type="button" class="bff-dark" onclick="agentChatSendFinal()">보내기</button></div>')
    + '</div>';
}

/* ── 예산 조정안 칸 — 계정 예산내역 오른쪽(접을 수 있음) · 계정을 안 고르면 전체 폭 ── */
var BFF_BULB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/></svg>';
// 칸에 보일 조정안 — 계정 예산내역에서는 그 계정 것만(전체 보기를 켜면 모두), 전체 조정안 화면은 모두
function bffPanelItems(acct) {
  var out = [];
  bffCards().forEach(function (c) {
    var p = c.g ? agentFindProposalFinal(c.sel || c.g.ids[0]) : c.p;
    if (!p) return;
    if (acct && !(p.legs || []).some(function (l) { return l.acct === acct; })) return;
    out.push({ p: p, c: c });
  });
  return out;
}
// 그 계정에 걸린 검토 대기 조정안 수 — 접은 [예산 조정안 N] 버튼 · 펼친 칸 머리 숫자와 같게(12/16 검토)
function bffAcctWait(acct) {
  return bffPanelItems(bffPP.all ? '' : acct).filter(function (x) { return !x.c.picked; }).length;
}
function bffWaitCount() { return bffCards().filter(function (c) { return !c.picked; }).length; }
function bffPanel(acct, home) {
  var past = bffPast();
  var canAct = !agentIsExecFinal() && !past && !bffPendNo();
  var items = bffPanelItems(home || bffPP.all ? '' : acct);
  var nWait = items.filter(function (x) { return !x.c.picked; }).length, nDone = items.length - nWait;
  var shown = bffPP.done ? items.filter(function (x) { return x.c.picked; }) : items;
  var pend = agentProposalsFinal('pending');
  var selIds = pend.filter(function (x) { return agentMiniSelFinal[x.id]; }).map(function (x) { return x.id; });
  // [12/16 검토] [전부 반영] [전부 해제]는 지금 보이는 목록만 — 인건비만 보는데 다른 계정까지 반영되지 않게.
  //   [기안]은 위 [기안 올리기] 한 곳에만(요청 8) → 여기서는 뺌
  var scopeName = (home || bffPP.all) ? '' : escHtml(acct) + ' ';
  var sw = function (k, on, label) {
    return '<button type="button" class="bff-sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" onclick="bffPpSet(\'' + k + '\')"><i aria-hidden="true"></i>' + label + '</button>';
  };
  var empty = bffPP.done ? '반영한 조정안이 없습니다.' : (home || bffPP.all ? '조정안이 없습니다.' : escHtml(acct) + '에 걸린 조정안이 없습니다.<br>[전체 보기]를 켜면 다른 계정 조정안도 볼 수 있습니다.');
  return '<section class="bff-pp' + (home ? ' home' : '') + '" aria-label="예산 조정안">'
    + '<div class="bff-pph"><span class="ic">' + BFF_BULB + '</span><b>예산 조정안</b><em class="bff-cnt2" aria-label="검토 대기 ' + nWait + '건">' + nWait + '</em>'
    +   '<span class="bff-sp"></span>'
    +   (home ? '' : '<button type="button" class="bff-btn sm" onclick="bffPpFold(true)" aria-expanded="true">접기</button>')
    + '</div>'
    + '<div class="bff-ppbar">'
    +   (canAct ? '<div class="acts">'
        + '<button type="button" class="bff-btn sm" ' + (nWait ? '' : 'disabled') + ' onclick="bffPickScope(true)">' + scopeName + '전부 반영</button>'
        + '<button type="button" class="bff-btn sm" ' + (nDone ? '' : 'disabled') + ' onclick="bffPickScope(false)">' + scopeName + '전부 해제</button></div>' : '')
    +   '<div class="sws">' + (home ? '' : sw('all', bffPP.all, '전체 보기')) + sw('done', bffPP.done, '반영한 것만 보기')
    +     '<span class="cnt">검토 대기 <b>' + nWait + '</b> · 반영 <b>' + nDone + '</b></span></div>'
    + '</div>'
    + '<div class="bff-ppl" data-bff-scroll="pp">'
    +   (shown.length ? shown.map(function (x) { return bffPropCard(x, home ? '' : acct, canAct); }).join('') : '<div class="bff-empty">' + empty + '</div>')
    + '</div>'
    + '</section>';
}
// 조정안 카드 한 장 — 계정 · 꼬리표 · 금액 · [반영] / 제목 / 출처 + 한 줄 이유 / [▾ 자세히](근거 표) · [삭제]
function bffPropCard(x, acct, canAct) {
  var p = x.p, c = x.c, g = c.g, picked = !!agentMiniSelFinal[p.id];
  var key = c.p.id, open = !!bffWhyOpen[key];
  var choosing = g && !c.sel;
  var legs = (p.legs || []).filter(function (l) { return l.delta; });
  var accs = legs.map(function (l) { return l.acct; }).filter(function (a, i, arr) { return arr.indexOf(a) === i; });
  var multi = accs.length > 1;
  var main = (bffAcctOfCard(choosing ? c.p : p)) || accs[0] || '';
  var cls = function (v) { return v > 0 ? 'up' : v < 0 ? 'down' : ''; };
  var net = bffNet(p);
  var amt = choosing ? '<span class="amt hint">방법 고르기</span>'
    : '<span class="amt ' + cls(net) + '">' + (multi && net === 0 ? '이관 ±0' : bffSigned(net) + '원') + '</span>';
  var tag = bffTag(choosing ? c.p : p);
  var src = bffSrc(choosing ? c.p : p), short = bffShort(choosing ? c.p : p);
  var title = g ? (c.sel ? (g.ids.indexOf(c.sel) + 1) + '안 · ' + ((g.titles || {})[c.sel] || p.title) : g.problem) : p.title;
  var asking = typeof agentGaDelArmFinal !== 'undefined' && agentGaDelArmFinal === key;
  var go = !canAct ? '' : picked
    ? '<button type="button" class="bff-btn sm" onclick="bffPickRow(\'' + p.id + '\',false)">되돌리기</button>'
    : (choosing ? '' : '<button type="button" class="bff-go sm" onclick="bffPickRow(\'' + p.id + '\',true)">반영</button>');
  var del = !canAct || picked ? '' : asking
    ? '<span class="ask">삭제할까요?</span><button type="button" class="bff-btn sm" onclick="agentGaDeleteCancelFinal()">취소</button>'
      + '<button type="button" class="bff-dark sm" onclick="agentGaDeleteFinal(\'' + key + '\')">삭제</button>'
    : '<button type="button" class="bff-ghost sm" onclick="agentGaDeleteAskFinal(\'' + key + '\')">삭제</button>';
  var opts = (choosing && canAct) ? '<div class="bff-opts">' + g.ids.map(function (id, i) {
      var o = agentFindProposalFinal(id), n = bffNet(o);
      return '<button type="button" class="bff-opt" onclick="bffPickRow(\'' + id + '\',true)">'
        + '<span class="t"><b>' + (i + 1) + '안</b> ' + escHtml((g.titles || {})[id] || o.title) + '<em>' + escHtml((g.options || {})[id] || '') + '</em></span>'
        + '<span class="a ' + cls(n) + '">' + ((o.legs || []).length > 1 && n === 0 ? '이관 ±0' : bffSigned(n)) + '</span><span class="pk">선택</span></button>';
    }).join('') + '</div>' : '';
  // 다른 계정 조정안(전체 보기)은 계정 이름을 눌러 그 계정 예산내역으로
  var an = (main && main !== acct)
    ? '<button type="button" class="an link" onclick="bffOpenAcct(\'' + main + '\')">' + bffDot(main) + escHtml(main) + ' <u>예산내역 보기</u></button>'
    : '<span class="an">' + bffDot(main) + escHtml(main) + '</span>';
  return '<article class="bff-pc2' + (picked ? ' ok' : '') + '" data-pid="' + p.id + '">'
    + '<div class="r1">' + an + '<span class="bff-tg ' + tag[0] + '">' + tag[1] + '</span>'
    +   (multi ? '<span class="bff-mvtag">계정 간 이동</span>' : '')
    +   '<span class="rt">' + amt + go + '</span></div>'
    + '<div class="tt">' + escHtml(title) + '</div>'
    + (multi && !choosing ? '<div class="mv">' + legs.slice().sort(function (a, b) { return a.delta - b.delta; }).map(function (l) {
        return '<span>' + escHtml(l.acct) + ' <b class="' + cls(l.delta) + '">' + bffSigned(l.delta) + '</b></span>';
      }).join('<i aria-hidden="true">→</i>') + '</div>' : '')
    + (short ? '<div class="why">' + (src ? '<span class="src">' + escHtml(src) + '</span>' : '') + escHtml(short) + '</div>' : '')
    + opts
    + '<div class="r3"><button type="button" class="bff-more" onclick="bffWhyToggle(\'' + key + '\')" aria-expanded="' + open + '">' + (open ? '▴ 접기' : '▾ 자세히') + '</button>'
    +   '<span class="bff-sp"></span>' + (picked ? '<span class="bff-rtag dn">반영함 · 결재 전</span>' : del) + '</div>'
    + (open ? bffWhyBox(choosing ? c.p : p, g) : '')
    + '</article>';
}

/* ── 계정 예산내역 ───────────────────────────────────────────────────── */
function bffDetail(viewData, data, roll) {
  var acct = agentAiSheetFinal;
  var r = (roll.rows || []).find(function (x) { return x.acct === acct; }) || { plan: 0, done: 0, cp: 0 };
  var body = acct === '인건비' ? renderAgentLaborDetailFinal(viewData, roll)
      : acct === '외주비' ? renderAgentOutsourceDetailFinal(viewData, roll)
      : acct === '재료비' ? renderAgentMaterialDetailFinal(viewData, roll)
      : acct === '경비' ? renderAgentExpenseDetailFinal(viewData, roll)
      : acct === 'A/S Cost' ? renderAgentAsDetailFinal(viewData, roll)
      : renderBudgetAccountEditor(viewData, acct);
  var past = bffPast();
  var pendIds = agentProposalsFinal('pending').filter(function (x) { return agentMiniSelFinal[x.id]; }).map(function (x) { return x.id; });
  var cpPick = (!agentIsExecFinal() && !past && pendIds.length && typeof agentCpCheckFinal === 'function') ? agentCpCheckFinal(pendIds).imp : null;
  var cpWarn = (cpPick && cpPick.overTotal) ? '<div class="bff-warn" role="alert"><b>반영한 대로 기안하면 CP 총액을 ' + fmt(-cpPick.remainAfter) + '원 넘습니다.</b></div>' : '';
  var ppOpen = !bffAgent.ppFold;
  return ''
    + '<div class="bff-card bff-detail' + (ppOpen ? ' pp-on' : '') + '">'
    + '  <div class="bff-dh">'
    + '    <button type="button" class="bff-back" onclick="bffHome()">‹ 전체 조정안</button>'
    + '    <div class="tt"><b>' + escHtml(acct) + ' 예산내역</b><span class="bff-meta">실적 ' + fmt(r.done) + ' · CP 승인액 ' + fmt(r.cp) + '</span></div>'
    + '    <span class="bff-sp"></span>'
    + '    <button type="button" class="bff-btn" onclick="agentAcctMonthlySetFinal(\'' + acct + '\')">월별 계획/실적 조회</button>'
    + (ppOpen ? '' : '<button type="button" class="bff-btn" onclick="bffPpFold(false)" aria-expanded="false"><span class="ic">' + BFF_BULB + '</span>예산 조정안 <em class="bff-cnt2">' + bffAcctWait(agentAiSheetFinal) + '</em></button>')
    + '  </div>'
    + cpWarn
    + '  <div class="bff-dgrid">'
    + '    <div class="bff-dmain"><div class="agga-col detail acc bff-dbody"><div class="agga-col-body detail">' + body + '</div></div></div>'
    + (ppOpen ? '<div class="bff-dside">' + bffPanel(acct, false) + '</div>' : '')
    + '  </div>'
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
  // 표 위 [저장]이 없는 세부 탭(외주비 전문직수수료 등)도 있음 → 지금 보는 표에 저장 안 한 게 있으면 바로 저장
  var cur = typeof bieCtx === 'function' ? bieCtx() : '';
  var here = agentAiSheetFinal && (document.querySelector('#s-budget .bff-dbody .bie-savebar:not(.off)') || all.indexOf(cur) >= 0);
  if (here && typeof bieSaveAll === 'function') { bieSaveAll(); return; }
  // 지금 표에는 없음 → 저장 안 한 행이 있는 표로 옮김
  var c = String(all[0]).split('|'), acct = c[0], sub = c[1];
  if (acct === '인건비' && typeof agentLabKindFinal !== 'undefined' && sub) agentLabKindFinal = sub;
  else if (acct === '경비' && typeof agentExpYearFinal !== 'undefined' && sub) agentExpYearFinal = sub;
  else if (typeof agentAcctKindFinal !== 'undefined' && sub !== undefined) agentAcctKindFinal[acct] = +sub || 0;
  bffOpenAcct(acct);
  if (typeof showToast === 'function') showToast(acct + ' 표에 저장하지 않은 입력이 있습니다. 확인하고 [저장]을 한 번 더 눌러 주세요.');
}
// 스크롤하면 계정 카드 줄이 위에 붙음 — 붙은 동안 .stuck(작게 · 오른쪽 끝에 [저장] [기안 올리기])
(function bffStickWatch() {
  if (typeof window === 'undefined' || window.__bffStick) return;
  window.__bffStick = true;
  var tick = function () {
    var t = document.querySelector('#s-budget .bff-tabs'), z = document.querySelector('#s-budget .bff-zone');
    if (!t || !z) return;
    // 계정 카드 줄이 위에 붙기 시작하는 바로 그 순간에 작은 모양으로(그 전에 붙으면 아래 칸과 이음새가 벌어짐)
    var top = parseFloat(getComputedStyle(t).top) || 0;
    var stuck = z.getBoundingClientRect().top < top - 0.5;
    // 작아질 때 줄어든 높이만큼 아래 여백으로 채워 화면 전체 높이가 그대로이게(안 그러면 스크롤이 튀고 이음새가 벌어짐)
    if (!t.classList.contains('stuck')) t.setAttribute('data-h', t.offsetHeight);
    if (t.classList.contains('stuck') !== stuck) {
      t.classList.toggle('stuck', stuck);
      var h0 = +t.getAttribute('data-h') || 0;
      t.style.marginBottom = stuck && h0 ? Math.max(0, h0 - t.offsetHeight) + 'px' : '';
    }
    var dt = document.querySelector('#s-budget .bff-detail');
    if (dt) { var nw = dt.getBoundingClientRect().width < 1040; if (dt.classList.contains('narrow') !== nw) dt.classList.toggle('narrow', nw); }
    var shell = t.closest('.bff');
    if (shell) shell.style.setProperty('--bff-tabs-h', Math.round(t.getBoundingClientRect().height) + 'px');
  };
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  window.__bffStickTick = tick;
})();

/* ── 화면 전체 ───────────────────────────────────────────────────────── */
var bffBefore = renderAgentGaViewFinal;
renderAgentGaViewFinal = function (viewData, data, projInfo, roll) {
  if (agentIsExecFinal()) return bffBefore.apply(this, arguments);   // 직책자 화면은 그대로
  bffRollNow = roll;
  bffInjectStyle();
  agentSimFixScrollerFinal();
  agentManualSyncAllFinal();
  if (agentAiSheetFinal) bffIsHome = false;
  else if (!bffIsHome) agentAiSheetFinal = bffLastAcct || bffFirstAcct(roll);
  if (agentAiSheetFinal) bffLastAcct = agentAiSheetFinal;
  return ''
    + '<div class="agent-shell bff is-detail">'
    +    bffHero(viewData, data, roll)
    +    renderAgentRiskFocusFinal(roll)
    + '  <div class="bff-zone' + (bffIsHome ? ' home' : '') + bffSelEdge(roll) + '">'
    +      bffTabs(roll)
    +      (bffIsHome ? '<div class="bff-card bff-homecard">' + bffPanel('', true) + '</div>' : bffDetail(viewData, data, roll))
    + '  </div>'
    + '</div>'
    + (agentApprovalPopupFinal.length ? renderAgentApprovalPopupFinal() : '')
    + renderAgentReturnNoticeFinal()
    + renderAgentRejectAskFinal()
    + renderAgentCpPopFinal(data, roll)
    + renderAgentCpOverPopFinal()
    + renderAgentHistPopFinal();
};
// 고른 카드가 맨 왼쪽 · 맨 오른쪽이면 아래 칸의 그쪽 위 모서리를 각지게(카드 벽이 그대로 아래로 이어지게)
function bffSelEdge(roll) {
  if (bffIsHome) return '';
  var list = (roll.rows || []).map(function (r) { return r.acct; });
  var i = list.indexOf(agentAiSheetFinal);
  return (i === 0 ? ' sel-first' : '') + (i >= 0 && i === list.length - 1 ? ' sel-last' : '');
}
// 처음 열 계정 — 반영 안 한 제안이 있는 첫 계정, 없으면 첫 계정
function bffFirstAcct(roll) {
  var list = (roll.rows || []).map(function (r) { return r.acct; });
  if (!list.length) list = BFF_ACCTS;
  for (var i = 0; i < list.length; i++) {
    if (bffPanelItems(list[i]).some(function (x) { return !agentMiniSelFinal[x.p.id]; })) return list[i];
  }
  return list[0];
}

/* ── 동작 ────────────────────────────────────────────────────────────── */
function bffDisarm() { if (typeof agentGaDelArmFinal !== 'undefined') agentGaDelArmFinal = ''; }
function bffOpenAcct(acct) {                  // crud R — 계정 카드를 눌러 그 계정 예산내역 조회
  bffDisarm();
  bffIsHome = false;
  agentAiSheetFinal = acct;
  renderBudgetPage();
}
function bffHome() {                          // crud R — [‹ 전체 조정안] 계정을 고르지 않고 조정안 목록 전체 조회
  bffDisarm();
  bffIsHome = true;
  agentAiSheetFinal = '';
  renderBudgetPage();
}
function bffPpFold(on) {                      // crud N — 예산 조정안 칸 접기/펼치기(기억)
  bffAgent.ppFold = !!on; bffAgentSave(); renderBudgetPage();
}
function bffPpSet(k) {                        // crud R — 조정안 칸 [전체 보기] · [반영한 것만 보기] 켜기/끄기
  bffPP[k] = !bffPP[k]; renderBudgetPage();
}
// [12/16 검토] 조정안 칸의 [전부 반영] / [전부 해제] — 지금 칸에 보이는 조정안만(계정 화면이면 그 계정 것만). 택1은 반영할 때 1안
function bffPickScope(on) {                   // crud U
  var acct = (bffIsHome || bffPP.all) ? '' : agentAiSheetFinal;
  bffPanelItems(acct).forEach(function (x) {
    var c = x.c;
    if (on) {
      if (c.picked) return;
      var id = c.g ? c.g.ids[0] : c.p.id;
      if (c.g) c.g.ids.forEach(function (y) { agentMiniSelFinal[y] = (y === id); });
      else agentMiniSelFinal[id] = true;
    } else {
      (c.g ? c.g.ids : [c.p.id]).forEach(function (y) { agentMiniSelFinal[y] = false; });
    }
  });
  renderBudgetPage();
}
// [반영] / [되돌리기] → 그 계정 예산내역 표의 그 줄로 옮겨 잠깐 노랗게. 다른 계정 조정안이면 그 계정으로 옮김
function bffPickRow(pid, on) {                // crud U
  var p = agentFindProposalFinal(pid);
  var accs = p ? (p.legs || []).filter(function (l) { return l.delta; }).map(function (l) { return l.acct; }) : [];
  if (accs.length && (bffIsHome || accs.indexOf(agentAiSheetFinal) < 0)) {
    var to = (bffAcctOfCard(p) && accs.indexOf(bffAcctOfCard(p)) >= 0) ? bffAcctOfCard(p) : accs[0];
    bffIsHome = false; agentAiSheetFinal = to;
  }
  agentAiPickFinal(pid, on);
  setTimeout(function () { bffFlashRow(pid); }, 30);
}
// 그 조정안이 바꾸는 줄이 지금 세부 탭에 없으면 줄이 있는 세부 탭으로 옮김. 어느 탭에도 없으면 보던 탭 그대로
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
  if (r.top < 160 || r.bottom > vh - 40) rows[0].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  Array.prototype.forEach.call(rows, function (tr) {
    tr.classList.remove('bff-flash'); void tr.offsetWidth; tr.classList.add('bff-flash');
    setTimeout(function () { tr.classList.remove('bff-flash'); }, 1900);
  });
}
function bffWhyToggle(id) { bffWhyOpen[id] = !bffWhyOpen[id]; renderBudgetPage(); }   // crud R — [▾ 자세히] 근거 표 펼치기/접기

/* ── AI 에이전트 — 오른쪽에 붙는 칸 ↔ 떠 있는 창. 화면이 바뀌어도 남도록 body 에 둠 ──────── */
var BFF_ICON_POP = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<rect x="2" y="4.5" width="9.5" height="9.5" rx="1.5"/><path d="M7 2h7v7"/><path d="M14 2 8 8"/></svg>';
var BFF_ICON_DOCK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">'
  + '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M10 2.5h3a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-3z" fill="currentColor" stroke="none"/></svg>';
function bffAiDockW() {
  var max = Math.min(BFF_AI.max, Math.round(window.innerWidth * 0.45));
  return Math.min(Math.max(bffAgent.dw || BFF_AI.def, BFF_AI.min), Math.max(BFF_AI.min, max));
}
function bffAiRect() {                        // 떠 있는 창 위치 · 크기(화면 밖으로 나가지 않게)
  var vw = window.innerWidth, vh = window.innerHeight;
  var w = Math.min(Math.max(bffAgent.w || 440, BFF_AI.winMinW), vw - 16);
  var h = Math.min(Math.max(bffAgent.h || Math.min(640, vh - 120), BFF_AI.winMinH), vh - 16);
  var x = bffAgent.x === null ? vw - w - 40 : bffAgent.x;
  var y = bffAgent.y === null ? 90 : bffAgent.y;
  x = Math.min(Math.max(8, x), vw - w - 8);
  y = Math.min(Math.max(8, y), vh - 48);
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}
function bffAiEls() {
  if (!document.body) return null;
  var b = document.getElementById('bff-ai-btn');
  if (!b) {
    b = document.createElement('button');
    b.type = 'button'; b.id = 'bff-ai-btn';
    b.setAttribute('onclick', 'bffAiToggle()');
    b.innerHTML = '<span class="ic" aria-hidden="true">A</span>AI 에이전트';
    document.body.appendChild(b);
  }
  var p = document.getElementById('bff-ai');
  if (!p) {
    p = document.createElement('aside');
    p.id = 'bff-ai'; p.setAttribute('aria-label', 'AI 에이전트');
    document.body.appendChild(p);
  }
  return { b: b, p: p };
}
// 열림 · 붙임/띄움 · 창 위치를 화면에 반영. full = 대화 내용도 다시 그림(입력 중인 글자는 지킴)
function bffAiPaint(full) {
  var e = bffAiEls();
  if (!e) return;
  var adm = document.getElementById('admin-entry');
  if (adm && adm.getClientRects().length) {
    var r = adm.getBoundingClientRect();
    e.b.style.top = Math.round(r.top + (r.height - 34) / 2) + 'px';
    e.b.style.right = Math.round(window.innerWidth - r.left + 8) + 'px';
  }
  var open = bffAgent.ai, win = bffAgent.win;
  e.b.classList.toggle('on', open);
  e.b.setAttribute('aria-pressed', String(open));
  document.body.classList.toggle('bff-ai-dock', open && !win);
  document.body.style.setProperty('--bff-ai-w', bffAiDockW() + 'px');
  e.p.classList.toggle('open', open);
  e.p.classList.toggle('win', win);
  if (win) {
    var R = bffAiRect();
    e.p.style.left = R.x + 'px'; e.p.style.top = R.y + 'px'; e.p.style.width = R.w + 'px'; e.p.style.height = R.h + 'px';
  } else { e.p.style.left = ''; e.p.style.top = ''; e.p.style.width = ''; e.p.style.height = ''; }
  if (!open || !full) return;
  var inp = document.getElementById('agent-chat-input');
  var typed = inp ? inp.value : '', had = inp && document.activeElement === inp;
  var popTip = win ? '오른쪽에 붙이기' : '창 띄우기';
  e.p.innerHTML = ''
    + '<div class="bff-ai-split" onpointerdown="bffAiSplitStart(event)" ondblclick="bffAiSplitReset()" role="separator" aria-orientation="vertical" aria-label="AI 에이전트 칸 폭 조절"><i></i></div>'
    + '<div class="bff-ai-head" onpointerdown="bffAiDragStart(event)">'
    +   '<b>AI 에이전트</b>'
    +   '<span class="bff-histwrap"><button type="button" class="bff-btn sm' + (bffHistOpen ? ' on' : '') + '" onclick="bffHistToggle()" aria-haspopup="dialog" aria-expanded="' + bffHistOpen + '">대화 기록</button>' + bffHistHtml() + '</span>'
    +   '<button type="button" class="bff-btn sm" onclick="bffAiPop()">' + (win ? BFF_ICON_DOCK : BFF_ICON_POP) + popTip + '</button>'
    +   '<button type="button" class="bff-btn sm" onclick="bffAiToggle(false)">닫기</button>'
    + '</div>'
    + '<div class="bff-ai-body">' + bffChat() + '</div>'
    + '<div class="bff-ai-grip" onpointerdown="bffAiGripStart(event)" aria-hidden="true"></div>';
  var ni = document.getElementById('agent-chat-input');
  if (ni && typed) ni.value = typed;
  if (ni && had) try { ni.focus({ preventScroll: true }); } catch (x) { /* 무시 */ }
}
function bffAiToggle(on) {                    // crud N — [AI 에이전트] 열기 / [닫기] — 닫기 전 붙임·띄움 · 창 위치 · 보던 대화 · 스크롤 그대로 다시 열림
  var m = document.querySelector('#bff-ai [data-bff-scroll="chat"]');
  if (m && bffAgent.ai) bffAgent.sc = m.scrollTop;
  bffAgent.ai = (on === undefined) ? !bffAgent.ai : !!on;
  bffHistOpen = false;
  bffAgentSave();
  bffAiPaint(true);
  if (bffAgent.ai) {
    var c = document.querySelector('#bff-ai [data-bff-scroll="chat"]');
    if (c) c.scrollTop = bffAgent.sc === null ? c.scrollHeight : bffAgent.sc;
  }
  if (window.__bffStickTick) window.__bffStickTick();
}
function bffAiPop() {                         // crud N — [창 띄우기] ↔ [오른쪽에 붙이기]
  var m = document.querySelector('#bff-ai [data-bff-scroll="chat"]');
  var sc = m ? m.scrollTop : null;
  bffAgent.win = !bffAgent.win; bffAgent.ai = true; bffAgentSave();
  bffAiPaint(true);
  var c = document.querySelector('#bff-ai [data-bff-scroll="chat"]');
  if (c && sc !== null) c.scrollTop = sc;
}
function bffAiDrag(ev, move) {
  ev.preventDefault();
  var x0 = ev.clientX, y0 = ev.clientY;
  document.body.classList.add('bff-ai-moving');
  var mv = function (e) { move(e.clientX - x0, e.clientY - y0); };
  var up = function () {
    document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
    document.body.classList.remove('bff-ai-moving'); bffAgentSave();
  };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
}
function bffAiDragStart(ev) {                 // crud N — 떠 있는 창 머리를 끌어 옮기기
  if (!bffAgent.win || ev.button !== 0 || (ev.target.closest && ev.target.closest('button, input, .bff-hist'))) return;
  var R = bffAiRect();
  bffAiDrag(ev, function (dx, dy) { bffAgent.x = R.x + dx; bffAgent.y = R.y + dy; var N = bffAiRect(); bffAgent.x = N.x; bffAgent.y = N.y; bffAiPaint(false); });
}
function bffAiGripStart(ev) {                 // crud N — 떠 있는 창 오른쪽 아래 모서리로 크기 조절
  if (!bffAgent.win) return;
  var R = bffAiRect(); bffAgent.x = R.x; bffAgent.y = R.y;
  bffAiDrag(ev, function (dx, dy) { bffAgent.w = R.w + dx; bffAgent.h = R.h + dy; var N = bffAiRect(); bffAgent.w = N.w; bffAgent.h = N.h; bffAiPaint(false); });
}
function bffAiSplitStart(ev) {                // crud N — 붙인 칸 왼쪽 경계를 끌어 폭 조절
  if (bffAgent.win) return;
  var w0 = bffAiDockW();
  bffAiDrag(ev, function (dx) { bffAgent.dw = w0 - dx; bffAgent.dw = bffAiDockW(); bffAiPaint(false); });
}
function bffAiSplitReset() { bffAgent.dw = 0; bffAgentSave(); bffAiPaint(false); }   // crud N — 기본 폭으로
// 원가조정 화면을 벗어나면 버튼 · 칸을 감춤(CSS) — 돌아오면 기억한 대로
(function bffAiWatch() {
  if (typeof window === 'undefined' || window.__bffAiWatch) return;
  window.__bffAiWatch = true;
  window.addEventListener('resize', function () { if (document.getElementById('bff-ai')) bffAiPaint(false); });
})();

// 대화 기록 밖을 누르면 닫기 · Esc 로 대화 기록 닫기
(function bffOutside() {
  if (typeof document === 'undefined' || window.__bffOutside) return;
  window.__bffOutside = true;
  document.addEventListener('mousedown', function (e) {
    if (bffHistOpen && !(e.target.closest && e.target.closest('.bff-histwrap'))) { bffHistOpen = false; renderBudgetPage(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && bffHistOpen) { bffHistOpen = false; renderBudgetPage(); }
  });
})();

/* ── 다시 그릴 때 — 목록 · 대화 스크롤 지키기, 바뀌는 줄 칠하기 ────────── */
var bffChatSig = '';
if (typeof renderBudgetPage === 'function') {
  var bffRenderBefore = renderBudgetPage;
  renderBudgetPage = function () {
    var keep = {};
    document.querySelectorAll('#s-budget [data-bff-scroll], #bff-ai [data-bff-scroll]').forEach(function (el) { keep[el.getAttribute('data-bff-scroll')] = el.scrollTop; });
    var r = bffRenderBefore.apply(this, arguments);
    try { bffAfter(keep); } catch (e) { /* 화면에 없으면 무시 */ }
    return r;
  };
}
function bffAfter(keep) {
  var root = document.querySelector('#s-budget .bff');
  if (!root) return;
  var pp = root.querySelector('[data-bff-scroll="pp"]');
  if (pp && keep.pp) pp.scrollTop = keep.pp;
  bffAiPaint(true);
  var chat = document.querySelector('#bff-ai [data-bff-scroll="chat"]');
  if (chat) {
    var last = AGENT_CHAT_FINAL[AGENT_CHAT_FINAL.length - 1] || {};
    var sig = AGENT_CHAT_FINAL.length + '|' + String(last.text || '').length + '|' + bffHistSel;
    if (sig !== bffChatSig && bffChatSig) chat.scrollTop = chat.scrollHeight;        // 새 말이 오면 맨 아래로
    else if (keep.chat !== undefined) chat.scrollTop = keep.chat;
    else chat.scrollTop = bffAgent.sc === null ? chat.scrollHeight : bffAgent.sc;    // 처음 열 때 = 기억한 위치
    bffChatSig = sig;
  }
  bffPaintRows(root);
  if (window.__bffStickTick) window.__bffStickTick();
}
// 상세 표에서 조정안이 바꾸는 줄 — 반영 전 노랑(상태 '제안') · 반영함 연두(상태 '반영함 · 결재 전')
function bffPaintRows(root) {
  var dbody = root.querySelector('.bff-dbody');
  if (!dbody) return;
  var acct = agentAiSheetFinal;
  var rows = Array.prototype.slice.call(dbody.querySelectorAll('table tbody tr, table tr')).filter(function (tr) { return !tr.querySelector('th'); });
  var subHits = {};
  bffPanelItems(acct).forEach(function (x) {
    var p = x.p, picked = !!agentMiniSelFinal[p.id];
    if (!picked) return;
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
  .bff-pcount{font-size:13.5px;color:var(--ink2);white-space:nowrap;margin-left:6px}
  .bff-pcount b{color:var(--prop);font-weight:700}
  .bff-h1 .bff-link{white-space:nowrap}
  .bff-fl{display:inline-flex;align-items:center;gap:8px;font-size:13px;white-space:nowrap}
  .bff-fl .f{font-weight:700;color:var(--ink2)}
  .bff-fl .f.bad{color:var(--bad)}
  .bff-fl .f.ok{color:var(--ok)}
  .bff-fl .f+.f::before{content:"·";color:var(--mute2);margin-right:8px;font-weight:400}
  .bff-mvtag{font-size:12px;font-weight:700;color:var(--ink2);background:#f1f3f6;border-radius:6px;padding:2px 7px;white-space:nowrap}
  .bff-whybox .wh{margin:8px 0 4px}
  .bff-whybox .wh>span{display:block;font-weight:700;color:var(--ink2);margin-bottom:4px}
  .bff-whybox .src{color:var(--mute);font-size:12.5px}
  .bff-link.mute{color:var(--ink2);font-weight:600}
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
  .bff-st.blue .v{color:var(--ok)}
  .bff-st.blue.idle .v{color:var(--ink2)}
  .bff-st.red .v{color:var(--bad)}
  .bff-delta{display:inline-flex;margin-left:6px;font-style:normal;font-size:12px;font-weight:700;color:var(--ok);background:var(--ok-bg);border-radius:6px;padding:1px 7px;vertical-align:1px}
  .bff-gauge{margin-top:16px}
  .bff-gauge .bar{height:8px;border-radius:99px;background:#eef0f3;display:flex;overflow:hidden}
  .bff-gauge .bar i{display:block;height:100%;transition:width .25s ease}
  .bff-gauge .plan{background:#64748b}   /* [12/14] 거의 검정(#111827)이라 막대만 보였음 → 회색 */
  .bff-gauge .bar i+i{box-shadow:inset 2px 0 0 #fff}   /* 회색 · 초록이 밝기가 비슷해 칸 사이 흰 틈으로도 구분 */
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
  .bff-badge{margin-left:auto;font-size:12px;font-weight:700;color:var(--prop);background:var(--prop-bg);border-radius:99px;padding:2px 8px;white-space:nowrap}
  .bff-badge.ok{color:var(--ok);background:var(--ok-bg)}
  .bff-badge{margin-left:2px;padding:0;background:none;border-radius:0;font-weight:600}
  .bff-badge.ok{background:none}
  .bff-st .v,.bff-st .s,.bff-gauge .lg{font-variant-numeric:tabular-nums}
  .bff-cmp{display:flex;align-items:flex-end;gap:clamp(14px,1.6vw,24px);min-width:0}
  .bff-cmp .c{display:flex;flex-direction:column;align-items:flex-start;min-width:0}
  .bff-cmp .ar{font-size:22px;color:var(--mute2);line-height:1;padding-bottom:6px}
  .bff-cmp .after .v{color:var(--ok)}

  .bff-ai{font-size:12.5px;font-weight:600;color:var(--mute)}
  .bff-ai:before{content:'·';margin-right:8px;color:var(--mute2)}
  .bff-src{font-size:12.5px;font-weight:600;color:var(--mute)}
  .bff-src:before{content:'·';margin-right:8px;color:var(--mute2)}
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
  html:has(#s-budget.active .bff){scrollbar-gutter:stable;overflow-anchor:none}

  /* 계정 상세 */
  .bff-detail{padding:0 0 10px;overflow:visible}
  .bff-dh{display:flex;align-items:center;gap:10px;padding:18px 24px;border-bottom:1px solid #eceef2;flex-wrap:wrap}
  .bff-dh b{font-size:16px}
  .bff-dh .num{font-size:14px;font-weight:600;color:var(--mute)}
  .bff-dh .num em{font-style:normal;color:var(--ink);font-weight:700}
  .bff-dh .num i{font-style:normal;font-weight:700;font-size:12.5px;margin-left:4px;color:var(--ok) !important}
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

  /* ── [12/16] 레나님 MAIN SHOW 바탕 ── */
  #s-budget .bff{--acc:#2f5bea;--acc-ink:#1f3fbf;--acc-bg:#eef2ff;--sel:#64748b;   /* [12/16] 고른 탭 · 예산내역 테두리 선 = 위 CP 사용 막대의 「지금 수립」 색(계정색은 색이 너무 많아 보여 안 씀) */--top:56px;--page:#ffffff}
  .bff-hero .bff-h1{flex-wrap:wrap;row-gap:10px}
  .bff-hero .bff-h1 h1{font-size:26px;letter-spacing:-.5px;flex:0 1 auto;min-width:180px}
  .bff-detail.narrow.pp-on .bff-dgrid{grid-template-columns:minmax(0,1fr)}
  .bff-detail.narrow .bff-dside{position:static;order:-1}
  .bff-detail.narrow .bff-dside .bff-pp{max-height:420px}
  .bff-tab{container-type:inline-size}
  @container (max-width:200px){
    .bff-tab .m{font-size:16px !important}
    .bff-tab .m small{display:none}
    .bff-tab .n{flex-wrap:wrap;row-gap:2px}
  }
  @container (max-width:150px){
    .bff-tab .m{font-size:14px !important;letter-spacing:-.3px}
    .bff-tab .bff-badge{padding:1px 5px;font-size:11.5px}
  }
  @container (max-width:118px){
    .bff-tab .m{font-size:12.5px !important;letter-spacing:-.4px}
    .bff-tab .n{font-size:12.5px !important}
  }
  .bff-go{background:var(--acc,#2f5bea)}
  .bff-go:hover{background:#2449c7}
  .bff-pri.sm{height:30px;padding:0 12px;font-size:12.5px;border-radius:7px}
  .bff-btn[disabled]{color:#9aa1ad;background:#f3f4f6;border-color:#e5e7eb;box-shadow:none;cursor:not-allowed}
  .bff-btn .ic,.bff-btn svg{display:inline-flex;flex:none}
  .bff-btn .ic{color:var(--acc,#2f5bea)}
  .bff-cnt2{font-style:normal;min-width:20px;height:20px;border-radius:10px;background:var(--acc,#2f5bea);color:#fff;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;padding:0 6px;line-height:1}

  /* 계정 카드(탭 모양) — 고른 카드가 아래 예산내역 칸과 이어짐 */
  .bff-zone{display:flex;flex-direction:column}
  .bff-tabs{position:sticky;top:var(--top);z-index:40;display:flex;align-items:flex-end;gap:12px;background:var(--page)}
  .bff-tabs::before{content:"";position:absolute;left:-24px;right:-24px;bottom:100%;height:var(--top);background:var(--page);display:none}
  .bff-tabrow{flex:1;min-width:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-items:end}
  .bff-tab{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;text-align:left;cursor:pointer;
    padding:12px 18px 12px;border:1px solid #dde1e8;border-bottom:0;border-radius:14px 14px 0 0;background:#f3f4f7;color:var(--ink2)}
  .bff-tab:hover{background:#eceef3}
  .bff-tab .n{display:flex;align-items:center;gap:6px;font-size:14px;min-width:0;white-space:nowrap}
  .bff-tab .n b{font-weight:700;color:var(--ink)}
  .bff-tab .n .bff-dot{margin-right:0}
  .bff-tab .m{font-size:20px;font-weight:800;letter-spacing:-.4px;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
  .bff-tab .m small{font-size:13px;font-weight:600;color:var(--mute2);margin-left:3px}
  .bff-tab .d{min-height:18px;font-size:12.5px;font-weight:700;white-space:nowrap}
  #s-budget .bff .bff-tab .d em{font-style:normal;color:var(--ok) !important}
  .bff-badge{margin-left:4px;font-size:12px;font-weight:700;color:var(--prop);background:var(--prop-bg);border-radius:99px;padding:2px 8px;white-space:nowrap}
  .bff-badge.ok{color:var(--ok);background:var(--ok-bg)}
  .bff-tab.sel{background:#fff;border:2px solid var(--sel);border-bottom:0;padding:16px 17px 14px;margin-bottom:-2px;z-index:2}
  .bff-tab.sel .m{color:var(--acc-ink)}
  .bff-tabs.home .bff-tab{border-bottom:1px solid #dde1e8;border-radius:14px;margin-bottom:12px;background:#fff}
  .bff-tabs.home .bff-tab:hover{background:#f8f9fb}
  .bff-tabact{display:none;align-items:center;gap:8px;padding-bottom:6px}
  .bff-tabact .bff-save{margin-right:0}
  /* 스크롤하면 작게 줄어 위에 붙음 + 오른쪽 끝에 [저장] [기안 올리기] */
  .bff-tabs.stuck{padding:8px 0 10px;border-bottom:1px solid var(--line);box-shadow:0 8px 14px -12px rgba(16,24,40,.35);align-items:center}
  .bff-tabs.stuck::before{display:block}
  .bff-tabs.stuck .bff-tabrow{align-items:center}
  .bff-tabs.stuck .bff-tab,.bff-tabs.stuck .bff-tab.sel{gap:1px;padding:6px 12px;margin:0;border:1px solid #dde1e8;border-radius:10px;background:#fff}
  .bff-tabs.stuck .bff-tab.sel{border:2px solid var(--sel);padding:5px 11px}
  .bff-tabs.stuck .bff-tab .n{font-size:13px}
  .bff-tabs.stuck .bff-tab .m{font-size:15px}
  .bff-tabs.stuck .bff-tab .m small{display:none}
  .bff-tabs.stuck .bff-tab .d{display:none}
  .bff-tabs.stuck .bff-badge{padding:1px 6px}
  .bff-tabs.stuck .bff-tabact{display:flex;padding-bottom:0}

  /* 계정 예산내역 칸 */
  #s-budget .bff .bff-detail{position:relative;z-index:1;border-radius:16px !important;box-shadow:0 0 0 2px var(--sel),0 1px 3px rgba(16,24,40,.06) !important;padding:0 0 4px}
  .bff-dh{border-bottom:0;padding:18px 22px 12px;gap:12px;align-items:center}
  .bff-dh .tt{display:flex;flex-direction:column;gap:3px;min-width:0}
  #s-budget .bff .bff-dh .tt b{font-size:20px;font-weight:800;color:var(--acc-ink);letter-spacing:-.3px}
  .bff-back{height:34px;padding:0 12px;border:1px solid #d9dce2;border-radius:8px;background:#fff;font-weight:700;font-size:13px;color:var(--ink2);cursor:pointer;white-space:nowrap;flex:none}
  .bff-back:hover{background:#f6f7f9}
  .bff-dgrid{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;padding:0 16px 14px;align-items:start}
  .bff-detail.pp-on .bff-dgrid{grid-template-columns:minmax(0,1fr) clamp(380px,32%,440px)}
  .bff-dmain{min-width:0}
  #s-budget .bff .bff-dbody{margin:0 !important}
  #s-budget .bff .bff-dbody>.agga-col-body.detail{padding:0 0 8px !important}
  .bff-dside{position:sticky;top:calc(var(--top) + var(--bff-tabs-h,60px) + 12px);min-width:0}
  .bff-dside .bff-pp{max-height:calc(100vh - var(--top) - var(--bff-tabs-h,60px) - 28px)}
  .bff-detail .bff-warn{margin:0 22px 12px}

  /* 예산 조정안 칸 */
  .bff-pp{display:flex;flex-direction:column;min-height:0;border:1px solid #dfe3ea;border-radius:14px;background:#fff;overflow:hidden}
  .bff-pph{display:flex;align-items:center;gap:8px;padding:14px 14px 8px 16px}
  .bff-pph .ic{color:var(--acc);display:inline-flex}
  #s-budget .bff .bff-pph b{font-size:16px;font-weight:800;color:var(--acc-ink)}
  .bff-ppbar{display:flex;flex-direction:column;gap:10px;padding:2px 16px 12px;border-bottom:1px solid var(--line2)}
  .bff-ppbar .sws{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px}
  .bff-pph .bff-cnt2{margin-left:-2px}
  .bff-ppbar .cnt{margin-left:auto;font-size:12.5px;color:var(--mute);white-space:nowrap}
  .bff-ppbar .cnt b{color:var(--ink);font-weight:700}
  .bff-ppbar .acts{display:flex;gap:6px;justify-content:flex-end}
  .bff-pp.home{border:0;border-radius:16px}
  .bff-pp.home .bff-pph{padding:20px 24px 6px}
  .bff-pp.home .bff-ppbar{flex-direction:row-reverse;align-items:center;padding:4px 24px 14px}
  .bff-pp.home .bff-ppbar .sws{flex:1}
  .bff-pp.home .bff-ppbar .cnt{margin-left:12px}
  .bff-pp.home .bff-ppl{padding:14px 24px 22px;overflow:visible}
  .bff-sw{display:inline-flex;align-items:center;gap:8px;border:0;background:none;padding:2px 0;font-size:13px;font-weight:600;color:var(--ink2);cursor:pointer;white-space:nowrap}
  .bff-sw i{position:relative;width:36px;height:20px;border-radius:10px;background:#c9d0da;transition:background .15s;flex:none}
  .bff-sw i::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s}
  .bff-sw.on i{background:var(--acc)}
  .bff-sw.on i::after{left:18px}
  .bff-ppl{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:12px;display:flex;flex-direction:column;gap:10px}
  .bff-ppl::-webkit-scrollbar{width:8px}
  .bff-ppl::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:8px}
  .bff-pc2{container-type:inline-size;border:1px solid #e2e5eb;border-radius:12px;padding:12px 14px 8px;background:#fff}
  .bff-pc2.ok{border-color:var(--ok-line);background:#f7fbf9}
  .bff-pc2 .r1{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;min-height:30px;white-space:nowrap}
  .bff-pc2 .r1 .rt{margin-left:auto;display:inline-flex;align-items:center;gap:6px}
  .bff-pc2 .an{display:inline-flex;align-items:center;font-size:13.5px;font-weight:700;color:var(--ink);white-space:nowrap;min-width:0;overflow:hidden}
  .bff-pc2 .an.link{border:0;background:none;padding:0;cursor:pointer;font-family:inherit}
  .bff-pc2 .an.link u{text-decoration:none;color:var(--acc);font-size:12.5px;font-weight:700;margin-left:6px}
  .bff-pc2 .an.link:hover u{text-decoration:underline}
  .bff-tg{font-size:11.5px;font-weight:700;border-radius:99px;padding:1px 8px;border:1px solid #cfc8f6;color:#5443c9;background:#f5f3ff;white-space:nowrap}
  .bff-tg.sim,.bff-tg.manual{border-color:#d9dce2;color:var(--ink2);background:#f6f7f9}
  #s-budget .bff .bff-rtag{margin:0}
  .bff-pc2 .amt{font-size:15px;font-weight:800;white-space:nowrap;margin-right:4px;font-variant-numeric:tabular-nums}
  .bff-pc2 .amt.hint{font-size:12.5px;font-weight:700;color:var(--prop);background:var(--prop-bg);border-radius:6px;padding:2px 8px}
  #s-budget .bff .bff-pc2 .amt.up,#s-budget .bff .bff-pc2 .mv b.up{color:var(--up) !important}
  #s-budget .bff .bff-pc2 .amt.down,#s-budget .bff .bff-pc2 .mv b.down{color:var(--down) !important}
  .bff-pc2 .tt{margin-top:6px;font-size:14px;font-weight:600;color:var(--ink);line-height:1.5}
  .bff-pc2 .mv{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:4px;font-size:13px;color:var(--mute)}
  .bff-pc2 .mv b{font-weight:700}
  .bff-pc2 .mv i{font-style:normal;color:var(--mute2)}
  .bff-pc2 .why{margin-top:4px;font-size:12.5px;color:var(--mute);line-height:1.55}
  .bff-pc2 .why .src{display:inline-block;font-size:11.5px;font-weight:700;color:var(--ink2);border:1px solid #d9dce2;background:#fff;border-radius:4px;padding:0 5px;margin-right:6px;line-height:18px}
  .bff-pc2 .r3{display:flex;align-items:center;gap:6px;margin-top:4px;min-height:30px}
  .bff-pc2 .ask{font-size:13px;font-weight:700;color:var(--ink)}
  .bff-more{border:0;background:none;padding:4px 0;font-family:inherit;font-size:13px;font-weight:700;color:var(--ink2);cursor:pointer}
  .bff-more:hover{color:var(--ink);text-decoration:underline}
  .bff-pc2 .bff-whybox{margin:4px 0 6px}
  .bff-pc2 .bff-opts{margin-top:8px}
  .bff-pc2 .bff-opt{padding:8px 12px}
  .bff-pc2 .bff-opt .pk{flex:none;height:28px;display:inline-flex;align-items:center;padding:0 12px;border-radius:7px;border:1px solid #dfe2e8;background:#fff;font-size:13px;font-weight:600;color:var(--ink2)}
  @container (max-width:520px){ .bff-pc2 .bff-mt .o{display:none} }
  .bff-homecard{padding:0}

  /* AI 에이전트 — 오른쪽에 붙는 칸 · 떠 있는 창(body 에 있음) */
  #bff-ai-btn{position:fixed;top:12px;right:120px;z-index:1200;height:34px;padding:0 14px 0 6px;border-radius:17px;border:1px solid #c9d3f5;background:#fff;color:#1f3fbf;
    font-family:Pretendard,'Malgun Gothic',sans-serif;font-size:13.5px;font-weight:700;display:none;align-items:center;gap:8px;cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.06);white-space:nowrap}
  body:has(#s-budget.active .bff) #bff-ai-btn{display:inline-flex}
  #bff-ai-btn:hover{background:#eef2ff}
  #bff-ai-btn .ic{width:24px;height:24px;border-radius:12px;background:#111827;color:#fff;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
  #bff-ai-btn.on{background:#2f5bea;border-color:#2f5bea;color:#fff}
  #bff-ai-btn.on .ic{background:#fff;color:#2f5bea}
  #bff-ai-btn:focus-visible,#bff-ai button:focus-visible{outline:2px solid #2f5bea;outline-offset:2px}
  #bff-ai{--ink:#111827;--ink2:#374151;--mute:#5f6673;--mute2:#8b929e;--line:#e7e9ee;--line2:#f0f1f4;--blue:#2563eb;--ok:#2f7a5a;--ok-bg:#eef5f1;
    position:fixed;top:52px;right:0;bottom:0;width:var(--bff-ai-w,420px);z-index:1100;display:none;flex-direction:column;background:#fff;border-left:1px solid #dfe3ea;
    font-family:Pretendard,'Malgun Gothic',sans-serif;font-size:14px;color:#111827;box-shadow:-6px 0 18px rgba(15,23,42,.06)}
  body:has(#s-budget.active .bff) #bff-ai.open{display:flex}
  #bff-ai *{box-sizing:border-box}
  #bff-ai.win{right:auto;bottom:auto;border:1px solid #c5ccd6;border-radius:14px;box-shadow:0 18px 48px rgba(15,23,42,.24);z-index:1150;overflow:hidden}
  body.bff-ai-dock:has(#s-budget.active .bff) .main .content{margin-right:calc(var(--bff-ai-w,420px) + 8px) !important}
  body.bff-ai-moving{user-select:none}
  #bff-ai .bff-ai-head{display:flex;align-items:center;gap:6px;padding:10px 12px 10px 18px;border-bottom:1px solid #eceef2;touch-action:none;flex:none}
  #bff-ai.win .bff-ai-head{cursor:move;background:#f6f8fb}
  #bff-ai .bff-ai-head>b{font-size:15.5px;font-weight:800;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #bff-ai .bff-ai-head>button,#bff-ai .bff-ai-head>.bff-histwrap{flex:none}
  #bff-ai .bff-ai-head .bff-btn.sm{padding:0 10px}
  #bff-ai .bff-ai-body{flex:1;min-height:0;display:flex}
  #bff-ai .bff-chat{flex:1;border-radius:0}
  #bff-ai .bff-chat .msgs{padding-top:16px}
  #bff-ai .bff-simbar{padding:10px 20px 0}
  #bff-ai .bff-ai-split{position:absolute;left:-5px;top:0;bottom:0;width:10px;cursor:col-resize;display:flex;align-items:center;justify-content:center}
  #bff-ai .bff-ai-split i{width:4px;height:44px;border-radius:4px;background:#d6d9df}
  #bff-ai .bff-ai-split:hover i{background:#2f5bea}
  #bff-ai.win .bff-ai-split{display:none}
  #bff-ai .bff-ai-grip{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#b9c1cc 50%,#b9c1cc 60%,transparent 60%,transparent 70%,#b9c1cc 70%,#b9c1cc 80%,transparent 80%)}
  #bff-ai:not(.win) .bff-ai-grip{display:none}
  #bff-ai .bff-chat .agcpg{max-width:100%;margin-top:8px}
  #bff-ai .bff-chat .agcpg-row{grid-template-columns:22px minmax(0,1fr) auto;row-gap:2px}
  #bff-ai .bff-chat .agcpg-row span{grid-column:2 / 4}
  #bff-ai .bff-chat .agcpg-row b{grid-column:2;text-align:left;white-space:nowrap}
  #bff-ai .bff-chat .agcpg-row em{grid-column:3;min-width:0;white-space:nowrap}

  /* [12/16 오후] 고른 카드 ↔ 예산내역 이어짐 다시 — 폴더 탭 모양
     고른 카드만 아래 칸에 붙고(같은 테두리 · 같은 흰 바탕), 아래 두 모서리가 둥글게 바깥으로 벌어지며 칸 위 테두리로 이어짐.
     나머지 카드는 선 위에 살짝 떠 있는 회색 카드(선에 닿지 않음) */
  .bff-tabrow{gap:10px}
  .bff-tab{border:0;border-radius:12px;margin-bottom:8px;padding:11px 16px;background:#eef0f4}
  .bff-tab:hover{background:#e5e8ee}
  .bff-tab.sel{border:2px solid var(--sel);border-bottom:0;border-radius:14px 14px 0 0;margin-bottom:-2px;padding:15px 16px 18px;background:#fff;z-index:3}
  .bff-tab.sel:hover{background:#fff}
  .bff-tab.sel::before,.bff-tab.sel::after{content:"";position:absolute;bottom:0;width:12px;height:12px;pointer-events:none}
  /* 곡선 조각: 오른쪽(왼쪽) 끝 2px 가 카드 벽, 아래 2px 가 칸 위 테두리와 정확히 겹치게 — 12px 칸, 링 반지름 10~12px */
  .bff-tab.sel::before{left:-12px;background:radial-gradient(circle at 0 0,transparent 9.6px,var(--sel) 10.2px,var(--sel) 11.6px,#fff 12.2px)}
  .bff-tab.sel::after{right:-12px;background:radial-gradient(circle at 100% 0,transparent 9.6px,var(--sel) 10.2px,var(--sel) 11.6px,#fff 12.2px)}
  .sel-first .bff-tab.sel::before,.sel-last .bff-tab.sel::after{display:none}
  #s-budget .bff .bff-detail{border:2px solid var(--sel) !important;box-shadow:0 1px 3px rgba(16,24,40,.06) !important}
  #s-budget .bff .sel-first .bff-detail{border-top-left-radius:0 !important}
  #s-budget .bff .sel-last .bff-detail{border-top-right-radius:0 !important}
  .bff-tabs.home .bff-tab{border:1px solid #dde1e8;background:#fff}
  .bff-tabs.stuck .bff-tab::before,.bff-tabs.stuck .bff-tab::after{display:none}
  .bff-tabs.stuck .bff-tab{background:#f3f4f7;border:1px solid transparent}
  .bff-tabs.stuck .bff-tab.sel{background:#fff}
  /* [12/16 UX 검토] */
  .bff-pri[disabled]{background:#e5e7eb;color:#6b7280;cursor:not-allowed}   /* 흐린 파랑 + 흰 글자는 고장 · 로딩처럼 보였음 → 회색 바탕 + 읽히는 글자 */
  .bff-draft-hint{margin:6px 0 0;text-align:right;font-size:13px;color:var(--mute)}
  .bff-tabrow{align-items:stretch}            /* 좁을 때 이름이 긴 탭(A/S Cost)만 두 줄이 되어 키가 들쭉날쭉 → 같은 높이 */
  .bff-tabs.stuck .bff-tabrow{align-items:center}
  /* [12/16] 계정 상세의 팝업(구매계획 등록 · 수정 · 월별 계획 등)은 예산내역 칸 안에서 그려짐 → 칸에 z-index 를 주면 팝업이 칸 안에 갇혀
     위에 붙는 계정 탭 줄(z40) 아래로 깔리고 제목이 가려졌음. 칸은 겹침 순서를 만들지 않게(탭은 원래 탭 줄 안에서 위) */
  #s-budget .bff .bff-detail{z-index:auto !important}
  /* [12/16] 계정 상세 팝업을 F안 버튼 · 입력칸 모양으로 — 원래는 빨간 [저장]이 바닥 줄 전체 폭(옆 [닫음]은 ✕ 와 겹쳐 숨김 → 혼자 늘어남),
     [조회] · 고른 분기는 검정. 팝업 코드는 공유 파일이라 F안 안에서만 덮음 */
  #s-budget .bff .agv-pop{border-radius:12px;border-color:var(--line);font-family:inherit}
  #s-budget .bff .agv-pop-head strong{font-size:17px;font-weight:700;color:var(--ink)}
  #s-budget .bff .agv-pop-head span{font-size:13px;color:var(--mute);line-height:1.55}
  #s-budget .bff .agv-pop-foot{justify-content:flex-end;background:#fff;padding:12px 18px}
  #s-budget .bff .agv-pop-foot > button{flex:0 0 auto;width:auto;min-width:88px;height:38px;padding:0 18px;border-radius:8px;font-size:14px;font-weight:700}
  #s-budget .bff .agv-pop-foot > .agv-ok,#s-budget .bff .agv-pop-foot > .agv-submit{order:2;border:0;background:var(--blue);color:#fff}
  #s-budget .bff .agv-pop-foot > .agv-ok:hover,#s-budget .bff .agv-pop-foot > .agv-submit:hover{background:#1d4ed8}
  #s-budget .bff .agv-pop-foot > .agv-cancel{border:1px solid #d1d5db;background:#fff;color:var(--ink2)}
  #s-budget .bff .agv-pop-foot > button:disabled{background:#e5e7eb;color:#6b7280;border-color:#e5e7eb;cursor:not-allowed}
  #s-budget .bff .agv-pop-body input:not([type=checkbox]):not([type=radio]),#s-budget .bff .agv-pop-body select{border-radius:8px;border-color:#d1d5db}
  #s-budget .bff .agv-pop-body input:focus,#s-budget .bff .agv-pop-body select:focus{outline:none;border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,.15)}
  #s-budget .bff .agvp-btn{border:1px solid #d1d5db;background:#fff;color:var(--ink2);font-weight:700}
  #s-budget .bff .agvp-btn:hover{background:#f3f4f6}
  #s-budget .bff .agos-q.on{background:#eff4ff;border-color:var(--blue);color:#1d4ed8}
  `;
  document.head.appendChild(st);
}
