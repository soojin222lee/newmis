// ════════════════════════════════════════════════════════════════
//  관리자 > 운영 관리 > [운영 알림] · [로그 · 이력] 탭 — [2026.12.02 남주]
//  AS-IS 에 없는 화면(수진 admin.js 목업에서 새로 만든 것). admin.js 의 admTable('notify') · admLogHtml 을 admSectionBody 데코레이터로 덮는다(admin.js 는 고치지 않음).
//  [외부 연동] 탭 — [2026.12.08] 등록 · 수정 표(admin.js) → 연동 상태판(헬스 체크 · 마지막 데이터 수신)으로 덮음(aopIgHtml)
//
//  운영 알림
//   · 수신 대상: 글자('팀장·PM') → 메일링리스트처럼 수신자유형(개인 / 권한 그룹)을 골라 사람 · 권한 그룹으로 지정
//     개인 = 구성원 검색 팝업(여러 명), 권한 그룹 = 권한 관리 > 권한 그룹 트리 팝업(하나) + 그룹 안에서 고르기(안 고르면 그룹 전체)
//   · 하는 일 없던 [저장] 없앰. 시스템 · SMS · 이메일을 실제로 쓸지는 현업 확인 중
//   · [2026.12.02] 채널: '시스템·이메일' 같은 묶음 고르기 → 시스템 · 이메일 · SMS 를 따로 체크해 여러 개 고름(하나 이상 필수)
//   · 처음 데이터의 '팀장·PM' 처럼 두 역할을 적은 것은 권한 그룹 하나로 옮김(메일링리스트와 같이 권한 그룹은 하나 — 제 해석)
//  로그 · 이력(AS-IS 와 별개 — 새로 만든 화면)
//   · [2026.12.02] 사용자가 어느 화면에서 무엇을 했는지(백엔드 요청 로그처럼): 칸 = 일시 · 사용자 · 화면(메뉴 경로) · 동작 · 대상 · 결과 · IP, 줄 누르면 요청 주소 · 처리 시간 · 오류 메시지
//     동작 = 접속 · 조회 · 등록 · 수정 · 삭제 · 다운로드 · 로그인 · 로그아웃. 예전 목업(업무 이름 액션 · 배치 SYSTEM 줄)은 잘못이라 다시 만듦
//   · 기간 조회(기본 오늘, 최대 7일 — 2026.12.09 1개월 → 7일, 달력에서 막음) · 화면 · 동작 · 결과 · 검색어(사용자 · 사번 · 대상 · IP) → [조회]. [‹ 오늘 ›]으로 기간 옮기기
//   · 최근 것부터(시간순) · 페이지 나누기(기본 50) + N개씩 보기 · CSV 는 조회 조건에 맞는 것만
//   · [2026.12.08 UX 점검] 결과 칸: 성공은 글자만 · 실패만 빨간 배지 / '실패 N건' 누르면 실패만 / ‹ 이전 · 오늘 · 다음 › (오늘 넘어가면 막음) / 표 제목 줄 고정 /
//     표 아래 ※ 안내 뺌 · 흐린 글자 진하게 · 줄에 마우스 올리면 바탕색(눌러서 상세)
//   · 목업 로그는 날짜마다 사람별 흐름(로그인 → 화면 접속 → 조회 · 저장 → 로그아웃)으로 만들어 보여 줌(평일 많고 주말 적음, 같은 날은 늘 같은 내용)
//   · [2026.12.09] 로그인 이력만 남김(현업): 칸 = No · 일시 · 사용자 · 구분(로그인 / 로그아웃) · 결과 · 실패 사유 · IP, 조건 = 기간 · 구분 · 결과 · 검색어(사용자 · 사번 · IP).
//     화면 · 대상 칸과 조건, 줄 눌러 보는 상세 팝업은 뺌(위 12.02 설명 중 화면 · 동작 부분은 지난 내용)
// ════════════════════════════════════════════════════════════════

var AOP_KEY = 'aop-v1';
var AOP_CH = ['시스템', '이메일', 'SMS'];   // 따로따로, 여러 개 고름
var AOP = { notify: [] };
function aopE(s) { return aasE(s); }
function aopZ(n) { return (n < 10 ? '0' : '') + n; }
function aopNow() { var d = new Date(); return d.getFullYear() + '-' + aopZ(d.getMonth() + 1) + '-' + aopZ(d.getDate()) + ' ' + aopZ(d.getHours()) + ':' + aopZ(d.getMinutes()) + ':' + aopZ(d.getSeconds()); }
function aopToday() { return aopNow().slice(0, 10); }
function aopAddDay(d, n) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2] + n); return x.getFullYear() + '-' + aopZ(x.getMonth() + 1) + '-' + aopZ(x.getDate()); }
function aopDays(a, b) { var p = a.split('-'), q = b.split('-'); return Math.round((new Date(+q[0], +q[1] - 1, +q[2]) - new Date(+p[0], +p[1] - 1, +p[2])) / 86400000); }
function aopHash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }   // 고르게 섞이도록(FNV-1a + 섞기)
function aopWd(d) { return ['일', '월', '화', '수', '목', '금', '토'][new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay()]; }

// 권한 그룹 · 구성원은 메일 화면(admin-asis-mail.js)과 같은 함수를 씀
function aopRoleList() { return (typeof amsRoleList === 'function') ? amsRoleList() : []; }
function aopRole(id) { return (typeof amsRole === 'function') ? amsRole(id) : null; }
function aopRoleName(id) { return (typeof amsRoleName === 'function') ? amsRoleName(id) : ''; }
function aopRoleUsers(id) { return (typeof amsRoleUsers === 'function') ? amsRoleUsers(id) : []; }
function aopEmps(csv) { return String(csv || '').split(',').filter(Boolean); }
function aopPerson(e) { return (typeof amsPerson === 'function') ? amsPerson(e) : null; }
function aopShort(csv) { var n = aopEmps(csv).map(function (e) { var p = aopPerson(e); return p ? p.name : e; }); return n.length > 2 ? n.slice(0, 2).join(', ') + ' 외 ' + (n.length - 2) + '명' : n.join(', '); }
function aopHasRcv(o) { return o.rcvType === '개인' ? !!o.rcv : (o.rcvRole !== '' && o.rcvRole != null); }

(function aopLoad() {
  var s = null; try { s = JSON.parse(localStorage.getItem(AOP_KEY) || 'null'); } catch (e) {}
  if (s && s.notify) { AOP = s; return; }
  // 처음: 수진 목업(ADM_DEFAULTS.notify)의 수신 대상 글자 → 권한 그룹(권한 관리의 id)
  var map = { '팀장·PM': 12, 'PM·담당자': 11, 'PM': 11, '운영자': 2 };
  AOP.notify = ((typeof ADM_DEFAULTS !== 'undefined' && ADM_DEFAULTS.notify) || []).map(function (r, n) {
    var role = r.type === '월마감 인건비 반영' ? 13 : map[r.target];
    return { id: n + 1, type: r.type, event: r.event, channels: aopChSplit(r.channel), rcvType: '권한 그룹', rcvRole: role || '', rcv: '', use: r.use !== '미사용', old: r.target };
  });
})();
function aopChSplit(v) { var a = Array.isArray(v) ? v : String(v || '').split(/[·,\/\s]+/); return AOP_CH.filter(function (c) { return a.indexOf(c) >= 0; }); }
// 예전 저장분(channel 글자 하나) → channels 배열
(function aopFixCh() { var ch = false; AOP.notify.forEach(function (r) { if (!r.channels) { r.channels = aopChSplit(r.channel); delete r.channel; ch = true; } }); if (ch) aopPersist(); })();
function aopPersist() { try { localStorage.setItem(AOP_KEY, JSON.stringify(AOP)); } catch (e) {} }

