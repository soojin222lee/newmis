// ════════════════════════════════════════
//  관리자 > 메일 관리 > [메일링리스트] · [메일 템플릿] 탭        작성: 남주
// ════════════════════════════════════════
//
// AS-IS 「메일발송 관리」(base-front src/views/admin/postbox)는 탭 3개(메일발송 관리 · 템플릿관리 · 발송이력)다.
// 목업에는 발송이력(admin-mail.js, 수진)만 있어 나머지 둘을 옮긴다.
//   · MailingList.vue      → 메일링리스트(mailing): 어떤 이벤트에 · 누구에게 · 어떤 템플릿으로 보낼지
//   · TemplateManagement.vue → 메일 템플릿(mailtpl): 제목 · 내용
// admin.js · admin-mail.js 는 고치지 않고, 뒤에 로드되어 ADMIN_SECTIONS 에 두 화면을 넣고 admSectionBody 를 감싼다.
// 메뉴 묶음(admin-menu-group.js)이 이 화면을 '메일 관리'로 보여 준다. [2026.12.09] 발송 현황 탭은 뺌(amhHtml 코드만 남음 — 보기 · 재발송 팝업은 발송 이력이 같이 씀).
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
    // [2026.12.02] 본문은 서식 편집기(마크다운) 원문 — 값은 AS-IS 업무 코드가 실제로 넘기는 이름(AMS_VARS)
    { id: 'T-105', title: '[결재요청] ${PROJ_NM} 실행예산 상신', date: '2026-11-20', body: '### 실행예산 결재 요청\n\n**${PROJ_NM}** (${PROJ_NO}) 실행예산이 상신되었습니다.\n결재함에서 확인해 주세요.\n\n- 수행 PM: ${PRFM_PRJM_NM}\n- 고객사: ${CSTCO_NM}\n\n[결재함 바로가기](${URL_LINK})' },
    { id: 'T-104', title: '[승인완료] ${PROJ_NM} 실행예산 승인', date: '2026-11-20', body: '**${PROJ_NM}** (${PROJ_NO}) 실행예산이 최종 승인되었습니다.\n\n[원가현황 바로가기](${URL_LINK})' },
    { id: 'T-103', title: '[알림] ${PROJ_NM} 종료일 변경', date: '2026-11-12', body: '**${PROJ_NM}** 종료일이 변경되었습니다.\n\n| 구분 | 종료일 |\n| --- | --- |\n| 변경 전 | ${BF_PROJ_END_DT} |\n| 변경 후 | ${AF_PROJ_END_DT} |\n\n- 연장 사유: ${XTSN_RSN}' },
    { id: 'T-102', title: '[경보] ERP 예산 전송 실패', date: '2026-10-30', body: 'ERP 예산 전송이 실패했습니다.\n\n- 프로젝트: ${PROJ_NM} (${PROJ_NO})\n- PM: ${NAME_PM}\n\n재전송이 필요합니다.' },
    { id: 'T-101', title: '[안내] 인건비 실적 생성 완료', date: '2026-10-28', body: '**${PROJ_NM}** 월마감 인건비 실적이 생성되었습니다.\n\n[바로가기](${URL_LINK})' },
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
  if (F.inline) { admCloseModal(); asiteRender(); if (typeof ambMark === 'function') setTimeout(ambMark, 0); return; }   // [2026.12.07] [메일] 화면: 수신자 팝업에서 돌아오면 화면을 다시 그림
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
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="admCloseModal();amhLogManual(' + i + ');asiteRender();admToast(\'전송했습니다. [발송 이력]에 기록됨 (목업: 실제 발송 없음)\')">전송</button></div></div>');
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
  if (scr === 'mailing') { AMS.mailing.splice(i, 1); if (typeof AMB_SEL !== 'undefined') { AMB_SEL = null; AMS_FD = null; AMS_TD = null; } }
  else { var id = AMS.tpl[i].id; AMS.tpl.splice(i, 1); AMS.mailing.forEach(function (m) { if (m.tpl === id) m.tpl = ''; }); if (amsTplSel === id) amsTplSel = null; }
  amsPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.');
}

// ════ ② 메일 템플릿 — 왼쪽 목록 + 오른쪽 내용 편집 ════
// [2026.12.02 남주] UI/UX 개편
//   · 내용: AS-IS 와 같은 서식 편집기(Toast UI Editor — 마크다운 편집 + 오른쪽 미리보기, 제목 · 굵게 · 목록 · 표 · 이미지 · 링크 · 코드).
//     AS-IS 는 @toast-ui/vue-editor 2.x(npm), 목업은 빌드가 없어 같은 편집기 3.2.2 를 공식 CDN 에서 불러옴(admin.html 은 안 고침).
//     못 불러오면(인터넷 막힘) 일반 글 입력칸으로. 저장은 AS-IS 처럼 HTML(getHTML) + 다시 고칠 수 있게 마크다운 원문
//   · 값 버튼: 지어낸 한글 이름 → AS-IS 업무 코드가 실제로 넘기는 이름(mailContentVar.put / Map.of). 보내는 업무마다 넘기는 값이 다름
//   · 저장 안 한 변경 보호: '저장 안 됨' 표시, 다른 템플릿 · 새 템플릿으로 갈 때 확인, [취소] = 고치기 전으로 되돌림.
//     입력값은 AMS_TD 에 담아 [조회] · 탭 이동으로 다시 그려도 남음
//   · 메일링이 연결된 템플릿은 삭제를 막음(지우면 메일링이 템플릿 없이 남아 메일이 안 나감). '메일링 N건'을 누르면 연결된 메일링 목록
var AMS_VARS = [
  ['PROJ_ID', '프로젝트 ID'], ['PROJ_NO', '프로젝트 번호'], ['PROJ_NM', '프로젝트명'], ['CSTCO_NM', '고객사명'],
  ['PRFM_PRJM_NM', '수행 PM 이름'], ['NAME_PM', 'PM 이름'], ['BF_PROJ_END_DT', '변경 전 종료일'], ['AF_PROJ_END_DT', '변경 후 종료일'],
  ['XTSN_RSN', '연장 사유'], ['URL_LINK', '바로가기 링크'], ['proj_no', '프로젝트 번호(소문자로 넘기는 업무)'], ['proj_nm', '프로젝트명(소문자로 넘기는 업무)'],
  ['emp_korn_nm', '검토자 이름'],
];
var AMS_TUI = { js: 'https://uicdn.toast.com/editor/3.2.2/toastui-editor-all.min.js', css: 'https://uicdn.toast.com/editor/3.2.2/toastui-editor.min.css', ko: 'https://uicdn.toast.com/editor/3.2.2/i18n/ko-kr.min.js' };
var AMS_TUI_STATE = '';   // '' | 'loading' | 'ok' | 'fail'
var AMS_ED = null;        // 편집기 인스턴스
var AMS_ED_HOST = null;   // 편집기를 붙인 칸
var amsTplSel = null;     // 선택 템플릿 id | 'new'
var AMS_TD = null;        // 편집 중인 값 { id, title, body, dirty }

function amsTuiLoad(done) {
  if (AMS_TUI_STATE === 'ok') return done();
  if (AMS_TUI_STATE === 'fail') return done();
  if (AMS_TUI_STATE === 'loading') { (amsTuiLoad.q = amsTuiLoad.q || []).push(done); return; }
  AMS_TUI_STATE = 'loading'; (amsTuiLoad.q = amsTuiLoad.q || []).push(done);
  var fin = function (ok) { AMS_TUI_STATE = ok ? 'ok' : 'fail'; var q = amsTuiLoad.q || []; amsTuiLoad.q = []; q.forEach(function (f) { f(); }); };
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = AMS_TUI.css; document.head.appendChild(css);
  var sc = document.createElement('script'); sc.src = AMS_TUI.js;
  var t = setTimeout(function () { if (AMS_TUI_STATE === 'loading') fin(false); }, 8000);
  sc.onload = function () {
    var ko = document.createElement('script'); ko.src = AMS_TUI.ko;
    ko.onload = ko.onerror = function () { clearTimeout(t); fin(!!(window.toastui && window.toastui.Editor)); };
    document.head.appendChild(ko);
  };
  sc.onerror = function () { clearTimeout(t); fin(false); };
  document.head.appendChild(sc);
}
function amsTplFind(id) { return AMS.tpl.find(function (x) { return x.id === id; }) || null; }
// 지금 고르고 있는 템플릿의 편집값(없으면 저장값으로 새로 만듦)
function amsTdFor(id) {
  if (AMS_TD && AMS_TD.id === id) return AMS_TD;
  var t = id === 'new' ? { title: '', body: '' } : (amsTplFind(id) || { title: '', body: '' });
  AMS_TD = { id: id, title: t.title, body: t.body, dirty: false };
  return AMS_TD;
}
function amsTdMark() {
  if (!AMS_TD) return;
  var t = AMS_TD.id === 'new' ? { title: '', body: '' } : (amsTplFind(AMS_TD.id) || {});
  AMS_TD.dirty = AMS_TD.title !== (t.title || '') || AMS_TD.body !== (t.body || '');
  var b = document.getElementById('ams-t-dirty'); if (b) b.style.display = AMS_TD.dirty ? '' : 'none';
  if (typeof ambMark === 'function' && AMS_FD && AMS_FD.inline) ambMark();   // [메일] 화면 — 내용만 고쳐도 [저장] 켜짐
}
function amsTdTitle(v) { if (AMS_TD) { AMS_TD.title = v; amsTdMark(); } }
function amsTplUsers(id) { return AMS.mailing.filter(function (m) { return m.tpl === id; }); }

