// ════════════════════════════════════════
//  관리자 > 메일 관리 > [메일링리스트] · [메일 템플릿] 탭        작성: 남주
// ════════════════════════════════════════
//
// AS-IS 「메일발송 관리」(base-front src/views/admin/postbox)는 탭 3개(메일발송 관리 · 템플릿관리 · 발송이력)다.
// 목업에는 발송이력(admin-mail.js, 수진)만 있어 나머지 둘을 옮긴다.
//   · MailingList.vue      → 메일링리스트(mailing): 어떤 이벤트에 · 누구에게 · 어떤 템플릿으로 보낼지
//   · TemplateManagement.vue → 메일 템플릿(mailtpl): 제목 · 내용
// admin.js · admin-mail.js 는 고치지 않고, 뒤에 로드되어 ADMIN_SECTIONS 에 두 화면을 넣고 admSectionBody 를 감싼다.
// 메뉴 묶음(admin-menu-group.js)이 이 두 키를 '메일 관리' 탭(+ 발송 현황)으로 보여 준다.
//
// AS-IS 와 다르게 한 것
//   · 그리드 행추가 · 바로 입력 → 등록/수정 팝업(목업 어드민 공통 방식)
//   · 발송형식은 AS-IS 선택지(이벤트 수신 시 · 수동)만. 코드에만 남은 '예약(발송주기)' 경로는 선택지에 없어 뺌
//   · [전송]은 AS-IS 처럼 수동 줄에서만, 수신자 검사 → "전송 하시겠습니까?" 확인 → 목업 토스트
//
// [2026.12.02 남주] 메일링리스트 UI/UX 개편
//   · 구분(서비스) 칸 · 조회 · 입력 없앰 — 서비스가 하나로 통일됨(메뉴 · 화면 관리와 같음)
//   · 수신자 고르기를 AS-IS 처럼 팝업으로: 개인 = 구성원 검색 팝업(여러 명, BizBaseMemberSearchPopup)
//     권한 그룹 = 권한 그룹 트리 팝업(BizBaseRoleSearchPopup) + 그룹 안 사람 고르기 팝업(BizBaseRoleMultiSelectPopup, 비우면 그룹 전체)
//     목록은 권한 관리의 실제 권한 그룹(AAR.roles · AAR.roleUsers). 권한 그룹은 이름 대신 id(rcvRole)로 이어 이름을 바꿔도 안 끊김
//   · 하는 일 없던 [저장] 없앰(팝업에서 바로 저장됨). 제목을 누르면 수정 팝업. 템플릿은 ID 대신 제목으로
//   · 업무키는 AS-IS 처럼 수신자를 비워 둔 메일링에서만 입력. 저장 때 필수는 제목만(수신자유형 · 발송형식은 늘 값이 있음),
//     템플릿 · 수신자는 [전송]할 때 검사(AS-IS MailingList.vue onSave / onSend)

// ── 선택지(AS-IS Mailing.ts) ──
var AMS_SEND = ['이벤트 수신 시', '수동'];
var AMS_RCV = ['개인', '권한 그룹'];   // [2026.11.27] 사용자 그룹은 쓰지 않아 제외
// 연결 이벤트(AS-IS 는 서버 업무 이벤트 목록 skcc-mis-bizevents) — 목업 이벤트
var AMS_EVENTS = ['예산 승인요청 도착', '예산 승인완료', '예산 반려', '프로젝트 종료 임박', 'ERP 전송 실패', '월마감 인건비 반영', 'P단가 변경', '권한 변경'];