// ════ 운영 알림 ════
function aopRcvCell(r) {
  if (!aopHasRcv(r)) return '<span class="ams-need">미지정</span>';
  if (r.rcvType === '개인') return '<span class="ams-rt">개인</span>' + aopE(aopShort(r.rcv));
  return '<span class="adm-tag">' + aopE(aopRoleName(r.rcvRole) || '권한 그룹 미지정') + '</span>' + (r.rcv ? ' <span class="adm-muted">' + aopE(aopShort(r.rcv)) + '</span>' : ' <span class="adm-muted">전체 ' + aopRoleUsers(r.rcvRole).length + '명</span>');
}
function aopNotifyHtml() {
  var rows = AOP.notify.map(function (r) {
    return '<tr class="' + (r.use ? '' : 'aas-ended') + '"><td><b>' + aopE(r.type) + '</b></td><td class="adm-muted">' + aopE(r.event) + '</td><td>' + ((r.channels || []).length ? r.channels.map(function (c) { return '<span class="adm-tag aop-ch">' + aopE(c) + '</span>'; }).join('') : '<span class="ams-need">미지정</span>') + '</td>'
      + '<td>' + aopRcvCell(r) + '</td>'
      + '<td style="text-align:center"><button class="adm-pill ' + (r.use ? 'green' : 'gray') + ' aas-pillbtn" onclick="aopNotifyUse(' + r.id + ')" title="눌러서 ' + (r.use ? '미사용' : '사용') + '으로">' + (r.use ? '사용' : '미사용') + '</button></td>'
      + '<td style="text-align:center;white-space:nowrap"><button class="adm-btn sm" onclick="aopNotifyForm(' + r.id + ')">수정</button> <button class="adm-btn sm del" onclick="aopNotifyAskDel(' + r.id + ')">삭제</button></td></tr>';
  }).join('') || aasEmpty(6, '등록된 알림이 없습니다.');
  return '<div class="adm-toolbar aas-bar"><span class="aas-cnt">알림 <b>' + AOP.notify.length + '</b>건 <span class="adm-muted">· 사용 ' + AOP.notify.filter(function (r) { return r.use; }).length + '건</span></span><span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="aopNotifyForm(null)">＋ 알림 등록</button></div>'
    + '<table class="adm-table aas-table aop-table"><colgroup><col style="width:20%"><col style="width:20%"><col style="width:170px"><col><col style="width:90px"><col style="width:128px"></colgroup>'
    + '<thead><tr><th>알림 유형</th><th>트리거 이벤트</th><th>채널</th><th>수신 대상</th><th style="text-align:center">사용여부</th><th style="text-align:center">관리</th></tr></thead><tbody>' + rows + '</tbody></table>'
    + '<div class="adm-note">※ 트리거 이벤트가 생기면 고른 채널로 수신 대상에게 알립니다. 수신 대상은 메일링리스트처럼 <b>개인</b>(구성원 여러 명) 또는 <b>권한 그룹</b>(권한 관리의 권한 그룹 — 안에서 고르지 않으면 그룹 전체)으로 정합니다.<br>'
    + '※ 이메일 채널의 실제 발송 성공 / 실패 · 재발송은 [메일 관리 > 발송 현황]에서 봅니다. 사용여부는 칸을 눌러 바로 바꿉니다. 채널(시스템 · SMS)을 실제로 쓸지는 확인 중입니다.</div>';
}
function aopNotifyUse(id) { var r = AOP.notify.find(function (x) { return x.id === id; }); if (!r) return; r.use = !r.use; aopPersist(); asiteRender(); admToast('「' + r.type + '」 알림을 ' + (r.use ? '사용' : '미사용') + '으로 바꿨습니다.'); }
var AOP_FD = null;   // { id, o }
function aopNotifyForm(id) {
  var r = id == null ? null : AOP.notify.find(function (x) { return x.id === id; });
  AOP_FD = { id: id, o: r ? JSON.parse(JSON.stringify(r)) : { type: '', event: '', channels: ['시스템'], rcvType: '권한 그룹', rcvRole: '', rcv: '', use: true } };
  aopFormRender();
}
function aopFdSet(k, v) { if (AOP_FD) AOP_FD.o[k] = v; }
function aopFdCh(c, on, el) {   // 채널 체크 — 다시 그리지 않고(입력 중인 값 유지) 순서는 시스템 · 이메일 · SMS 로
  var a = AOP_FD.o.channels || [], k = a.indexOf(c); if (on && k < 0) a.push(c); if (!on && k >= 0) a.splice(k, 1);
  AOP_FD.o.channels = AOP_CH.filter(function (x) { return a.indexOf(x) >= 0; }); if (el) el.parentNode.classList.toggle('on', !!on);
}
function aopFdType(v) { var o = AOP_FD.o; o.rcvType = v; o.rcvRole = ''; o.rcv = ''; aopFormRender(); }
function aopFdDrop(e) { var o = AOP_FD.o; o.rcv = aopEmps(o.rcv).filter(function (x) { return x !== e; }).join(','); aopFormRender(); }
function aopFdRoleClear() { var o = AOP_FD.o; o.rcvRole = ''; o.rcv = ''; aopFormRender(); }
function aopChips(csv, empty) {
  var es = aopEmps(csv); if (!es.length) return '<span class="adm-muted ams-chip-empty">' + empty + '</span>';
  return es.map(function (e) { var p = aopPerson(e); return '<span class="ams-chip">' + aopE(p ? p.name : e) + ' <span class="adm-muted">' + aopE(e) + '</span><button onclick="aopFdDrop(\'' + aopE(e) + '\')" title="고른 사람에서 없앰">✕</button></span>'; }).join('');
}
var AOP_IC = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
function aopFormRender() {
  var F = AOP_FD; if (!F) return; var o = F.o, rcv;
  if (o.rcvType === '개인') {
    rcv = '<div class="adm-field full"><label>수신자 <span class="adm-muted">(' + aopEmps(o.rcv).length + '명)</span></label><div class="ams-chips">' + aopChips(o.rcv, '아직 고르지 않았습니다.') + '<button class="adm-btn sm" onclick="aopMpOpen(\'all\')">' + AOP_IC + ' 구성원 검색</button></div></div>';
  } else {
    var role = aopRole(o.rcvRole);
    rcv = '<div class="adm-field"><label>권한 그룹<span class="req">*</span></label><div class="ams-pick-in"><input readonly value="' + aopE(aopRoleName(o.rcvRole)) + '" placeholder="눌러서 권한 그룹 고르기" onclick="aopRpOpen()">'
      + (o.rcvRole !== '' ? '<button class="ams-pick-x" onclick="aopFdRoleClear()" title="비우기">✕</button>' : '') + '<button class="ams-pick-b" onclick="aopRpOpen()" title="권한 그룹 검색">' + AOP_IC + '</button></div></div>'
      + '<div class="adm-field"><label>&nbsp;</label><div class="adm-muted ams-hint">' + (role ? '그룹 사용자 ' + aopRoleUsers(role.id).length + '명' : '') + '</div></div>'
      + '<div class="adm-field full"><label>그룹 안 수신자 <span class="adm-muted">(고르지 않으면 그룹 전체에게 알립니다)</span></label><div class="ams-chips">' + aopChips(o.rcv, role ? '그룹 전체' : '권한 그룹을 먼저 고르세요.')
      + '<button class="adm-btn sm" onclick="aopMpOpen(\'role\')"' + (role ? '' : ' disabled') + '>' + AOP_IC + ' 그룹 안에서 고르기</button></div></div>';
  }
  admModal('<div class="adm-modal wide ams-modal"><div class="adm-modal-head"><b>' + (F.id != null ? '알림 수정' : '알림 등록') + '</b><button class="adm-modal-x" onclick="aopFormClose()">✕</button></div>'
    + '<div class="adm-form">'
    + '<div class="adm-field"><label>알림 유형<span class="req">*</span></label><input id="aop-f-type" value="' + aopE(o.type) + '" placeholder="예: 예산 승인요청 도착" oninput="aopFdSet(\'type\',this.value)"></div>'
    + '<div class="adm-field"><label>채널<span class="req">*</span> <span class="adm-muted">(여러 개 고를 수 있음)</span></label><div class="aop-chs">' + AOP_CH.map(function (c) { return '<label class="aop-chk' + ((o.channels || []).indexOf(c) >= 0 ? ' on' : '') + '"><input type="checkbox"' + ((o.channels || []).indexOf(c) >= 0 ? ' checked' : '') + ' onchange="aopFdCh(\'' + c + '\',this.checked,this)"> ' + c + '</label>'; }).join('') + '</div></div>'
    + '<div class="adm-field full"><label>트리거 이벤트<span class="req">*</span></label><input id="aop-f-event" value="' + aopE(o.event) + '" placeholder="예: 실행예산 상신" oninput="aopFdSet(\'event\',this.value)"></div>'
    + '<div class="adm-field"><label>사용여부</label><select onchange="aopFdSet(\'use\',this.value===\'사용\')"><option' + (o.use ? ' selected' : '') + '>사용</option><option' + (o.use ? '' : ' selected') + '>미사용</option></select></div>'
    + '<div class="adm-sec full">받는 사람</div>'
    + '<div class="adm-field full"><label>수신자유형<span class="req">*</span></label><div class="ams-seg">' + ['개인', '권한 그룹'].map(function (t) { return '<button class="' + (o.rcvType === t ? 'on' : '') + '" onclick="aopFdType(\'' + t + '\')">' + t + '</button>'; }).join('') + '</div></div>'
    + rcv + (o.old ? '<div class="adm-field full"><div class="adm-muted ams-hint">예전 목업의 수신 대상 글자: \'' + aopE(o.old) + '\'</div></div>' : '')
    + '</div><div class="adm-modal-foot"><button class="adm-btn" onclick="aopFormClose()">취소</button><button class="adm-btn pri" onclick="aopNotifySave()">' + (F.id != null ? '수정' : '등록') + '</button></div></div>');
}
function aopFormClose() { AOP_FD = null; admCloseModal(); }
function aopNotifySave() {
  var F = AOP_FD; if (!F) return; var o = F.o;
  o.type = String(o.type || '').trim(); o.event = String(o.event || '').trim();
  if (!o.type) { admToast('알림 유형을 입력해 주세요.'); document.getElementById('aop-f-type').focus(); return; }
  if (!o.event) { admToast('트리거 이벤트를 입력해 주세요.'); document.getElementById('aop-f-event').focus(); return; }
  if (!(o.channels || []).length) { admToast('채널을 하나 이상 선택해 주세요.'); return; }
  if (o.rcvType === '개인' && !o.rcv) { admToast('수신자 정보를 선택해 주세요.'); return; }
  if (o.rcvType === '권한 그룹' && !aopRole(o.rcvRole)) { admToast('권한 그룹 정보를 선택해 주세요.'); return; }
  delete o.old;
  if (F.id == null) { o.id = Math.max.apply(null, AOP.notify.map(function (x) { return x.id; }).concat([0])) + 1; AOP.notify.push(o); }
  else AOP.notify[AOP.notify.findIndex(function (x) { return x.id === F.id; })] = o;
  AOP_FD = null; aopPersist(); admCloseModal(); asiteRender(); admToast('알림을 ' + (F.id != null ? '수정' : '등록') + '했습니다.');
}
function aopNotifyAskDel(id) {
  var r = AOP.notify.find(function (x) { return x.id === id; }); if (!r) return;
  aasConfirm('삭제 확인', '<b>' + aopE(r.type) + '</b> 알림을 삭제하시겠습니까?<br><span class="adm-muted">잠시 멈추려면 삭제 대신 사용여부를 \'미사용\'으로 바꾸세요.</span>', '삭제', 'aopNotifyDel(' + id + ')');
}
function aopNotifyDel(id) { AOP.notify = AOP.notify.filter(function (x) { return x.id !== id; }); aopPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.'); }

// 구성원 고르기(여러 명) — 메일링리스트의 구성원 검색 팝업과 같은 모양
var AOP_MP = null;   // { mode, by, q, qOn, org, sel, items }
function aopMpOpen(mode) { AOP_MP = { mode: mode, by: 'name', q: '', qOn: '', org: '전체', sel: aopEmps(AOP_FD.o.rcv), items: [] }; aopMpRender(); }
function aopMpBy(v) { AOP_MP.by = v; }
function aopMpSearch() { var el = document.getElementById('aop-mp-q'); AOP_MP.q = el ? el.value : AOP_MP.q; AOP_MP.qOn = (AOP_MP.q || '').trim(); aopMpRender(); }
function aopMpOrg(n) { AOP_MP.org = n; AOP_MP.q = ''; AOP_MP.qOn = ''; aopMpRender(); }
function aopMpToggle(e) { var s = AOP_MP.sel, k = s.indexOf(e); if (k >= 0) s.splice(k, 1); else s.push(e); aopMpRender(); }
function aopMpAll(on) { AOP_MP.items.forEach(function (m) { var k = AOP_MP.sel.indexOf(m.emp); if (on && k < 0) AOP_MP.sel.push(m.emp); if (!on && k >= 0) AOP_MP.sel.splice(k, 1); }); aopMpRender(); }
function aopMpOk() { AOP_FD.o.rcv = AOP_MP.sel.join(','); AOP_MP = null; aopFormRender(); }
function aopMpCancel() { AOP_MP = null; aopFormRender(); }
function aopMpRender() {
  var P = AOP_MP, isRole = P.mode === 'role', mem = (typeof AAS !== 'undefined' && AAS.member) || [];
  var src = isRole ? aopRoleUsers(AOP_FD.o.rcvRole).map(function (u) { return mem.find(function (x) { return x.emp === u.emp; }) || u; }) : mem;
  var inOrg = function (dept, org) { return typeof aipInOrg === 'function' ? aipInOrg(dept, org) : (!org || org === '전체' || dept === org); };
  var items = src.filter(function (m) { if (P.qOn) return String(P.by === 'emp' ? m.emp : m.name).indexOf(P.qOn) >= 0; return isRole || inOrg(m.dept, P.org); });
  P.items = items;
  var allOn = items.length && items.every(function (m) { return P.sel.indexOf(m.emp) >= 0; });
  var radio = '<span class="aav-pop-lbl">조회</span>' + [['name', '이름'], ['emp', '사번']].map(function (o) { return '<label class="aav-pop-radio"><input type="radio" name="aop-mp-by"' + (P.by === o[0] ? ' checked' : '') + ' onchange="aopMpBy(\'' + o[0] + '\')"> ' + o[1] + '</label>'; }).join('');
  var orgs = ((typeof AAS !== 'undefined' && AAS.memberOrg) || []).filter(function (o) { return o.lv > 0; });
  var tree = isRole ? '' : '<div class="aav-pop-tree"><button class="aav-tree-i' + (!P.qOn && P.org === '전체' ? ' on' : '') + '" onclick="aopMpOrg(\'전체\')"><b>전체</b></button>' + orgs.map(function (o) {
    return '<button class="aav-tree-i lv' + o.lv + (!P.qOn && P.org === o.name ? ' on' : '') + '" onclick="aopMpOrg(\'' + aopE(o.name).replace(/'/g, "\\'") + '\')">' + aopE(o.name) + '</button>';
  }).join('') + '</div>';
  var rows = items.length ? items.map(function (m) {
    var on = P.sel.indexOf(m.emp) >= 0;
    return '<tr class="aav-pr' + (on ? ' on' : '') + '" onclick="aopMpToggle(\'' + aopE(m.emp) + '\')"><td class="ams-ck"><input type="checkbox"' + (on ? ' checked' : '') + ' onclick="event.stopPropagation();aopMpToggle(\'' + aopE(m.emp) + '\')"></td>'
      + '<td><b>' + aopE(m.name) + '</b></td><td class="adm-code">' + aopE(m.emp) + '</td><td>' + aopE(m.pos || '') + '</td><td>' + aopE(m.duty || '') + '</td><td>' + aopE(m.dept || '') + '</td></tr>';
  }).join('') : '<tr><td colspan="6" class="aas-empty">' + (isRole && !src.length ? '이 권한 그룹에 사용자가 없습니다.' : '조회된 데이터가 없습니다.') + '</td></tr>';
  var picked = P.sel.map(function (e) { var p = aopPerson(e); return '<span class="ams-chip">' + aopE(p ? p.name : e) + '<button onclick="aopMpToggle(\'' + aopE(e) + '\')" title="고른 사람에서 없앰">✕</button></span>'; }).join('');
  admModal('<div class="adm-modal aav-pop-wide"><div class="adm-modal-head"><b>' + aopE(isRole ? '그룹 안 수신자 — ' + aopRoleName(AOP_FD.o.rcvRole) : '수신자 — 구성원 검색') + '</b><button class="adm-modal-x" onclick="aopMpCancel()">✕</button></div>'
    + '<div class="aav-pop"><div class="aav-pop-top">' + radio + '<div class="aav-pop-q"><input id="aop-mp-q" maxlength="50" value="' + aopE(P.q) + '" onkeydown="if(event.key===\'Enter\')aopMpSearch()"><button class="adm-btn" onclick="aopMpSearch()">검색</button></div></div>'
    + '<div class="aav-pop-body">' + tree + '<div class="aav-pop-main"><div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th class="ams-ck"><input type="checkbox"' + (allOn ? ' checked' : '') + ' onclick="aopMpAll(this.checked)" title="보이는 사람 모두"></th><th>이름</th><th>사번</th><th>직위</th><th>직책</th><th>부서</th></tr></thead><tbody>' + rows + '</tbody></table></div></div></div>'
    + '<div class="ams-picked"><b>고른 사람 ' + P.sel.length + '명</b>' + (picked || '<span class="adm-muted">목록에서 눌러 고르세요. 여러 명 고를 수 있습니다.</span>') + '</div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="aopMpCancel()">취소</button><button class="adm-btn pri" onclick="aopMpOk()">선택 (' + P.sel.length + '명)</button></div></div>');
}
// 권한 그룹 고르기(하나) — 권한 관리 > 권한 그룹 트리
var AOP_RP = null;
function aopRpOpen() { AOP_RP = { pick: AOP_FD.o.rcvRole }; aopRpRender(); }
function aopRpPick(id) { AOP_RP.pick = id; aopRpRender(); }
function aopRpOk() { if (!aopRole(AOP_RP.pick)) { admToast('선택된 항목이 없습니다.'); return; } var o = AOP_FD.o; if (String(o.rcvRole) !== String(AOP_RP.pick)) o.rcv = ''; o.rcvRole = AOP_RP.pick; AOP_RP = null; aopFormRender(); }
function aopRpCancel() { AOP_RP = null; aopFormRender(); }
function aopRpRender() {
  var tree = typeof aarTree === 'function' ? aarTree() : aopRoleList().map(function (r) { return { r: r, lv: 0 }; });
  var rows = tree.length ? tree.map(function (x) {
    var r = x.r, off = r.used === false, on = String(AOP_RP.pick) === String(r.id);
    return '<tr class="aav-pr' + (on ? ' on' : '') + (off ? ' ams-off' : '') + '"' + (off ? ' title="미사용 권한 그룹은 고를 수 없습니다."' : ' onclick="aopRpPick(' + r.id + ')" ondblclick="aopRpPick(' + r.id + ');aopRpOk()"') + '>'
      + '<td><span style="padding-left:' + (x.lv * 18) + 'px">' + (x.lv ? '<span class="adm-muted">└ </span>' : '') + '<b>' + aopE(r.name) + '</b></span></td><td class="adm-code">' + aopE(r.identity || '') + '</td><td style="text-align:right">' + aopRoleUsers(r.id).length + '명</td><td>' + (off ? '<span class="adm-muted">미사용</span>' : '사용') + '</td></tr>';
  }).join('') : '<tr><td colspan="4" class="aas-empty">권한 그룹이 없습니다.</td></tr>';
  var sel = aopRole(AOP_RP.pick);
  admModal('<div class="adm-modal" style="width:560px;max-width:96vw"><div class="adm-modal-head"><b>권한 그룹 고르기</b><button class="adm-modal-x" onclick="aopRpCancel()">✕</button></div>'
    + '<div class="aav-pop"><div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th>권한 그룹</th><th>그룹 코드</th><th style="text-align:right">사용자</th><th>사용</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<input class="aav-pop-picked" readonly value="' + aopE(sel ? sel.name + ' (' + (sel.identity || '') + ')' : '') + '" placeholder="목록에서 고르세요 (두 번 누르면 바로 선택)"></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="aopRpCancel()">취소</button><button class="adm-btn pri" onclick="aopRpOk()">선택</button></div></div>');
}

// ════ 로그 · 이력 — 사용자가 어느 화면에서 무엇을 했는지(백엔드 요청 로그처럼) [2026.12.02 남주] ════
// 칸 = 일시 · 사용자 · 화면(메뉴 경로) · 동작(접속 · 조회 · 등록 · 수정 · 삭제 · 다운로드 · 로그인 · 로그아웃) · 대상 · 결과 · IP. 줄을 누르면 요청 주소 · 처리 시간 · 오류 메시지
var AOP_OPS = ['접속', '조회', '등록', '수정', '삭제', '다운로드', '로그인', '로그아웃'];
var AOP_OPC = { '접속': 'gray', '조회': 'aop-blue', '등록': 'green', '수정': 'amber', '삭제': 'red', '다운로드': 'aop-purple', '로그인': 'gray', '로그아웃': 'gray' };
var AOP_METHOD = { '접속': 'GET', '조회': 'GET', '등록': 'POST', '수정': 'PUT', '삭제': 'DELETE', '다운로드': 'GET', '로그인': 'POST', '로그아웃': 'POST' };
// [화면(메뉴 경로), 화면 주소, API, 할 수 있는 동작(가중치), 대상 종류, 관리자 화면?]
var AOP_SCR = [
  ['프로젝트 > 프로젝트 현황', '/project/ProjectStatus', '/projects', { '조회': 6, '다운로드': 1 }, 'prj'],
  ['프로젝트 > 프로젝트 개설 관리', '/project/ProjectOpen', '/project-opens', { '조회': 4, '등록': 1, '수정': 1 }, 'prj'],
  ['수행원가 > 원가 현황', '/budget/BudgetStatus', '/execution-budgets', { '조회': 8, '다운로드': 2 }, 'prj'],
  ['수행원가 > 원가 조정', '/budget/BudgetAdjust', '/execution-budgets', { '조회': 5, '수정': 3, '등록': 1 }, 'prj'],
  ['수행원가 > 변경 이력', '/budget/BudgetHistory', '/budget-histories', { '조회': 3, '다운로드': 1 }, 'prj'],
  ['인사이트 > AI 레포트', '/aiReport/AiReport', '/ai-reports', { '조회': 4, '다운로드': 1 }, 'prj'],
  ['게시판 > 공지사항', '/board/notice/NoticeList', '/notices', { '조회': 3 }, 'notice'],
  ['게시판 > Q&A', '/board/qna/QnaList', '/qnas', { '조회': 2, '등록': 1, '삭제': 0.2 }, 'qna'],
  ['관리자 > 권한 관리', '/admin.html#perm', '/roles', { '조회': 2, '수정': 1 }, 'role', true],
  ['관리자 > 코드 · 단가 관리', '/admin.html#base', '/unit-prices', { '조회': 2, '수정': 1 }, 'price', true],
  ['관리자 > 사용자 · 조직 관리', '/admin.html#user', '/users', { '조회': 2, '수정': 1, '등록': 0.3 }, 'user', true],
];
var AOP_ADMINS = ['13016', '23014'];   // 관리자 화면에 들어가는 사람(목업)
function aopTarget(kind, h) {
  if (kind === 'prj') return 'IV1078' + aopZ(10 + h % 40);
  if (kind === 'notice') return '공지 #' + (1001 + h % 18);
  if (kind === 'qna') return 'Q&A #' + (501 + h % 17);
  if (kind === 'role') return ['PM', '팀장', '담당자', '뷰어'][h % 4] + ' 권한 그룹';
  if (kind === 'price') return '2026년 P' + (h % 11) + ' 단가';
  if (kind === 'user') return ['정우성', '윤가은', '장재호', '오세린'][h % 4];
  return '-';
}
function aopPick(w, h) { var ks = Object.keys(w), tot = ks.reduce(function (s, k) { return s + w[k]; }, 0), x = (h % 1000) / 1000 * tot; for (var i = 0; i < ks.length; i++) { x -= w[ks[i]]; if (x < 0) return ks[i]; } return ks[0]; }
function aopAddSec(ts, sec) { var p = ts.split(/[- :]/), x = new Date(+p[0], +p[1] - 1, +p[2], +p[3], +p[4], +p[5] + sec); return x.getFullYear() + '-' + aopZ(x.getMonth() + 1) + '-' + aopZ(x.getDate()) + ' ' + aopZ(x.getHours()) + ':' + aopZ(x.getMinutes()) + ':' + aopZ(x.getSeconds()); }
function aopLogsOn(d) {   // 그날 로그(목업 — 같은 날은 늘 같음, 오늘은 지금까지만). 사람마다 로그인 → 화면 접속 → 조회 · 저장 … → 로그아웃
  var mem = ((typeof AAS !== 'undefined' && AAS.member) || []).filter(function (m) { return m.emp; });
  if (!mem.length) mem = [{ name: '신성호', emp: '13016' }];
  var wd = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay(), weekend = wd === 0 || wd === 6;
  var now = aopNow(), out = [], nSess = weekend ? 1 + aopHash(d) % 2 : 7 + aopHash(d) % 5;
  for (var s = 0; s < nSess; s++) {
    var hs = aopHash(d + '|s' + s), m = mem[hs % mem.length], admin = AOP_ADMINS.indexOf(m.emp) >= 0;
    var ip = '10.20.' + (1 + hs % 6) + '.' + (10 + (hs >>> 5) % 90);
    var ts = d + ' ' + aopZ(8 + (hs >>> 3) % 10) + ':' + aopZ((hs >>> 9) % 60) + ':' + aopZ((hs >>> 15) % 60);
    var push = function (o) { if (o.ts <= now) out.push(o); };
    var base = { user: m.name, emp: m.emp, ip: ip };
    var badPw = hs % 13 === 0;
    if (badPw) { push(Object.assign({ ts: ts, screen: '로그인', route: '/login', op: '로그인', target: '-', result: '실패', url: '/auth/login', status: 401, ms: 120 + hs % 80, err: ['비밀번호가 맞지 않습니다.', '비밀번호가 맞지 않습니다.', '비밀번호를 5번 틀려 계정이 잠겼습니다.', '등록되지 않은 사번입니다.'][(hs >>> 7) % 4] }, base)); ts = aopAddSec(ts, 20 + hs % 40); }
    push(Object.assign({ ts: ts, screen: '로그인', route: '/login', op: '로그인', target: '-', result: '성공', url: '/auth/login', status: 200, ms: 90 + hs % 60 }, base));
    var nScr = 2 + (hs >>> 4) % 4;
    for (var k = 0; k < nScr; k++) {
      var hk = aopHash(d + '|s' + s + '|' + k), pool = AOP_SCR.filter(function (x) { return admin || !x[5]; }), sc = pool[hk % pool.length];
      ts = aopAddSec(ts, 30 + hk % 240);
      push(Object.assign({ ts: ts, screen: sc[0], route: sc[1], op: '접속', target: '-', result: '성공', url: sc[1], status: 200, ms: 40 + hk % 60 }, base));
      var nAct = 1 + (hk >>> 6) % 3, tg = aopTarget(sc[4], hk >>> 2);
      for (var a = 0; a < nAct; a++) {
        var ha = aopHash(d + '|' + s + '|' + k + '|' + a), op = aopPick(sc[3], ha), fail = op !== '조회' && ha % 31 === 0;
        ts = aopAddSec(ts, 15 + ha % 180);
        var id = tg.replace(/[^\dA-Za-z]/g, '') || '1';
        var url = sc[2] + (op === '조회' ? (sc[4] === 'prj' ? '?prjNo=' + tg : '') : op === '다운로드' ? '/excel' + (sc[4] === 'prj' ? '?prjNo=' + tg : '') : op === '등록' ? '' : '/' + id);
        push(Object.assign({ ts: ts, screen: sc[0], route: sc[1], op: op, target: op === '조회' || op === '다운로드' ? (sc[4] === 'prj' ? tg : '-') : tg, result: fail ? '실패' : '성공',
          url: url, status: fail ? (ha % 2 ? 400 : 500) : (op === '등록' ? 201 : 200), ms: (op === '조회' ? 80 : op === '다운로드' ? 900 : 200) + ha % 400,
          err: fail ? (ha % 2 ? '입력값 검사 실패: 필수 항목이 비었습니다.' : '서버 오류: 처리 중 문제가 생겼습니다(ERP 응답 지연).') : '' }, base));
      }
    }
    if (hs % 3) { ts = aopAddSec(ts, 60 + hs % 300); push(Object.assign({ ts: ts, screen: '로그아웃', route: '/logout', op: '로그아웃', target: '-', result: '성공', url: '/auth/logout', status: 200, ms: 30 }, base)); }
  }
  return out;
}
var AOP_LQ = null, AOP_LD = null, AOP_LPG = { page: 1, size: 50 }, AOP_SIZES = [20, 50, 100], AOP_LROWS = [];
// [2026.12.10 남주] 탭을 열어도 저절로 조회하지 않음(AOP_LQ = null 이면 안내만) · 기간은 분 단위(시작 00:00 ~ 끝 23:59 기본)
function aopLDef() { var t = aopToday(); return { from: t, ft: '00:00', to: t, tt: '23:59', op: '', result: '', q: '' }; }
function aopLFull(q) { return q.ft === '00:00' && q.tt === '23:59'; }
// 시각 칸 — 24시간 HH:MM 글자 칸(브라우저 time 칸은 '오전 12:00'처럼 보여 헷갈림). '930' → 09:30, '9' → 09:00, 틀리면 원래 값으로
function aopHm(el, onOk) {
  var v = String(el.value || '').replace(/\D/g, ''), h, m;
  if (v.length <= 2) { h = +v; m = 0; } else if (v.length === 3) { h = +v.slice(0, 1); m = +v.slice(1); } else { h = +v.slice(0, 2); m = +v.slice(2, 4); }
  if (!v || h > 23 || m > 59) { admToast('시각은 00:00 ~ 23:59 로 입력해 주세요. (예: 09:30)'); el.value = el.getAttribute('data-old') || ''; return; }
  el.value = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; el.setAttribute('data-old', el.value); onOk(el.value);
}
var AOP_LMAX = 7;   // [2026.12.09] 조회 기간 최대 7일(시작 · 끝 포함, 예전 1개월) — 달력에서 막음
function aopLSet(k, v) { AOP_LD[k] = v; }
function aopLSearch() {
  var q = AOP_LD;
  if (!q.from || !q.to) { admToast('기간을 선택해 주세요.'); return; }
  if (!q.ft || !q.tt) { admToast('시각을 입력해 주세요.'); return; }
  if (q.from + ' ' + q.ft > q.to + ' ' + q.tt) { admToast('시작 일시가 종료 일시보다 뒤입니다.'); return; }
  if (aopDays(q.from, q.to) + 1 > AOP_LMAX) { admToast('기간은 최대 ' + AOP_LMAX + '일까지 조회할 수 있습니다.'); return; }   // [2026.12.09] 달력에서도 막음(aasRange)
  AOP_LQ = JSON.parse(JSON.stringify(q)); AOP_LPG.page = 1; asiteRender();
}
function aopLReset() { AOP_LD = aopLDef(); AOP_LQ = null; AOP_LPG.page = 1; asiteRender(); }   // [2026.12.10] 초기화 = 조건만 처음으로(조회는 안 함)
function aopLDay(n) { if (n > 0 && AOP_LQ.to >= aopToday()) return; var q = AOP_LQ, len = aopDays(q.from, q.to) + 1, r = n === 0 ? { from: aopToday(), to: aopToday(), ft: '00:00', tt: '23:59' } : { from: aopAddDay(q.from, n * len), to: aopAddDay(q.to, n * len), ft: q.ft, tt: q.tt }; ['from', 'to', 'ft', 'tt'].forEach(function (k) { AOP_LD[k] = AOP_LQ[k] = r[k]; }); AOP_LPG.page = 1; asiteRender(); }
function aopLFail() { AOP_LD.result = AOP_LQ.result = '실패'; AOP_LPG.page = 1; asiteRender(); }
function aopLGo(n) { AOP_LPG.page = n; asiteRender(); }
function aopLSize(v) { AOP_LPG.size = Number(v) || 50; AOP_LPG.page = 1; asiteRender(); }
// [2026.12.09 남주] 로그인 이력만 남김(현업) — 화면 접속 · 조회 · 등록 · 수정 · 삭제 · 다운로드 기록은 뺌
//   칸 = No · 일시 · 사용자 · 구분(로그인 / 로그아웃) · 결과 · 실패 사유 · IP. 상세 팝업 없음(줄에 다 보임). 조건 = 기간(최대 7일) · 구분 · 결과 · 검색어(사용자 · 사번 · IP)
var AOP_LOGIN_OPS = ['로그인', '로그아웃'];
function aopLRows() {
  var q = AOP_LQ, w = String(q.q || '').trim().toLowerCase(), out = [], lo = q.from + ' ' + (q.ft || '00:00'), hi = q.to + ' ' + (q.tt || '23:59');   // [2026.12.10] 분 단위
  for (var x = q.from; x <= q.to; x = aopAddDay(x, 1)) out = out.concat(aopLogsOn(x));
  return out.filter(function (l) {
    var t = l.ts.slice(0, 16); if (t < lo || t > hi) return false;
    return AOP_LOGIN_OPS.indexOf(l.op) >= 0 && (!q.op || l.op === q.op) && (!q.result || l.result === q.result) && (!w || [l.user, l.emp, l.ip].join(' ').toLowerCase().indexOf(w) >= 0);
  }).sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });   // 최근 것부터
}
function aopOpPill(op) { return '<span class="adm-pill ' + (AOP_OPC[op] || 'gray') + '">' + aopE(op) + '</span>'; }
function aopLSearchBox(d) {
  var opt = function (list, cur) { return '<option value="">전체</option>' + list.map(function (a) { return '<option' + (cur === a ? ' selected' : '') + '>' + aopE(a) + '</option>'; }).join(''); };
  return '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>일시 <span class="req">*</span></label><div class="apb-range"><input type="date" class="aco-in" value="' + d.from + '"' + aasRange('from', d.from, d.to, AOP_LMAX) + ' onchange="aopLSet(\'from\',this.value);aasRangeSync(this)"><input class="aco-in aop-tin" maxlength="5" inputmode="numeric" placeholder="00:00" value="' + d.ft + '" data-old="' + d.ft + '" title="시작 시각 — 24시간, 분 단위(예: 09:30)" onchange="aopHm(this,function(v){aopLSet(\'ft\',v)})"><span>~</span><input type="date" class="aco-in" value="' + d.to + '"' + aasRange('to', d.from, d.to, AOP_LMAX) + ' onchange="aopLSet(\'to\',this.value);aasRangeSync(this)"><input class="aco-in aop-tin" maxlength="5" inputmode="numeric" placeholder="23:59" value="' + d.tt + '" data-old="' + d.tt + '" title="종료 시각 — 24시간, 분 단위(예: 18:00)" onchange="aopHm(this,function(v){aopLSet(\'tt\',v)})"></div></div>'
    + '<div class="aas-sf"><label>구분</label><select class="adm-filter" onchange="aopLSet(\'op\',this.value)">' + opt(AOP_LOGIN_OPS, d.op) + '</select></div>'
    + '<div class="aas-sf"><label>결과</label><select class="adm-filter" onchange="aopLSet(\'result\',this.value)">' + opt(['성공', '실패'], d.result) + '</select></div>'
    + '<div class="aas-sf"><label>검색어</label><input class="adm-search" placeholder="사용자 · 사번 · IP" value="' + aopE(d.q) + '" oninput="aopLSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')aopLSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aopLReset()">초기화</button><button class="adm-btn pri" onclick="aopLSearch()">조회</button></div></div>';
}
function aopLogHtml() {
  if (!AOP_LD) AOP_LD = aopLDef();
  var d = AOP_LD;
  if (!AOP_LQ) return aopLSearchBox(d) + '<div class="aop-wait">일시(분 단위, 최대 ' + AOP_LMAX + '일)을 정하고 <b>[조회]</b>를 누르면 로그인 이력이 나옵니다.</div>';
  var q = AOP_LQ, rows = aopLRows(), one = q.from === q.to;
  AOP_LROWS = rows;
  var lp = Math.max(1, Math.ceil(rows.length / AOP_LPG.size)); if (AOP_LPG.page > lp) AOP_LPG.page = lp;
  var st = (AOP_LPG.page - 1) * AOP_LPG.size, part = rows.slice(st, st + AOP_LPG.size);
  var fail = rows.filter(function (l) { return l.result === '실패'; }).length;
  var body = part.length ? part.map(function (l, n) {
    return '<tr class="' + (l.result === '실패' ? 'apb-fail' : '') + '"><td class="num adm-muted">' + (st + n + 1) + '</td><td class="adm-code">' + aopE(one ? l.ts.slice(11) : l.ts) + '</td>'
      + '<td><b>' + aopE(l.user) + '</b> <span class="adm-muted">' + aopE(l.emp) + '</span></td><td>' + aopOpPill(l.op) + '</td>'
      + '<td>' + (l.result === '실패' ? '<span class="adm-pill red">실패</span>' : '<span class="aop-ok">성공</span>') + '</td>'
      + '<td>' + (l.err ? '<span class="apb-red">' + aopE(l.err) + '</span>' : '<span class="adm-muted">-</span>') + '</td><td class="adm-muted">' + aopE(l.ip) + '</td></tr>';
  }).join('') : aasEmpty(7, '조건에 맞는 로그인 이력이 없습니다.');
  var search = aopLSearchBox(d);
  var period = aopLFull(q) ? (one ? q.from + ' (' + aopWd(q.from) + ')' + (q.from === aopToday() ? ' · 오늘' : '') : q.from + ' ~ ' + q.to)
    : one ? q.from + ' (' + aopWd(q.from) + ') ' + q.ft + ' ~ ' + q.tt : q.from + ' ' + q.ft + ' ~ ' + q.to + ' ' + q.tt;
  return search
    + '<div class="aop-wrap"><div class="adm-toolbar aas-bar"><span class="apb-nav"><button class="adm-btn sm" onclick="aopLDay(-1)" title="' + (one ? '전날' : '앞 ' + (aopDays(q.from, q.to) + 1) + '일') + '">‹ 이전</button><button class="adm-btn sm" onclick="aopLDay(0)" title="오늘 하루만">오늘</button><button class="adm-btn sm" onclick="aopLDay(1)"' + (q.to >= aopToday() ? ' disabled title="오늘 뒤로는 갈 수 없습니다"' : ' title="' + (one ? '다음날' : '뒤 ' + (aopDays(q.from, q.to) + 1) + '일') + '"') + '>다음 ›</button></span>'
    + '<span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">· ' + period + '</span></span>' + (fail && q.result !== '실패' ? '<button class="aop-fail" onclick="aopLFail()" title="실패한 것만 보기">실패 ' + fail + '건</button>' : '')
    + '<span class="aas-sp"></span><label class="abd-size"><select onchange="aopLSize(this.value)">' + AOP_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === AOP_LPG.size ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label>'
    + '<button class="adm-btn" onclick="aopLogCsv()">⬇ CSV 다운로드</button></div>'
    + '<table class="adm-table aas-table aop-table aop-login"><colgroup><col style="width:52px"><col style="width:' + (one ? 92 : 160) + 'px"><col style="width:150px"><col style="width:96px"><col style="width:80px"><col><col style="width:120px"></colgroup>'
    + '<thead><tr><th class="num">No</th><th>' + (one ? '시각' : '일시') + '</th><th>사용자</th><th>구분</th><th>결과</th><th>실패 사유</th><th>IP</th></tr></thead><tbody>' + body + '</tbody></table>'
    + (typeof apbPager === 'function' ? apbPager('aopLGo', AOP_LPG.page, lp) : '')
    + '</div>';
}
function aopLogCsv() {
  var rows = aopLRows(), q = AOP_LQ;
  var lines = [['일시', '사용자', '사번', '구분', '결과', '실패 사유', 'IP'].join(',')].concat(rows.map(function (l) {
    return [l.ts, l.user, l.emp, l.op, l.result, l.err || '', l.ip].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
  }));
  var blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = '로그인이력_' + q.from + (q.from === q.to ? '' : '_' + q.to) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  admToast('로그인 이력 ' + rows.length + '건을 CSV 로 내려받았습니다.');
}

