// ════════════════════════════════════════════════════════════════
//  관리자 > 배치 / 스케줄 — [2026.12.02 남주]
//  AS-IS: base-front src/views/admin/batch/ (BatchManagement.vue 탭 = BatchLogs.vue 'Job 스케줄이력' · BatchSettings.vue 'Job 관리', 상세 BatchDetailPopup.vue)
//  수진 admin.js 의 배치 표(admTable('batch'))를 admSectionBody 데코레이터로 덮는다(admin.js 는 고치지 않음).
//  백엔드: its-biz-project-master 에는 배치 코드가 없음(서비스별 배치 서버가 따로 있는 것으로 보임 — 제 해석)
//
//  탭 2개(2026.12.02 — 일별 실행 현황 + 실행 이력을 '실행 현황' 하나로 합침)
//   · 실행 현황: AS-IS 'Job 스케줄이력' 틀(조회 조건 일시 · 상태 · Job명, N개씩 보기, 표) + 일별 실행 현황(현업 요청: 날짜를 특정해 그날 돈 배치)
//     칸 = No · 예정 시각 · Job명 · 상태 · 시작 시간 · 종료 시간 · 소요시간 · JobId. 기간 기본 오늘 하루 · 최대 7일(2026.12.09, AS-IS 1개월) · [‹ 오늘 ›]
//     기간에 오늘 이후 시각이 있으면 예정 · 미실행도. 상시 배치(하루 6번 넘게)는 표에서 빼고 [상시 배치도 보기]를 켜면 아래에 Job별 요약 + [보기]로 한 건씩
//   · Job 관리(AS-IS): 칸 = No · 사용여부 · Job명(아래 설명) · Job Parameter · 스케줄 · 최근 실행 · 최근 상태 — 줄을 누르면 상세
//  AS-IS 버그 · 불편 고침
//   · 스케줄을 비우고 저장하면 사용여부가 말없이 '미사용'이 되던 것 → 칸에서 '스케줄이 없으면 사용할 수 없습니다'로 막음
//   · 상태가 영어 코드(COMPLETED …)로만 보이던 것 → 한글 + 색(코드는 마우스를 올리면), 상세 팝업 탭 이름 'BatchManagement' 등 → 한글
//   · 이력 기간 검사가 달을 하나 밀려 계산하던 것(new Date(연, 월, 일)에 1~12월을 그대로 넣음) · 시작 > 종료를 안 막던 것 → 바르게
//   · [2026.12.02] 서비스구분 칸 · 조회 조건 없앰(남주 — 다른 화면과 같이 서비스 통일). Job명은 전체에서 겹치면 안 됨
//   · STOP · START(스케줄러 · 실행)에 확인창 없음 → 확인창. 오타('상세조희' · '시작 증 오류' · 띄어쓰기) 고침
//  더한 것: 스케줄 cron 옆 읽기 쉬운 글(예: 매일 02:00) · 상시 표시 · '최근 실패 N건'(누르면 그것만) · 페이지 나누기(AS-IS Job 50 · 이력 100) + N개씩 보기
//  바꾼 것: 행삭제 → 저장된 Job 은 지우지 않고 사용여부를 끔(실행 이력이 남아 있는 Job) · 저장 전 새 줄만 [삭제]
//  [2026.12.08] UX 점검 반영
//   · Job 관리 칸 10 → 7개: 설명은 Job명 아래로 · 최근 시작/종료 시간 → '최근 실행' 한 칸(12.07 02:00 · 4초) · 상세조회 칸 빼고 줄 클릭(Job명이 단어 중간에서 끊기던 것)
//   · 실행 현황 시작 · 종료 시간 한 줄: 하루면 시각만, 여러 날이면 '12.07 12:30:00'
//   · 완료 · 실패 · 예정 · 미실행 개수를 누르면 그 상태만(다시 누르면 전체)
//   · 글자 대비(예정 줄 · 회색 글자) · 작은 글자 12px 넘게 · 수정 중 Parameter 칸 '선택' 빼고 · 바뀐 것 0건이면 [저장] 회색
//   · 수정 중에 배치 탭 · 모든 탭 · 브라우저를 닫으면 '저장 안 하고 닫기 / 저장하고 닫기' 확인
//  목업: 실행 결과는 스케줄(cron)로 날짜마다 만들어 보여 줌(같은 날은 늘 같은 결과, 4% 정도 실패). 스케줄을 바꾸면 지난 날 결과도 새 스케줄로 다시 계산됨
// ════════════════════════════════════════════════════════════════

var APB_KEY = 'apb-v1';
var APB_SVC = [['BAS', '기반관리 서비스'], ['ITS', '수주형 서비스'], ['PLF', '플랫폼 서비스'], ['EST', '추정 서비스']];
var APB_ST = { COMPLETED: ['완료', 'green'], FAILED: ['실패', 'red'], STARTED: ['실행 중', 'apb-blue'], STARTING: ['시작 중', 'amber'], PLANNED: ['예정', 'gray'], MISSED: ['미실행', 'gray'] };
var APB_SIZES = [10, 20, 50, 100];
var APB_ALWAYS = 6;            // 하루 이 횟수보다 많이 돌면 '상시'
var APB = { jobs: [], manual: [] };
var APB_TAB = 'job';   // [2026.12.09] 탭 순서 바꿈 — [Job 관리] · [실행 현황], 처음엔 Job 관리
var APB_JQ = { name: '', desc: '', use: '', st: '' }, APB_JD = JSON.parse(JSON.stringify(APB_JQ)), APB_JPG = { page: 1, size: 50 };
var APB_HQ = null, APB_HD = null, APB_HPG = { page: 1, size: 100 }, APB_H_ALWAYS = false;
var APB_ED = null;             // Job 관리 수정 중: { rows, err: { 'key.칸': 메시지 } }
var APB_BUSY = {};             // 두 번 누르기 막기(job id → 시각)

function apbE(s) { return aasE(s); }
function apbZ(n) { return (n < 10 ? '0' : '') + n; }
function apbNow() { var d = new Date(); return d.getFullYear() + '-' + apbZ(d.getMonth() + 1) + '-' + apbZ(d.getDate()) + ' ' + apbZ(d.getHours()) + ':' + apbZ(d.getMinutes()) + ':' + apbZ(d.getSeconds()); }
function apbToday() { return apbNow().slice(0, 10); }
function apbAddDay(d, n) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + apbZ(x.getMonth() + 1) + '-' + apbZ(x.getDate()); }
function apbDays(a, b) { var p = a.split('-'), q = b.split('-'); return Math.round((new Date(+q[0], +q[1] - 1, +q[2]) - new Date(+p[0], +p[1] - 1, +p[2])) / 86400000); }   // 달은 0부터(AS-IS 버그 고침)
function apbHash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function apbPill(code) { var s = APB_ST[code] || [code || '-', 'gray']; return '<span class="adm-pill ' + s[1] + '" title="' + apbE(code || '') + '">' + s[0] + '</span>'; }
function apbAddSec(dt, sec) { var p = dt.split(/[- :]/), x = new Date(+p[0], +p[1] - 1, +p[2], +p[3], +p[4], +(p[5] || 0) + sec); return x.getFullYear() + '-' + apbZ(x.getMonth() + 1) + '-' + apbZ(x.getDate()) + ' ' + apbZ(x.getHours()) + ':' + apbZ(x.getMinutes()) + ':' + apbZ(x.getSeconds()); }
function apbTm(v, one) { return v ? (one ? v.slice(11) : v.slice(5, 10).replace('-', '.') + ' ' + v.slice(11)) : '-'; }   // [2026.12.08] 하루면 시각만, 여러 날이면 월.일 시각 — 한 줄
function apbDur(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60), s = sec % 60, h = Math.floor(m / 60); return h ? h + '시간 ' + (m % 60) + '분' : m ? m + '분 ' + s + '초' : s + '초'; }