var AMS_DEF = {
  tpl: [
    { id: 'T-105', title: '[결재요청] ${프로젝트명} 실행예산 상신', date: '2026-11-20', body: '${수신자}님,\n\n${프로젝트명} 실행예산이 상신되었습니다.\n결재함에서 확인해 주세요.\n\n- 기안자: ${기안자}\n- 상신일: ${상신일}' },
    { id: 'T-104', title: '[승인완료] ${프로젝트명} 실행예산 승인', date: '2026-11-20', body: '${수신자}님,\n\n${프로젝트명} 실행예산이 최종 승인되었습니다.' },
    { id: 'T-103', title: '[알림] ${프로젝트명} 종료 ${남은일수}일 전', date: '2026-11-12', body: '${프로젝트명} 종료 예정일(${종료일})이 ${남은일수}일 남았습니다.\n종료 전 점검 항목을 확인해 주세요.' },
    { id: 'T-102', title: '[경보] ERP 예산 전송 실패', date: '2026-10-30', body: 'ERP 예산 전송이 실패했습니다.\n- 대상: ${프로젝트명}\n- 오류: ${오류내용}\n\n재전송이 필요합니다.' },
    { id: 'T-101', title: '[안내] ${마감월} 인건비 실적 생성 완료', date: '2026-10-28', body: '${마감월} 월마감 인건비 실적이 생성되었습니다.' },
  ],
  mailing: [
    // rcvRole = 권한 그룹 id(AAR.roles) · rcv = 사번(쉼표) — 권한 그룹이면 그 그룹 안에서 고른 사람(비우면 그룹 전체)
    // code = 메일링 코드(업무 코드가 이 코드로 메일링을 찾음, 저장 뒤 잠금) — [2026.12.02] AS-IS 는 제목 앞부분으로 찾음(findByTitleStartsWith)
    { id: 'ML-21', code: 'BUDGET_APPROVAL_REQ', title: '실행예산 결재요청 알림',  event: '예산 승인요청 도착', rcvType: '권한 그룹', rcvRole: 12, rcv: '',            key: '',              tpl: 'T-105', page: '실행예산 원가조정', send: '이벤트 수신 시' },
    { id: 'ML-20', code: 'BUDGET_APPROVED', title: '실행예산 승인완료 통지',   event: '예산 승인완료',     rcvType: '개인',     rcvRole: '', rcv: '21043,21055', key: '',              tpl: 'T-104', page: '실행예산 원가현황', send: '이벤트 수신 시' },
    { id: 'ML-19', code: 'PJT_END_DT_CHANGE', title: '프로젝트 종료일 변경 안내', event: '', rcvType: '권한 그룹', rcvRole: '', rcv: '',            key: 'PJT_CLOSE_D30', tpl: 'T-103', page: '프로젝트 현황',     send: '이벤트 수신 시' },
    { id: 'ML-18', code: 'ERP_SEND_FAIL', title: 'ERP 전송 실패 경보',       event: 'ERP 전송 실패',     rcvType: '권한 그룹', rcvRole: 1,  rcv: '',            key: '',              tpl: 'T-102', page: '',                  send: '이벤트 수신 시' },
    { id: 'ML-17', code: 'MONTH_CLOSE_LABOR', title: '월마감 인건비 반영 안내(수동)', event: '월마감 인건비 반영', rcvType: '권한 그룹', rcvRole: 13, rcv: '',          key: '',              tpl: 'T-101', page: '실행예산 원가현황', send: '수동' },
  ],
};
var AMS_KEY = 'budgetai.admin.asismail.v1';
var AMS = {};
(function amsLoad() {
  var s = {};
  try { s = JSON.parse(localStorage.getItem(AMS_KEY) || '{}') || {}; } catch (e) { s = {}; }
  Object.keys(AMS_DEF).forEach(function (k) { AMS[k] = s[k] != null ? s[k] : JSON.parse(JSON.stringify(AMS_DEF[k])); });
  // [2026.11.27] 사용자 그룹 수신자유형 제외 — 예전에 저장된 줄은 기본 데이터의 수신자로 되돌리고, 없으면 역할 미지정으로
  (AMS.mailing || []).forEach(function (r) {
    if (r.rcvType === '사용자 역할') r.rcvType = '권한 그룹';   // [2026.12.01] 화면 말 '사용자 역할' → '권한 그룹' — 예전에 저장된 값도 바꿈
    if (r.rcvType !== '사용자 그룹') return;
    var d = AMS_DEF.mailing.find(function (x) { return x.id === r.id; });
    r.rcvType = '권한 그룹'; delete r.rcvDetail; r.rcvRole = d && d.rcvType === '권한 그룹' ? d.rcvRole : ''; r.rcv = '';
  });
})();
function amsPersist() { try { localStorage.setItem(AMS_KEY, JSON.stringify(AMS)); } catch (e) {} }
function amsE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function amsMembers() { return (typeof AAS !== 'undefined' && AAS.member) || []; }
// 권한 그룹 = 권한 관리의 실제 권한 그룹(AAR.roles, admin-asis-role.js 가 뒤에 로드되므로 쓸 때 찾음)
function amsRoleList() { return (typeof AAR !== 'undefined' && AAR.roles) || []; }
function amsRole(id) { return id === '' || id == null ? null : amsRoleList().find(function (r) { return String(r.id) === String(id); }) || null; }
function amsRoleName(id) { var r = amsRole(id); return r ? r.name : (id === '' || id == null ? '' : '(지워진 권한 그룹)'); }
function amsRoleUsers(id) {
  if (typeof aarSeedUsers === 'function') aarSeedUsers();
  return ((typeof AAR !== 'undefined' && AAR.roleUsers && AAR.roleUsers[id]) || []).filter(function (u) { return u.used !== false; });
}
// [2026.12.02] 예전 저장분: 구분(svc) 지움 · 권한 그룹 이름(rcvDetail) → id(rcvRole). AAR 이 있을 때(그릴 때) 한 번
var AMS_FIXED = false;
function amsFix() {
  if (AMS_FIXED || typeof AAR === 'undefined') return;
  AMS_FIXED = true; var ch = false;
  (AMS.mailing || []).forEach(function (r) {
    if ('svc' in r) { delete r.svc; ch = true; }
    if ('rcvDetail' in r) {
      var role = amsRoleList().find(function (x) { return x.name === r.rcvDetail; });
      r.rcvRole = r.rcvType === '권한 그룹' && role ? role.id : ''; delete r.rcvDetail; ch = true;
    }
    if (r.rcvRole == null) { r.rcvRole = ''; ch = true; }
    // [2026.12.02] 메일링 코드 — 예전 저장분은 기본 데이터의 코드, 없으면 MAILING_번호
    if (!r.code) { var d = AMS_DEF.mailing.find(function (x) { return x.id === r.id; }); r.code = d ? d.code : 'MAILING_' + String(r.id).replace(/D/g, ''); ch = true; }
  });
  if (ch) amsPersist();
}
function amsHasRcv(o) { return o.rcvType === '개인' ? !!o.rcv : (o.rcvRole !== '' && o.rcvRole != null) || !!o.rcv; }
function amsPages() { return ((typeof AAS !== 'undefined' && AAS.page) || []).map(function (p) { return p.name; }); }
function amsTplTitle(id) { var t = AMS.tpl.find(function (x) { return x.id === id; }); return t ? t.title : ''; }
function amsRcvNames(csv) {
  return String(csv || '').split(',').filter(Boolean).map(function (emp) {
    var m = amsMembers().find(function (x) { return x.emp === emp; }); return m ? m.name : emp;
  }).join(', ');
}
function amsEmpty(n, msg) { return '<tr><td colspan="' + n + '" class="aas-empty">' + (msg || '조회된 데이터가 없습니다.') + '</td></tr>'; }

// ── 조회 조건(입력 → [조회]로 적용) ──
var amsDraft = { mailing: {}, mailtpl: {} }, amsQ = { mailing: {}, mailtpl: {} };
function amsSet(scr, k, v) { amsDraft[scr][k] = v; }
function amsSearch(scr) { amsQ[scr] = JSON.parse(JSON.stringify(amsDraft[scr])); asiteRender(); }
function amsReset(scr) { amsDraft[scr] = {}; amsQ[scr] = {}; asiteRender(); }
function amsSearchBox(scr, fields) {
  var d = amsDraft[scr];
  return '<div class="aas-searchbox">' + fields.map(function (f) {
    if (f.opts) return '<div class="aas-sf"><label>' + f.label + '</label><select class="adm-filter" onchange="amsSet(\'' + scr + '\',\'' + f.k + '\',this.value)"><option value="">전체</option>'
      + f.opts.map(function (o) { return '<option' + (d[f.k] === o ? ' selected' : '') + '>' + amsE(o) + '</option>'; }).join('') + '</select></div>';
    return '<div class="aas-sf"><label>' + f.label + '</label><input class="adm-search" value="' + amsE(d[f.k] || '') + '" oninput="amsSet(\'' + scr + '\',\'' + f.k + '\',this.value)" onkeydown="if(event.key===\'Enter\')amsSearch(\'' + scr + '\')"></div>';
  }).join('') + '<div class="aas-sbtns"><button class="adm-btn" onclick="amsReset(\'' + scr + '\')">초기화</button><button class="adm-btn pri" onclick="amsSearch(\'' + scr + '\')">조회</button></div></div>';
}