// ── 외부 연동 — 연동 작업 목록 + 실행 이력 [2026.12.09 남주] ──
//  12/08 연동 상태판(헬스 체크 · 최근 7일 · [지금 확인])은 뺌 — 현업 설명: 외부 시스템 연동 작업(배치 Job · 프로세스)을 proxy 로 딸 수 있음
//  → 시스템 - 연동 작업(예: ERP - 환율, ERP - 전표 생성)을 목록으로 보고, 줄을 누르면 실행 이력(언제 돌았나 · 성공 / 실패 · 건수 · 오류) 팝업
//  목록 근거: base-batch(AS-IS) 의 Job — 패키지 erp · hr · epis(구매) · ams · serviceflow · salesforce 와 BaseScheduler 주석의 실행 주기
//    · 'ERP - 전표 생성'은 AS-IS 에 없음 — 현업이 든 예(송신)라 목업 예시로 넣음
//    · 백엔드에서 연동 범위를 정하면 목록 · 칸이 바뀔 수 있음(현업)
//  주기: { at: ['10:30'] } 하루 정해진 시각 · { every: 분, from, to } 구간 안에서 N분마다 · { ad: [...] } 수시(목업 시각)
var AOP_IG_SYS = ['ERP', 'HR', '구매(EPIS)', 'AMS', '서비스플로우', 'Salesforce'];
var AOP_IG = [
  { sys: 'ERP', name: '환율', dir: '수신', cyc: '매일 10:30', at: ['10:30'], job: 'bas_0001_da_exchangerate_job', tbl: 'BZM_EXRT', n: 24 },
  { sys: 'ERP', name: '계정과목', dir: '수신', cyc: '매일 06:30', at: ['06:30'], job: 'bas_0001_da_actlinf_job', tbl: 'ACTL_INF', n: 312 },
  { sys: 'ERP', name: '고객사', dir: '수신', cyc: '매일 08:15 ~ 23:45 · 30분마다', every: 30, from: '08:15', to: '23:45', job: 'bas_0001_mi_cstco_job', tbl: 'BZM_CSTCO', n: 6 },
  { sys: 'ERP', name: '프로젝트 실적', dir: '수신', cyc: '매일 07:00 ~ 23:30 · 30분마다', every: 30, from: '07:00', to: '23:30', job: 'bas_0001_da_projectresult_job', tbl: 'BZI_ERP_PRJ_ACRS', n: 180, note: '30분마다는 당일분. 어제분 00:05 · 지난 한 달 21:10 · 그 전 한 달 22:10 에 다시 받음' },
  { sys: 'ERP', name: '전표 생성', dir: '송신', cyc: '수시 (전표 확정 때)', ad: ['09:12', '11:40', '14:05', '16:32'], job: '(TO-BE 예시 — Job 미정)', tbl: '-', n: 3, ex: true },
  { sys: 'HR', name: '인사 기본', dir: '수신', cyc: '매일 08:00', at: ['08:00'], job: 'hr_job', tbl: 'BZI_DD_EMP_INF 외 5', n: 3812, note: '사원 · 조직 · 발령 · 상세 발령 · 조직 발령 · 조직별 사원 6개를 순서대로 받음' },
  { sys: 'HR', name: '사원 상태 · 직위 이력', dir: '수신', cyc: '매일 08:30', at: ['08:30'], job: 'bas_0001_da_empstts_job 외 1', tbl: 'BZI_EMP_STS_INF 외 1', n: 3790 },
  { sys: 'HR', name: '근무시간 급여지급', dir: '수신', cyc: '매일 07:00', at: ['07:00'], job: 'bas_0001_mi_bwktimesalpay_job', tbl: 'BWK_TIME_SAL_PAY', n: 3512 },
  { sys: 'HR', name: '근태 내역', dir: '수신', cyc: '매일 07:10', at: ['07:10'], job: 'bas_0001_mi_dclzbrdw_job', tbl: 'DCLZ_BRDW', n: 3640 },
  { sys: 'HR', name: '휴가 품의 일정', dir: '수신', cyc: '매일 07:20', at: ['07:20'], job: 'bas_0001_mi_dclzvctcstspschd_job', tbl: 'DCLZ_VCT_CSTSP_SCHD', n: 210 },
  { sys: '구매(EPIS)', name: '협력사', dir: '수신', cyc: '매일 06:00 ~ 20:00 · 10분마다', every: 10, from: '06:00', to: '20:00', job: 'bas_0001_mi_cprtco_job', tbl: 'BZM_CPRTCO', n: 4 },
  { sys: '구매(EPIS)', name: '협력사 담당자', dir: '수신', cyc: '매일 06:00 ~ 20:00 · 15분마다', every: 15, from: '06:00', to: '20:00', job: 'bas_0001_mi_cprtcochrgr_job', tbl: 'BZI_CPRTCO_CHRGR', n: 5 },
  { sys: '구매(EPIS)', name: '협력사 거래조건', dir: '수신', cyc: '매일 08:10', at: ['08:10'], job: 'bas_0001_mi_cprtcotrdcndinf_job', tbl: 'BZI_CPRTCO_TRD_CND_INF', n: 86 },
  { sys: '구매(EPIS)', name: '협력사 매입금액', dir: '수신', cyc: '매일 01:00', at: ['01:00'], job: 'bas_0001_mi_cprtbzeppchamt_job', tbl: 'BZI_CPRT_BZEP_PCH_AMT', n: 1420, failLast: 'EPIS DB 연결 시간 초과(30초)' },
  { sys: '구매(EPIS)', name: '최종 검수', dir: '수신', cyc: '매일 · 5분마다', every: 5, from: '00:00', to: '23:55', job: 'bas_0001_mi_lasttlly_job', tbl: 'BZI_LAST_TLLY', n: 2 },
  { sys: '구매(EPIS)', name: '전자견적 등록', dir: '수신', cyc: '매일 · 10분마다', every: 10, from: '00:00', to: '23:50', job: 'bas_0001_mi_elecqttnrgst_job 외 1', tbl: 'BZI_ELEC_QTTN_RGST 외 1', n: 3 },
  { sys: '구매(EPIS)', name: '외주사원 프로필', dir: '수신', cyc: '매일 02:00', at: ['02:00'], note: '4개로 나눠 02:00 · 02:10 · 02:20 · 02:30 에 받음', job: 'bas_0001_da_otscemp_job ~ bas_0004', tbl: 'BZI_OTSC_EMP_SKLL 외', n: 410 },
  { sys: 'AMS', name: '자산 정보', dir: '수신', cyc: '매일 07:30', at: ['07:30'], job: 'bas_0001_da_amsastinfo_job', tbl: 'BZI_AST_INF', n: 540 },
  { sys: '서비스플로우', name: '프로젝트 장비', dir: '수신', cyc: '매일 · 30분마다', every: 30, from: '00:00', to: '23:30', job: 'bas_0001_mi_equipment_job', tbl: 'BZI_PRJ_EQP', n: 7 },
  { sys: 'Salesforce', name: '고객사 (Salesforce)', dir: '수신', cyc: '확인 필요', at: ['05:00'], job: 'bas_0001_da_salesforce_job', tbl: 'BZM_CSTCO', n: 12 },
];
var AOP_IGQ = { sys: '', st: '', q: '' }, AOP_IGD = { sys: '', st: '', q: '' };   // 목록 조건(적용 · 입력 중)
function aopIgMin(t) { return +t.slice(0, 2) * 60 + +t.slice(3, 5); }
function aopIgTimes(j) {   // 하루 실행 시각들
  if (j.at) return j.at.slice();
  if (j.ad) return j.ad.slice();
  var out = []; for (var m = aopIgMin(j.from); m <= aopIgMin(j.to); m += j.every) out.push(aopZ(Math.floor(m / 60)) + ':' + aopZ(m % 60));
  return out;
}
function aopIgRunsOn(j, d) {   // 그날 실행 기록(최근 것부터). 오늘은 지금 시각까지만. 목업: 해시로 3% 정도 실패
  var now = aopNow(), last = null, out = [];
  aopIgTimes(j).forEach(function (t) {
    var start = d + ' ' + t; if (start > now.slice(0, 16)) return;
    var h = aopHash(j.job + j.name + start), sec = j.at ? 20 + h % 240 : 2 + h % 25;
    var fail = h % 37 === 0;
    var e = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), +t.slice(0, 2), +t.slice(3, 5), sec);
    out.push({ start: start + ':00', end: aopZ(e.getHours()) + ':' + aopZ(e.getMinutes()) + ':' + aopZ(e.getSeconds()), sec: sec, ok: !fail,
      cnt: fail ? 0 : Math.max(0, j.n + (h % 7) - 3), err: fail ? (j.dir === '송신' ? 'ERP 응답 오류(500)' : '상대 시스템 응답 시간 초과') : '' });
  });
  out.reverse();
  return out;
}
function aopIgLast(j) {   // 가장 최근 실행(오늘 없으면 어제부터 거슬러)
  for (var i = 0; i < 3; i++) {
    var r = aopIgRunsOn(j, aopAddDay(aopToday(), -i));
    if (r.length) { var x = r[0]; if (j.failLast) x = Object.assign({}, x, { ok: false, cnt: 0, err: j.failLast }); return x; }
  }
  return null;
}
function aopIgSec(s) { return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초'; }
function aopIgWhen(st) { var d = st.slice(0, 10), t = aopToday(); return (d === t ? '오늘' : d === aopAddDay(t, -1) ? '어제' : d.slice(5).replace('-', '.')) + ' ' + st.slice(11, 16); }
function aopIgSet(k, v) { AOP_IGD[k] = v; }
function aopIgSearch() { AOP_IGQ = JSON.parse(JSON.stringify(AOP_IGD)); asiteRender(); }
function aopIgReset() { AOP_IGQ = { sys: '', st: '', q: '' }; AOP_IGD = { sys: '', st: '', q: '' }; asiteRender(); }
function aopIgHtml() {
  var q = AOP_IGQ, d = AOP_IGD, w = q.q.trim().toLowerCase();
  var last = AOP_IG.map(aopIgLast);   // [2026.12.09] 마지막 실행 실패 N개 배지 뺌(요청)
  var idx = AOP_IG.map(function (j, i) { return i; }).filter(function (i) {
    var j = AOP_IG[i], l = last[i];
    return (!q.sys || j.sys === q.sys) && (!q.st || (q.st === 'fail' ? l && !l.ok : l && l.ok)) && (!w || (j.name + ' ' + j.job).toLowerCase().indexOf(w) >= 0);
  });
  var rows = idx.length ? idx.map(function (i) {
    var j = AOP_IG[i], l = last[i];
    return '<tr class="' + (l && !l.ok ? 'aig-bad' : '') + '" title="눌러서 실행 이력 보기" onclick="aopIgOpen(' + i + ')">'
      + '<td>' + aopE(j.sys) + '</td>'
      + '<td><button class="aig-link" onclick="event.stopPropagation();aopIgOpen(' + i + ')">' + aopE(j.name) + '</button></td>'   // [2026.12.09] 누르면 이력이 열린다는 걸 파란 링크 글자로('이력 ›' 글자 · '예시' 태그는 뺌)
      + '<td><span class="aig-dir' + (j.dir === '송신' ? ' out' : '') + '">' + j.dir + '</span></td>'
      + '<td class="aig-cyc">' + aopE(j.cyc) + '</td>'
      + '<td>' + (l ? aopIgWhen(l.start) + ' <span class="aig-sub">· ' + aopIgSec(l.sec) + '</span>' : '<span class="aig-sub">-</span>') + '</td>'
      + '<td>' + (l ? (l.ok ? '<span class="aop-ok">성공</span>' : '<span class="adm-pill red">실패</span>') : '-') + '</td>' + '</tr>';   // [2026.12.09] 건수 칸 뺌(요청) — 건수는 실행 이력 팝업에서
  }).join('') : aasEmpty(6, '조건에 맞는 연동 작업이 없습니다.');
  var opt = function (list, v) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); };
  var search = '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>시스템</label><select class="adm-filter" onchange="aopIgSet(\'sys\',this.value)">' + opt([['', '전체']].concat(AOP_IG_SYS.map(function (s) { return [s, s]; })), d.sys) + '</select></div>'
    + '<div class="aas-sf"><label>마지막 결과</label><select class="adm-filter" onchange="aopIgSet(\'st\',this.value)">' + opt([['', '전체'], ['ok', '성공'], ['fail', '실패']], d.st) + '</select></div>'
    + '<div class="aas-sf"><label>연동 작업</label><input class="adm-search" value="' + aopE(d.q) + '" placeholder="작업 이름 · Job ID" oninput="aopIgSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')aopIgSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aopIgReset()">초기화</button><button class="adm-btn pri" onclick="aopIgSearch()">조회</button></div></div>';
  return '<div class="aig-wrap">' + search
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">연동 작업 <b>' + idx.length + '</b>개</span>' + '</div>'
    + '<table class="adm-table aas-table aig-table"><colgroup><col style="width:110px"><col><col style="width:70px"><col style="width:240px"><col style="width:180px"><col style="width:90px"></colgroup>'
    + '<thead><tr><th>시스템</th><th>연동 작업</th><th>방향</th><th>실행 주기</th><th>마지막 실행</th><th>결과</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