// ── cron(초 분 시 일 월 요일 — AS-IS CronValidator 와 같은 6칸, 요일 0~7 · 0과 7 = 일요일) ──
var APB_F = [['초', 0, 59], ['분', 0, 59], ['시', 0, 23], ['일', 1, 31], ['월', 1, 12], ['요일', 0, 7]];
var APB_DOW = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
function apbField(v, i) {
  var f = APB_F[i], out = {}, bad = function (m) { return { err: m || f[0] + '의 값이 유효하지 않습니다. (' + f[1] + '-' + f[2] + ')' }; };
  if (v === '?') return (i === 3 || i === 5) ? { any: true } : bad('\'?\' 는 일 · 요일 칸에만 쓸 수 있습니다.');
  if (v === '*') return { any: true };
  var parts = v.split(',');
  for (var n = 0; n < parts.length; n++) {
    var p = parts[n].toUpperCase().replace(/SUN|MON|TUE|WED|THU|FRI|SAT/g, function (d) { return APB_DOW[d]; });
    var m = /^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(p); if (!m) return bad();
    var a = m[1] === '*' ? f[1] : +m[1], b = m[2] != null ? +m[2] : (m[3] != null || m[1] === '*' ? f[2] : a), st = m[3] != null ? +m[3] : 1;
    if (a < f[1] || a > f[2] || b < f[1] || b > f[2] || a > b) return bad(f[0] + '의 범위가 유효하지 않습니다. (' + f[1] + '-' + f[2] + ')');
    if (st < 1 || st > f[2]) return bad(f[0] + '의 간격이 유효하지 않습니다. (1-' + f[2] + ')');
    for (var x = a; x <= b; x += st) out[i === 5 && x === 7 ? 0 : x] = 1;
  }
  return { set: Object.keys(out).map(Number).sort(function (p, q) { return p - q; }) };
}
function apbCron(expr) {
  var s = String(expr || '').trim(); if (!s) return { err: '스케줄이 없습니다.' };
  var parts = s.split(/\s+/); if (parts.length !== 6) return { err: '올바른 Cron 표현식 형식: 초 분 시 일 월 요일 (6개 필드)' };
  var r = [];
  for (var i = 0; i < 6; i++) { var f = apbField(parts[i], i); if (f.err) return { err: f.err }; r.push(f); }
  return { f: r, raw: parts };
}
function apbHas(f, v) { return f.any || f.set.indexOf(v) >= 0; }
function apbFires(expr, d) {   // 그날 도는 시각 ['HH:MM:SS', …]
  var c = apbCron(expr); if (c.err) return [];
  var p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]), F = c.f;
  if (!apbHas(F[4], dt.getMonth() + 1) || !apbHas(F[3], dt.getDate()) || !apbHas(F[5], dt.getDay())) return [];
  var hs = F[2].any ? range(0, 23) : F[2].set, ms = F[1].any ? range(0, 59) : F[1].set, ss = F[0].any ? [0] : [F[0].set[0]], out = [];
  hs.forEach(function (h) { ms.forEach(function (m) { out.push(apbZ(h) + ':' + apbZ(m) + ':' + apbZ(ss[0])); }); });
  return out;
  function range(a, b) { var o = []; for (var x = a; x <= b; x++) o.push(x); return o; }
}
function apbPerDay(expr) { var c = apbCron(expr); if (c.err) return 0; var h = c.f[2].any ? 24 : c.f[2].set.length, m = c.f[1].any ? 60 : c.f[1].set.length; return h * m; }
function apbAlways(j) { return apbPerDay(j.cron) > APB_ALWAYS; }
function apbCronText(expr) {   // 읽기 쉬운 글
  var c = apbCron(expr); if (c.err) return '';
  var F = c.f, R = c.raw, t = '';
  var days = ['일', '월', '화', '수', '목', '금', '토'];
  var day = !F[5].any ? '매주 ' + (/^\d-\d$/.test(R[5]) || /^[A-Z]{3}-[A-Z]{3}$/i.test(R[5]) ? days[F[5].set[0]] + '~' + days[F[5].set[F[5].set.length - 1]] : F[5].set.map(function (x) { return days[x]; }).join(' · '))
    : !F[3].any ? '매월 ' + F[3].set.join(' · ') + '일' : '매일';
  if (!F[4].any) day = F[4].set.join(' · ') + '월 ' + day.replace('매월 ', '');
  var mStep = /^(\*|0)\/(\d+)$/.exec(R[1]), hStep = /^(\*|0)\/(\d+)$/.exec(R[2]);
  if (F[2].any && mStep) t = mStep[2] + '분마다';
  else if (F[2].any && F[1].set && F[1].set.length === 1) t = F[1].set[0] === 0 ? '매시간 정각' : '매시간 ' + F[1].set[0] + '분';
  else if (hStep && F[1].set && F[1].set.length === 1) t = hStep[2] + '시간마다';
  else if (F[2].set && F[1].set && F[2].set.length * F[1].set.length <= 4) t = [].concat.apply([], F[2].set.map(function (h) { return F[1].set.map(function (m) { return apbZ(h) + ':' + apbZ(m); }); })).join(', ');
  else t = '하루 ' + apbPerDay(expr) + '번';
  if (day === '매일' && /마다$|^매시간/.test(t)) return t;
  return day + ' ' + t;
}

// ── 목업 Job ──
(function apbLoad() {
  var s = null; try { s = JSON.parse(localStorage.getItem(APB_KEY) || 'null'); } catch (e) {}
  if (s && s.jobs) { APB = s; return; }
  var J = [
    // [서비스, Job명, 설명, cron, Parameter, 걸리는 초, Step]
    ['ITS', 'projectAutoCloseJob', '프로젝트 자동 종료(종료일 지난 프로젝트)', '0 0 2 * * ?', '{"closeType":"AUTO"}', 4, ['readProjectStep', 'closeProjectStep']],
    ['ITS', 'laborActualCreateJob', '월마감 인건비 실적 생성', '0 0 3 1 * ?', '{"target":"PREV_MONTH"}', 58, ['readTimesheetStep', 'calcLaborStep', 'writeActualStep']],
    ['ITS', 'erpBudgetSendJob', 'ERP 예산 전송', '0 0 8 * * ?', '', 12, ['readBudgetStep', 'sendErpStep']],
    ['ITS', 'stacSummaryJob', '실적 집계(STAC)', '0 0 1 * * ?', '', 33, ['readActualStep', 'summaryStep']],
    ['ITS', 'poActualReceiveJob', 'PO 실적 수신(구매시스템)', '0 0 * * * ?', '', 6, ['receivePoStep']],
    ['ITS', 'expenseVoucherReceiveJob', '경비 전표 수신(Finance)', '0 30 6,12,18 * * ?', '', 9, ['receiveVoucherStep', 'mapAccountStep']],
    ['BAS', 'orgHrSyncJob', '조직 HR 동기화', '0 0 1 * * ?', '', 21, ['readHrOrgStep', 'mergeOrgStep']],
    ['BAS', 'userHrSyncJob', '사용자 HR 동기화', '0 10 1 * * ?', '', 37, ['readHrUserStep', 'mergeUserStep']],
    ['BAS', 'exchangeRateSyncJob', '환율 동기화(ERP)', '0 30 6 * * MON-FRI', '{"currency":"USD,EUR,JPY,CNY"}', 1, ['receiveRateStep']],
    ['BAS', 'mailSendJob', '메일 발송(대기 메일)', '0 0/10 * * * ?', '', 2, ['sendMailStep']],
    ['BAS', 'codeCacheRefreshJob', '공통코드 캐시 갱신', '0 0/30 * * * ?', '', 1, ['refreshCacheStep']],
    ['BAS', 'logCleanJob', '오래된 로그 정리(1년 지난 것)', '0 0 3 * * SUN', '{"keepDays":365}', 45, ['deleteLogStep']],
    ['PLF', 'platformUsageJob', '플랫폼 사용량 집계', '0 0 4 * * ?', '', 15, ['readUsageStep', 'summaryStep']],
    ['EST', 'estimateRecalcJob', '손익추정 재계산', '0 0 5 * * MON', '', 120, ['readPlanStep', 'recalcStep', 'writeEstimateStep']],
    ['ITS', 'legacyErpLinkJob', '구 ERP 연동(사용 안 함)', '', '', 10, ['legacyStep']],
  ];
  APB.jobs = J.map(function (x, n) { return { id: n + 1, use: !!x[3], svc: x[0], name: x[1], desc: x[2], cron: x[3], param: x[4], dur: x[5], steps: x[6], sched: !!x[3], stopAt: '' }; });
  APB.manual = [];
})();
function apbPersist() { try { localStorage.setItem(APB_KEY, JSON.stringify(APB)); } catch (e) {} }
function apbJob(id) { return APB.jobs.find(function (j) { return j.id === id; }); }

// ── 실행 결과(목업: 스케줄로 날짜마다 만듦) ──
function apbRunsOn(d, opt) {   // { job, plan: 'HH:MM:SS'|'수동', status, start, end, sec, execId, manual }
  opt = opt || {}; var now = apbNow(), out = [];
  APB.jobs.forEach(function (j) {
    if (!j.use || !j.cron) return;
    var fires = apbFires(j.cron, d);
    fires.forEach(function (t, k) {
      var at = d + ' ' + t;
      if (j.stopAt && at >= j.stopAt) { if (opt.withPlan) out.push({ job: j, plan: t, status: 'MISSED', start: '', end: '', sec: 0, execId: '' }); return; }
      if (at > now) { if (opt.withPlan) out.push({ job: j, plan: t, status: 'PLANNED', start: '', end: '', sec: 0, execId: '' }); return; }
      var h = apbHash(j.id + '|' + at), sec = Math.max(1, Math.round(j.dur * (0.8 + (h % 40) / 100)));
      var failed = h % 100 < 4, st = failed ? 'FAILED' : 'COMPLETED', end = apbAddSec(at, failed ? Math.max(1, Math.round(sec / 3)) : sec);
      if (end > now) { st = 'STARTED'; end = ''; }
      out.push({ job: j, plan: t, status: st, start: at, end: end, sec: end ? (failed ? Math.round(sec / 3) : sec) : 0, execId: String(j.id * 1000000 + apbDays('2026-01-01', d) * 1000 + k), fail: failed });
    });
  });
  APB.manual.forEach(function (m) { if (m.start.slice(0, 10) === d) { var j = apbJob(m.jobId); if (j) out.push({ job: j, plan: '수동', status: m.status, start: m.start, end: m.end, sec: m.sec, execId: m.execId, manual: true, param: m.param }); } });
  return out;
}
function apbLast(j) {   // 최근 실행(오늘부터 31일 거꾸로)
  for (var n = 0; n <= 31; n++) {
    var d = apbAddDay(apbToday(), -n), r = apbRunsOn(d).filter(function (x) { return x.job === j; });
    if (r.length) return r.sort(function (a, b) { return a.start < b.start ? 1 : -1; })[0];
  }
  return null;
}
function apbSteps(run) {
  var j = run.job, h = apbHash(run.execId || run.start), n = j.steps.length;
  return j.steps.map(function (s, i) {
    var last = i === n - 1, cnt = 50 + (h + i * 97) % 1200, fail = run.status === 'FAILED' && last, going = run.status === 'STARTED' && last;
    var st = fail ? 'FAILED' : going ? 'STARTED' : 'COMPLETED';
    return { name: s, status: st, exit: fail ? 'FAILED' : going ? 'EXECUTING' : 'COMPLETED', start: run.start ? apbAddSec(run.start, Math.round(run.sec * i / n)) : '', end: going || !run.end ? '' : apbAddSec(run.start, Math.round(run.sec * (i + 1) / n)),
      r: cnt, w: fail ? 0 : cnt - (h % 7), c: fail ? 0 : Math.ceil(cnt / 100), msg: fail ? 'ERP 응답 지연(timeout)' : '' };
  });
}