function amsTplHtml() {
  var q = amsQ.mailtpl;
  var rows = AMS.tpl.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return !q.title || x.r.title.toLowerCase().indexOf(q.title.toLowerCase()) >= 0; });
  if (amsTplSel == null && rows.length) amsTplSel = rows[0].r.id;
  var body = rows.length ? rows.map(function (x) {
    var used = amsTplUsers(x.r.id).length, dirty = AMS_TD && AMS_TD.dirty && AMS_TD.id === x.r.id;
    return '<tr class="' + (amsTplSel === x.r.id ? 'aas-on' : '') + '" onclick="amsTplPick(\'' + x.r.id + '\')" style="cursor:pointer"><td class="adm-code">' + amsE(x.r.id) + '</td>'
      + '<td><b>' + amsE(x.r.title) + '</b>' + (dirty ? ' <span class="ams-dirty">저장 안 됨</span>' : '')
      + (used ? '<div><button class="ams-used" onclick="event.stopPropagation();amsTplUsedPop(\'' + x.r.id + '\')" title="연결된 메일링 보기">연결된 메일링 ' + used + '건</button></div>' : '') + '</td>'
      + '<td class="adm-muted" style="white-space:nowrap">' + amsE(x.r.date) + '</td>'
      + '<td style="text-align:center"><button class="adm-btn sm del" onclick="event.stopPropagation();amsTplAskDel(' + x.i + ')">삭제</button></td></tr>';
  }).join('') : amsEmpty(4);
  var isNew = amsTplSel === 'new', saved = isNew ? null : amsTplFind(amsTplSel);
  var edit;
  if (isNew || saved) {
    var d = amsTdFor(amsTplSel);
    edit = '<div class="ams-edit"><div class="ams-edit-h"><b>' + (isNew ? '새 템플릿' : amsE(saved.id)) + '</b>' + (saved && saved.date ? '<span class="adm-muted"> · 등록일자 ' + amsE(saved.date) + '</span>' : '')
      + '<span id="ams-t-dirty" class="ams-dirty" style="' + (d.dirty ? '' : 'display:none') + '">저장 안 됨</span></div>'
      + '<div class="adm-field full"><label>제목<span class="req">*</span></label><input id="ams-t-title" value="' + amsE(d.title) + '" oninput="amsTdTitle(this.value)"></div>'
      + '<div class="adm-field full"><label>내용<span class="req">*</span> <span class="adm-muted">(왼쪽에 쓰면 오른쪽에 받는 사람이 볼 모양이 보입니다)</span></label><div id="ams-t-editor" class="ams-editor"><div class="adm-muted ams-ed-load">서식 편집기를 불러오는 중…</div></div></div>'
      + '<div class="ams-vars"><span class="ams-vars-h">넣을 수 있는 값 <span class="adm-muted">(누르면 커서 위치에 넣음 · 보내는 업무에 따라 넘겨주는 값이 다름)</span></span>' + AMS_VARS.map(function (v) {
        return '<button class="ams-var" onclick="amsTplVar(\'${' + v[0] + '}\')" title="' + amsE(v[1]) + '"><code>${' + v[0] + '}</code><span>' + amsE(v[1]) + '</span></button>';
      }).join('') + '</div>'
      + '<div class="ams-edit-f"><button class="adm-btn" onclick="amsTplCancel()">취소</button><button class="adm-btn pri" onclick="amsTplSave()">' + (isNew ? '등록' : '저장') + '</button></div></div>';
    setTimeout(amsTplMount, 0);
  } else {
    edit = '<div class="ams-edit aas-empty">왼쪽에서 템플릿을 고르거나 [＋ 템플릿 등록]을 누르세요.</div>';
  }
  return amsSearchBox('mailtpl', [{ k: 'title', label: '제목' }])
    + '<div class="aas-split ams-tsplit"><div class="aas-main"><div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + AMS.tpl.length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="amsTplPick(\'new\')">＋ 템플릿 등록</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th>템플릿ID</th><th>제목</th><th>등록일자</th><th style="text-align:center">관리</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + edit + '</div>'
    + '<div class="adm-note">※ 메일링리스트의 [템플릿]에서 고른 템플릿으로 메일을 만듭니다. <b>${…}</b> 자리는 발송 때 업무 프로그램이 넘겨준 값으로 바뀝니다. 값 이름은 AS-IS 업무 코드에 실제로 있는 것이며, 보내는 업무마다 넘겨주는 값이 다릅니다(값을 쓰는 모양 <b>${이름}</b> 은 개발 확인 필요).<br>'
    + '※ 메일링이 연결된 템플릿은 지울 수 없습니다. 메일링리스트에서 다른 템플릿으로 바꾼 뒤 지우세요.</div>';
}
// 편집기 붙이기(그릴 때마다 새로 — 값은 AMS_TD 에서)
function amsTplMount() {
  var host = document.getElementById('ams-t-editor'); if (!host || !AMS_TD) return;
  amsTuiLoad(function () {
    host = document.getElementById('ams-t-editor'); if (!host || !AMS_TD) return;
    // 다시 그리면 예전 편집기 칸은 이미 화면에서 빠짐 → 화면에 남아 있을 때만 정리
    if (AMS_ED) { if (AMS_ED_HOST && document.body.contains(AMS_ED_HOST)) { try { AMS_ED.destroy(); } catch (e) {} } AMS_ED = null; }
    AMS_ED_HOST = host;
    host.innerHTML = '';
    if (AMS_TUI_STATE === 'ok') {
      AMS_ED = new window.toastui.Editor({
        el: host, height: AMS_ED_PREVIEW === 'tab' ? '440px' : '360px', initialEditType: 'markdown', previewStyle: AMS_ED_PREVIEW, initialValue: AMS_TD.body || '',
        language: 'ko-KR', usageStatistics: false, hideModeSwitch: false, autofocus: false,   // 저절로 커서 가져가면 화면이 편집기까지 내려감
        toolbarItems: [['heading', 'bold', 'italic', 'strike'], ['hr', 'quote'], ['ul', 'ol', 'task', 'indent', 'outdent'], ['table', 'image', 'link'], ['code', 'codeblock']],
        events: { change: function () { if (AMS_ED && AMS_TD) { AMS_TD.body = AMS_ED.getMarkdown(); amsTdMark(); } } },
      });
    } else {
      host.innerHTML = '<div class="adm-muted ams-ed-load">서식 편집기를 불러오지 못해(인터넷 연결 확인) 일반 글 입력칸으로 엽니다.</div><textarea id="ams-t-body" rows="12" oninput="if(AMS_TD){AMS_TD.body=this.value;amsTdMark();}">' + amsE(AMS_TD.body || '') + '</textarea>';
    }
  });
}
// 저장 안 한 변경이 있으면 확인 후 진행
function amsTdGuard(go, msg) {
  if (!AMS_TD || !AMS_TD.dirty) return go();
  amsTplGo = go;
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>저장하지 않은 내용</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm"><b>' + amsE(AMS_TD.title || '새 템플릿') + '</b> 에 저장하지 않은 내용이 있습니다.<br>' + msg + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">계속 고치기</button><button class="adm-btn pri aas-danger" onclick="admCloseModal();amsTplGoRun()">버리고 진행</button></div></div>');
}
var amsTplGo = null;
function amsTplGoRun() { var g = amsTplGo; amsTplGo = null; if (g) g(); }
function amsTplPick(id) {
  if (id === amsTplSel) return;
  amsTdGuard(function () { AMS_TD = null; amsTplSel = id; asiteRender(); }, '버리고 ' + (id === 'new' ? '새 템플릿을 만들까요?' : '다른 템플릿으로 갈까요?'));
}
// [취소] = 고치기 전으로 되돌림(새 템플릿이면 닫고 첫 템플릿으로)
function amsTplCancel() {
  var go = function () { AMS_TD = null; if (amsTplSel === 'new') amsTplSel = AMS.tpl.length ? AMS.tpl[0].id : null; asiteRender(); };
  if (amsTplSel !== 'new' && !(AMS_TD && AMS_TD.dirty)) return;   // 바뀐 게 없으면 그대로
  amsTdGuard(go, amsTplSel === 'new' ? '버리고 닫을까요?' : '고치기 전으로 되돌릴까요?');
}
function amsTplVar(v) {
  if (AMS_ED) { AMS_ED.insertText(v); AMS_ED.focus(); return; }
  var ta = document.getElementById('ams-t-body'); if (!ta) return;
  var s = ta.selectionStart || ta.value.length;
  ta.value = ta.value.slice(0, s) + v + ta.value.slice(ta.selectionEnd || s);
  ta.focus(); ta.selectionStart = ta.selectionEnd = s + v.length;
  if (AMS_TD) { AMS_TD.body = ta.value; amsTdMark(); }
}
function amsTplSave() {
  if (!AMS_TD) return;
  var title = String(AMS_TD.title || '').trim(), body = String(AMS_TD.body || '').trim();
  var html = AMS_ED ? AMS_ED.getHTML() : amsE(body).replace(/\n/g, '<br>');
  if (!title) { admToast('제목을 입력해 주세요.'); return; }
  if (!body) { admToast('내용을 입력해 주세요.'); return; }
  if (amsTplSel === 'new') {
    var id = 'T-' + (Math.max.apply(null, AMS.tpl.map(function (t) { return Number(String(t.id).replace(/\D/g, '')) || 0; }).concat([100])) + 1);
    var today = (typeof admNowStr === 'function') ? admNowStr().slice(0, 10) : new Date().toISOString().slice(0, 10);
    AMS.tpl.unshift({ id: id, title: title, body: body, html: html, date: today }); amsTplSel = id;
    AMS_TD = null; amsPersist(); asiteRender(); admToast('템플릿을 등록했습니다.');
  } else {
    var t = amsTplFind(amsTplSel); if (!t) return;
    t.title = title; t.body = body; t.html = html; AMS_TD = null; amsPersist(); asiteRender(); admToast('템플릿을 저장했습니다.');
  }
}
// 삭제 — 메일링이 연결되어 있으면 막고 어디서 쓰는지 보여 줌
function amsTplAskDel(i) {
  var t = AMS.tpl[i]; if (!t) return;
  var users = amsTplUsers(t.id);
  if (users.length) return amsTplUsedPop(t.id, true);
  amsAskDel('mailtpl', i);
}
function amsTplUsedPop(id, forDel) {
  var t = amsTplFind(id); if (!t) return;
  var users = amsTplUsers(id);
  var rows = users.map(function (m) {
    var i = AMS.mailing.indexOf(m);
    return '<tr><td class="adm-code">' + amsE(m.id) + '</td><td><b>' + amsE(m.title) + '</b><div class="ams-code">' + amsE(m.code || '') + '</div></td><td>' + amsE(m.send) + '</td>'
      + '<td style="text-align:center"><button class="adm-btn sm" onclick="amsTplOpenMailing(' + i + ')">열기</button></td></tr>';
  }).join('');
  admModal('<div class="adm-modal" style="width:560px;max-width:96vw"><div class="adm-modal-head"><b>' + (forDel ? '삭제할 수 없습니다' : '연결된 메일링') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm" style="text-align:left"><b>' + amsE(t.title) + '</b> 에 연결된 메일링이 ' + users.length + '건 있습니다.'
    + (forDel ? '<br><span style="color:#c40025">지우면 이 메일링들이 템플릿 없이 남아 메일이 나가지 않습니다. 메일링리스트에서 다른 템플릿으로 바꾼 뒤 지우세요.</span>' : '') + '</div>'
    + '<div style="padding:0 20px 8px"><table class="adm-table aas-table"><thead><tr><th>메일링ID</th><th>제목 · 메일링 코드</th><th>발송형식</th><th style="text-align:center">수정</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
// 메일링리스트 탭으로 가서 그 메일링 수정 팝업을 엶
function amsTplOpenMailing(i) {
  admCloseModal();
  amsTdGuard(function () {
    AMS_TD = null;
    if (typeof amgTab === 'function') amgTab('mailing', 'mailing'); else adminGo('mailing');
    setTimeout(function () { amsMailingForm(i); }, 50);
  }, '버리고 메일링리스트로 갈까요?');
}

// ════ ③ 발송 현황 — [2026.12.02 남주] admin-mail.js(수진)의 화면을 덮음(그 파일은 안 고침) ════
// AS-IS 발송이력(postbox/SendHistory.vue · popup/SendHistoryViewPopup.vue) 기준 + 목업의 성공 · 실패 · 재발송 유지
//   · 조회: 제목(메일 제목 · 메일링 제목 · 메일링 코드) · 발송일 기간(처음 어제~오늘, AS-IS initDate) · 빠른 기간(오늘 · 7일 · 30일) · 상태 → [조회]
//     [초기화]는 처음 기간(어제~오늘)으로(AS-IS 는 기간까지 비워 전체 기간이 됨)
//   · 칸: 발송일시 · 메일링(제목 + 코드) · 제목(누르면 보낸 메일 보기) · 수신자(이름 외 N명) · 상태 · 재발송
//   · [2026.12.02 남주] 실패 사유를 화면에서 모두 뺌(상태 칸 · 보낸 메일 보기 · 재발송 확인창 · 실패 전체 재발송의 '주소 오류 빼기') — 성공 / 실패만
//     AS-IS 등록일자 · 발송일시는 같은 값(audit.createdDateTime)이라 하나만. 채널 칸은 메일 관리라 뺌. 100건씩 페이지(AS-IS paging.size)
//   · 보낸 메일 보기: 제목 · 발송일시 · 메일링 · 상태 · 수신자 전체 + 내용(서식 그대로, AS-IS Viewer)
//   · 요약 카드는 조회 결과 기준, 누르면 그 상태만. 재발송은 확인 후 새 발송 기록을 만들고 원래 실패 줄은 '재발송함'으로 남김(이력 보존)
//   · [실패 전체 재발송]은 확인창 — 수신 주소 오류는 다시 보내도 실패하므로 기본으로 뺌
//   · 성공 · 실패 · 실패 사유 · 재발송은 AS-IS 에 없음(History 에 상태 칸 없음, MailAdapterLogic 은 실패를 로그만) → 백엔드 · 메일 서버 변경 필요
var AMH_KEY = 'budgetai.admin.asismailhist.v1';
var AMH = null;                 // 발송 기록 [{ id, dt, mailing, code, mtitle, title, md, rcv:[{emp,name}], status, reason, resentTo, resentOf }]
var AMH_PAGE = 100, amhPage = 0;
var AMH_REASONS = { addr: '수신 주소 오류(반송) — 550 5.1.1', timeout: '메일 서버 응답 지연(timeout)', auth: 'SMTP 인증 거부(5.7.1)', size: '첨부파일 용량 초과(25MB)' };
function amhIsAddr(r) { return /주소 오류/.test(r || ''); }
function amhPad(n) { return (n < 10 ? '0' : '') + n; }
function amhDay(off) { var d = new Date(); d.setDate(d.getDate() - off); return d.getFullYear() + '-' + amhPad(d.getMonth() + 1) + '-' + amhPad(d.getDate()); }
function amhNow() { var d = new Date(); return amhDay(0) + ' ' + amhPad(d.getHours()) + ':' + amhPad(d.getMinutes()) + ':' + amhPad(d.getSeconds()); }
// 템플릿에 예시 값을 넣어 보낸 메일 모양을 만듦(목업)
var AMH_VALS = [
  { PROJ_ID: '10412', PROJ_NO: 'P-2026-0412', PROJ_NM: '2026 차세대 ERP 구축', CSTCO_NM: '한빛에너지', PRFM_PRJM_NM: '이봄', NAME_PM: '이봄', BF_PROJ_END_DT: '2026-12-31', AF_PROJ_END_DT: '2027-02-28', XTSN_RSN: '고객 요청으로 범위 추가', URL_LINK: 'https://mis.example.com/budget/10412' },
  { PROJ_ID: '10388', PROJ_NO: 'P-2026-0388', PROJ_NM: '데이터레이크 고도화', CSTCO_NM: '누리텔레콤', PRFM_PRJM_NM: '한민석', NAME_PM: '한민석', BF_PROJ_END_DT: '2026-11-30', AF_PROJ_END_DT: '2026-12-31', XTSN_RSN: '데이터 이관 일정 지연', URL_LINK: 'https://mis.example.com/budget/10388' },
  { PROJ_ID: '10351', PROJ_NO: 'P-2026-0351', PROJ_NM: '보안관제 자동화', CSTCO_NM: '가람물산', PRFM_PRJM_NM: '장재호', NAME_PM: '장재호', BF_PROJ_END_DT: '2026-12-15', AF_PROJ_END_DT: '2027-01-15', XTSN_RSN: '장비 납기 지연', URL_LINK: 'https://mis.example.com/budget/10351' },
];
function amhFill(s, v) { return String(s || '').replace(/\$\{([A-Za-z_]+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
function amhMake(id, dt, mlId, rcvEmps, status, reason, vals) {
  var ml = AMS.mailing.find(function (m) { return m.id === mlId; }) || AMS_DEF.mailing.find(function (m) { return m.id === mlId; }) || {};
  var tp = amsTplFind(ml.tpl) || AMS_DEF.tpl.find(function (t) { return t.id === ml.tpl; }) || { title: ml.title || '', body: '' };
  var rcv = rcvEmps.map(function (e) { var p = amsPerson(e); return { emp: e, name: p ? p.name : e }; });
  return { id: id, dt: dt, mailing: ml.id || '', code: ml.code || '', mtitle: ml.title || '', title: amhFill(tp.title, vals), md: amhFill(tp.body, vals), rcv: rcv, status: status, reason: reason || '', resentTo: '', resentOf: '' };
}
function amhSeed() {
  var V = AMH_VALS, R = AMH_REASONS, n = 3120, out = [];
  // [며칠 전, 시각, 메일링, 수신자, 상태, 사유, 값]
  [[0, '09:15:22', 'ML-21', ['13016', '12008'], '성공', '', 0], [0, '09:02:10', 'ML-20', ['21043', '21055'], '성공', '', 1], [0, '08:31:45', 'ML-19', ['21043'], '실패', R.timeout, 2],
   [0, '08:00:03', 'ML-18', ['11003'], '성공', '', 0], [1, '21:00:00', 'ML-18', ['11003'], '실패', R.auth, 1], [1, '17:40:12', 'ML-21', ['19032'], '성공', '', 1],
   [1, '15:22:51', 'ML-20', ['21055', '23014', '18047'], '성공', '', 2], [1, '10:05:33', 'ML-17', ['15025', '22071', '20066'], '실패', R.addr, 0], [1, '09:10:08', 'ML-21', ['13016'], '성공', '', 2],
   [2, '18:44:19', 'ML-19', ['21055'], '성공', '', 1], [3, '09:18:40', 'ML-17', ['15025', '22071'], '실패', R.size, 1], [3, '03:00:00', 'ML-17', ['15025', '22071', '20066', '18047'], '성공', '', 2],
   [4, '14:12:05', 'ML-21', ['12008'], '성공', '', 0], [5, '11:30:27', 'ML-20', ['21043'], '성공', '', 0], [6, '16:05:59', 'ML-18', ['11003'], '성공', '', 2],
   [8, '10:41:16', 'ML-19', ['21043', '13016'], '성공', '', 0], [12, '09:00:00', 'ML-21', ['13016', '19032'], '성공', '', 1], [15, '13:27:44', 'ML-20', ['21055'], '실패', R.addr, 1],
   [21, '08:55:12', 'ML-17', ['15025', '22071', '20066'], '성공', '', 2], [27, '17:03:31', 'ML-18', ['11003'], '성공', '', 0], [40, '10:10:10', 'ML-21', ['12008'], '성공', '', 2]]
    .forEach(function (x) { out.push(amhMake('H-' + (n--), amhDay(x[0]) + ' ' + x[1], x[2], x[3], x[4], x[5], V[x[6]])); });
  return out;
}
function amhLoad() {
  if (AMH) return;
  try { AMH = JSON.parse(localStorage.getItem(AMH_KEY) || 'null'); } catch (e) { AMH = null; }
  if (!Array.isArray(AMH)) { amsFix(); AMH = amhSeed(); amhPersist(); }
}
function amhPersist() { try { localStorage.setItem(AMH_KEY, JSON.stringify(AMH)); } catch (e) {} }
function amhRcvShort(rcv) { var n = (rcv || []).map(function (r) { return r.name; }); return n.length > 2 ? n.slice(0, 2).join(', ') + ' 외 ' + (n.length - 2) + '명' : n.join(', '); }
function amhRcvFull(rcv) { return (rcv || []).map(function (r) { return r.name + '(' + r.emp + ')'; }).join(', '); }

// ── 조회 조건 ──
function amhDefQ() { return { title: '', from: amhDay(1), to: amhDay(0), status: '' }; }
var amhDraft = amhDefQ(), amhQ = amhDefQ();
function amhSet(k, v) { amhDraft[k] = v; }
function amhQuick(days) { amhDraft.from = amhDay(days); amhDraft.to = amhDay(0); amhSearch(); }
function amhSearch() {
  if (amhDraft.from && amhDraft.to && amhDraft.from > amhDraft.to) { admToast('발송일 시작이 끝보다 늦습니다.'); return; }
  amhQ = JSON.parse(JSON.stringify(amhDraft)); amhPage = 0; asiteRender();
}
function amhReset() { amhDraft = amhDefQ(); amhQ = amhDefQ(); amhPage = 0; asiteRender(); }
function amhCard(st) { amhDraft.status = st; amhSearch(); }
function amhGo(p) { amhPage = p; asiteRender(); }
// 상태를 뺀 조건(요약 카드용) / 상태까지 건 조건(표)
function amhBase() {
  var q = amhQ, t = (q.title || '').toLowerCase();
  return AMH.filter(function (h) {
    var d = h.dt.slice(0, 10);
    if (q.from && d < q.from) return false;
    if (q.to && d > q.to) return false;
    if (t && (h.title + ' ' + h.mtitle + ' ' + h.code).toLowerCase().indexOf(t) < 0) return false;
    return true;
  });
}

function amhHtml() {
  amhLoad();
  var base = amhBase(), q = amhQ, d = amhDraft;
  var rows = base.filter(function (h) { return !q.status || h.status === q.status; });
  var ok = base.filter(function (h) { return h.status === '성공'; }).length;
  var fail = base.filter(function (h) { return h.status === '실패'; }).length;
  var waiting = amhWaiting(base);   // [2026.12.08] 기간과 상관없는 전체 → 지금 조회 결과 안에서만(카드 숫자와 맞춤)
  var pages = Math.max(1, Math.ceil(rows.length / AMH_PAGE)); if (amhPage >= pages) amhPage = pages - 1;
  var view = rows.slice(amhPage * AMH_PAGE, (amhPage + 1) * AMH_PAGE);
  var card = function (st, label, n, cls) {
    return '<button class="amh-card' + (q.status === st ? ' on' : '') + '" onclick="amhCard(\'' + st + '\')"><span>' + label + '</span><b class="' + cls + '">' + n + '</b>건</button>';
  };
  var body = view.length ? view.map(function (h) {
    var st = amhStCell(h, true);   // [2026.12.08] 재발송 칸을 상태 칸에 합침
    return '<tr' + (h.status === '실패' && !h.resentTo ? ' class="amh-fail"' : '') + '><td class="adm-code" style="white-space:nowrap">' + amsE(h.dt) + '</td>'
      + '<td><span class="ams-ell amh-ml" title="' + amsE(h.mtitle) + '">' + amsE(h.mtitle || '-') + '</span><div class="ams-code">' + amsE(h.code) + '</div></td>'
      + '<td><button class="ams-link amh-title" onclick="amhView(\'' + h.id + '\')" title="' + amsE(h.title) + ' — 눌러서 보낸 메일 보기">' + amsE(h.title) + '</button></td>'
      + '<td class="amh-rcv" title="' + amsE(amhRcvFull(h.rcv)) + '">' + amsE(amhRcvShort(h.rcv)) + '</td>'
      + '<td>' + st + '</td></tr>';
  }).join('') : amsEmpty(5, '조건에 맞는 발송 기록이 없습니다. 발송일 기간을 넓혀 보세요.');
  // [2026.12.07 남주] 기록이 많아 쪽 번호를 다 늘어놓지 않고 이전 · 다음
  var pager = pages > 1 ? '<div class="amb-pager"><button class="adm-btn sm" onclick="amhGo(' + (amhPage - 1) + ')"' + (amhPage ? '' : ' disabled') + '>‹ 이전</button>'
    + '<span><b>' + (amhPage + 1) + '</b> / ' + pages + '</span><button class="adm-btn sm" onclick="amhGo(' + (amhPage + 1) + ')"' + (amhPage < pages - 1 ? '' : ' disabled') + '>다음 ›</button></div>' : '';
  return '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>제목 · 메일링</label><input class="adm-search amh-q" value="' + amsE(d.title) + '" placeholder="메일 제목 · 메일링 제목 · 코드" oninput="amhSet(\'title\',this.value)" onkeydown="if(event.key===\'Enter\')amhSearch()"></div>'
    + '<div class="aas-sf"><label>발송일</label><div class="amh-range"><input type="date" class="adm-search" value="' + amsE(d.from) + '" onchange="amhSet(\'from\',this.value)"><span>~</span><input type="date" class="adm-search" value="' + amsE(d.to) + '" onchange="amhSet(\'to\',this.value)">'
    + '<span class="amh-quick">' + [[0, '오늘']].map(function (x) { return '<button class="adm-btn sm" onclick="amhQuick(' + x[0] + ')">' + x[1] + '</button>'; }).join('') + '</span></div></div>'
    + '<div class="aas-sf"><label>상태</label><select class="adm-filter" onchange="amhSet(\'status\',this.value)">' + ['', '성공', '실패'].map(function (s) { return '<option value="' + s + '"' + (d.status === s ? ' selected' : '') + '>' + (s || '전체') + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="amhReset()">초기화</button><button class="adm-btn pri" onclick="amhSearch()">조회</button></div></div>'
    + '<div class="amh-sum">' + card('', '총 발송', base.length, '') + card('성공', '성공', ok, 'ok') + card('실패', '실패', fail, 'fail') + '</div>'
    + (waiting.length ? '<div class="adm-toolbar aas-bar"><span class="aas-sp"></span><button class="adm-btn" onclick="amhResendAllAsk()">실패 ' + waiting.length + '건 모두 재발송</button></div>' : '')
    + '<div class="aas-scroll"><table class="adm-table aas-table amh-table"><thead><tr><th>발송일시</th><th>메일링</th><th>제목</th><th>수신자</th><th>상태</th></tr></thead><tbody>' + body + '</tbody></table></div>' + pager
    + '<div class="adm-note">※ 수신 주소 오류는 다시 보내도 실패하니, 사용자 관리에서 메일 주소를 고친 뒤 재발송하세요.</div>';
}

// ── 보낸 메일 보기(AS-IS SendHistoryViewPopup) ──
function amhStCell(h, longDone) {
  if (h.status === '성공') return '<span class="adm-pill green">성공</span>' + (h.resentOf ? '<div class="amh-sub">' + amsE(h.resentOf) + ' 재발송</div>' : '');
  return '<span class="amh-st"><span class="adm-pill red">실패</span>' + (h.resentTo ? '<span class="amh-sub">재발송함' + (longDone ? ' · ' + amsE(h.resentTo) : '') + '</span>'
    : '<button class="adm-btn sm pri" onclick="amhResendAsk(\'' + h.id + '\')">재발송</button>') + '</span>';
}
function amhView(id) {
  var h = AMH.find(function (x) { return x.id === id; }); if (!h) return;
  var chips = (h.rcv || []).map(function (r) { return '<span class="ams-chip" style="padding-right:10px">' + amsE(r.name) + ' <span class="adm-muted">' + amsE(r.emp) + '</span></span>'; }).join('');
  admModal('<div class="adm-modal wide amh-view"><div class="adm-modal-head"><b>보낸 메일 보기</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="amh-v-body"><div class="amh-v-title">' + amsE(h.title) + '</div>'
    + '<table class="amh-v-meta"><tr><th>발송일시</th><td class="adm-code">' + amsE(h.dt) + '</td><th>상태</th><td>' + (h.status === '성공' ? '<span class="adm-pill green">성공</span>' : '<span class="adm-pill red">실패</span>') + (h.resentTo ? ' <span class="adm-muted">· ' + amsE(h.resentTo) + ' 로 재발송함</span>' : '') + (h.resentOf ? ' <span class="adm-muted">· ' + amsE(h.resentOf) + ' 재발송</span>' : '') + '</td></tr>'
    + '<tr><th>메일링</th><td colspan="3">' + amsE(h.mtitle || '-') + ' <span class="ams-code" style="display:inline">' + amsE(h.code) + '</span> <span class="adm-muted">(' + amsE(h.mailing) + ')</span></td></tr>'
    + '<tr><th>수신자 ' + (h.rcv || []).length + '명</th><td colspan="3"><div class="amh-v-rcv">' + chips + '</div></td></tr></table>'
    + '<div id="amh-v-content" class="amh-v-content"><div class="adm-muted">내용을 불러오는 중…</div></div></div>'
    + '<div class="adm-modal-foot">' + (h.status === '실패' && !h.resentTo ? '<button class="adm-btn pri" onclick="amhResendAsk(\'' + h.id + '\')">재발송</button>' : '') + '<button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
  amsTuiLoad(function () {
    var el = document.getElementById('amh-v-content'); if (!el) return;
    el.innerHTML = '';
    if (AMS_TUI_STATE === 'ok' && window.toastui.Editor.factory) window.toastui.Editor.factory({ el: el, viewer: true, initialValue: h.md || '', usageStatistics: false });
    else el.innerHTML = '<div style="white-space:pre-wrap">' + amsE(h.md || '') + '</div>';
  });
}

// ── 재발송 ──
function amhResendOne(h) {
  var n = { id: 'H-' + (Math.max.apply(null, AMH.map(function (x) { return Number(String(x.id).replace(/\D/g, '')) || 0; })) + 1), dt: amhNow(), mailing: h.mailing, code: h.code, mtitle: h.mtitle, title: h.title, md: h.md, rcv: h.rcv, status: '성공', reason: '', resentTo: '', resentOf: h.id };
  AMH.unshift(n); h.resentTo = n.id; return n;
}
function amhResendAsk(id) {
  var h = AMH.find(function (x) { return x.id === id; }); if (!h) return;
  admModal('<div class="adm-modal" style="width:460px"><div class="adm-modal-head"><b>메일 재발송</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">재발송 하시겠습니까?<br><br><b>' + amsE(h.title) + '</b><br><span class="adm-muted">수신자 · ' + amsE(amhRcvShort(h.rcv)) + '</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="amhResendDo(\'' + id + '\')">재발송</button></div></div>');
}
function amhResendDo(id) {
  var h = AMH.find(function (x) { return x.id === id; }); if (!h || h.resentTo) return;
  var n = amhResendOne(h); amhPersist(); admCloseModal();
  if (amhQ.to && amhQ.to < amhDay(0)) { amhQ.to = amhDraft.to = amhDay(0); }   // 새 기록(오늘)이 보이게
  asiteRender(); admToast(amhRcvShort(h.rcv) + ' 에게 재발송했습니다. (' + n.id + ', 목업: 실제 발송 없음)');
}
function amhWaiting(base) { return (base || amhBase()).filter(function (h) { return h.status === '실패' && !h.resentTo; }); }
function amhResendAllAsk() {
  var all = amhWaiting();
  if (!all.length) { admToast('재발송할 실패 건이 없습니다.'); return; }
  admModal('<div class="adm-modal" style="width:480px"><div class="adm-modal-head"><b>실패 모두 재발송</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">지금 조회한 발송일 <b>' + amsE(amhQ.from || '처음') + ' ~ ' + amsE(amhQ.to || '오늘') + '</b> 안에서 재발송하지 않은 실패 <b>' + all.length + '건</b>을 다시 보냅니다.'
    + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="amhResendAllDo()">재발송</button></div></div>');
}
function amhResendAllDo() {
  var list = amhWaiting();
  list.forEach(amhResendOne); amhPersist(); admCloseModal();
  amhQ.to = amhDraft.to = amhDay(0); asiteRender();
  admToast('실패 ' + list.length + '건을 재발송했습니다. (목업: 실제 발송 없음)');
}
// 메일링리스트 [전송](수동) → 발송 기록 하나 남김(목업)
function amhLogManual(i) {
  amhLoad(); var r = AMS.mailing[i]; if (!r) return;
  var emps = r.rcvType === '개인' ? amsEmps(r.rcv) : (r.rcv ? amsEmps(r.rcv) : amsRoleUsers(r.rcvRole).map(function (u) { return u.emp; }));
  var tp = amsTplFind(r.tpl) || { title: r.title, body: '' };
  var id = 'H-' + (Math.max.apply(null, AMH.map(function (x) { return Number(String(x.id).replace(/\D/g, '')) || 0; }).concat([3000])) + 1);
  AMH.unshift({ id: id, dt: amhNow(), mailing: r.id, code: r.code || '', mtitle: r.title, title: amhFill(tp.title, AMH_VALS[0]), md: amhFill(tp.body, AMH_VALS[0]),
    rcv: emps.map(function (e) { var p = amsPerson(e); return { emp: e, name: p ? p.name : e }; }), status: '성공', reason: '', resentTo: '', resentOf: '' });
  amhPersist();
}

// ════ [2026.12.07 남주] [메일] — 메일링리스트 + 메일 템플릿을 한 화면으로 (현업 레퍼런스: 왼쪽 메일 목록 + 오른쪽 [메일 양식 | 발송 이력]) ════
//   · 메일이 많고 자주 보내서, 메일 하나를 고르면 그 메일의 양식과 보낸 기록을 같은 자리에서 보는 게 관리하기 쉽다(현업)
//   · 왼쪽: 메일 코드 · 메일명 · 발송형식 · 재발송 안 한 실패 건수. 오른쪽: [메일 양식] = 메일링 칸 + 받는 사람 + 템플릿(고르기 · 그 자리에서 제목 · 내용 고침)
//     [발송 이력] = 이 메일로 보낸 기록(기간 · 상태, 보낸 메일 보기 · 재발송 — 발송 현황과 같은 동작)
//   · 템플릿은 AS-IS 처럼 여러 메일이 같이 씀 — 같이 쓰는 메일이 있으면 알려 주고, 저장할 때 한 번 더 확인. [이 메일용 새 템플릿으로]로 떼어 낼 수 있음
//   · 저장은 [저장] 한 번(메일링 + 템플릿). 저장 안 한 변경이 있으면 다른 메일 · 탭으로 갈 때 확인
//   · 메일별 발송 이력은 AS-IS DB 로는 안 됨 — 발송 이력(BZH_MAIL_SNDN_HST)에 메일링 칸이 없음 → 백엔드 변경 필요(문서 11)
//   [2026.12.07 남주 2차] 현업 피드백 — 템플릿이 너무 아래 → 오른쪽을 [발송 설정 | 템플릿 | 발송 이력] 세 탭으로(고른 탭은 다른 메일로 가도 유지)
//     · 편집기가 저절로 커서를 가져가 화면이 내려가던 것 고침(autofocus:false) · 탭 바꾸면 오른쪽 머리가 보이게
//     · 발송 이력은 양이 많아 7 · 30 · 90일 버튼 대신 발송일 기간(기본 어제~오늘) + 수신자 · 상태 [조회] + 쪽 넘김(20건)
//     · 잡다한 정보 뺌 — 탭 옆 건수 · 성공/실패 합계 · 목록의 실패 건수 · 메일링ID 칸 · 아래 안내 글
var AMB_SEL = null;          // 고른 메일링 id | 'new'
var AMB_TAB = 'form';        // 'form'(발송 설정) | 'tpl'(템플릿) | 'hist'(발송 이력)
var AMB_ORIG = '';           // 고칠 때 처음 값(JSON) — 바뀜 판단
function ambHqDef() { return { from: amhDay(0), ft: '00:00', to: amhDay(0), tt: '23:59', rcv: '', status: '' }; }   // [2026.12.09] 기본 오늘 하루(예전 어제~오늘) · [12.10] 분 단위 시각
// [2026.12.10 남주] 발송 이력 탭을 열어도 저절로 조회하지 않음 — AMB_HQ = null 이면 안내만, [조회]를 눌러야 나옴(다른 메일로 가도 다시 null)
var AMB_HQ = null, AMB_HD = ambHqDef(), AMB_HP = 0, AMB_HSIZE = 20;   // 발송 이력 조건(적용 · 입력 중) · 쪽
var AMS_ED_PREVIEW = 'vertical';         // 편집기 미리보기 모양 — [메일] 화면은 좁아서 'tab'(작성 | 미리보기)

function ambBlank() { return { code: '', title: '', event: '', rcvType: '개인', rcvRole: '', rcv: '', key: '', tpl: '', page: '', send: '이벤트 수신 시' }; }
function ambIdx(id) { return AMS.mailing.findIndex(function (m) { return m.id === id; }); }
// 고른 메일의 작업본(AMS_FD) — 수신자 팝업도 이 값을 씀
function ambLoad(id) {
  var i = id === 'new' ? -1 : ambIdx(id);
  var o = i >= 0 ? JSON.parse(JSON.stringify(AMS.mailing[i])) : ambBlank();
  AMS_FD = { i: i >= 0 ? i : null, o: o, inline: true };
  AMB_ORIG = JSON.stringify(o);
  AMS_TD = null;
}
function ambMailDirty() { return !!(AMS_FD && AMS_FD.inline && JSON.stringify(AMS_FD.o) !== AMB_ORIG); }
function ambDirty() { return AMB_SEL === 'new' || ambMailDirty() || !!(AMS_TD && AMS_TD.dirty); }
function ambMark() {
  var d = ambDirty(), b = document.getElementById('amb-dirty'); if (b) b.style.display = d ? '' : 'none';
  var s = document.getElementById('amb-save'); if (s) s.disabled = !d;
  var f = document.getElementById('amb-dot-form'); if (f) f.style.display = AMB_SEL === 'new' || ambMailDirty() ? '' : 'none';
  var t = document.getElementById('amb-dot-tpl'); if (t) t.style.display = AMS_TD && AMS_TD.dirty ? '' : 'none';
}
function ambSet(k, v, redraw) { if (!AMS_FD) return; AMS_FD.o[k] = v; if (redraw) asiteRender(); else ambMark(); }
// 저장 안 한 변경이 있으면 확인 후 진행
var ambGoFn = null;
function ambGuard(go, msg) {
  if (!AMB_SEL || !ambDirty()) return go();
  ambGoFn = go;
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>저장하지 않은 내용</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm"><b>' + amsE((AMS_FD && AMS_FD.o.title) || '새 메일') + '</b> 에 저장하지 않은 내용이 있습니다.<br>' + msg + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">계속 고치기</button><button class="adm-btn pri aas-danger" onclick="admCloseModal();ambGoRun()">버리고 진행</button></div></div>');
}
function ambGoRun() { var g = ambGoFn; ambGoFn = null; if (g) g(); }
function ambPick(id) {
  if (id === AMB_SEL) return;
  ambGuard(function () { AMB_SEL = id; ambLoad(id); AMB_HP = 0; AMB_HQ = null; if (id === 'new') AMB_TAB = 'form'; asiteRender(); ambScrollHead(); },'버리고 ' + (id === 'new' ? '새 메일을 만들까요?' : '다른 메일로 갈까요?'));
}
function ambTab(t) { if (t === AMB_TAB) return; AMB_TAB = t; asiteRender(); ambScrollHead(); }
// 오른쪽 머리(메일명 · 탭)가 화면 위로 올라가 있으면 보이게 내림 — 탭 · 메일을 바꿨는데 화면 중간에 떨어지지 않게
function ambScrollHead() {
  var m = document.getElementById('asite-main'), h = document.querySelector('.amb-main'); if (!m || !h) return;
  var top = h.getBoundingClientRect().top - m.getBoundingClientRect().top;
  if (top < 0) m.scrollTop += top - 12;
}
function ambCancel() {
  ambGuard(function () {
    if (AMB_SEL === 'new') { AMB_SEL = null; AMS_FD = null; AMS_TD = null; } else ambLoad(AMB_SEL);
    asiteRender();
  }, AMB_SEL === 'new' ? '버리고 닫을까요?' : '고치기 전으로 되돌릴까요?');
}

// ── 화면 ──
function ambHtml() {
  amsFix(); amhLoad();
  AMS_ED_PREVIEW = 'tab';
  var q = amsQ.mailing;
  var rows = AMS.mailing.filter(function (r) {
    return (!q.send || r.send === q.send) && (!q.title || (r.title + ' ' + (r.code || '')).toLowerCase().indexOf(q.title.toLowerCase()) >= 0);
  });
  if (AMB_SEL !== 'new' && !rows.some(function (r) { return r.id === AMB_SEL; }) && !ambDirty()) { AMB_SEL = rows.length ? rows[0].id : null; if (AMB_SEL) ambLoad(AMB_SEL); }
  if (AMB_SEL && (!AMS_FD || !AMS_FD.inline)) ambLoad(AMB_SEL);
  var list = rows.length ? rows.map(function (r) {
    var on = r.id === AMB_SEL;
    return '<tr class="' + (on ? 'aas-on' : '') + '" onclick="ambPick(\'' + r.id + '\')">'
      + '<td><div class="amb-code">' + amsE(r.code || '-') + '</div><div class="amb-ttl">' + amsE(r.title) + (on && ambDirty() ? ' <span class="ams-dirty">저장 안 됨</span>' : '') + '</div></td>'
      + '<td class="amb-st"><span class="adm-pill ' + (r.send === '수동' ? 'amber' : 'blue') + '">' + amsE(r.send === '이벤트 수신 시' ? '이벤트' : r.send) + '</span></td></tr>';
  }).join('') : amsEmpty(2, '조건에 맞는 메일이 없습니다.');
  if (AMB_SEL === 'new') list = '<tr class="aas-on"><td><div class="amb-code">새 메일</div><div class="amb-ttl">' + amsE(AMS_FD.o.title || '(메일명 없음)') + ' <span class="ams-dirty">저장 안 됨</span></div></td><td></td></tr>' + list;
  var side = '<div class="amb-side"><div class="adm-toolbar aas-bar"><span class="aas-cnt">메일 <b>' + rows.length + '</b>개</span><span class="aas-sp"></span>'
    + '<button class="adm-btn sm pri" onclick="ambPick(\'new\')">＋ 메일 등록</button></div>'
    + '<div class="amb-list"><table class="adm-table aas-table amb-table"><thead><tr><th>메일 코드 · 메일명</th><th class="amb-st">발송형식</th></tr></thead><tbody>' + list + '</tbody></table></div></div>';
  var main = AMB_SEL ? ambDetail() : '<div class="amb-none">왼쪽에서 메일을 고르거나 [＋ 메일 등록]을 누르세요.</div>';
  return '<div class="amb-wrap">' + amsSearchBox('mailing', [{ k: 'title', label: '메일명 · 메일 코드' }, { k: 'send', label: '발송형식', opts: AMS_SEND }])
    + '<div class="amb-split">' + side + '<div class="amb-main">' + main + '</div></div></div>';
}

function ambDetail() {
  var o = AMS_FD.o, isNew = AMB_SEL === 'new', saved = isNew ? null : AMS.mailing[AMS_FD.i];
  if (isNew && AMB_TAB === 'hist') AMB_TAB = 'form';
  var dot = function (id, on) { return '<span id="' + id + '" class="amb-dot" title="저장 안 한 변경" style="' + (on ? '' : 'display:none') + '"></span>'; };
  var tab = function (k, label, extra) { return '<button class="' + (AMB_TAB === k ? 'on' : '') + '"' + (k === 'hist' && isNew ? ' disabled title="저장한 뒤 볼 수 있습니다"' : ' onclick="ambTab(\'' + k + '\')"') + '>' + label + (extra || '') + '</button>'; };
  var head = '<div class="amb-head"><div class="amb-head-t"><b>' + amsE(o.title || (isNew ? '새 메일' : '')) + '</b>' + (o.code ? '<span class="amb-code">' + amsE(o.code) + '</span>' : '')
    + '<span class="aas-sp"></span>'
    + (!isNew && saved && saved.send === '수동' ? '<button class="adm-btn sm pri" onclick="ambSend()">전송</button>' : '')
    + (!isNew ? '<button class="adm-btn sm del" onclick="ambAskDel()">삭제</button>' : '') + '</div>'
    + '<div class="amb-tabs">' + tab('form', '발송 설정', dot('amb-dot-form', isNew || ambMailDirty())) + tab('tpl', '템플릿', dot('amb-dot-tpl', !!(AMS_TD && AMS_TD.dirty))) + tab('hist', '발송 이력') + (AMB_TAB === 'hist' ? '' : ambBar()) + '</div></div>';
  if (AMB_TAB === 'hist') return head + ambHistHtml(AMH.filter(function (h) { return h.mailing === AMB_SEL; }));
  return head + (AMB_TAB === 'tpl' ? ambTplSec() : ambFormHtml());
}
// 저장 버튼 — 탭 줄 오른쪽. [발송 설정] · [템플릿] 탭 공통(저장은 두 탭을 한 번에)
function ambBar() {
  var d = ambDirty();
  return '<span class="amb-bar"><span id="amb-dirty" class="ams-dirty" style="' + (d ? '' : 'display:none') + '">저장 안 됨</span>'
    + '<button class="adm-btn" onclick="ambCancel()">취소</button><button id="amb-save" class="adm-btn pri" onclick="ambSave()"' + (d ? '' : ' disabled') + '>' + (AMB_SEL === 'new' ? '등록' : '저장') + '</button></span>';
}

function ambFormHtml() {
  var F = AMS_FD, o = F.o, isNew = AMB_SEL === 'new', has = amsHasRcv(o);
  var fld = function (label, body, req, wide, hint) { return '<div class="amb-f' + (wide ? ' wide' : '') + '"><label>' + label + (req ? ' <span class="req">*</span>' : '') + '</label><div class="amb-v">' + body + (hint ? '<div class="amb-hint">' + hint + '</div>' : '') + '</div></div>'; };
  var sel = function (k, opts, blank) { return amsSel('amb-' + k, opts, o[k], blank, 'ambSet(\'' + k + '\',this.value,true)'); };
  var sec1 = '<div class="amb-sec"><div class="amb-sec-h">기본</div><div class="amb-grid">'
    + fld('메일 코드', isNew ? '<input id="ams-f-code" value="' + amsE(o.code) + '" placeholder="예: BUDGET_APPROVAL_REQ" maxlength="50" oninput="amsCodeIn(this);ambMark()">' : '<input value="' + amsE(o.code) + '" disabled>', true, false, isNew ? '영문 대문자 · 숫자 · _ 만. 저장 뒤에는 못 고칩니다.' : '')
    + fld('발송형식', sel('send', AMS_SEND, ''), true)
    + fld('메일명', '<input id="ams-f-title" value="' + amsE(o.title) + '" oninput="ambSet(\'title\',this.value)">', true, true)
    + fld('연결 이벤트', sel('event', AMS_EVENTS, '없음'))
    + fld('연결화면', sel('page', amsPages(), '없음'))
    + '</div></div>';
  var rcv;
  if (o.rcvType === '개인') rcv = fld('수신자 <span class="adm-muted">(' + amsEmps(o.rcv).length + '명)</span>', '<div class="ams-chips">' + amsChips(o.rcv, '아직 고르지 않았습니다.') + '<button class="adm-btn sm" onclick="amsMpOpen(\'all\')">' + AMS_IC + ' 구성원 검색</button></div>', false, true);
  else {
    var role = amsRole(o.rcvRole);
    rcv = fld('권한 그룹', '<div class="ams-pick-in amb-pick"><input readonly value="' + amsE(amsRoleName(o.rcvRole)) + '" placeholder="눌러서 권한 그룹 고르기" onclick="amsRpOpen()">'
        + (o.rcvRole !== '' ? '<button class="ams-pick-x" onclick="amsFdRoleClear()" title="비우기">✕</button>' : '') + '<button class="ams-pick-b" onclick="amsRpOpen()" title="권한 그룹 검색">' + AMS_IC + '</button></div>'
        + (role ? '<div class="amb-hint">그룹 사용자 ' + amsRoleUsers(role.id).length + '명</div>' : ''), false, true)
      + fld('그룹 안 수신자', '<div class="ams-chips">' + amsChips(o.rcv, role ? '그룹 전체' : '권한 그룹을 먼저 고르세요.') + '<button class="adm-btn sm" onclick="amsMpOpen(\'role\')"' + (role ? '' : ' disabled') + '>' + AMS_IC + ' 그룹 안에서 고르기</button></div>', false, true, '고르지 않으면 그룹 전체에게 보냅니다.');
  }
  var sec2 = '<div class="amb-sec"><div class="amb-sec-h">받는 사람</div><div class="amb-grid">'
    + fld('수신자유형', '<div class="ams-seg">' + AMS_RCV.map(function (t) { return '<button class="' + (o.rcvType === t ? 'on' : '') + '" onclick="amsFdType(\'' + t + '\')">' + t + '</button>'; }).join('') + '</div>', true, true)
    + rcv
    + fld('업무키', '<input id="ams-f-key" value="' + amsE(o.key || '') + '" placeholder="' + (has ? '' : '예: PJT_CLOSE_D30') + '"' + (has ? ' disabled' : '') + ' oninput="ambSet(\'key\',this.value)">', false, true, has ? '수신자를 비워야 입력할 수 있습니다.' : '')
    + '</div></div>';
  return sec1 + sec2;
}

// 템플릿 — 고르기 + 그 자리에서 제목 · 내용 고침(AMS_TD · amsTplMount 재사용)
function ambTplSec() {
  var o = AMS_FD.o, tid = AMS_TD && AMS_TD.id === 'new' ? 'new' : o.tpl;
  var opts = AMS.tpl.map(function (t) { return [t.id, t.title + '  (' + t.id + ')']; });
  var pick = '<div class="amb-tplpick">' + amsSel('amb-tpl', tid === 'new' ? [['new', '새 템플릿 (저장하면 만들어짐)']].concat(opts) : opts, tid, tid === 'new' ? '' : '템플릿 선택', 'ambTplPick(this.value)')
    + '<button class="adm-btn sm" onclick="ambTplNew(false)">＋ 새 템플릿</button>'
    + (tid ? '<button class="adm-btn sm" onclick="ambPreview()">미리보기</button><button class="adm-btn sm" onclick="ambTestAsk()">테스트 발송</button>' : '') + '</div>';
  if (!tid) return '<div class="amb-tplbox">' + pick + '<div class="amb-hint">템플릿을 고르거나 새로 만드세요. 템플릿 없이는 메일을 보낼 수 없습니다.</div></div>';
  var d = amsTdFor(tid);
  var others = tid === 'new' ? [] : amsTplUsers(tid).filter(function (m) { return m.id !== o.id; });
  var share = others.length ? '<div class="amb-share">이 템플릿을 <b>다른 메일 ' + others.length + '개</b>가 같이 씁니다 — '
      + others.map(function (m) { return '<button class="amb-lnk" onclick="ambPick(\'' + m.id + '\')">' + amsE(m.title) + '</button>'; }).join(', ')
      + '. 고치면 그 메일들도 바뀝니다. <button class="adm-btn sm" onclick="ambTplNew(true)">이 메일용 새 템플릿으로</button></div>' : '';
  setTimeout(amsTplMount, 0);
  return '<div class="amb-tplbox">' + pick + share
    + '<div class="amb-f wide"><label>메일 제목 <span class="req">*</span></label><div class="amb-v"><input id="ams-t-title" value="' + amsE(d.title) + '" oninput="amsTdTitle(this.value);ambMark()"></div></div>'
    + '<div id="ams-t-editor" class="ams-editor"><div class="adm-muted ams-ed-load">서식 편집기를 불러오는 중…</div></div><span id="ams-t-dirty" style="display:none"></span>'
    + '<div class="ams-vars"><span class="ams-vars-h">넣을 수 있는 값 <span class="adm-muted">(누르면 커서 자리에 넣음)</span></span>' + AMS_VARS.map(function (v) {
        return '<button class="ams-var" onclick="amsTplVar(\'${' + v[0] + '}\');ambMark()" title="' + amsE(v[1]) + '"><code>${' + v[0] + '}</code><span>' + amsE(v[1]) + '</span></button>';
      }).join('') + '</div>'
    + (tid !== 'new' && !others.length ? '<div class="amb-tpldel"><button class="amb-lnk del" onclick="ambTplAskDel()">이 템플릿 삭제</button></div>' : '')
    + '</div>';
}
function ambTplPick(id) {
  var go = function () { AMS_TD = null; if (id !== 'new') AMS_FD.o.tpl = id; asiteRender(); };
  if (AMS_TD && AMS_TD.dirty) {
    ambGoFn = go;
    admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>템플릿 바꾸기</b><button class="adm-modal-x" onclick="admCloseModal();asiteRender()">✕</button></div><div class="aas-confirm">지금 템플릿에 저장하지 않은 내용이 있습니다.<br>버리고 다른 템플릿으로 바꿀까요?</div><div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal();asiteRender()">계속 고치기</button><button class="adm-btn pri aas-danger" onclick="admCloseModal();ambGoRun()">버리고 바꾸기</button></div></div>');
    return;
  }
  go();
}
// 새 템플릿 — copy=true 면 지금 제목 · 내용을 복사해 이 메일만 쓰는 템플릿으로
function ambTplNew(copy) {
  var src = copy && AMS_TD ? { title: AMS_TD.title, body: AMS_TD.body } : { title: '', body: '' };
  AMS_TD = { id: 'new', title: src.title, body: src.body, dirty: true };
  asiteRender(); setTimeout(ambMark, 0);
  if (copy) admToast('지금 내용을 복사했습니다. 저장하면 이 메일만 쓰는 새 템플릿이 됩니다.');
}
function ambTplAskDel() {
  var t = amsTplFind(AMS_FD.o.tpl); if (!t) return;
  admModal('<div class="adm-modal" style="width:420px"><div class="adm-modal-head"><b>템플릿 삭제</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm"><b>' + amsE(t.title) + '</b> 템플릿을 삭제할까요?<br><span class="adm-muted">이 메일은 템플릿이 비게 되어, 다른 템플릿을 고를 때까지 보낼 수 없습니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri aas-danger" onclick="ambTplDel()">삭제</button></div></div>');
}
function ambTplDel() {
  var id = AMS_FD.o.tpl; AMS.tpl = AMS.tpl.filter(function (t) { return t.id !== id; });
  AMS.mailing.forEach(function (m) { if (m.tpl === id) m.tpl = ''; });
  AMS_FD.o.tpl = ''; var og = JSON.parse(AMB_ORIG); og.tpl = ''; AMB_ORIG = JSON.stringify(og); AMS_TD = null;
  amsPersist(); admCloseModal(); asiteRender(); admToast('템플릿을 삭제했습니다.');
}

// ── 저장 — 메일링 + 템플릿 한 번에 ──
function ambSave(confirmed) {
  var F = AMS_FD; if (!F) return;
  var o = F.o, i = F.i;
  o.title = String(o.title || '').trim(); o.key = String(o.key || '').trim(); o.code = String(o.code || '').trim();
  if (!o.code) { admToast('메일 코드를 입력해 주세요.'); var c = document.getElementById('ams-f-code'); if (c) c.focus(); return; }
  if (!/^[A-Z][A-Z0-9_]*$/.test(o.code)) { admToast('메일 코드는 영문 대문자로 시작하고 대문자 · 숫자 · _ 만 쓸 수 있습니다.'); return; }
  if (AMS.mailing.some(function (m, k) { return k !== i && m.code === o.code; })) { admToast('이미 있는 메일 코드입니다: ' + o.code); return; }
  if (!o.title) { admToast('메일명을 입력해 주세요.'); var t = document.getElementById('ams-f-title'); if (t) t.focus(); return; }
  var td = AMS_TD && (AMS_TD.dirty || AMS_TD.id === 'new') ? AMS_TD : null;
  if (td) {
    if (!String(td.title || '').trim()) { admToast('메일 제목을 입력해 주세요.'); var tt = document.getElementById('ams-t-title'); if (tt) tt.focus(); return; }
    if (!String(td.body || '').trim()) { admToast('메일 내용을 입력해 주세요.'); return; }
    var others = td.id === 'new' ? [] : amsTplUsers(td.id).filter(function (m) { return m.id !== o.id; });
    if (others.length && !confirmed) {
      admModal('<div class="adm-modal" style="width:460px"><div class="adm-modal-head"><b>같이 쓰는 템플릿</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
        + '<div class="aas-confirm" style="text-align:left">이 템플릿을 <b>다른 메일 ' + others.length + '개</b>가 같이 씁니다.<br>' + others.map(function (m) { return '· ' + amsE(m.title); }).join('<br>')
        + '<br><br>저장하면 그 메일들도 바뀝니다. 이 메일만 바꾸려면 [취소] 후 [이 메일용 새 템플릿으로]를 누르세요.</div>'
        + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="admCloseModal();ambSave(true)">같이 바꾸고 저장</button></div></div>');
      return;
    }
    var html = AMS_ED ? AMS_ED.getHTML() : amsE(td.body).replace(/\n/g, '<br>');
    if (td.id === 'new') {
      var nid = 'T-' + (Math.max.apply(null, AMS.tpl.map(function (x) { return Number(String(x.id).replace(/\D/g, '')) || 0; }).concat([100])) + 1);
      var today = (typeof admNowStr === 'function') ? admNowStr().slice(0, 10) : new Date().toISOString().slice(0, 10);
      AMS.tpl.unshift({ id: nid, title: String(td.title).trim(), body: String(td.body).trim(), html: html, date: today }); o.tpl = nid;
    } else { var tp = amsTplFind(td.id); if (tp) { tp.title = String(td.title).trim(); tp.body = String(td.body).trim(); tp.html = html; } }
  }
  if (i == null) { o.id = 'ML-' + (Math.max.apply(null, AMS.mailing.map(function (m) { return Number(String(m.id).replace(/\D/g, '')) || 0; }).concat([0])) + 1); AMS.mailing.unshift(o); }
  else AMS.mailing[i] = o;
  AMB_SEL = o.id; amsPersist(); ambLoad(o.id); asiteRender();
  admToast(i == null ? '메일을 등록했습니다.' : '저장했습니다.');
}
function ambAskDel() { var i = AMS_FD && AMS_FD.i; if (i == null) return; amsAskDel('mailing', i); }
function ambSend() {
  if (ambDirty()) { admToast('저장하지 않은 내용이 있습니다. 먼저 [저장]하세요.'); return; }
  amsSendAsk(AMS_FD.i);
}
// 미리보기 — 예시 값을 넣은 받는 사람 모양(발송 이력 '보낸 메일 보기'와 같은 모양)
function ambPreview() {
  if (!AMS_TD) { admToast('템플릿을 먼저 고르세요.'); return; }
  var v = AMH_VALS[0], title = amhFill(AMS_TD.title, v), md = amhFill(AMS_TD.body, v);
  admModal('<div class="adm-modal wide amh-view"><div class="adm-modal-head"><b>미리보기</b><span class="adm-muted" style="margin-left:8px;font-size:12.5px">${…} 자리는 예시 값으로 채움</span><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="amh-v-body"><div class="amh-v-title">' + amsE(title || '(제목 없음)') + '</div><div id="amb-pv" class="amh-v-content"><div class="adm-muted">불러오는 중…</div></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
  amsTuiLoad(function () {
    var el = document.getElementById('amb-pv'); if (!el) return; el.innerHTML = '';
    if (AMS_TUI_STATE === 'ok' && window.toastui.Editor.factory) window.toastui.Editor.factory({ el: el, viewer: true, initialValue: md || '', usageStatistics: false });
    else el.innerHTML = '<div style="white-space:pre-wrap">' + amsE(md || '') + '</div>';
  });
}
// 테스트 발송 — 나에게(로그인 사용자) 지금 양식으로. AS-IS 에 없음 · 목업 스텁(발송 이력에 남기지 않음)
function ambTestAsk() {
  if (!AMS_TD) { admToast('템플릿을 먼저 고르세요.'); return; }
  var me = (typeof AIP_ME !== 'undefined' && AIP_ME) || '13016', p = amsPerson(me);
  admModal('<div class="adm-modal" style="width:440px"><div class="adm-modal-head"><b>테스트 발송</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">지금 양식(저장 안 한 내용 포함)으로 테스트 메일을 보냅니다.<br><br>받는 사람 · <b>' + amsE(p ? p.name : me) + '</b> <span class="adm-muted">(' + amsE(me) + ', 나)</span><br><span class="adm-muted">${…} 자리는 예시 값으로 채웁니다. 발송 이력에는 남지 않습니다.</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="admCloseModal();admToast(\'테스트 메일을 보냈습니다. (목업: 실제 발송 없음)\')">보내기</button></div></div>');
}

// ── 발송 이력(이 메일) ──
// 양이 많아 기간 버튼(7 · 30 · 90일) 대신 발송일 기간을 직접 정하고 [조회] — 기본 오늘 하루(12/09), 최대 7일, 20건씩 쪽 넘김
// [2026.12.09] 발송일은 최대 7일(시작일 · 끝일 포함, 예: 12/03 ~ 12/09) — 달력에서 아예 못 고름(aasRange). 손으로 친 경우는 [조회] 때 알림
var AMB_HMAX = 7;
function ambHq(k, v) { AMB_HD[k] = v; }
function ambHDays(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000) + 1; }
function ambHqGo() {
  if (!AMB_HD.from || !AMB_HD.to) { admToast('발송일 기간을 정해 주세요.'); return; }
  if (!AMB_HD.ft || !AMB_HD.tt) { admToast('발송 시각을 입력해 주세요.'); return; }
  if (AMB_HD.from + ' ' + AMB_HD.ft > AMB_HD.to + ' ' + AMB_HD.tt) { admToast('발송일시 시작이 끝보다 늦습니다.'); return; }
  if (ambHDays(AMB_HD.from, AMB_HD.to) > AMB_HMAX) { admToast('발송일은 최대 ' + AMB_HMAX + '일까지 조회할 수 있습니다. (지금 ' + ambHDays(AMB_HD.from, AMB_HD.to) + '일)'); return; }
  AMB_HQ = JSON.parse(JSON.stringify(AMB_HD)); AMB_HP = 0; asiteRender();
}
// [2026.12.10] 시각 칸 — 24시간 HH:MM 글자 칸(브라우저 time 칸은 '오전 12:00'처럼 보여 헷갈림). '930' → 09:30, '9' → 09:00, 틀리면 원래 값으로
function ambHm(el, onOk) {
  var v = String(el.value || '').replace(/\D/g, ''), h, m;
  if (v.length <= 2) { h = +v; m = 0; } else if (v.length === 3) { h = +v.slice(0, 1); m = +v.slice(1); } else { h = +v.slice(0, 2); m = +v.slice(2, 4); }
  if (!v || h > 23 || m > 59) { admToast('시각은 00:00 ~ 23:59 로 입력해 주세요. (예: 09:30)'); el.value = el.getAttribute('data-old') || ''; return; }
  el.value = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; el.setAttribute('data-old', el.value); onOk(el.value);
}
function ambHqToday() { AMB_HD.from = AMB_HD.to = amhDay(0); AMB_HD.ft = '00:00'; AMB_HD.tt = '23:59'; ambHqGo(); }   // [오늘] — 오늘 하루 전체로 바로 조회(누른 때만)
function ambHpGo(p) { AMB_HP = p; asiteRender(); ambScrollHead(); }
function ambHistHtml(all) {
  var q = AMB_HQ || {}, dr = AMB_HD, r = (q.rcv || '').trim().toLowerCase();
  var lo = q.from + ' ' + (q.ft || '00:00'), hi = q.to + ' ' + (q.tt || '23:59');
  var rows = !AMB_HQ ? [] : all.filter(function (h) {
    var d = h.dt.slice(0, 16);   // [2026.12.10] 분 단위로 비교
    if (q.from && d < lo) return false;
    if (q.to && d > hi) return false;
    if (q.status && h.status !== q.status) return false;
    if (r && !(h.rcv || []).some(function (x) { return (x.name + ' ' + x.emp).toLowerCase().indexOf(r) >= 0; })) return false;
    return true;
  });
  var pages = Math.max(1, Math.ceil(rows.length / AMB_HSIZE)); if (AMB_HP >= pages) AMB_HP = pages - 1;
  var view = rows.slice(AMB_HP * AMB_HSIZE, (AMB_HP + 1) * AMB_HSIZE);
  var body = view.length ? view.map(function (h) {
    var st = amhStCell(h, false);   // [2026.12.08] 재발송 칸을 상태 칸에 합침
    return '<tr' + (h.status === '실패' && !h.resentTo ? ' class="amh-fail"' : '') + '><td class="adm-code" style="white-space:nowrap">' + amsE(h.dt.slice(0, 16)) + '</td>'
      + '<td><button class="ams-link amb-htitle" onclick="amhView(\'' + h.id + '\')" title="' + amsE(h.title) + ' — 눌러서 보낸 메일 보기">' + amsE(h.title) + '</button></td>'
      + '<td class="amh-rcv" title="' + amsE(amhRcvFull(h.rcv)) + '">' + amsE(amhRcvShort(h.rcv)) + '</td><td>' + st + '</td></tr>';
  }).join('') : amsEmpty(4, '조건에 맞는 발송 기록이 없습니다. 발송일 기간을 바꿔 보세요.');
  var enter = ' onkeydown="if(event.key===\'Enter\')ambHqGo()"';
  var cond = '<div class="amb-hbar">'
    + '<span class="amb-hg"><label>발송일시</label><input type="date" value="' + amsE(dr.from) + '"' + aasRange('from', dr.from, dr.to, AMB_HMAX) + ' onchange="ambHq(\'from\',this.value);aasRangeSync(this)"><input class="amb-tin" maxlength="5" inputmode="numeric" placeholder="00:00" value="' + amsE(dr.ft) + '" data-old="' + amsE(dr.ft) + '" title="시작 시각 — 24시간, 분 단위(예: 09:30)" onchange="ambHm(this,function(v){ambHq(\'ft\',v)})"><span>~</span><input type="date" value="' + amsE(dr.to) + '"' + aasRange('to', dr.from, dr.to, AMB_HMAX) + ' onchange="ambHq(\'to\',this.value);aasRangeSync(this)"><input class="amb-tin" maxlength="5" inputmode="numeric" placeholder="23:59" value="' + amsE(dr.tt) + '" data-old="' + amsE(dr.tt) + '" title="끝 시각 — 24시간, 분 단위(예: 18:00)" onchange="ambHm(this,function(v){ambHq(\'tt\',v)})"><button class="adm-btn sm" onclick="ambHqToday()">오늘</button><span class="amb-hmax">최대 ' + AMB_HMAX + '일</span></span>'
    + '<span class="amb-hg"><label>수신자</label><input class="amb-hrcv" value="' + amsE(dr.rcv) + '" placeholder="이름 · 사번" oninput="ambHq(\'rcv\',this.value)"' + enter + '>'
    + '<label class="amb-hl2">상태</label><select onchange="ambHq(\'status\',this.value)">' + ['', '성공', '실패'].map(function (s) { return '<option value="' + s + '"' + (dr.status === s ? ' selected' : '') + '>' + (s || '전체') + '</option>'; }).join('') + '</select><button class="adm-btn sm pri" onclick="ambHqGo()">조회</button></span></div>';
  var pager = pages > 1 ? '<div class="amb-pager"><button class="adm-btn sm" onclick="ambHpGo(' + (AMB_HP - 1) + ')"' + (AMB_HP ? '' : ' disabled') + '>‹ 이전</button>'
    + '<span><b>' + (AMB_HP + 1) + '</b> / ' + pages + '</span><button class="adm-btn sm" onclick="ambHpGo(' + (AMB_HP + 1) + ')"' + (AMB_HP < pages - 1 ? '' : ' disabled') + '>다음 ›</button></div>' : '';
  if (!AMB_HQ) return cond + '<div class="amb-wait">발송일시(분 단위, 최대 ' + AMB_HMAX + '일)를 정하고 <b>[조회]</b>를 누르면 발송 기록이 나옵니다.</div>';
  return cond
    + '<div class="aas-scroll"><table class="adm-table aas-table amh-table amb-ht"><colgroup><col style="width:160px"><col><col style="width:108px"><col style="width:136px"></colgroup><thead><tr><th>발송일시</th><th>제목</th><th>수신자</th><th>상태</th></tr></thead><tbody>' + body + '</tbody></table></div>' + pager;
}

(function ambStyle() {
  if (document.getElementById('amb-style')) return;
  var st = document.createElement('style'); st.id = 'amb-style';
  st.textContent = ''
    + '.amb-split{display:flex;gap:14px;align-items:flex-start}'
    + '.amb-side{flex:0 0 340px;min-width:0;position:sticky;top:57px;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:10px 10px 6px}.amb-side .aas-bar{margin-bottom:6px}'
    + '.amb-list{max-height:calc(100vh - 230px);overflow:auto}.amb-table td{cursor:pointer;vertical-align:middle}.amb-table tr.aas-on td{background:#e8f0fe}.amb-table tr.aas-on td:first-child{box-shadow:inset 3px 0 0 #2563eb}'
    + '.amb-code{font-family:var(--sk-mono,ui-monospace,Consolas,monospace);font-size:12px;color:#475569}.amb-ttl{font-size:13.5px;font-weight:700;color:#0f172a;margin-top:1px}'
    + '.amb-st{text-align:center;white-space:nowrap;width:76px}'
    + '.amb-main{flex:1 1 0;min-width:0;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:12px;padding:14px 16px}'
    + '.amb-none{padding:48px;text-align:center;color:#475569}'
    + '.amb-head{border-bottom:1px solid var(--sk-border,#e5e7eb);margin:-2px 0 14px}.amb-head-t{display:flex;align-items:center;gap:8px;margin-bottom:8px}.amb-head-t b{font-size:17px;color:#0f172a}'
    + '.amb-tabs{display:flex;gap:2px}.amb-tabs>button{border:0;background:none;font:inherit;font-size:14px;font-weight:700;color:#475569;padding:8px 14px;border-bottom:2px solid transparent;margin-bottom:-1px;cursor:pointer}.amb-tabs>button.on{color:#1d4ed8;border-bottom-color:#2563eb}.amb-tabs>button:disabled{color:#94a3b8;cursor:not-allowed}'
    + '.amb-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#d97706;margin-left:6px;vertical-align:middle}'
    + '.amb-bar{display:flex;align-items:center;gap:6px;margin-left:auto;padding-bottom:6px}.amb-tabs{align-items:center;min-height:44px}'
    + '.amb-sec{margin-bottom:16px}.amb-sec-h{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:#334155;margin-bottom:8px}'
    + '.amb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:12px 14px}'
    + '.amb-f{display:flex;flex-direction:column;gap:5px;min-width:0}.amb-f.wide{grid-column:1/-1}.amb-f>label{font-size:12.5px;font-weight:800;color:#475569}.amb-f .req{color:#dc2626}'
    + '.amb-v input,.amb-v select{width:100%;box-sizing:border-box;height:34px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;padding:0 10px;font:inherit;font-size:13.5px;background:#fff}.amb-v input:disabled{background:#f1f5f9;color:#64748b}'
    + '.amb-pick input{padding-right:56px;cursor:pointer}.amb-hint{font-size:12.5px;color:#475569;margin-top:2px}'
    + '.amb-tplbox{border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}'
    + '.amb-tplpick{display:flex;gap:6px;align-items:center}.amb-tplpick select{flex:1;min-width:0;height:34px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;padding:0 10px;font:inherit;font-size:13.5px;background:#fff}'
    + '.amb-share{font-size:13px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 10px;line-height:1.7}.amb-share .adm-btn{margin-left:4px}'
    + '.amb-lnk{border:0;background:none;padding:0;font:inherit;color:#1d4ed8;text-decoration:underline;text-underline-offset:2px;cursor:pointer}.amb-lnk.del{color:#b91c1c}.amb-tpldel{font-size:12.5px}'
    + '.amb-hmax{font-size:12.5px;color:#475569;white-space:nowrap}'
    + '.amb-hbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:10px 12px;background:#f8fafc;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px}.amb-hg{display:inline-flex;align-items:center;gap:6px;margin-right:4px}.amb-hg:last-child{margin-left:auto;margin-right:0}.amb-hbar label{font-size:12.5px;font-weight:800;color:#475569}.amb-hbar input,.amb-hbar select{height:32px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;padding:0 8px;font:inherit;font-size:13px;background:#fff}.amb-hbar input[type=date]{width:128px}.amb-hbar input.amb-tin{width:62px;text-align:center;font-variant-numeric:tabular-nums}.amb-wait{padding:44px 16px;text-align:center;color:#475569;font-size:14px;border:1px dashed var(--sk-border-strong,#cbd5e1);border-radius:10px}.amb-hrcv{width:96px}.amb-pager{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px;font-size:13px;color:#475569}'
    + '.amb-ht .amb-htitle{max-width:100%;display:block}.amb-ht{table-layout:fixed}.amb-ht td{overflow:hidden;text-overflow:ellipsis}.amb-wrap .adm-muted{color:#475569}.amb-wrap .adm-note{color:#475569}';
  document.head.appendChild(st);
})();

// ── 화면 등록: ADMIN_SECTIONS 에 넣고(메뉴 묶음이 탭으로 씀) admSectionBody 를 감쌈 ──
(function amsRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  [{ key: 'mailing', icon: '📮', title: '메일', group: 'ops', desc: '메일을 고르면 언제 · 누구에게 보내는지(발송 설정), 어떤 내용으로 보내는지(템플릿), 보낸 기록(발송 이력)을 한 자리에서 봅니다.', src: '관리자 직접 등록 (AS-IS 메일발송 관리 + 템플릿관리)' },
   { key: 'mailtpl', icon: '📝', title: '메일 템플릿', group: 'ops', desc: '메일 제목과 내용 틀을 관리합니다. ${…} 자리는 발송 때 실제 값으로 바뀝니다.', src: '관리자 직접 작성 (AS-IS 템플릿관리)' }]
    .forEach(function (s) { if (!ADMIN_SECTIONS.some(function (x) { return x.key === s.key; })) ADMIN_SECTIONS.push(s); });
  var before = admSectionBody;
  // [2026.12.02] 'mail'(발송 현황, admin-mail.js 수진)도 여기서 그림 — 그 파일은 안 고침
  // [2026.12.07] 'mailing' = [메일](ambHtml — 메일링리스트 + 템플릿 + 메일별 발송 이력). 예전 화면(amsMailingHtml · amsTplHtml)은 코드만 남김
  admSectionBody = function (key) { if (key !== 'mailing' && key !== 'mailtpl') AMS_ED_PREVIEW = 'vertical'; return key === 'mailing' || key === 'mailtpl' ? ambHtml() : key === 'mail' ? amhHtml() : before(key); };
  var ms = ADMIN_SECTIONS.find(function (x) { return x.key === 'mail'; });
  if (ms) { ms.desc = '시스템이 보낸 메일 기록입니다. 보낸 내용을 보고, 실패 건은 재발송합니다.'; ms.src = '메일 발송 기록(AS-IS 발송이력) + 발송 결과 · 재발송(백엔드 변경 필요)'; }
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
    + '.ams-var{border:1px solid #cfe0fb;background:var(--sk-blue-soft,#e8f0fe);color:var(--sk-blue-deep,#1d4ed8);border-radius:6px;padding:3px 7px;font-size:12px;font-family:inherit;cursor:pointer}'
    // [2026.12.02] 템플릿 개편 — 편집 칸 넓게(미리보기가 옆에 붙음) · 값 버튼(코드 + 뜻) · 저장 안 됨 · 연결된 메일링
    + '.ams-tsplit .aas-main{flex:1 1 0;min-width:0}.ams-tsplit .ams-edit{flex:0 0 62%;min-width:0}'
    + '.ams-edit-h{display:flex;align-items:center;gap:6px}.ams-edit-h .ams-dirty{margin-left:auto}'
    + '.ams-dirty{display:inline-block;font-size:12px;font-weight:800;color:#92400e;background:#fef3c7;border:1px solid #fde68a;border-radius:999px;padding:1px 9px}'
    + '.ams-used{border:0;background:none;padding:0;margin-top:3px;font:inherit;font-size:12px;color:var(--sk-blue-deep,#1d4ed8);cursor:pointer;text-decoration:underline}'
    + '.ams-editor{min-height:120px}.ams-editor textarea{width:100%;box-sizing:border-box;margin-top:6px}.ams-ed-load{font-size:13px;padding:10px 2px}'
    + '.ams-editor .toastui-editor-defaultUI{border-radius:8px;font-family:inherit}.ams-editor .toastui-editor-contents{font-size:14px}'
    + '.ams-vars-h{width:100%;font-size:12.5px;font-weight:800;color:#475569}'
    // [2026.12.02] 발송 현황
    + '.amh-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}'
    + '.amh-card{text-align:left;background:#fff;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:10px 14px;font:inherit;font-size:12.5px;color:#475569;cursor:pointer}.amh-card:hover{border-color:#93c5fd}.amh-card.on{border-color:var(--sk-blue,#2563eb);box-shadow:0 0 0 2px #dbeafe}'
    + '.amh-card span{display:block;font-weight:800;margin-bottom:2px}.amh-card b{font-size:19px;font-weight:900;color:#0f172a;margin-right:2px;font-variant-numeric:tabular-nums}.amh-card b.ok{color:#167a4a}.amh-card b.fail{color:#c40025}'
    + '.aas-searchbox .amh-q{width:290px;max-width:100%}'
    + '.amh-range{display:flex;align-items:center;gap:6px}.amh-range input[type=date]{width:150px}.amh-quick{display:inline-flex;gap:4px;margin-left:4px}'
    + '.amh-title{max-width:300px}.amh-ml{max-width:150px}.amh-reason{font-size:12px;color:#c40025;margin-top:3px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.amh-sub{font-size:12px;color:#475569}.amh-st{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.amh-rcv{white-space:nowrap}.amb-hl2{margin-left:8px}'
    + '.amh-table .ams-code{font-size:12px;color:#475569}.amh-table td{vertical-align:middle}'
    + '.adm-table tr.amh-fail td{background:#fffafa}.amh-pager{display:flex;gap:4px;justify-content:center;margin:10px 0}.amh-ck{display:inline-flex;gap:6px;align-items:center;cursor:pointer}'
    + '.amh-view{width:760px;max-width:96vw}.amh-v-body{padding:16px 20px;max-height:70vh;overflow:auto}.amh-v-title{font-size:17px;font-weight:900;margin-bottom:10px}'
    + '.amh-v-meta{width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:12px}.amh-v-meta th{width:96px;text-align:left;color:#64748b;font-weight:800;padding:6px 8px;background:#f8fafc;border:1px solid #eef2f7;white-space:nowrap}.amh-v-meta td{padding:6px 10px;border:1px solid #eef2f7}'
    + '.amh-v-rcv{display:flex;flex-wrap:wrap;gap:5px;max-height:92px;overflow:auto}.amh-reason-in{color:#c40025;font-size:13px}'
    + '.amh-v-content{border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:14px 18px;min-height:140px;background:#fff}.amh-v-content .toastui-editor-contents{font-size:14px}'
    + '.ams-var{display:inline-flex;align-items:center;gap:5px}.ams-var code{font-family:var(--sk-mono,ui-monospace,Consolas,monospace);font-size:12px;background:none}.ams-var span{color:#475569;font-size:11.5px}';
  document.head.appendChild(st);
})();