// 실행 이력 팝업 — 실행 일 기간(최대 7일, 달력에서 막음) · 결과 → [조회], 20건씩
var AOP_IGP = { i: -1, from: '', to: '', st: '', page: 0 }, AOP_IGPD = null, AOP_IGP_MAX = 7, AOP_IGP_SIZE = 20;
function aopIgOpen(i) {
  var j = AOP_IG[i]; if (!j) return;
  var t = aopToday(), from = j.every ? t : aopAddDay(t, -(AOP_IGP_MAX - 1));   // 하루 여러 번 도는 작업은 오늘, 하루 한 번은 최근 7일
  AOP_IGP = { i: i, from: from, to: t, st: '', page: 0 }; AOP_IGPD = JSON.parse(JSON.stringify(AOP_IGP));
  aopIgPop();
}
function aopIgHq(k, v) { AOP_IGPD[k] = v; }
function aopIgHqGo() {
  var d = AOP_IGPD;
  if (!d.from || !d.to) { admToast('실행일 기간을 정해 주세요.'); return; }
  if (d.from > d.to) { admToast('실행일 시작이 끝보다 늦습니다.'); return; }
  if (aopDays(d.from, d.to) + 1 > AOP_IGP_MAX) { admToast('실행일은 최대 ' + AOP_IGP_MAX + '일까지 조회할 수 있습니다.'); return; }
  AOP_IGP = Object.assign({}, d, { page: 0 }); AOP_IGPD = JSON.parse(JSON.stringify(AOP_IGP)); aopIgPop();
}
function aopIgHpGo(p) { AOP_IGP.page = p; aopIgPop(); }
function aopIgPop() {
  var j = AOP_IG[AOP_IGP.i], q = AOP_IGP, d = AOP_IGPD, runs = [];
  for (var x = q.to; x >= q.from; x = aopAddDay(x, -1)) runs = runs.concat(aopIgRunsOn(j, x));
  var lastRun = aopIgLast(j);
  if (lastRun && !lastRun.ok && runs.length && runs[0].start === lastRun.start) runs[0] = lastRun;
  var okN = runs.filter(function (r) { return r.ok; }).length, failN = runs.length - okN;
  var rows = runs.filter(function (r) { return !q.st || (q.st === 'fail' ? !r.ok : r.ok); });
  var pages = Math.max(1, Math.ceil(rows.length / AOP_IGP_SIZE)); if (q.page >= pages) q.page = pages - 1;
  var view = rows.slice(q.page * AOP_IGP_SIZE, (q.page + 1) * AOP_IGP_SIZE);
  var body = view.length ? view.map(function (r) {
    return '<tr class="' + (r.ok ? '' : 'aig-bad') + '"><td class="adm-code aig-nw">' + r.start.slice(0, 16) + '</td><td class="adm-code">' + r.end.slice(0, 5) + ' <span class="aig-sub">(' + aopIgSec(r.sec) + ')</span></td>'
      + '<td>' + (r.ok ? '<span class="aop-ok">성공</span>' : '<span class="adm-pill red">실패</span>') + '</td><td class="num">' + (r.ok ? aasMoney(r.cnt) : '-') + '</td><td>' + (r.err ? '<span class="aig-err">' + aopE(r.err) + '</span>' : '-') + '</td></tr>';
  }).join('') : aasEmpty(5, '이 기간에 실행 기록이 없습니다.');
  var pager = pages > 1 ? '<div class="aig-pager"><button class="adm-btn sm" onclick="aopIgHpGo(' + (q.page - 1) + ')"' + (q.page ? '' : ' disabled') + '>‹ 이전</button><span><b>' + (q.page + 1) + '</b> / ' + pages + '</span><button class="adm-btn sm" onclick="aopIgHpGo(' + (q.page + 1) + ')"' + (q.page < pages - 1 ? '' : ' disabled') + '>다음 ›</button></div>' : '';
  admModal('<div class="adm-modal aig-modal"><div class="adm-modal-head"><b>' + aopE(j.sys) + ' · ' + aopE(j.name) + ' <span class="aig-sub">실행 이력</span></b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aig-body">'
    + '<table class="aig-info"><tr><th>방향</th><td>' + j.dir + (j.dir === '송신' ? ' (우리 → ' + aopE(j.sys) + ')' : ' (' + aopE(j.sys) + ' → 우리)') + '</td><th>실행 주기</th><td>' + aopE(j.cyc) + (j.note ? '<div class="aig-sub">' + aopE(j.note) + '</div>' : '') + '</td></tr>'
    + '<tr><th>Job ID</th><td class="adm-code">' + aopE(j.job) + '</td><th>저장 테이블</th><td class="adm-code">' + aopE(j.tbl) + '</td></tr></table>'
    + '<div class="aig-hbar"><label>실행일</label><input type="date" value="' + d.from + '"' + aasRange('from', d.from, d.to, AOP_IGP_MAX) + ' onchange="aopIgHq(\'from\',this.value);aasRangeSync(this)"><span>~</span>'
    + '<input type="date" value="' + d.to + '"' + aasRange('to', d.from, d.to, AOP_IGP_MAX) + ' onchange="aopIgHq(\'to\',this.value);aasRangeSync(this)"><span class="aig-sub">최대 ' + AOP_IGP_MAX + '일</span>'
    + '<label class="aig-l2">결과</label><select onchange="aopIgHq(\'st\',this.value)">' + [['', '전체'], ['ok', '성공'], ['fail', '실패']].map(function (o) { return '<option value="' + o[0] + '"' + (d.st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
    + '<button class="adm-btn sm pri" onclick="aopIgHqGo()">조회</button></div>'
    + '<div class="aig-cnt">실행 <b>' + runs.length + '</b>회 · 성공 ' + okN + ' · ' + (failN ? '<b class="aig-failn">실패 ' + failN + '</b>' : '실패 0') + '</div>'
    + '<table class="adm-table aas-table aig-pop"><colgroup><col style="width:150px"><col style="width:130px"><col style="width:70px"><col style="width:80px"><col></colgroup><thead><tr><th>시작</th><th>종료 (걸린 시간)</th><th>결과</th><th class="num">건수</th><th>오류 내용</th></tr></thead><tbody>' + body + '</tbody></table>' + pager
    + '</div><div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
(function aopIgStyle() {
  if (document.getElementById('aig-style')) return;
  var st = document.createElement('style'); st.id = 'aig-style';
  st.textContent = '.aig-wrap{max-width:1180px}.aig-sub{font-size:12.5px;color:#475569;font-weight:400}.aig-table td{vertical-align:middle}.aig-table tbody tr{cursor:pointer}.aig-table tbody tr:hover td{background:#f1f5f9}'
    + '.aig-bad td{background:#fff7f7}.aig-table tbody tr.aig-bad:hover td{background:#ffe4e6}.aig-cyc{font-size:13px;color:#334155}'
    + '.aig-dir{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#eef2f7;color:#334155}.aig-dir.out{background:#eff6ff;color:#1d4ed8}'
    + '.aig-link{border:0;background:none;padding:0;font:inherit;font-weight:800;color:#1d4ed8;cursor:pointer;text-align:left;white-space:nowrap}.aig-link:hover{text-decoration:underline}.aig-arr{margin-left:8px;font-size:12px;font-weight:700;color:#1d4ed8;opacity:.85;white-space:nowrap}.aig-table tbody tr:hover .aig-link{text-decoration:underline}'
    + '.aig-wrap .adm-pill{font-size:12px}'
    + '.aig-modal{width:820px;max-width:calc(100vw - 40px)}.aig-body{padding:12px 22px 14px;max-height:72vh;overflow:auto}'
    + '.aig-info{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:12px}.aig-info th{width:84px;text-align:left;color:#475569;font-weight:800;padding:7px 9px;background:#f8fafc;border:1px solid #eef2f7;white-space:nowrap}.aig-info td{padding:7px 9px;border:1px solid #eef2f7;color:#0f172a}'
    + '.aig-hbar{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:9px 12px;margin-bottom:8px;background:#f8fafc;border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;font-size:13px}.aig-hbar label{font-weight:800;color:#334155}.aig-hbar .aig-l2{margin-left:10px}'
    + '.aig-hbar input,.aig-hbar select{height:32px;padding:0 8px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:7px;font:inherit;font-size:13px;background:#fff}.aig-hbar .adm-btn{margin-left:auto}'
    + '.aig-cnt{font-size:13px;color:#334155;margin:4px 0 8px}.aig-failn{color:#b80022}'
    + '.aig-pop td,.aig-pop th{font-size:13px}.aig-err{color:#b80022;font-size:12.5px}.aig-nw{white-space:nowrap}.aig-pager{display:flex;align-items:center;justify-content:center;gap:8px;margin:10px 0 2px;font-size:13px}';
  document.head.appendChild(st);
})();

// ── 등록 ──
(function aopRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'notify' ? aopNotifyHtml() : key === 'log' ? aopLogHtml() : key === 'integ' ? aopIgHtml() : before(key); };
})();
(function aopStyle() {
  if (document.getElementById('aop-style')) return;
  var st = document.createElement('style'); st.id = 'aop-style';
  st.textContent = ''
    + '.aop-ch{margin:0 4px 2px 0}.aop-chs{display:flex;gap:8px;flex-wrap:wrap;padding-top:2px}'
    + '.aop-chk{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer;background:#fff;user-select:none}'
    + '.aop-chk.on{border-color:var(--sk-blue,#2563eb);background:#eff6ff;color:#1d4ed8}'
    + '.adm-pill.aop-blue{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}.adm-pill.aop-purple{background:#f5f3ff;color:#6d28d9;border-color:#ddd6fe}.aop-scr{font-size:13px;color:#0f172a}.aop-scr-sel{max-width:220px}.apb-red{color:#b80022}'
    + '.aop-table td{vertical-align:middle}.aop-fail{margin-left:10px;padding:3px 10px;border:1px solid #fecaca;border-radius:999px;background:#fff1f2;font:inherit;font-size:12.5px;font-weight:800;color:#b80022;cursor:pointer}.aop-fail:hover{background:#ffe4e6;text-decoration:underline}'
    + '.aop-wrap .adm-muted{color:#475569}.aop-wrap .adm-pill{font-size:12px}.aop-wrap .adm-pill.gray{color:#475569;background:#eef2f7}.aop-ok{font-size:13px;color:#475569}.aop-http{font-size:12.5px;color:#475569}'
    + '.adm-table.aop-table{overflow:visible}.aop-table thead th{position:sticky;top:45px;z-index:2;box-shadow:0 1px 0 #e2e8f0}.aop-table tbody tr:hover td{background:#f1f5f9}.aop-table tbody tr.apb-fail:hover td{background:#ffe4e6}.aop-table tbody tr{cursor:pointer}.aop-login tbody tr{cursor:default}'
    + '.apb-nav .adm-btn:disabled{opacity:.45;cursor:default}'
    + '.apb-fail td{background:#fff7f7}.apb-nav{display:inline-flex;gap:4px;margin-right:10px}.apb-range{display:flex;align-items:center;gap:6px}.apb-range input{width:150px}.apb-range input.aop-tin{width:72px;text-align:center;font-variant-numeric:tabular-nums}'
    + '.aop-wait{padding:48px 16px;text-align:center;color:#475569;font-size:14px;border:1px dashed var(--sk-border-strong,#cbd5e1);border-radius:10px;background:#fff}'
    + '.aco-in{padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}'
    + '.abd-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}.abd-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.abd-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}.abd-pg:disabled{opacity:.4;cursor:default}'
    + '.abd-size select{height:34px;padding:0 10px;margin-right:8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-family:inherit;font-size:13px;color:#334155;background:#fff;cursor:pointer}';
  document.head.appendChild(st);
})();