// ════ ① 메일링리스트 ════
var AMS_IC = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
// 사번 → 사람(구성원 → 권한 그룹 사용자 순으로 찾음)
function amsPerson(emp) {
  var m = amsMembers().find(function (x) { return x.emp === emp; }); if (m) return m;
  var all = (typeof AAR !== 'undefined' && AAR.roleUsers) || {}, hit = null;
  Object.keys(all).some(function (k) { hit = (all[k] || []).find(function (u) { return u.emp === emp; }) || null; return !!hit; });
  return hit;
}
function amsEmps(csv) { return String(csv || '').split(',').filter(Boolean); }
function amsShortNames(csv) {
  var n = amsEmps(csv).map(function (e) { var p = amsPerson(e); return p ? p.name : e; });
  return n.length > 2 ? n.slice(0, 2).join(', ') + ' 외 ' + (n.length - 2) + '명' : n.join(', ');
}
// 표 '수신자' 칸 — 유형 · 받는 사람을 한 칸에(AS-IS 수신자유형상세 · 수신자 · 업무키 세 칸을 합쳐 1366 에 들어가게).
// 업무키는 수신자가 비었을 때만 쓰므로(AS-IS 규칙) 둘 중 하나만 보임
function amsRcvCell(r) {
  if (!amsHasRcv(r)) return r.key ? '<span class="ams-rt">업무키</span><span class="adm-code">' + amsE(r.key) + '</span>' : '<span class="ams-need">미지정</span>';
  if (r.rcvType === '개인') return '<span class="ams-rt">개인</span>' + amsE(amsShortNames(r.rcv));
  var nm = amsRoleName(r.rcvRole);
  return '<span class="adm-tag">' + amsE(nm || '권한 그룹 미지정') + '</span>' + (r.rcv ? ' <span class="adm-muted">' + amsE(amsShortNames(r.rcv)) + '</span>' : ' <span class="adm-muted">전체</span>');
}
function amsMailingHtml() {
  amsFix();
  var q = amsQ.mailing;
  var rows = AMS.mailing.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) {
    return (!q.send || x.r.send === q.send) && (!q.title || (x.r.title + ' ' + (x.r.code || '')).toLowerCase().indexOf(q.title.toLowerCase()) >= 0);
  });
  // AS-IS '발송기능' 칸의 [전송]은 오른쪽 고정 '관리' 칸으로
  var head = ['메일링ID', '제목 · 메일링 코드', '연결 이벤트', '수신자 · 업무키', '템플릿', '연결화면', '발송형식', '관리'];
  var body = rows.length ? rows.map(function (x) {
    var r = x.r, i = x.i, tt = amsTplTitle(r.tpl);
    return '<tr><td class="adm-code">' + amsE(r.id) + '</td>'
      + '<td><button class="ams-link" onclick="amsMailingForm(' + i + ')" title="' + amsE(r.title) + ' — 눌러서 수정">' + amsE(r.title) + '</button><div class="ams-code">' + amsE(r.code || '') + '</div></td>'
      + '<td>' + amsE(r.event || '-') + '</td><td>' + amsRcvCell(r) + '</td>'
      + '<td><span class="ams-ell" title="' + amsE(r.tpl ? r.tpl + ' · ' + tt : '') + '">' + (r.tpl ? amsE(tt || r.tpl) : '<span class="adm-muted">-</span>') + '</span></td>'
      + '<td><span class="ams-ell w-p adm-muted" title="' + amsE(r.page || '') + '">' + amsE(r.page || '-') + '</span></td>'
      + '<td><span class="adm-pill ' + (r.send === '수동' ? 'amber' : 'blue') + '">' + amsE(r.send) + '</span></td>'
      + '<td class="ams-stick">' + (r.send === '수동' ? '<button class="adm-btn sm pri" onclick="amsSendAsk(' + i + ')">전송</button> ' : '')
      + '<button class="adm-btn sm" onclick="amsMailingForm(' + i + ')">수정</button> <button class="adm-btn sm del" onclick="amsAskDel(\'mailing\',' + i + ')">삭제</button></td></tr>';
  }).join('') : amsEmpty(head.length);
  return amsSearchBox('mailing', [{ k: 'title', label: '제목 · 메일링 코드' }, { k: 'send', label: '발송형식', opts: AMS_SEND }])
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + AMS.mailing.length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="amsMailingForm(null)">＋ 메일링 등록</button></div>'
    + '<div class="aas-scroll"><table class="adm-table aas-table aas-nowrap"><thead><tr>' + head.map(function (h) { return '<th' + (h === '관리' ? ' class="ams-stick"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note">※ 연결 이벤트가 생기면(발송형식 = 이벤트 수신 시) 템플릿으로 메일을 만들어 수신자에게 자동 발송합니다. 발송형식 = 수동 은 [전송]을 눌러 보냅니다.<br>'
    + '※ 수신자는 개인(구성원 여러 명) 또는 권한 그룹(권한 관리 > 권한 그룹, 그 안에서 사람을 고르지 않으면 그룹 전체)입니다. 수신자를 비워 두면 업무키로 받는 사람을 정합니다.<br>'
    + '※ 제목을 누르면 수정합니다. 발송 결과는 [발송 현황] 탭에서 봅니다.</div>';
}

function amsSel(id, opts, val, blank, onch) {
  return '<select id="' + id + '"' + (onch ? ' onchange="' + onch + '"' : '') + '>' + (blank ? '<option value="">' + blank + '</option>' : '')
    + opts.map(function (o) { var v = typeof o === 'string' ? o : o[0], t = typeof o === 'string' ? o : o[1]; return '<option value="' + amsE(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + amsE(t) + '</option>'; }).join('') + '</select>';
}

// ── 등록 · 수정 팝업 — 입력값은 AMS_FD 에 담아 두고 그림(수신자 팝업을 다녀와도 그대로) ──
var AMS_FD = null;   // { i, o }
function amsMailingForm(i) {
  i = (i == null || i === 'null') ? null : Number(i);
  amsFix();
  var o = i != null ? JSON.parse(JSON.stringify(AMS.mailing[i])) : { code: '', title: '', event: '', rcvType: '개인', rcvRole: '', rcv: '', key: '', tpl: '', page: '', send: '이벤트 수신 시' };
  AMS_FD = { i: i, o: o }; amsFormRender();
}
function amsFdSet(k, v) { if (AMS_FD) AMS_FD.o[k] = v; }
// 메일링 코드: 영문 대문자 · 숫자 · _ 만(소문자는 대문자로)
function amsCodeIn(el) { var v = el.value.toUpperCase().replace(/[\s-]+/g, '_').replace(/[^A-Z0-9_]/g, ''); if (v !== el.value) el.value = v; amsFdSet('code', v); }
// 수신자유형을 바꾸면 받는 사람을 비움(AS-IS onChangeReceiverType)
function amsFdType(v) { var o = AMS_FD.o; o.rcvType = v; o.rcvRole = ''; o.rcv = ''; amsFormRender(); }
function amsFdDrop(emp) { var o = AMS_FD.o; o.rcv = amsEmps(o.rcv).filter(function (e) { return e !== emp; }).join(','); amsFormRender(); }
function amsFdRoleClear() { var o = AMS_FD.o; o.rcvRole = ''; o.rcv = ''; amsFormRender(); }
function amsChips(csv, empty) {
  var emps = amsEmps(csv);
  if (!emps.length) return '<span class="adm-muted ams-chip-empty">' + empty + '</span>';
  return emps.map(function (e) {
    var p = amsPerson(e);
    return '<span class="ams-chip">' + amsE(p ? p.name : e) + ' <span class="adm-muted">' + amsE(e) + '</span><button onclick="amsFdDrop(\'' + amsE(e) + '\')" title="빼기">✕</button></span>';
  }).join('');
}
function amsFormRender() {
  var F = AMS_FD; if (!F) return;
  var o = F.o, i = F.i, has = amsHasRcv(o);
  var tpls = AMS.tpl.map(function (t) { return [t.id, t.title + '  (' + t.id + ')']; });
  var rcv;
  if (o.rcvType === '개인') {
    rcv = '<div class="adm-field full"><label>수신자 <span class="adm-muted">(' + amsEmps(o.rcv).length + '명)</span></label>'
      + '<div class="ams-chips">' + amsChips(o.rcv, '아직 고르지 않았습니다.') + '<button class="adm-btn sm" onclick="amsMpOpen(\'all\')">' + AMS_IC + ' 구성원 검색</button></div></div>';
  } else {
    var role = amsRole(o.rcvRole);
    rcv = '<div class="adm-field"><label>권한 그룹</label><div class="ams-pick-in"><input readonly value="' + amsE(amsRoleName(o.rcvRole)) + '" placeholder="눌러서 권한 그룹 고르기" onclick="amsRpOpen()">'
      + (o.rcvRole !== '' ? '<button class="ams-pick-x" onclick="amsFdRoleClear()" title="비우기">✕</button>' : '') + '<button class="ams-pick-b" onclick="amsRpOpen()" title="권한 그룹 검색">' + AMS_IC + '</button></div></div>'
      + '<div class="adm-field"><label>&nbsp;</label><div class="adm-muted ams-hint">' + (role ? '그룹 사용자 ' + amsRoleUsers(role.id).length + '명' : '') + '</div></div>'
      + '<div class="adm-field full"><label>그룹 안 수신자 <span class="adm-muted">(고르지 않으면 그룹 전체에게 보냅니다)</span></label>'
      + '<div class="ams-chips">' + amsChips(o.rcv, role ? '그룹 전체' : '권한 그룹을 먼저 고르세요.')
      + '<button class="adm-btn sm" onclick="amsMpOpen(\'role\')"' + (role ? '' : ' disabled') + '>' + AMS_IC + ' 그룹 안에서 고르기</button></div></div>';
  }
  admModal('<div class="adm-modal wide ams-modal"><div class="adm-modal-head"><b>' + (i != null ? '메일링 수정 · ' + amsE(o.id) : '메일링 등록') + '</b><button class="adm-modal-x" onclick="amsFormClose()">✕</button></div>'
    + '<div class="adm-form">'
    + '<div class="adm-field"><label>메일링 코드<span class="req">*</span></label>' + (i != null
      ? '<input id="ams-f-code" value="' + amsE(o.code || '') + '" disabled><div class="adm-muted ams-hint">저장된 코드는 고칠 수 없습니다(업무 프로그램이 이 코드로 찾음).</div>'
      : '<input id="ams-f-code" value="' + amsE(o.code || '') + '" placeholder="예: BUDGET_APPROVAL_REQ" maxlength="50" oninput="amsCodeIn(this)"><div class="adm-muted ams-hint">영문 대문자 · 숫자 · _ 만. 저장 뒤에는 고칠 수 없습니다.</div>') + '</div>'
    + '<div class="adm-field"><label>메일링ID</label><input value="' + amsE(i != null ? o.id : '저장하면 자동') + '" disabled></div>'
    + '<div class="adm-field full"><label>제목<span class="req">*</span></label><input id="ams-f-title" value="' + amsE(o.title || '') + '" oninput="amsFdSet(\'title\',this.value)"></div>'
    + '<div class="adm-field"><label>발송형식<span class="req">*</span></label>' + amsSel('ams-f-send', AMS_SEND, o.send, '', 'amsFdSet(\'send\',this.value)') + '</div>'
    + '<div class="adm-field"><label>연결 이벤트</label>' + amsSel('ams-f-event', AMS_EVENTS, o.event, '없음', 'amsFdSet(\'event\',this.value)') + '</div>'
    + '<div class="adm-field"><label>템플릿</label>' + amsSel('ams-f-tpl', tpls, o.tpl, '템플릿 선택', 'amsFdSet(\'tpl\',this.value)') + '</div>'
    + '<div class="adm-field"><label>연결화면</label>' + amsSel('ams-f-page', amsPages(), o.page, '없음', 'amsFdSet(\'page\',this.value)') + '</div>'
    + '<div class="adm-sec full">받는 사람</div>'
    + '<div class="adm-field full"><label>수신자유형<span class="req">*</span></label><div class="ams-seg">' + AMS_RCV.map(function (t) {
      return '<button class="' + (o.rcvType === t ? 'on' : '') + '" onclick="amsFdType(\'' + t + '\')">' + t + '</button>';
    }).join('') + '</div></div>'
    + rcv
    + '<div class="adm-field full"><label>업무키</label><input id="ams-f-key" value="' + amsE(o.key || '') + '" placeholder="' + (has ? '' : '예: PJT_CLOSE_D30') + '"' + (has ? ' disabled' : '') + ' oninput="amsFdSet(\'key\',this.value)">'
    + '<div class="adm-muted ams-hint">' + (has ? '수신자를 정해서 업무키는 입력할 수 없습니다. 수신자를 모두 비우면 입력할 수 있습니다.' : '수신자를 비워 둔 메일링에만 입력합니다.') + '</div></div>'
    + '</div><div class="adm-modal-foot"><button class="adm-btn" onclick="amsFormClose()">취소</button>'
    + '<button class="adm-btn pri" onclick="amsMailingSave()">' + (i != null ? '수정' : '등록') + '</button></div></div>');
}
function amsFormClose() { AMS_FD = null; admCloseModal(); }
function amsMailingSave() {
  var F = AMS_FD; if (!F) return;
  var o = F.o, i = F.i;
  o.title = String(o.title || '').trim(); o.key = String(o.key || '').trim();
  o.code = String(o.code || '').trim();
  if (!o.code) { admToast('메일링 코드를 입력해 주세요.'); var c = document.getElementById('ams-f-code'); if (c) c.focus(); return; }
  if (!/^[A-Z][A-Z0-9_]*$/.test(o.code)) { admToast('메일링 코드는 영문 대문자로 시작하고 대문자 · 숫자 · _ 만 쓸 수 있습니다.'); return; }
  if (AMS.mailing.some(function (m, k) { return k !== i && m.code === o.code; })) { admToast('이미 있는 메일링 코드입니다: ' + o.code); return; }
  if (!o.title) { admToast('제목을 입력해 주세요.'); var t = document.getElementById('ams-f-title'); if (t) t.focus(); return; }
  if (i == null) o.id = 'ML-' + (Math.max.apply(null, AMS.mailing.map(function (m) { return Number(String(m.id).replace(/\D/g, '')) || 0; }).concat([0])) + 1);
  if (i != null) AMS.mailing[i] = o; else AMS.mailing.unshift(o);
  AMS_FD = null; amsPersist(); admCloseModal(); asiteRender(); admToast('메일링을 ' + (i != null ? '수정' : '등록') + '했습니다.');
}
// [전송] 때 검사(AS-IS onSend: 유형별 수신자 안내)
function amsRcvCheck(o) {
  if (o.rcvType === '개인' && !o.rcv) return '수신자 정보를 선택해 주세요.';
  if (o.rcvType === '권한 그룹' && !amsRole(o.rcvRole)) return '권한 그룹 정보를 선택해 주세요.';
  return '';
}

// ── 구성원 고르기 팝업(여러 명) — mode 'all' = 전체 구성원(조직 트리 · 이름/사번 검색), 'role' = 고른 권한 그룹의 사용자 ──
var AMS_MP = null;   // { mode, by, q, qOn, org, sel:[사번], items }
function amsMpOpen(mode) { AMS_MP = { mode: mode, by: 'name', q: '', qOn: '', org: '전체', sel: amsEmps(AMS_FD.o.rcv), items: [] }; amsMpRender(); }
function amsMpBy(v) { AMS_MP.by = v; }
function amsMpSearch() {
  var el = document.getElementById('ams-mp-q'); AMS_MP.q = el ? el.value : AMS_MP.q;
  AMS_MP.qOn = (AMS_MP.q || '').trim(); amsMpRender();
}
function amsMpOrg(name) { AMS_MP.org = name; AMS_MP.q = ''; AMS_MP.qOn = ''; amsMpRender(); }
function amsMpToggle(emp) { var s = AMS_MP.sel, k = s.indexOf(emp); if (k >= 0) s.splice(k, 1); else s.push(emp); amsMpRender(); }
function amsMpAll(on) {
  AMS_MP.items.forEach(function (m) { var k = AMS_MP.sel.indexOf(m.emp); if (on && k < 0) AMS_MP.sel.push(m.emp); if (!on && k >= 0) AMS_MP.sel.splice(k, 1); });
  amsMpRender();
}
function amsMpOk() { AMS_FD.o.rcv = AMS_MP.sel.join(','); AMS_MP = null; amsFormRender(); }
function amsMpCancel() { AMS_MP = null; amsFormRender(); }
function amsInOrg(dept, org) {
  if (typeof aipInOrg === 'function') return aipInOrg(dept, org);
  return !org || org === '전체' || dept === org;
}
function amsMpRender() {
  var P = AMS_MP, isRole = P.mode === 'role';
  var src = isRole ? amsRoleUsers(AMS_FD.o.rcvRole).map(function (u) { var m = amsMembers().find(function (x) { return x.emp === u.emp; }); return m || u; }) : amsMembers();
  var items = src.filter(function (m) {
    if (P.qOn) return String(P.by === 'emp' ? m.emp : m.name).indexOf(P.qOn) >= 0;
    return isRole || amsInOrg(m.dept, P.org);
  });
  P.items = items;
  var allOn = items.length && items.every(function (m) { return P.sel.indexOf(m.emp) >= 0; });
  var radio = '<span class="aav-pop-lbl">조회</span>' + [['name', '이름'], ['emp', '사번']].map(function (o) {
    return '<label class="aav-pop-radio"><input type="radio" name="ams-mp-by"' + (P.by === o[0] ? ' checked' : '') + ' onchange="amsMpBy(\'' + o[0] + '\')"> ' + o[1] + '</label>';
  }).join('');
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).filter(function (o) { return o.lv > 0; });
  var tree = isRole ? '' : '<div class="aav-pop-tree"><button class="aav-tree-i' + (!P.qOn && P.org === '전체' ? ' on' : '') + '" onclick="amsMpOrg(\'전체\')"><b>전체</b></button>' + orgs.map(function (o) {
    return '<button class="aav-tree-i lv' + o.lv + (!P.qOn && P.org === o.name ? ' on' : '') + '" onclick="amsMpOrg(\'' + amsE(o.name).replace(/'/g, "\\'") + '\')">' + amsE(o.name) + '</button>';
  }).join('') + '</div>';
  var rows = items.length ? items.map(function (m) {
    var on = P.sel.indexOf(m.emp) >= 0;
    return '<tr class="aav-pr' + (on ? ' on' : '') + '" onclick="amsMpToggle(\'' + amsE(m.emp) + '\')"><td class="ams-ck"><input type="checkbox"' + (on ? ' checked' : '') + ' onclick="event.stopPropagation();amsMpToggle(\'' + amsE(m.emp) + '\')"></td>'
      + '<td><b>' + amsE(m.name) + '</b></td><td class="adm-code">' + amsE(m.emp) + '</td><td>' + amsE(m.pos || '') + '</td><td>' + amsE(m.duty || '') + '</td><td>' + amsE(m.dept || '') + '</td></tr>';
  }).join('') : '<tr><td colspan="6" class="aas-empty">' + (isRole && !src.length ? '이 권한 그룹에 사용자가 없습니다.' : '조회된 데이터가 없습니다.') + '</td></tr>';
  var picked = P.sel.map(function (e) { var p = amsPerson(e); return '<span class="ams-chip">' + amsE(p ? p.name : e) + '<button onclick="amsMpToggle(\'' + amsE(e) + '\')" title="빼기">✕</button></span>'; }).join('');
  var title = isRole ? '그룹 안 수신자 — ' + amsRoleName(AMS_FD.o.rcvRole) : '수신자 — 구성원 검색';
  admModal('<div class="adm-modal aav-pop-wide"><div class="adm-modal-head"><b>' + amsE(title) + '</b><button class="adm-modal-x" onclick="amsMpCancel()">✕</button></div>'
    + '<div class="aav-pop"><div class="aav-pop-top">' + radio + '<div class="aav-pop-q"><input id="ams-mp-q" maxlength="50" value="' + amsE(P.q) + '" onkeydown="if(event.key===\'Enter\')amsMpSearch()"><button class="adm-btn" onclick="amsMpSearch()">검색</button></div></div>'
    + '<div class="aav-pop-body">' + tree + '<div class="aav-pop-main"><div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th class="ams-ck"><input type="checkbox"' + (allOn ? ' checked' : '') + ' onclick="amsMpAll(this.checked)" title="보이는 사람 모두"></th><th>이름</th><th>사번</th><th>직위</th><th>직책</th><th>부서</th></tr></thead><tbody>' + rows + '</tbody></table></div></div></div>'
    + '<div class="ams-picked"><b>고른 사람 ' + P.sel.length + '명</b>' + (picked || '<span class="adm-muted">목록에서 눌러 고르세요. 여러 명 고를 수 있습니다.</span>') + '</div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="amsMpCancel()">취소</button><button class="adm-btn pri" onclick="amsMpOk()">선택 (' + P.sel.length + '명)</button></div></div>');
  setTimeout(function () { var q = document.getElementById('ams-mp-q'); if (q && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 20);
}

// ── 권한 그룹 고르기 팝업(트리, 하나) — 권한 관리 > 권한 그룹과 같은 목록 ──
var AMS_RP = null;   // { pick }
function amsRpOpen() { AMS_RP = { pick: AMS_FD.o.rcvRole }; amsRpRender(); }
function amsRpPick(id) { AMS_RP.pick = id; amsRpRender(); }
function amsRpOk() {
  if (!amsRole(AMS_RP.pick)) { admToast('선택된 항목이 없습니다.'); return; }
  var o = AMS_FD.o;
  if (String(o.rcvRole) !== String(AMS_RP.pick)) o.rcv = '';   // 그룹이 바뀌면 그룹 안에서 고른 사람은 비움
  o.rcvRole = AMS_RP.pick; AMS_RP = null; amsFormRender();
}
function amsRpCancel() { AMS_RP = null; amsFormRender(); }
function amsRpRender() {
  var tree = typeof aarTree === 'function' ? aarTree() : amsRoleList().map(function (r) { return { r: r, lv: 0 }; });
  var rows = tree.length ? tree.map(function (x) {
    var r = x.r, off = r.used === false, on = String(AMS_RP.pick) === String(r.id);
    return '<tr class="aav-pr' + (on ? ' on' : '') + (off ? ' ams-off' : '') + '"' + (off ? ' title="미사용 권한 그룹은 고를 수 없습니다."' : ' onclick="amsRpPick(' + r.id + ')" ondblclick="amsRpPick(' + r.id + ');amsRpOk()"') + '>'
      + '<td><span style="padding-left:' + (x.lv * 18) + 'px">' + (x.lv ? '<span class="adm-muted">└ </span>' : '') + '<b>' + amsE(r.name) + '</b></span></td>'
      + '<td class="adm-code">' + amsE(r.identity || '') + '</td><td style="text-align:right">' + amsRoleUsers(r.id).length + '명</td><td>' + (off ? '<span class="adm-muted">미사용</span>' : '사용') + '</td></tr>';
  }).join('') : '<tr><td colspan="4" class="aas-empty">권한 그룹이 없습니다.</td></tr>';
  var sel = amsRole(AMS_RP.pick);
  admModal('<div class="adm-modal" style="width:560px;max-width:96vw"><div class="adm-modal-head"><b>권한 그룹 고르기</b><button class="adm-modal-x" onclick="amsRpCancel()">✕</button></div>'
    + '<div class="aav-pop"><div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th>권한 그룹</th><th>그룹 코드</th><th style="text-align:right">사용자</th><th>사용</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<input class="aav-pop-picked" readonly value="' + amsE(sel ? sel.name + ' (' + (sel.identity || '') + ')' : '') + '" placeholder="목록에서 고르세요 (두 번 누르면 바로 선택)"></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="amsRpCancel()">취소</button><button class="adm-btn pri" onclick="amsRpOk()">선택</button></div></div>');
}

function amsSendAsk(i) {
  var r = AMS.mailing[i]; if (!r) return;
  if (!r.tpl || !amsTplTitle(r.tpl)) { admToast('템플릿을 선택해 주세요.'); return; }
  var msg = amsRcvCheck(r); if (msg) { admToast(msg); return; }
  var who = r.rcvType === '개인' ? amsShortNames(r.rcv) : '권한 그룹 · ' + amsRoleName(r.rcvRole) + (r.rcv ? ' (' + amsShortNames(r.rcv) + ')' : ' (전체)');
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>메일 전송</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">전송 하시겠습니까?<br><br><b>' + amsE(r.title) + '</b> <span class="ams-code">' + amsE(r.code || '') + '</span><br><span class="adm-muted">수신자 · ' + amsE(who) + '<br>템플릿 · ' + amsE(amsTplTitle(r.tpl)) + '</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="admCloseModal();admToast(\'전송했습니다. (목업: 실제 발송 없음)\')">전송</button></div></div>');
}
function amsAskDel(scr, i) {
  var arr = scr === 'mailing' ? AMS.mailing : AMS.tpl, r = arr[i]; if (!r) return;
  var used = scr === 'mailtpl' ? AMS.mailing.filter(function (m) { return m.tpl === r.id; }).length : 0;
  admModal('<div class="adm-modal" style="width:420px"><div class="adm-modal-head"><b>삭제 확인</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm"><b>' + amsE(r.title) + '</b> 을(를) 삭제하시겠습니까?'
    + (used ? '<br><span style="color:#c40025">이 템플릿을 쓰는 메일링이 ' + used + '건 있습니다. 삭제하면 그 메일링은 템플릿이 비게 됩니다.</span>' : '<br><span class="adm-muted">삭제 후에는 되돌릴 수 없습니다.</span>') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri aas-danger" onclick="amsDel(\'' + scr + '\',' + i + ')">삭제</button></div></div>');
}
function amsDel(scr, i) {
  if (scr === 'mailing') AMS.mailing.splice(i, 1);
  else { var id = AMS.tpl[i].id; AMS.tpl.splice(i, 1); AMS.mailing.forEach(function (m) { if (m.tpl === id) m.tpl = ''; }); if (amsTplSel === id) amsTplSel = null; }
  amsPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.');
}

// ════ ② 메일 템플릿 — 왼쪽 목록 + 오른쪽 내용 편집(AS-IS 와 같은 배치) ════
var amsTplSel = null;   // 선택 템플릿 id | 'new'
function amsTplHtml() {
  var q = amsQ.mailtpl;
  var rows = AMS.tpl.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return !q.title || x.r.title.toLowerCase().indexOf(q.title.toLowerCase()) >= 0; });
  if (amsTplSel == null && rows.length) amsTplSel = rows[0].r.id;
  var body = rows.length ? rows.map(function (x) {
    var used = AMS.mailing.filter(function (m) { return m.tpl === x.r.id; }).length;
    return '<tr class="' + (amsTplSel === x.r.id ? 'aas-on' : '') + '" onclick="amsTplPick(\'' + x.r.id + '\')" style="cursor:pointer"><td class="adm-code">' + amsE(x.r.id) + '</td>'
      + '<td><b>' + amsE(x.r.title) + '</b>' + (used ? ' <span class="adm-muted">· 메일링 ' + used + '</span>' : '') + '</td><td class="adm-muted">' + amsE(x.r.date) + '</td>'
      + '<td style="text-align:center"><button class="adm-btn sm del" onclick="event.stopPropagation();amsAskDel(\'mailtpl\',' + x.i + ')">삭제</button></td></tr>';
  }).join('') : amsEmpty(4);
  var isNew = amsTplSel === 'new';
  var t = isNew ? { id: '', title: '', body: '', date: '' } : (AMS.tpl.find(function (x) { return x.id === amsTplSel; }) || null);
  var vars = ['${수신자}', '${프로젝트명}', '${기안자}', '${상신일}', '${종료일}', '${남은일수}', '${마감월}', '${오류내용}'];
  var edit = t ? '<div class="ams-edit"><div class="ams-edit-h"><b>' + (isNew ? '새 템플릿' : amsE(t.id)) + '</b>' + (t.date ? '<span class="adm-muted"> · 등록일자 ' + amsE(t.date) + '</span>' : '') + '</div>'
    + '<div class="adm-field full"><label>제목<span class="req">*</span></label><input id="ams-t-title" value="' + amsE(t.title) + '"></div>'
    + '<div class="adm-field full"><label>내용<span class="req">*</span></label><textarea id="ams-t-body" rows="12">' + amsE(t.body) + '</textarea></div>'
    + '<div class="ams-vars"><span class="adm-muted">넣을 수 있는 값</span>' + vars.map(function (v) { return '<button class="ams-var" onclick="amsTplVar(\'' + v + '\')" title="내용 커서 위치에 넣기">' + v + '</button>'; }).join('') + '</div>'
    + '<div class="ams-edit-f"><button class="adm-btn" onclick="amsTplCancel()">취소</button><button class="adm-btn pri" onclick="amsTplSave()">' + (isNew ? '등록' : '저장') + '</button></div></div>'
    : '<div class="ams-edit aas-empty">왼쪽에서 템플릿을 고르거나 [＋ 템플릿 등록]을 누르세요.</div>';
  return amsSearchBox('mailtpl', [{ k: 'title', label: '제목' }])
    + '<div class="aas-split"><div class="aas-main"><div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + AMS.tpl.length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="amsTplPick(\'new\')">＋ 템플릿 등록</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th>템플릿ID</th><th>제목</th><th>등록일자</th><th style="text-align:center">관리</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + edit + '</div>'
    + '<div class="adm-note">※ 메일링리스트의 [템플릿]에서 고른 템플릿으로 메일을 만듭니다. <b>${…}</b> 자리는 발송 때 실제 값으로 바뀝니다. 쓰고 있는 템플릿을 지우면 그 메일링은 템플릿이 비게 됩니다.</div>';
}
function amsTplPick(id) { amsTplSel = id; asiteRender(); }
function amsTplCancel() { amsTplSel = AMS.tpl.length ? AMS.tpl[0].id : null; asiteRender(); }
function amsTplVar(v) {
  var ta = document.getElementById('ams-t-body'); if (!ta) return;
  var s = ta.selectionStart || ta.value.length;
  ta.value = ta.value.slice(0, s) + v + ta.value.slice(ta.selectionEnd || s);
  ta.focus(); ta.selectionStart = ta.selectionEnd = s + v.length;
}
function amsTplSave() {
  var title = document.getElementById('ams-t-title').value.trim(), body = document.getElementById('ams-t-body').value.trim();
  if (!title) { admToast('제목을 입력해 주세요.'); return; }
  if (!body) { admToast('내용을 입력해 주세요.'); return; }
  if (amsTplSel === 'new') {
    var id = 'T-' + (Math.max.apply(null, AMS.tpl.map(function (t) { return Number(String(t.id).replace(/\D/g, '')) || 0; }).concat([100])) + 1);
    var today = (typeof admNowStr === 'function') ? admNowStr().slice(0, 10) : new Date().toISOString().slice(0, 10);
    AMS.tpl.unshift({ id: id, title: title, body: body, date: today }); amsTplSel = id;
    amsPersist(); asiteRender(); admToast('템플릿을 등록했습니다.');
  } else {
    var t = AMS.tpl.find(function (x) { return x.id === amsTplSel; }); if (!t) return;
    t.title = title; t.body = body; amsPersist(); asiteRender(); admToast('템플릿을 저장했습니다.');
  }
}

// ── 화면 등록: ADMIN_SECTIONS 에 넣고(메뉴 묶음이 탭으로 씀) admSectionBody 를 감쌈 ──
(function amsRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  [{ key: 'mailing', icon: '📮', title: '메일링리스트', group: 'ops', desc: '어떤 이벤트에 · 누구에게 · 어떤 템플릿으로 메일을 보낼지 정합니다. 수동 발송 건은 [전송]으로 보냅니다.', src: '관리자 직접 등록 (AS-IS 메일발송 관리)' },
   { key: 'mailtpl', icon: '📝', title: '메일 템플릿', group: 'ops', desc: '메일 제목과 내용 틀을 관리합니다. ${…} 자리는 발송 때 실제 값으로 바뀝니다.', src: '관리자 직접 작성 (AS-IS 템플릿관리)' }]
    .forEach(function (s) { if (!ADMIN_SECTIONS.some(function (x) { return x.key === s.key; })) ADMIN_SECTIONS.push(s); });
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'mailing' ? amsMailingHtml() : key === 'mailtpl' ? amsTplHtml() : before(key); };
})();

(function amsStyle() {
  if (document.getElementById('ams-style')) return;
  var st = document.createElement('style'); st.id = 'ams-style';
  st.textContent = ''
    + '.ams-need{color:#c40025;font-weight:700;font-size:12px}'
    + '.aas-scroll>.adm-table{overflow:visible}'
    + '.adm-table .ams-stick{position:sticky;right:0;text-align:right;white-space:nowrap;background:#fff;box-shadow:-8px 0 8px -8px rgba(15,23,42,.18);z-index:1}'
    + '.adm-table th.ams-stick{background:var(--sk-head,#f7f9fc);text-align:center}.adm-table tr:hover td.ams-stick{background:#fafbfc}'
    + '.ams-modal .adm-form{max-height:64vh;overflow:auto}'
    // [2026.12.02] 메일링리스트 개편 — 제목 링크 · 칸 줄임 · 수신자 칩 · 고르기 팝업
    + '.ams-link{border:0;background:none;padding:0;font:inherit;font-weight:800;color:#0f172a;cursor:pointer;text-align:left}.ams-link:hover{color:var(--sk-blue-deep,#1d4ed8);text-decoration:underline}'
    + '.ams-ell{display:inline-block;max-width:112px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}'
    + '.ams-ell.w-p{max-width:105px}.ams-link{display:inline-block;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}'
    + '.ams-code{font-family:var(--sk-mono,ui-monospace,Consolas,monospace);font-size:11.5px;color:#64748b;margin-top:2px}'
    + '.ams-rt{font-size:12px;color:#64748b;margin-right:6px}'
    + '.ams-modal .adm-sec{grid-column:1/-1;font-size:13px;font-weight:900;color:#334155;border-top:1px solid var(--sk-border,#e5e7eb);padding-top:12px;margin-top:2px}'
    + '.ams-seg{display:inline-flex;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;overflow:hidden;width:max-content}.ams-seg button{border:0;background:#fff;padding:7px 18px;font:inherit;font-size:13.5px;cursor:pointer;color:#475569}.ams-seg button+button{border-left:1px solid var(--sk-border-strong,#cbd5e1)}.ams-seg button.on{background:var(--sk-blue-soft,#e8f0fe);color:var(--sk-blue-deep,#1d4ed8);font-weight:800}'
    + '.ams-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:40px;border:1px solid var(--sk-border,#e5e7eb);border-radius:8px;padding:6px 8px;background:#fafbfc}.ams-chips .adm-btn{margin-left:auto}.ams-chip-empty{font-size:13px;padding:0 4px}'
    + '.ams-chip{display:inline-flex;align-items:center;gap:4px;background:#fff;border:1px solid #cfe0fb;border-radius:999px;padding:3px 6px 3px 10px;font-size:13px}.ams-chip button{border:0;background:none;color:#94a3b8;cursor:pointer;font-size:11px;padding:0 3px}.ams-chip button:hover{color:#c40025}'
    + '.ams-pick-in{position:relative}.ams-modal .ams-pick-in input{width:100%;box-sizing:border-box;padding-right:56px;cursor:pointer;background:#fff!important}.ams-pick-b,.ams-pick-x{position:absolute;top:50%;transform:translateY(-50%);border:0;background:none;color:#64748b;cursor:pointer;padding:3px;display:flex}.ams-pick-b{right:5px}.ams-pick-x{right:28px;font-size:11px}.ams-pick-b:hover{color:#1d4ed8}.ams-pick-x:hover{color:#c40025}'
    + '.ams-hint{font-size:12.5px;margin-top:4px}.ams-modal input:disabled{background:#f1f5f9;color:#94a3b8;cursor:not-allowed}'
    + '.ams-ck{width:34px;text-align:center}.ams-picked{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;padding:8px 10px;border:1px solid var(--sk-border,#e5e7eb);border-radius:8px;max-height:84px;overflow:auto;font-size:13px}'
    + '.adm-table tr.ams-off td{color:#94a3b8;cursor:not-allowed}'
    + '.ams-edit{flex:0 0 46%;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}'
    + '.ams-edit .adm-field{display:flex;flex-direction:column;gap:5px}.ams-edit .adm-field label{font-size:12.5px;font-weight:800;color:#475569}'
    + '.ams-edit input,.ams-edit textarea{border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;padding:9px 11px;font-family:inherit;font-size:13.5px;line-height:1.6}'
    + '.ams-edit-h{font-size:14px}.ams-edit-f{display:flex;justify-content:flex-end;gap:6px}'
    + '.ams-vars{display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:12px}'
    + '.ams-var{border:1px solid #cfe0fb;background:var(--sk-blue-soft,#e8f0fe);color:var(--sk-blue-deep,#1d4ed8);border-radius:6px;padding:3px 7px;font-size:12px;font-family:inherit;cursor:pointer}';
  document.head.appendChild(st);
})();