// ── 공통 ──
function apbTab(t) { if (APB_ED && t !== 'job') { admToast('수정 중입니다. [저장] 또는 [취소] 뒤에 옮겨 주세요.'); return; } APB_TAB = t; asiteRender(); }
function apbPager(fn, page, last) {
  last = Math.max(1, last || 1);   // [2026.12.23] 1쪽뿐이어도 쪽 번호는 늘 보임(숨기지 않음)
  var btn = function (n, label, dis, on, title) { return '<button class="abd-pg' + (on ? ' on' : '') + '"' + (dis ? ' disabled' : ' onclick="' + fn + '(' + n + ')"') + (title ? ' title="' + title + '"' : '') + '>' + label + '</button>'; };
  var from = Math.max(1, Math.min(page - 2, last - 4)), to = Math.min(last, from + 4), nums = '';
  for (var n = from; n <= to; n++) nums += btn(n, n, false, n === page);
  return '<div class="abd-pager">' + btn(1, '«', page === 1, false, '처음') + btn(page - 1, '‹', page === 1, false, '이전') + nums + btn(page + 1, '›', page === last, false, '다음') + btn(last, '»', page === last, false, '마지막') + '</div>';
}
function apbSizeSel(fn, cur) { return '<label class="abd-size"><select onchange="' + fn + '(this.value)">' + APB_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === cur ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label>'; }
function apbSel(id, opts, cur, on, all, cls) { return '<select class="' + (cls || 'adm-filter') + '"' + (id ? ' id="' + id + '"' : '') + ' onchange="' + on + '">' + (all ? '<option value="">전체</option>' : '') + opts.map(function (o) { return '<option value="' + apbE(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + apbE(o[1]) + '</option>'; }).join('') + '</select>'; }

// ════ ① 실행 현황 (AS-IS 'Job 스케줄이력' + 일별 실행 현황을 합침 — 2026.12.02 남주) ════
// 실행 이력 틀(조회 조건 · N개씩 보기 · 표) 그대로. 기간에 오늘 이후 시각이 있으면 예정 · 미실행도 함께.
// 상시 배치는 기본으로 표에서 빼고, [상시 배치도 보기]를 켜면 표 아래에 Job별 요약(일별 실행 현황에서 가져옴)
var APB_HMAX = 7;   // [2026.12.09] 실행 현황 조회 기간 최대 7일(시작 · 끝 포함, AS-IS 는 1개월) — 달력에서 막음
// [2026.12.10 남주] 탭을 열어도 저절로 조회하지 않음(APB_HQ = null 이면 안내만) · 일시는 분 단위(시작 00:00 ~ 끝 23:59 기본)
function apbHDef() { var t = apbToday(); return { from: t, ft: '00:00', to: t, tt: '23:59', st: '', name: '' }; }
// [2026.12.10] 시각 칸 — 24시간 HH:MM 글자 칸(브라우저 time 칸은 '오전 12:00'처럼 보여 헷갈림). '930' → 09:30, '9' → 09:00, 틀리면 원래 값으로
function apbHm(el, onOk) {
  var v = String(el.value || '').replace(/\D/g, ''), h, m;
  if (v.length <= 2) { h = +v; m = 0; } else if (v.length === 3) { h = +v.slice(0, 1); m = +v.slice(1); } else { h = +v.slice(0, 2); m = +v.slice(2, 4); }
  if (!v || h > 23 || m > 59) { admToast('시각은 00:00 ~ 23:59 로 입력해 주세요. (예: 09:30)'); el.value = el.getAttribute('data-old') || ''; return; }
  el.value = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; el.setAttribute('data-old', el.value); onOk(el.value);
}
function apbHFull(q) { return q.ft === '00:00' && q.tt === '23:59'; }   // 시각을 안 좁혔는지(하루 전체)
function apbHSet(k, v) { APB_HD[k] = v; }
function apbHSearch() {
  var q = APB_HD;
  if (!q.from || !q.to) { admToast('일시를 선택해 주세요.'); return; }
  if (!q.ft || !q.tt) { admToast('시각을 입력해 주세요.'); return; }
  if (q.from + ' ' + q.ft > q.to + ' ' + q.tt) { admToast('시작 일시가 종료 일시보다 뒤입니다.'); return; }
  if (apbDays(q.from, q.to) + 1 > APB_HMAX) { admToast('기간은 최대 ' + APB_HMAX + '일까지 조회할 수 있습니다.'); return; }   // [2026.12.09] 달력에서도 막음(aasRange)
  APB_HQ = JSON.parse(JSON.stringify(q)); APB_HPG.page = 1; asiteRender();
}
function apbHReset() { APB_HD = apbHDef(); APB_HQ = null; APB_HPG.page = 1; asiteRender(); }   // [2026.12.10] 초기화 = 조건만 처음으로(조회는 안 함)
function apbHDay(n) {   // 하루씩: 0 = 오늘 하루, -1 · 1 = 지금 기간 길이만큼 앞 · 뒤
  var q = APB_HQ, len = apbDays(q.from, q.to) + 1;
  var r = n === 0 ? { from: apbToday(), to: apbToday(), ft: '00:00', tt: '23:59' } : { from: apbAddDay(q.from, n * len), to: apbAddDay(q.to, n * len), ft: q.ft, tt: q.tt };   // [오늘] = 오늘 하루 전체, ‹ › = 시각은 그대로
  ['from', 'to', 'ft', 'tt'].forEach(function (k) { APB_HD[k] = APB_HQ[k] = r[k]; }); APB_HPG.page = 1; asiteRender();
}
function apbHSt(s) { var v = APB_HQ.st === s ? '' : s; APB_HQ.st = APB_HD.st = v; APB_HPG.page = 1; asiteRender(); }
function apbHAlways(on) { APB_H_ALWAYS = !!on; asiteRender(); }
function apbHGo(n) { APB_HPG.page = n; asiteRender(); }
function apbHSize(v) { APB_HPG.size = Number(v) || 100; APB_HPG.page = 1; asiteRender(); }
function apbRuns(q) {   // [2026.12.10] 시작 일시 ~ 종료 일시(분 단위) 안의 것만
  var lo = q.from + ' ' + (q.ft || '00:00'), hi = q.to + ' ' + (q.tt || '23:59'), out = [];
  for (var x = q.from; x <= q.to; x = apbAddDay(x, 1)) out = out.concat(apbRunsOn(x, { withPlan: true }).map(function (r) { r.day = x; return r; }));
  return out.filter(function (r) { var t = apbAt(r).slice(0, 16); return t >= lo && t <= hi; });
}
function apbAt(r) { return r.start || (r.day + ' ' + r.plan); }
function apbWd(d) { return ['일', '월', '화', '수', '목', '금', '토'][new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay()]; }
function apbHistHtml() {
  if (!APB_HD) APB_HD = apbHDef();
  var d = APB_HD;
  var search = '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>일시 <span class="req">*</span></label><div class="apb-range"><input type="date" class="aco-in" value="' + d.from + '"' + aasRange('from', d.from, d.to, APB_HMAX) + ' onchange="apbHSet(\'from\',this.value);aasRangeSync(this)"><input class="aco-in apb-tin" maxlength="5" inputmode="numeric" placeholder="00:00" value="' + d.ft + '" data-old="' + d.ft + '" title="시작 시각 — 24시간, 분 단위(예: 09:30)" onchange="apbHm(this,function(v){apbHSet(\'ft\',v)})"><span>~</span><input type="date" class="aco-in" value="' + d.to + '"' + aasRange('to', d.from, d.to, APB_HMAX) + ' onchange="apbHSet(\'to\',this.value);aasRangeSync(this)"><input class="aco-in apb-tin" maxlength="5" inputmode="numeric" placeholder="23:59" value="' + d.tt + '" data-old="' + d.tt + '" title="종료 시각 — 24시간, 분 단위(예: 18:00)" onchange="apbHm(this,function(v){apbHSet(\'tt\',v)})"></div></div>'
    + '<div class="aas-sf"><label>상태</label>' + apbSel('', [['COMPLETED', '완료'], ['FAILED', '실패'], ['STARTED', '실행 중'], ['STARTING', '시작 중'], ['PLANNED', '예정'], ['MISSED', '미실행']], d.st, "apbHSet('st',this.value)", true) + '</div>'
    + '<div class="aas-sf"><label>Job명</label><input class="adm-search" value="' + apbE(d.name) + '" oninput="apbHSet(\'name\',this.value)" onkeydown="if(event.key===\'Enter\')apbHSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="apbHReset()">초기화</button><button class="adm-btn pri" onclick="apbHSearch()">조회</button></div></div>';
  if (!APB_HQ) return search + '<div class="apb-wait">일시(분 단위, 최대 ' + APB_HMAX + '일)를 정하고 <b>[조회]</b>를 누르면 실행 현황이 나옵니다.</div>';
  var q = APB_HQ, one = q.from === q.to, w = String(q.name || '').trim().toLowerCase();
  var byName = function (j) { return !w || j.name.toLowerCase().indexOf(w) >= 0; };
  var all = apbRuns(q).filter(function (r) { return byName(r.job); });
  var normal = all.filter(function (r) { return r.manual || !apbAlways(r.job); }), always = all.filter(function (r) { return !r.manual && apbAlways(r.job); });
  var list = normal.filter(function (r) { return !q.st || r.status === q.st; }).sort(function (a, b) { var x = apbAt(a), y = apbAt(b); return x < y ? 1 : x > y ? -1 : 0; });
  var lp = Math.max(1, Math.ceil(list.length / APB_HPG.size)); if (APB_HPG.page > lp) APB_HPG.page = lp;
  var st = (APB_HPG.page - 1) * APB_HPG.size, part = list.slice(st, st + APB_HPG.size);
  var cnt = function (arr, s) { return arr.filter(function (r) { return r.status === s; }).length; };
  var alwaysJobs = APB.jobs.filter(function (j) { return j.use && j.cron && apbAlways(j) && byName(j); });
  var body = part.length ? part.map(function (r, n) {
    var open = ' onclick="apbOpen(' + r.job.id + (r.execId ? ',\'' + r.execId + '\',\'' + r.day + '\'' : '') + ')" style="cursor:pointer"';
    return '<tr' + open + ' class="' + (r.status === 'FAILED' ? 'apb-fail' : r.status === 'PLANNED' || r.status === 'MISSED' ? 'apb-plan' : '') + '"><td class="num adm-muted">' + (st + n + 1) + '</td>'
      + '<td class="apb-time">' + (one ? '' : '<span class="apb-dd">' + r.day.slice(5).replace('-', '.') + ' (' + apbWd(r.day) + ')</span>') + (r.manual ? '<span class="adm-tag">수동</span>' : r.plan.slice(0, 5)) + '</td>'
      + '<td><b class="apb-jn">' + apbE(r.job.name) + '</b><div class="adm-muted apb-jd">' + apbE(r.job.desc) + '</div></td>'
      + '<td>' + apbPill(r.status) + (r.status === 'MISSED' ? '<div class="adm-muted apb-jd">스케줄러 중지</div>' : '') + '</td><td class="adm-muted apb-tm"' + (r.start ? ' title="' + apbE(r.start) + '"' : '') + '>' + apbE(apbTm(r.start, one)) + '</td><td class="adm-muted apb-tm"' + (r.end ? ' title="' + apbE(r.end) + '"' : '') + '>' + apbE(apbTm(r.end, one)) + '</td>'
      + '<td class="num">' + (r.end ? apbDur(r.sec) : '-') + '</td><td class="adm-code">' + apbE(r.execId || '-') + '</td></tr>';
  }).join('') : aasEmpty(8, q.st ? '이 상태인 배치가 없습니다.' : '이 기간에 도는 배치가 없습니다.');
  var nav = '<span class="apb-nav"><button class="adm-btn sm" onclick="apbHDay(-1)" title="앞 기간">‹</button><button class="adm-btn sm" onclick="apbHDay(0)" title="오늘 하루만">오늘</button><button class="adm-btn sm" onclick="apbHDay(1)" title="뒤 기간">›</button></span>';
  var period = apbHFull(q) ? (one ? q.from + ' (' + apbWd(q.from) + ')' + (q.from === apbToday() ? ' · 오늘' : '') : q.from + ' ~ ' + q.to)
    : one ? q.from + ' (' + apbWd(q.from) + ') ' + q.ft + ' ~ ' + q.tt : q.from + ' ' + q.ft + ' ~ ' + q.to + ' ' + q.tt;
  var chip = function (s, label, cls) {   // [2026.12.08] 누르면 그 상태만(다시 누르면 전체)
    var c = cnt(normal, s), on = q.st === s;
    return '<button class="apb-mc' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '"' + (c || on ? ' onclick="apbHSt(\'' + s + '\')" title="' + (on ? '다시 누르면 전체' : label + '만 보기') + '"' : ' disabled') + '>' + label + ' <b>' + c + '</b></button>';
  };
  var sums = '<span class="apb-mini">' + chip('COMPLETED', '완료', 'ok') + chip('FAILED', '실패', 'ng') + (cnt(normal, 'PLANNED') || q.st === 'PLANNED' ? chip('PLANNED', '예정') : '') + (cnt(normal, 'MISSED') || q.st === 'MISSED' ? chip('MISSED', '미실행') : '') + '</span>';
  var alw = '';
  if (APB_H_ALWAYS) {
    alw = '<div class="apb-subh"><b>상시 배치</b> <span class="adm-muted">하루 ' + APB_ALWAYS + '번 넘게 도는 배치 — 너무 많아 Job별로 묶어 보여 줍니다. [보기]로 한 건씩</span></div>'
      + '<table class="adm-table aas-table apb-table"><thead><tr><th>Job명</th><th>스케줄</th><th class="num">' + (one ? '이날' : '기간') + '</th><th class="num">완료</th><th class="num">실패</th><th class="num">예정</th><th>최근 실행</th><th style="text-align:center">실행 목록</th></tr></thead><tbody>'
      + (alwaysJobs.length ? alwaysJobs.map(function (j) {
        var rs = always.filter(function (r) { return r.job === j; }), past = rs.filter(function (r) { return r.start; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; }), f = cnt(rs, 'FAILED');
        return '<tr' + (f ? ' class="apb-fail"' : '') + '><td><b class="apb-jn">' + apbE(j.name) + '</b><div class="adm-muted apb-jd">' + apbE(j.desc) + '</div></td><td>' + apbE(apbCronText(j.cron)) + '</td>'
          + '<td class="num">' + aasMoney(rs.length) + '회</td><td class="num">' + aasMoney(cnt(rs, 'COMPLETED')) + '</td><td class="num">' + (f ? '<b class="apb-red">' + f + '</b>' : 0) + '</td><td class="num adm-muted">' + aasMoney(cnt(rs, 'PLANNED') + cnt(rs, 'MISSED')) + '</td>'
          + '<td>' + (past[0] ? apbPill(past[0].status) + ' <span class="adm-muted">' + (one ? '' : past[0].start.slice(5, 10).replace('-', '.') + ' ') + past[0].start.slice(11, 16) + '</span>' : '<span class="adm-muted">-</span>') + '</td>'
          + '<td style="text-align:center"><button class="adm-btn sm" onclick="apbAlwaysList(' + j.id + ')">보기</button></td></tr>';
      }).join('') : aasEmpty(8, '상시 배치가 없습니다.')) + '</tbody></table>';
  }
  return search
    + '<div class="adm-toolbar aas-bar">' + nav + '<span class="aas-cnt">검색결과 <b>' + list.length + '</b>건 <span class="adm-muted">· ' + period + '</span></span>' + sums
    + '<label class="apb-toggle apb-toggle-sm" title="하루 ' + APB_ALWAYS + '번 넘게 도는 배치(예: 매시간 · N분마다)"><input type="checkbox"' + (APB_H_ALWAYS ? ' checked' : '') + ' onchange="apbHAlways(this.checked)"><span class="apb-sw"></span>상시 배치도 보기 <span class="adm-muted">(' + alwaysJobs.length + '개)</span></label>'
    + '<span class="aas-sp"></span>' + apbSizeSel('apbHSize', APB_HPG.size) + '</div>'
    + '<table class="adm-table aas-table apb-table"><colgroup><col style="width:48px"><col style="width:' + (one ? 76 : 128) + 'px"><col><col style="width:96px"><col style="width:' + (one ? 100 : 140) + 'px"><col style="width:' + (one ? 100 : 140) + 'px"><col style="width:84px"><col style="width:92px"></colgroup>'
    + '<thead><tr><th class="num">No</th><th>예정 시각</th><th>Job명</th><th>상태</th><th>시작 시간</th><th>종료 시간</th><th class="num">소요시간</th><th>JobId</th></tr></thead><tbody>' + body + '</tbody></table>'
    + apbPager('apbHGo', APB_HPG.page, lp) + alw
    + '<div class="adm-note">※ 탭을 열어도 저절로 조회하지 않습니다 — 일시를 정하고 [조회]. 일시는 분 단위(기본 00:00 ~ 23:59), 기간은 최대 7일(AS-IS 는 1개월). [‹ 오늘 ›]으로 하루(또는 지금 기간 길이)씩 옮깁니다. 기간에 오늘 이후 시각이 있으면 아직 안 돈 배치도 \'예정\'으로, 스케줄러를 멈춰 안 돈 것은 \'미실행\'으로 함께 보입니다. [지금 실행]으로 돌린 것은 \'수동\'.<br>'
    + '※ 상시 배치(하루 ' + APB_ALWAYS + '번 넘게 — 매시간 · N분마다)는 너무 많아 표에서 뺍니다. [상시 배치도 보기]를 켜면 표 아래에 Job별 요약으로 보이고, [보기]로 한 건씩 봅니다. 줄을 누르면 상세(실행 정보 · Step).</div>';
}
// 상시 배치 한 Job 의 실행 목록(조회 기간 안) — 팝업
var APB_AL = null;   // { id, page, st }
function apbAlwaysList(id) { APB_AL = { id: id, page: 1, st: '' }; apbAlwaysRender(); }
function apbAlwaysGo(n) { APB_AL.page = n; apbAlwaysRender(); }
function apbAlwaysSt(s) { APB_AL.st = APB_AL.st === s ? '' : s; APB_AL.page = 1; apbAlwaysRender(); }
function apbAlwaysRender() {
  var j = apbJob(APB_AL.id), q = APB_HQ; if (!j) return;
  var rs = apbRuns(q).filter(function (r) { return r.job === j && r.start; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
  var fail = rs.filter(function (r) { return r.status === 'FAILED'; }).length;
  var list = APB_AL.st ? rs.filter(function (r) { return r.status === APB_AL.st; }) : rs, size = 50;
  var lp = Math.max(1, Math.ceil(list.length / size)); if (APB_AL.page > lp) APB_AL.page = lp;
  var st = (APB_AL.page - 1) * size, part = list.slice(st, st + size);
  var pg = '<div class="abd-pager">' + ['«', '‹', '›', '»'].map(function (b, i) { var n = [1, APB_AL.page - 1, APB_AL.page + 1, lp][i], dis = (i < 2 && APB_AL.page === 1) || (i > 1 && APB_AL.page === lp); return '<button class="abd-pg"' + (dis ? ' disabled' : ' onclick="apbAlwaysGo(' + n + ')"') + '>' + b + '</button>'; }).join('') + '<span class="adm-muted apb-pgt">' + APB_AL.page + ' / ' + lp + '쪽</span></div>';   // [2026.12.23] 1쪽뿐이어도 쪽 번호는 늘 보임(숨기지 않음)
  admModal('<div class="adm-modal wide apb-modal"><div class="adm-modal-head"><b>상시 배치 실행 목록 — ' + apbE(j.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="apb-pbody"><div class="apb-alh"><span>' + apbE(j.desc) + ' · ' + apbE(apbCronText(j.cron)) + ' · ' + q.from + (q.from === q.to ? '' : ' ~ ' + q.to) + ' · <b>' + aasMoney(rs.length) + '회</b></span><span class="aas-sp"></span>'
    + (fail ? '<button class="apb-sum failed' + (APB_AL.st === 'FAILED' ? ' on' : '') + '" onclick="apbAlwaysSt(\'FAILED\')">실패만 <b>' + fail + '</b></button>' : '<span class="adm-muted">실패 없음</span>') + '</div>'
    + '<table class="adm-table aas-table apb-table"><thead><tr><th class="num">No</th><th>시작 시간</th><th>종료 시간</th><th>상태</th><th class="num">소요시간</th><th>JobId</th></tr></thead><tbody>'
    + (part.length ? part.map(function (r, n) {
      return '<tr class="' + (r.status === 'FAILED' ? 'apb-fail' : '') + '" style="cursor:pointer" onclick="apbOpen(' + j.id + ',\'' + r.execId + '\',\'' + r.day + '\')"><td class="num adm-muted">' + (st + n + 1) + '</td><td>' + apbE(r.start) + '</td><td class="adm-muted">' + apbE(r.end || '-') + '</td><td>' + apbPill(r.status) + '</td><td class="num">' + (r.end ? apbDur(r.sec) : '-') + '</td><td class="adm-code">' + apbE(r.execId) + '</td></tr>';
    }).join('') : aasEmpty(6, '이 기간에 실행이 없습니다.')) + '</tbody></table>' + pg + '</div>'
    + '<div class="adm-modal-foot"><span class="adm-muted">줄을 누르면 그 실행의 상세</span><span class="aas-sp"></span><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

// ════ ② Job 관리 ════
function apbJSet(k, v) { APB_JD[k] = v; }
function apbJSearch() { APB_JQ = JSON.parse(JSON.stringify(APB_JD)); APB_JPG.page = 1; asiteRender(); }
function apbJReset() { APB_JQ = { name: '', desc: '', use: '', st: '' }; APB_JD = JSON.parse(JSON.stringify(APB_JQ)); APB_JPG.page = 1; asiteRender(); }
function apbJFail() { APB_JD = { name: '', desc: '', use: '', st: 'FAILED' }; apbJSearch(); }
function apbJGo(n) { APB_JPG.page = n; asiteRender(); }
function apbJSize(v) { APB_JPG.size = Number(v) || 50; APB_JPG.page = 1; asiteRender(); }
function apbJobHtml() {
  if (APB_ED) return apbJobEditHtml();
  var q = APB_JQ, last = {};
  APB.jobs.forEach(function (j) { last[j.id] = apbLast(j); });
  var has = function (v, w) { return !w || String(v || '').toLowerCase().indexOf(w.trim().toLowerCase()) >= 0; };
  var rows = APB.jobs.filter(function (j) {
    var l = last[j.id];
    return has(j.name, q.name) && has(j.desc, q.desc) && (!q.use || String(j.use) === q.use) && (!q.st || (l && l.status === q.st));
  });
  var fail = APB.jobs.filter(function (j) { return last[j.id] && last[j.id].status === 'FAILED'; }).length;
  var lp = Math.max(1, Math.ceil(rows.length / APB_JPG.size)); if (APB_JPG.page > lp) APB_JPG.page = lp;
  var st = (APB_JPG.page - 1) * APB_JPG.size, part = rows.slice(st, st + APB_JPG.size);
  var body = part.length ? part.map(function (j, n) {
    var l = last[j.id], lr = l ? l.start.slice(5, 10).replace('-', '.') + ' ' + l.start.slice(11, 16) + ' · ' + (l.end ? apbDur(l.sec) : '실행 중') : '';
    return '<tr class="apb-row' + (j.use ? '' : ' aas-ended') + '" onclick="apbOpen(' + j.id + ')" title="눌러서 상세조회"><td class="num adm-muted">' + (st + n + 1) + '</td><td style="text-align:center">' + (j.use ? '<span class="adm-pill green">사용</span>' : '<span class="adm-pill gray">미사용</span>') + '</td>'
      + '<td><b class="apb-jn">' + apbE(j.name) + '</b><div class="adm-muted apb-jd">' + apbE(j.desc || '-') + '</div></td><td class="apb-param" title="' + apbE(j.param) + '">' + (j.param ? '<code>' + apbE(j.param) + '</code>' : '<span class="adm-muted">-</span>') + '</td>'
      + '<td>' + (j.cron ? '<code class="apb-cron">' + apbE(j.cron) + '</code><div class="apb-ct">' + apbE(apbCronText(j.cron)) + (apbAlways(j) ? ' <span class="apb-always">상시</span>' : '') + (j.use && !j.sched ? ' <span class="apb-stop">스케줄러 중지</span>' : '') + '</div>' : '<span class="adm-muted">-</span>') + '</td>'
      + '<td class="apb-lr"' + (l ? ' title="시작 ' + apbE(l.start) + (l.end ? ' · 종료 ' + apbE(l.end) : '') + '"' : '') + '>' + (l ? apbE(lr) : '<span class="adm-muted">-</span>') + '</td>'
      + '<td>' + (l ? apbPill(l.status) : '<span class="adm-muted">-</span>') + '</td></tr>';
  }).join('') : aasEmpty(7);
  var search = '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>Job명</label><input class="adm-search" value="' + apbE(APB_JD.name) + '" oninput="apbJSet(\'name\',this.value)" onkeydown="if(event.key===\'Enter\')apbJSearch()"></div>'
    + '<div class="aas-sf"><label>설명</label><input class="adm-search" value="' + apbE(APB_JD.desc) + '" oninput="apbJSet(\'desc\',this.value)" onkeydown="if(event.key===\'Enter\')apbJSearch()"></div>'
    + '<div class="aas-sf"><label>사용여부</label>' + apbSel('', [['true', '사용'], ['false', '미사용']], APB_JD.use, "apbJSet('use',this.value)", true) + '</div>'
    + '<div class="aas-sf"><label>최근상태</label>' + apbSel('', [['COMPLETED', '완료'], ['FAILED', '실패'], ['STARTED', '실행 중'], ['STARTING', '시작 중']], APB_JD.st, "apbJSet('st',this.value)", true) + '</div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="apbJReset()">초기화</button><button class="adm-btn pri" onclick="apbJSearch()">조회</button></div></div>';
  return search
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + APB.jobs.length + '건</span></span>'
    + (fail ? '<button class="abd-chip red abd-chipbtn" onclick="apbJFail()" title="최근 상태가 실패인 Job 만">최근 실패 ' + fail + '건</button>' : '')
    + '<span class="aas-sp"></span>' + apbSizeSel('apbJSize', APB_JPG.size) + '<button class="adm-btn pri" onclick="apbEdit()">수정</button></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table apb-table apb-jobs"><colgroup><col style="width:44px"><col style="width:72px"><col><col style="width:260px"><col style="width:190px"><col style="width:170px"><col style="width:84px"></colgroup><thead><tr><th class="num">No</th><th style="text-align:center">사용여부</th><th>Job명</th><th>Job Parameter</th><th>스케줄</th><th>최근 실행</th><th>최근 상태</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + apbPager('apbJGo', APB_JPG.page, lp)
    + '<div class="adm-note">※ 스케줄은 cron 6칸(초 분 시 일 월 요일)이고, 아래에 읽기 쉬운 글로 보입니다. <span class="apb-always">상시</span> = 하루 ' + APB_ALWAYS + '번 넘게 도는 배치. 다른 탭에서는 기본으로 빼고 봅니다.<br>'
    + '※ [수정]에서 사용여부 · Job명 · Job Parameter · 스케줄 · 설명을 고치고 Job 을 추가합니다. 저장된 Job 은 지우지 않고 사용여부를 끕니다(실행 이력이 남아 있음). 줄을 누르면 상세 — 스케줄러 중지 / 시작 · 지금 실행도 거기서.</div>';
}
// [2026.12.09] Job명은 직접 치지 않고 배치 서버에 등록된 Job(Spring Bean) 목록에서 고름 — Bean 으로 등록된 Job 만 돌 수 있음(현업)
//   백엔드에서 목록을 받아 옴(새 API — 문서 11). 목업: 지금 Job 들 + 아직 화면에 안 넣은 Job 몇 개. legacyErpLinkJob 은 Bean 에서 빠진 예
var APB_BEANS = ['projectAutoCloseJob', 'laborActualCreateJob', 'erpBudgetSendJob', 'stacSummaryJob', 'poActualReceiveJob', 'expenseVoucherReceiveJob', 'orgHrSyncJob', 'userHrSyncJob',
  'exchangeRateSyncJob', 'mailSendJob', 'codeCacheRefreshJob', 'logCleanJob', 'platformUsageJob', 'estimateRecalcJob',
  'budgetMonthCloseJob', 'erpVoucherSendJob', 'mailRetryJob', 'fileTempCleanJob', 'stacMonthlySummaryJob'];
function apbNameSel(r, k, m) {   // 다른 줄이 이미 쓰는 Job 은 빼고, 이 줄의 지금 값은 남김
  // [2026.12.09 남주] 저장된 Job 은 Job명을 못 바꿈(실행 이력이 그 이름에 붙어 있음) — 글자로만. 새로 추가한 줄만 드롭다운
  if (!r._new) return '<span class="apb-name-lock mono" title="저장된 Job 은 Job명을 바꿀 수 없습니다">' + apbE(r.name) + '</span>';
  var used = APB_ED.rows.filter(function (x) { return x !== r && x.name; }).map(function (x) { return x.name; });
  var list = APB_BEANS.filter(function (b) { return used.indexOf(b) < 0; });
  var out = r.name && APB_BEANS.indexOf(r.name) < 0 ? '<option value="' + apbE(r.name) + '" selected>' + apbE(r.name) + ' (등록 안 된 Job)</option>' : '';
  return '<select id="apb-' + k + '-name" class="aco-in mono apb-name-sel' + (m ? ' apr-bad' : '') + '" onchange="apbEdSet(\'' + k + '\',\'name\',this.value,this)">'
    + (r.name ? '' : '<option value="" selected>Job 고르기</option>') + out
    + list.map(function (b) { return '<option value="' + b + '"' + (r.name === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>';
}
// 수정
function apbKeyOf(r) { return r._new ? 'n' + r._new : 'j' + r.id; }
function apbEdit() { APB_ED = { rows: JSON.parse(JSON.stringify(APB.jobs)), err: {}, seq: 0 }; asiteRender(); }
function apbEdCancel() { APB_ED = null; asiteRender(); }
function apbEdAdd() { APB_ED.seq++; APB_ED.rows.unshift({ _new: APB_ED.seq, id: 0, use: true, name: '', desc: '', cron: '', param: '', dur: 10, steps: ['mainStep'], sched: true, stopAt: '' }); asiteRender(); setTimeout(function () { var el = document.getElementById('apb-n1-name'); if (el) el.focus(); }, 30); }
function apbEdDrop(k) { APB_ED.rows = APB_ED.rows.filter(function (r) { return apbKeyOf(r) !== k; }); asiteRender(); }
function apbEdRow(k) { return APB_ED.rows.find(function (r) { return apbKeyOf(r) === k; }); }
function apbEdOrig(r) { return r._new ? null : apbJob(r.id); }
function apbEdSet(k, f, v, el) {
  var r = apbEdRow(k); if (!r) return; r[f] = f === 'use' ? !!v : v;
  delete APB_ED.err[k + '.' + f]; if (f === 'cron' || f === 'use') delete APB_ED.err[k + '.use'];
  if (el && el.type !== 'checkbox' && el.tagName !== 'SELECT') {
    el.classList.remove('apr-bad'); var er = el.parentNode.querySelector('.apr-err'); if (er) er.remove();
    var o = apbEdOrig(r); el.parentNode.classList.toggle('apr-chg', !!o && String(o[f]) !== String(r[f]));
    if (f === 'cron') { var t = document.getElementById('apb-ct-' + k); if (t) t.textContent = apbCron(v).err ? (String(v).trim() ? '형식 확인 필요' : '') : apbCronText(v); }
    var n = apbDirty(), c = document.getElementById('apb-ed-cnt'), sv = document.getElementById('apb-ed-save'); if (c) c.textContent = n; if (sv) sv.disabled = !n;
  } else asiteRender();
}
function apbDirty() { return APB_ED ? APB_ED.rows.filter(function (r) { var o = apbEdOrig(r); return !o || ['use', 'name', 'desc', 'cron', 'param'].some(function (f) { return String(o[f]) !== String(r[f]); }); }).length : 0; }
function apbJsonErr(s) {   // AS-IS validateJSON 과 같은 규칙
  if (!String(s || '').trim()) return '';
  if (String(s).trim() === '{}') return '빈 객체({})는 허용되지 않습니다.';
  try { var p = JSON.parse(s); if (typeof p !== 'object' || p === null || Array.isArray(p)) return '올바른 객체 형식이 아닙니다. {} 형식이어야 합니다.'; } catch (e) { return 'JSON 형식이 아닙니다. 예: {"key":"value"}'; }
  return '';
}
function apbEdCheck() {   // 입력 검사 — 틀린 칸이 있으면 표시하고 false
  var err = {};
  APB_ED.rows.forEach(function (r) {
    var k = apbKeyOf(r); r.name = String(r.name || '').trim(); r.cron = String(r.cron || '').trim();
    if (!r.name) err[k + '.name'] = 'Job명을 골라 주세요.';
    else if (APB_BEANS.indexOf(r.name) < 0 && (r._new || String((apbEdOrig(r) || {}).name) !== r.name)) err[k + '.name'] = '배치 서버에 등록된 Job 이 아닙니다.';
    else if (APB_ED.rows.some(function (x) { return x !== r && String(x.name).trim() === r.name; })) err[k + '.name'] = '같은 Job명이 있습니다.';
    var je = apbJsonErr(r.param); if (je) err[k + '.param'] = je;
    if (r.cron) { var c = apbCron(r.cron); if (c.err) err[k + '.cron'] = c.err; }
    if (r.use && !r.cron) err[k + '.use'] = '스케줄이 없으면 사용할 수 없습니다.';   // AS-IS 는 말없이 미사용으로 바꿈
  });
  if (Object.keys(err).length) { APB_ED.err = err; asiteRender(); admToast('입력 내용을 확인해 주세요.'); return false; }
  return true;
}
function apbEdSave() {
  if (!apbEdCheck()) return;
  var n = apbDirty();
  if (!n) { APB_ED = null; asiteRender(); admToast('수정 및 추가한 BATCH JOB 이 없습니다.'); return; }
  var add = APB_ED.rows.filter(function (r) { return r._new; }).length;
  aasConfirm('배치 관리 저장', 'BATCH JOB <b>' + n + '건</b>이 저장됩니다.' + (add ? ' (추가 ' + add + '건)' : '') + '<br>진행하시겠습니까?<br><span class="adm-muted">스케줄 · 사용여부를 바꾸면 다음 실행부터 바뀝니다.</span>', '저장', 'apbEdSaveDo()');
}
function apbEdSaveDo() {
  var id = Math.max.apply(null, APB.jobs.map(function (j) { return j.id; }).concat([0]));
  var n = apbDirty();
  APB.jobs = APB_ED.rows.map(function (r) { if (r._new) { r.id = ++id; delete r._new; } return r; })
    .sort(function (a, b) { return a.id - b.id; });
  APB_ED = null; apbPersist(); admCloseModal(); asiteRender(); admToast('저장했습니다. (' + n + '건)');
}
function apbJobEditHtml() {
  var E = APB_ED.err;
  var inp = function (r, f, ph, cls) {
    var k = apbKeyOf(r), m = E[k + '.' + f], o = apbEdOrig(r), chg = o && String(o[f]) !== String(r[f]);
    return '<td class="' + (chg ? 'apr-chg' : '') + '"><input id="apb-' + k + '-' + f + '" class="aco-in' + (cls ? ' ' + cls : '') + (m ? ' apr-bad' : '') + '" value="' + apbE(r[f] || '') + '" placeholder="' + (ph || '') + '" oninput="apbEdSet(\'' + k + '\',\'' + f + '\',this.value,this)">'
      + (f === 'cron' ? '<div class="apb-ct" id="apb-ct-' + k + '">' + apbE(r.cron && !apbCron(r.cron).err ? apbCronText(r.cron) : '') + '</div>' : '') + (m ? '<div class="apr-err">' + m + '</div>' : '') + '</td>';
  };
  var rows = APB_ED.rows.map(function (r, n) {
    var k = apbKeyOf(r), o = apbEdOrig(r), mu = E[k + '.use'];
    return '<tr class="' + (r._new ? 'aco-new' : '') + '"><td class="num adm-muted">' + (r._new ? '새' : n + 1) + '</td>'
      + '<td class="' + (o && o.use !== r.use ? 'apr-chg' : '') + '" style="text-align:center"><label class="aco-use"><input type="checkbox"' + (r.use ? ' checked' : '') + ' onclick="apbEdSet(\'' + k + '\',\'use\',this.checked,this)"> 사용</label>' + (mu ? '<div class="apr-err">' + mu + '</div>' : '') + '</td>'
      + (function () { var m = E[k + '.name'], ch = o && o.name !== r.name; return '<td class="' + (ch ? 'apr-chg' : '') + '">' + apbNameSel(r, k, m) + (m ? '<div class="apr-err">' + m + '</div>' : '') + '</td>'; })() + inp(r, 'param', '', 'mono') + inp(r, 'cron', '0 0 2 * * ?', 'mono') + inp(r, 'desc', '')
      + '<td style="text-align:center">' + (r._new ? '<button class="adm-btn sm del" onclick="apbEdDrop(\'' + k + '\')">삭제</button>' : '<span class="adm-muted" title="저장된 Job 은 지우지 않고 사용여부를 끕니다">-</span>') + '</td></tr>';
  }).join('');
  return '<div class="adm-toolbar aas-bar aco-edbar"><b>수정 중</b><span>표에서 고친 뒤 [저장]을 누르세요. 저장된 Job 은 지우지 않고 사용을 끕니다.</span><span class="aas-sp"></span>'
    + '<span class="adm-muted">바뀐 것 <b id="apb-ed-cnt">' + apbDirty() + '</b>건</span><button class="adm-btn" onclick="apbEdAdd()">＋ Job 추가</button>'
    + '<button class="adm-btn" onclick="apbEdCancel()">취소</button><button id="apb-ed-save" class="adm-btn pri" onclick="apbEdSave()"' + (apbDirty() ? '' : ' disabled') + '>저장</button></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table apb-table apb-ed"><colgroup><col style="width:36px"><col style="width:84px"><col style="width:250px"><col style="width:260px"><col style="width:180px"><col><col style="width:60px"></colgroup><thead><tr><th class="num">No</th><th style="text-align:center">사용여부 <span class="req">*</span></th><th>Job명 <span class="req">*</span></th><th>Job Parameter</th><th>스케줄 (초 분 시 일 월 요일)</th><th>설명</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<div class="adm-note">※ 스케줄 예: <code>0 0 2 * * ?</code> 매일 02:00 · <code>0 0/10 * * * ?</code> 10분마다 · <code>0 30 6 * * MON-FRI</code> 평일 06:30. 칠 때마다 아래에 읽기 쉬운 글이 바뀝니다. Job Parameter 는 비우거나 JSON 객체({"key":"value"}).<br>※ Job명은 [＋ Job 추가]한 줄에서만, 배치 서버에 등록된 Job 중에서 고릅니다(이미 다른 줄에 있는 Job 은 목록에서 빠짐). 저장된 Job 의 Job명은 바꿀 수 없습니다.</div>';
}

// ════ 상세 팝업 (AS-IS 탭 'BatchManagement' · 'JOB상세' · 'STEP상세' → 배치 정보 · 실행 상세 · Step) ════
var APB_POP = null;   // { id, execId, day, tab }
function apbOpen(id, execId, day) { APB_POP = { id: id, execId: execId || '', day: day || '', tab: execId ? 'run' : 'info' }; apbPopRender(); }
function apbPopTab(t) { APB_POP.tab = t; apbPopRender(); }
function apbPopRun() {
  var j = apbJob(APB_POP.id); if (!j) return null;
  if (APB_POP.execId) { var r = apbRunsOn(APB_POP.day).find(function (x) { return x.execId === APB_POP.execId; }); if (r) return r; }
  return apbLast(j);
}
function apbPopRender() {
  var j = apbJob(APB_POP.id); if (!j) return;
  var run = apbPopRun(), t = APB_POP.tab;
  var dl = function (rows) { return '<div class="aas-dl aas-dl-pop">' + rows.map(function (d) { return '<div class="aas-dt">' + d[0] + '</div><div class="aas-dd">' + d[1] + '</div>'; }).join('') + '</div>'; };
  var tabs = '<div class="aas-tabs apb-ptabs">' + [['info', '배치 정보'], ['run', '실행 상세'], ['step', 'Step']].map(function (x) { return '<button class="aas-tab' + (t === x[0] ? ' on' : '') + '" onclick="apbPopTab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  var body = '', btns = '';
  if (t === 'info') {
    body = dl([['Job 명', '<b>' + apbE(j.name) + '</b>'], ['스케줄', j.cron ? '<code>' + apbE(j.cron) + '</code> · ' + apbE(apbCronText(j.cron)) + (apbAlways(j) ? ' <span class="apb-always">상시</span>' : '') : '-'],
      ['스케줄러 실행여부', j.use && j.cron ? (j.sched ? '<b class="apb-green">● 실행중</b>' : '<b class="apb-red">● 중지</b> <span class="adm-muted">' + apbE(j.stopAt) + '</span>') : '<span class="adm-muted">-</span>'],
      ['Job Parameter', j.param ? '<code>' + apbE(j.param) + '</code>' : '-'], ['설명', apbE(j.desc || '-')], ['사용여부', j.use ? '사용' : '미사용'],
      ['최근 상태', run ? apbPill(run.status) : '-'], ['최근 Job 실행 ID', apbE(run ? run.execId : '-')], ['최근 시작 시간', apbE(run ? run.start : '-')], ['최근 종료 시간', apbE(run && run.end ? run.end : '-')]]);
    if (j.use && j.cron) btns = j.sched ? '<button class="adm-btn aas-danger-o" onclick="apbSched(false)">스케줄러 중지</button>' : '<button class="adm-btn pri" onclick="apbSched(true)">스케줄러 시작</button>';
  } else if (t === 'run') {
    body = run ? dl([['Job 명', '<b>' + apbE(j.name) + '</b>'], ['Job 실행 ID', apbE(run.execId)], ['시작', apbE(run.start)], ['종료', apbE(run.end || '-')], ['소요시간', run.end ? apbDur(run.sec) : '-'],
      ['상태', apbPill(run.status)], ['종료 상태', apbE(run.status === 'STARTED' ? 'EXECUTING' : run.status)], ['실행 구분', run.manual ? '수동([지금 실행])' : '스케줄 ' + apbE(run.plan.slice(0, 5))], ['Job Parameter', (run.param || j.param) ? '<code>' + apbE(run.param || j.param) + '</code>' : '-'],
      ['결과 메시지', run.status === 'FAILED' ? '<b class="apb-red">ERP 응답 지연(timeout)</b>' : '-']])
      : '<div class="aco-none">최근 한 달 안에 실행된 BATCH JOB 이 없습니다.</div>';
    body += '<div class="apb-runbox"><label>지금 실행할 Job Parameter <span class="adm-muted">(비우면 Job 기본값)</span></label><input id="apb-run-param" class="aco-in mono" placeholder="' + apbE(j.param || '{"key":"value"}') + '"></div>';
    btns = (run && run.status === 'STARTED' ? '<button class="adm-btn aas-danger-o" onclick="apbStop()">실행 중지</button>' : '') + '<button class="adm-btn pri" onclick="apbStart()">지금 실행</button>';
  } else {
    var steps = run ? apbSteps(run) : [];
    body = steps.length ? '<div class="apb-steps"><table class="adm-table aas-table"><thead><tr><th class="num">번호</th><th>Step 명</th><th>상태</th><th>종료 상태</th><th>시작</th><th>종료</th><th class="num" title="읽은 건수">읽기</th><th class="num" title="쓴 건수">쓰기</th><th class="num" title="커밋 횟수">커밋</th><th>결과 메시지</th></tr></thead><tbody>'
      + steps.map(function (s, n) { return '<tr><td class="num adm-muted">' + (n + 1) + '</td><td><code>' + apbE(s.name) + '</code></td><td>' + apbPill(s.status) + '</td><td class="adm-muted">' + s.exit + '</td><td class="adm-muted">' + apbE(s.start.slice(11) || '-') + '</td><td class="adm-muted">' + apbE(s.end.slice(11) || '-') + '</td><td class="num">' + aasMoney(s.r) + '</td><td class="num">' + aasMoney(s.w) + '</td><td class="num">' + s.c + '</td><td>' + (s.msg ? '<b class="apb-red">' + apbE(s.msg) + '</b>' : '-') + '</td></tr>'; }).join('')
      + '</tbody></table></div><div class="adm-muted apb-steph">실행 ID ' + apbE(run.execId) + ' · ' + apbE(run.start) + '</div>' : '<div class="aco-none">최근 한 달 안에 실행된 BATCH JOB 이 없습니다.</div>';
    btns = run ? '<button class="adm-btn" onclick="apbPopRender();admToast(\'Step 을 새로 불러왔습니다.\')">새로고침</button>' : '';
  }
  admModal('<div class="adm-modal wide apb-modal"><div class="adm-modal-head"><b>배치 상세 — ' + apbE(j.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>' + tabs
    + '<div class="apb-pbody">' + body + '</div><div class="adm-modal-foot">' + btns + '<span class="aas-sp"></span><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
function apbBusy(id, sec) { var t = Date.now(); if (APB_BUSY[id] && t - APB_BUSY[id] < sec * 1000) { admToast('잠시 후 시도해 주세요.'); return true; } APB_BUSY[id] = t; return false; }
function apbSched(on) {
  var j = apbJob(APB_POP.id);
  aasConfirm(on ? '스케줄러 시작' : '스케줄러 중지', '[' + apbE(j.name) + '] 스케줄러를 ' + (on ? '시작' : '중지') + '하시겠습니까?' + (on ? '' : '<br><span class="adm-muted">다음 예정 시각부터 돌지 않습니다(일별 실행 현황에 \'미실행\'). 지금 돌고 있는 실행은 멈추지 않습니다.</span>'), on ? '시작' : '중지', 'apbSchedDo(' + (on ? 'true' : 'false') + ')');
}
function apbSchedDo(on) {
  var j = apbJob(APB_POP.id); if (apbBusy('s' + j.id, 1)) return;
  j.sched = on; j.stopAt = on ? '' : apbNow(); apbPersist(); asiteRender();
  admToast('[' + j.name + '] 스케줄러가 ' + (on ? '시작' : '중지') + '되었습니다.'); apbPopRender();
}
function apbStart() {
  var j = apbJob(APB_POP.id), p = String((document.getElementById('apb-run-param') || {}).value || '').trim(), e = apbJsonErr(p);
  if (e) { admToast(e); return; }
  aasConfirm('지금 실행', '[' + apbE(j.name) + '] 배치를 지금 실행하시겠습니까?' + (p ? '<br>Job Parameter: <code>' + apbE(p) + '</code>' : '') + '<br><span class="adm-muted">스케줄과 상관없이 한 번 돌립니다.</span>', '실행', 'apbStartDo(' + JSON.stringify(p).replace(/"/g, '&quot;') + ')');
}
function apbStartDo(p) {
  var j = apbJob(APB_POP.id); if (apbBusy('r' + j.id, 5)) { return; }
  var st = apbNow(), sec = Math.max(1, Math.round(j.dur)), id = String(9000000 + APB.manual.length + 1);
  APB.manual.push({ jobId: j.id, start: st, end: apbAddSec(st, sec), sec: sec, status: 'COMPLETED', execId: id, param: p || j.param });
  apbPersist(); APB_POP.execId = id; APB_POP.day = st.slice(0, 10); APB_POP.tab = 'run'; asiteRender(); apbPopRender();
  admToast('[' + j.name + '] 배치가 완료되었습니다. (목업: 바로 완료)');
}
function apbStop() {
  var j = apbJob(APB_POP.id);
  aasConfirm('실행 중지', '[' + apbE(j.name) + '] 지금 돌고 있는 실행을 멈추시겠습니까?<br><span class="adm-muted">처리 중이던 건은 중간까지만 반영될 수 있습니다(제 해석).</span>', '중지', 'apbStopDo()');
}
function apbStopDo() { var j = apbJob(APB_POP.id); admCloseModal(); admToast('[' + j.name + '] STOP 되었습니다. (목업: 상태는 바뀌지 않음)'); }

// [2026.12.08] Job 관리 수정 중 저장 안 한 변경 확인 — 결재라인과 같은 방식.
//   고친 내용(APB_ED)은 메모리에 있어 다른 메뉴로 옮겨 가도 남음(묻지 않음). 사라지는 경우만 물음:
//   배치 탭 닫기 · 모든 탭 닫기(admin.js adminCloseTab · adminClearTabs 를 데코레이터로 감쌈) · 브라우저 탭 닫기 / 새로고침(beforeunload)
function apbEdDirty() { return !!APB_ED && apbDirty() > 0; }
function apbAskClose(how, id) {
  admModal('<div class="adm-modal apb-modal-s" style="width:460px"><div class="adm-modal-head"><b>저장하지 않은 변경</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">배치 / 스케줄 Job 관리에 저장하지 않은 변경이 <b>' + apbDirty() + '건</b> 있습니다.<br><span class="adm-muted">저장하지 않고 닫으면 고친 내용이 사라집니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button>'
    + '<button class="adm-btn" onclick="apbCloseNow(\'' + how + '\',' + id + ',false)">저장 안 하고 닫기</button>'
    + '<button class="adm-btn pri" onclick="apbCloseNow(\'' + how + '\',' + id + ',true)">저장하고 닫기</button></div></div>');
}
function apbCloseNow(how, id, save) {
  admCloseModal();
  if (save) { if (!apbEdCheck()) return; apbEdSaveDo(); } else APB_ED = null;
  if (how === 'all') apbClearTabsBefore(); else apbCloseTabBefore(id);
}
var apbCloseTabBefore = typeof adminCloseTab === 'function' ? adminCloseTab : function () {};
var apbClearTabsBefore = typeof adminClearTabs === 'function' ? adminClearTabs : function () {};
if (typeof adminCloseTab === 'function') adminCloseTab = function (id) {
  var t = (typeof adminTabs !== 'undefined' ? adminTabs : []).find(function (x) { return x.id === id; });
  if (t && t.key === 'batch' && apbEdDirty() && adminTabs.length > 1) { apbAskClose('one', id); return; }
  apbCloseTabBefore(id);
};
if (typeof adminClearTabs === 'function') adminClearTabs = function () {
  if (apbEdDirty() && (typeof adminTabs !== 'undefined' ? adminTabs : []).some(function (x) { return x.key === 'batch'; })) { apbAskClose('all', 0); return; }
  apbClearTabsBefore();
};
window.addEventListener('beforeunload', function (e) { if (apbEdDirty()) { e.preventDefault(); e.returnValue = ''; } });

// ── 화면 ──
function apbHtml() {
  var tabs = '<div class="aas-tabs">' + [['job', 'Job 관리'], ['run', '실행 현황']].map(function (t) { return '<button class="aas-tab' + (APB_TAB === t[0] ? ' on' : '') + '" onclick="apbTab(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
  return '<div class="apb-wrap">' + tabs + (APB_TAB === 'job' ? apbJobHtml() : apbHistHtml()) + '</div>';
}
(function apbRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'batch' ? apbHtml() : before(key); };
  var sec = (typeof ADMIN_SECTIONS !== 'undefined' ? ADMIN_SECTIONS : []).find(function (s) { return s.key === 'batch'; });
  if (sec) { sec.desc = '날짜별로 그날 돈 · 돌 배치를 보고, Job 의 스케줄(cron) · 사용여부를 관리하며, 실행 이력과 Step 결과를 봅니다.'; sec.src = '배치 서버(서비스별) 실행 정보 · 관리자 설정 (AS-IS 배치 관리)'; }
})();

(function apbStyle() {
  if (document.getElementById('apb-style')) return;
  var st = document.createElement('style'); st.id = 'apb-style';
  st.textContent = ''
    + '.adm-pill.apb-blue{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}.apb-red{color:#b80022}.apb-green{color:#167a4a}'
    + '.apb-table td{vertical-align:middle}.apb-jn{font-family:ui-monospace,Consolas,monospace;font-size:12.5px;color:#0f172a}.apb-jd{font-size:12px;margin-top:2px}'
    + '.apb-time{font-weight:800;font-size:13.5px;color:#0f172a;font-variant-numeric:tabular-nums}.apb-fail td{background:#fff7f7}.apb-plan td{color:#64748b}.apb-plan .apb-jn{color:#475569}'
    + '.apb-daybar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px;margin:0 0 10px;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;background:#f8fafc}'
    + '.apb-date{width:150px}.apb-dayt{font-size:15px;color:#0f172a;margin:0 6px}'
    + '.apb-toggle{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#334155;cursor:pointer;user-select:none}.apb-toggle input{display:none}'
    + '.apb-sw{position:relative;width:34px;height:20px;border-radius:999px;background:#cbd5e1;transition:.15s}.apb-sw:after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:.15s;box-shadow:0 1px 2px rgba(0,0,0,.2)}'
    + '.apb-toggle input:checked+.apb-sw{background:var(--sk-blue,#2563eb)}.apb-toggle input:checked+.apb-sw:after{left:16px}.apb-toggle-sm{margin-left:12px;font-size:12.5px}'
    + '.apb-sums{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 10px}.apb-sumh{font-size:12px;margin-left:6px}'
    + '.apb-sum{border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:999px;padding:5px 12px;font-family:inherit;font-size:12.5px;font-weight:700;color:#475569;cursor:pointer}.apb-sum b{margin-left:3px}.apb-sum:disabled{opacity:.45;cursor:default}'
    + '.apb-sum.completed b{color:#167a4a}.apb-sum.failed b{color:#b80022}.apb-sum.started b{color:#1d4ed8}.apb-sum.on{background:#0f172a;color:#fff;border-color:#0f172a}.apb-sum.on b{color:#fff}'
    + '.apb-subh{margin:18px 0 8px;font-size:13.5px}.apb-nav{display:inline-flex;gap:4px;margin-right:10px}.apb-dd{display:block;font-size:12.5px;font-weight:600;color:#64748b}'
    + '.apb-mini{display:inline-flex;gap:6px;margin-left:12px}'
    + '.apb-mc{border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:999px;padding:3px 11px;font-family:inherit;font-size:13px;font-weight:700;color:#334155;cursor:pointer}.apb-mc b{margin-left:2px}.apb-mc:hover:not(:disabled){border-color:#94a3b8}'
    + '.apb-mc.ok b{color:#167a4a}.apb-mc.ng b{color:#b80022}.apb-mc.on{background:#0f172a;color:#fff;border-color:#0f172a}.apb-mc.on b{color:#fff}.apb-mc:disabled{cursor:default;color:#64748b;background:#f8fafc}'
    + '.apb-alh{display:flex;align-items:center;gap:8px;margin:4px 0 10px;font-size:13px;color:#334155}.apb-pgt{align-self:center;margin-left:8px;font-size:12px}'
    + '.apb-name-lock{display:block;padding:7px 2px;font-size:13.5px;color:#334155;overflow-wrap:anywhere}.apb-jobs{table-layout:fixed}.apb-jobs .apb-jn{overflow-wrap:anywhere}.apb-row{cursor:pointer}.apb-row:hover td{background:#f8fafc}.apb-jobs td{padding-left:8px;padding-right:8px}.apb-jobs th{padding-left:8px;padding-right:8px;white-space:nowrap}.apb-nw{white-space:nowrap}.apb-cron{white-space:nowrap}.apb-param{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.apb-param code,.apb-cron{font-size:12.5px;background:#eef2f7;padding:2px 5px;border-radius:5px;color:#334155}'
    + '.apb-ct{font-size:12px;color:#475569;margin-top:3px}.apb-tm,.apb-lr{white-space:nowrap;font-variant-numeric:tabular-nums}'
    + '.apb-always{display:inline-block;padding:0 6px;border-radius:999px;background:#ede9fe;color:#6d28d9;font-size:12px;font-weight:800}.apb-stop{display:inline-block;padding:0 6px;border-radius:999px;background:#fdecec;color:#b80022;font-size:12px;font-weight:800}'
    + '.apb-ed{table-layout:fixed}.apb-ed td{vertical-align:top;padding-top:7px;padding-bottom:7px}.apb-ed .aco-in{width:100%}.aco-in.mono{font-family:ui-monospace,Consolas,monospace;font-size:12.5px}.apb-esel{height:32px;padding:0 6px;background:#fff;cursor:pointer}'
    + '.apb-ed th{white-space:nowrap}.apb-ed .apr-err{font-size:12.5px}.apb-ed select.aco-in{height:32px;background:#fff;cursor:pointer}'
    + '.apb-wrap .adm-muted,.apb-wrap .adm-note,.apb-modal .adm-muted,.apb-modal-s .adm-muted{color:#475569}.apb-wrap .adm-pill.gray,.apb-modal .adm-pill.gray{color:#475569}.apb-wrap .abd-chip{font-size:12.5px}.apb-wrap .aas-table tr.aas-ended td{color:#64748b}'
    + '.apb-range{display:flex;align-items:center;gap:6px}.apb-range input{width:150px}.apb-range input.apb-tin{width:72px;text-align:center;font-variant-numeric:tabular-nums}'
    + '.apb-wait{padding:48px 16px;text-align:center;color:#475569;font-size:14px;border:1px dashed var(--sk-border-strong,#cbd5e1);border-radius:10px;background:#fff}'
    + '.apb-modal{width:880px;max-width:calc(100vw - 32px)}.apb-ptabs{margin:10px 20px 0}.apb-pbody{padding:6px 20px 12px;max-height:62vh;overflow:auto}'
    + '.apb-runbox{margin-top:12px;padding:10px 12px;border:1px dashed #bfdbfe;border-radius:10px;background:#f8fbff}.apb-runbox label{display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px}.apb-runbox input{width:100%}'
    + '.apb-steps{overflow:auto}.apb-steps .adm-pill,.apb-table .adm-pill{white-space:nowrap}.apb-steph{font-size:12px;margin-top:6px}'
    + '.aco-in{padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}.aco-in.apr-bad{border-color:#dc2626}.apr-err{color:#dc2626;font-size:11.5px;font-weight:700;margin-top:3px;white-space:normal}'
    + '.apr-chg,.apb-ed td.apr-chg{background:#fef9c3!important}.aco-new td{background:#f0f9ff}.aco-use{display:inline-flex;align-items:center;gap:5px;font-size:13px;white-space:nowrap;cursor:pointer;padding-top:5px}'
    + '.aco-edbar{gap:10px;padding:10px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:13.5px;margin-bottom:10px}'
    + '.abd-chip{display:inline-flex;align-items:center;margin-left:10px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:800;background:#eef2f7;color:#475569;border:1px solid #dbe2ea}.abd-chip.red{background:#fdecec;color:#b80022;border-color:#f5c2c0}.abd-chipbtn{cursor:pointer;font-family:inherit}'
    + '.abd-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}.abd-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.abd-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}.abd-pg:disabled{opacity:.4;cursor:default}'
    + '.abd-size select{height:34px;padding:0 10px;margin-right:8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-family:inherit;font-size:13px;color:#334155;background:#fff;cursor:pointer}';
  document.head.appendChild(st);
})();
