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
//   · 기간 조회(기본 오늘, 최대 1개월) · 화면 · 동작 · 결과 · 검색어(사용자 · 사번 · 대상 · IP) → [조회]. [‹ 오늘 ›]으로 기간 옮기기
//   · 최근 것부터(시간순) · 페이지 나누기(기본 50) + N개씩 보기 · CSV 는 조회 조건에 맞는 것만
//   · [2026.12.08 UX 점검] 결과 칸: 성공은 글자만 · 실패만 빨간 배지 / '실패 N건' 누르면 실패만 / ‹ 이전 · 오늘 · 다음 › (오늘 넘어가면 막음) / 표 제목 줄 고정 /
//     표 아래 ※ 안내 뺌 · 흐린 글자 진하게 · 줄에 마우스 올리면 바탕색(눌러서 상세)
//   · 목업 로그는 날짜마다 사람별 흐름(로그인 → 화면 접속 → 조회 · 저장 → 로그아웃)으로 만들어 보여 줌(평일 많고 주말 적음, 같은 날은 늘 같은 내용)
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
    if (badPw) { push(Object.assign({ ts: ts, screen: '로그인', route: '/login', op: '로그인', target: '-', result: '실패', url: '/auth/login', status: 401, ms: 120 + hs % 80, err: '비밀번호가 맞지 않습니다.' }, base)); ts = aopAddSec(ts, 20 + hs % 40); }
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
function aopLDef() { var t = aopToday(); return { from: t, to: t, screen: '', op: '', result: '', q: '' }; }
function aopLSet(k, v) { AOP_LD[k] = v; }
function aopLSearch() {
  var q = AOP_LD;
  if (!q.from || !q.to) { admToast('기간을 선택해 주세요.'); return; }
  if (q.from > q.to) { admToast('시작일이 종료일보다 뒤입니다.'); return; }
  if (aopDays(q.from, q.to) > 31) { admToast('최대 조회기간은 1개월 이내입니다.'); return; }
  AOP_LQ = JSON.parse(JSON.stringify(q)); AOP_LPG.page = 1; asiteRender();
}
function aopLReset() { AOP_LD = aopLDef(); AOP_LQ = aopLDef(); AOP_LPG.page = 1; asiteRender(); }
function aopLDay(n) { if (n > 0 && AOP_LQ.to >= aopToday()) return; var q = AOP_LQ, len = aopDays(q.from, q.to) + 1, r = n === 0 ? { from: aopToday(), to: aopToday() } : { from: aopAddDay(q.from, n * len), to: aopAddDay(q.to, n * len) }; AOP_LD.from = AOP_LQ.from = r.from; AOP_LD.to = AOP_LQ.to = r.to; AOP_LPG.page = 1; asiteRender(); }
function aopLFail() { AOP_LD.result = AOP_LQ.result = '실패'; AOP_LPG.page = 1; asiteRender(); }
function aopLGo(n) { AOP_LPG.page = n; asiteRender(); }
function aopLSize(v) { AOP_LPG.size = Number(v) || 50; AOP_LPG.page = 1; asiteRender(); }
function aopLRows() {
  var q = AOP_LQ, w = String(q.q || '').trim().toLowerCase(), out = [];
  for (var x = q.from; x <= q.to; x = aopAddDay(x, 1)) out = out.concat(aopLogsOn(x));
  return out.filter(function (l) {
    return (!q.screen || l.screen === q.screen) && (!q.op || l.op === q.op) && (!q.result || l.result === q.result) && (!w || [l.user, l.emp, l.target, l.ip].join(' ').toLowerCase().indexOf(w) >= 0);
  }).sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });   // 최근 것부터
}
function aopOpPill(op) { return '<span class="adm-pill ' + (AOP_OPC[op] || 'gray') + '">' + aopE(op) + '</span>'; }
function aopLogHtml() {
  if (!AOP_LQ) { AOP_LQ = aopLDef(); AOP_LD = aopLDef(); }
  var q = AOP_LQ, d = AOP_LD, rows = aopLRows(), one = q.from === q.to;
  AOP_LROWS = rows;
  var lp = Math.max(1, Math.ceil(rows.length / AOP_LPG.size)); if (AOP_LPG.page > lp) AOP_LPG.page = lp;
  var st = (AOP_LPG.page - 1) * AOP_LPG.size, part = rows.slice(st, st + AOP_LPG.size);
  var fail = rows.filter(function (l) { return l.result === '실패'; }).length;
  var body = part.length ? part.map(function (l, n) {
    return '<tr class="' + (l.result === '실패' ? 'apb-fail' : '') + '" title="눌러서 상세 보기" onclick="aopLogOpen(' + (st + n) + ')"><td class="num adm-muted">' + (st + n + 1) + '</td><td class="adm-code">' + aopE(one ? l.ts.slice(11) : l.ts) + '</td>'
      + '<td><b>' + aopE(l.user) + '</b> <span class="adm-muted">' + aopE(l.emp) + '</span></td><td class="aop-scr">' + aopE(l.screen) + '</td><td>' + aopOpPill(l.op) + '</td><td>' + aopE(l.target) + '</td>'
      + '<td>' + (l.result === '실패' ? '<span class="adm-pill red">실패</span>' : '<span class="aop-ok">성공</span>') + '</td><td class="adm-muted">' + aopE(l.ip) + '</td></tr>';
  }).join('') : aasEmpty(8, '조건에 맞는 로그가 없습니다.');
  var opt = function (list, cur) { return '<option value="">전체</option>' + list.map(function (a) { return '<option' + (cur === a ? ' selected' : '') + '>' + aopE(a) + '</option>'; }).join(''); };
  var scrs = ['로그인', '로그아웃'].concat(AOP_SCR.map(function (x) { return x[0]; }));
  var search = '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>기간 <span class="req">*</span></label><div class="apb-range"><input type="date" class="aco-in" value="' + d.from + '" onchange="aopLSet(\'from\',this.value)"><span>~</span><input type="date" class="aco-in" value="' + d.to + '" onchange="aopLSet(\'to\',this.value)"></div></div>'
    + '<div class="aas-sf"><label>화면</label><select class="adm-filter aop-scr-sel" onchange="aopLSet(\'screen\',this.value)">' + opt(scrs, d.screen) + '</select></div>'
    + '<div class="aas-sf"><label>동작</label><select class="adm-filter" onchange="aopLSet(\'op\',this.value)">' + opt(AOP_OPS, d.op) + '</select></div>'
    + '<div class="aas-sf"><label>결과</label><select class="adm-filter" onchange="aopLSet(\'result\',this.value)">' + opt(['성공', '실패'], d.result) + '</select></div>'
    + '<div class="aas-sf"><label>검색어</label><input class="adm-search" placeholder="사용자 · 사번 · 대상 · IP" value="' + aopE(d.q) + '" oninput="aopLSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')aopLSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aopLReset()">초기화</button><button class="adm-btn pri" onclick="aopLSearch()">조회</button></div></div>';
  var period = one ? q.from + ' (' + aopWd(q.from) + ')' + (q.from === aopToday() ? ' · 오늘' : '') : q.from + ' ~ ' + q.to;
  return search
    + '<div class="aop-wrap"><div class="adm-toolbar aas-bar"><span class="apb-nav"><button class="adm-btn sm" onclick="aopLDay(-1)" title="' + (one ? '전날' : '앞 ' + (aopDays(q.from, q.to) + 1) + '일') + '">‹ 이전</button><button class="adm-btn sm" onclick="aopLDay(0)" title="오늘 하루만">오늘</button><button class="adm-btn sm" onclick="aopLDay(1)"' + (q.to >= aopToday() ? ' disabled title="오늘 뒤는 기록이 없습니다"' : ' title="' + (one ? '다음날' : '뒤 ' + (aopDays(q.from, q.to) + 1) + '일') + '"') + '>다음 ›</button></span>'
    + '<span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">· ' + period + '</span></span>' + (fail && q.result !== '실패' ? '<button class="aop-fail" onclick="aopLFail()" title="실패한 것만 보기">실패 ' + fail + '건</button>' : '')
    + '<span class="aas-sp"></span><label class="abd-size"><select onchange="aopLSize(this.value)">' + AOP_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === AOP_LPG.size ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label>'
    + '<button class="adm-btn" onclick="aopLogCsv()">⬇ CSV 다운로드</button></div>'
    + '<table class="adm-table aas-table aop-table"><colgroup><col style="width:52px"><col style="width:' + (one ? 92 : 160) + 'px"><col style="width:132px"><col><col style="width:92px"><col style="width:150px"><col style="width:72px"><col style="width:112px"></colgroup>'
    + '<thead><tr><th class="num">No</th><th>' + (one ? '시각' : '일시') + '</th><th>사용자</th><th>화면</th><th>동작</th><th>대상</th><th>결과</th><th>IP</th></tr></thead><tbody>' + body + '</tbody></table>'
    + (typeof apbPager === 'function' ? apbPager('aopLGo', AOP_LPG.page, lp) : '')
    + '</div>';
}
function aopLogOpen(i) {
  var l = AOP_LROWS[i]; if (!l) return;
  var D = [['일시', l.ts], ['사용자', l.user + ' (' + l.emp + ')'], ['화면', l.screen], ['화면 주소', l.route], ['동작', aopOpPill(l.op)], ['대상', l.target],
    ['요청', '<code>' + aopE(AOP_METHOD[l.op] + ' ' + l.url) + '</code>'], ['처리 시간', aasMoney(l.ms) + 'ms'], ['결과', (l.result === '실패' ? '<span class="adm-pill red">실패</span>' : '<span class="adm-pill green">성공</span>') + ' <span class="aop-http">HTTP ' + l.status + '</span>'],
    ['오류 메시지', l.err ? '<b class="apb-red">' + aopE(l.err) + '</b>' : '-'], ['IP', l.ip]];
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>로그 상세</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-dl aas-dl-pop">' + D.map(function (x) { return '<div class="aas-dt">' + x[0] + '</div><div class="aas-dd">' + (x[0] === '동작' || x[0] === '요청' || x[0] === '결과' || x[0] === '오류 메시지' ? x[1] : aopE(x[1])) + '</div>'; }).join('') + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
function aopLogCsv() {
  var rows = aopLRows(), q = AOP_LQ;
  var lines = [['일시', '사용자', '사번', '화면', '동작', '대상', '결과', '요청', '처리시간(ms)', '오류 메시지', 'IP'].join(',')].concat(rows.map(function (l) {
    return [l.ts, l.user, l.emp, l.screen, l.op, l.target, l.result, AOP_METHOD[l.op] + ' ' + l.url, l.ms, l.err || '', l.ip].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
  }));
  var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = '로그이력_' + q.from + (q.from === q.to ? '' : '_' + q.to) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  admToast('로그 ' + rows.length + '건을 CSV 로 내려받았습니다.');
}

// ── 외부 연동 — 연동 상태판(보기 전용) [2026.12.08 남주] ──
//  예전(admin.js admTable('integ')): 엔드포인트 · 인증을 화면에서 등록 · 수정 · 삭제 · [저장] → 실제로는 서버 설정(application.yml service-urls) + 개발 코드라 맞지 않아 상태판으로 바꿈
//  ① 상대 시스템이 응답하나(헬스 체크, 5분마다 — 목업) ② 데이터가 제때 들어왔나(base-biz-integration 이 받아 두는 BZI_* 테이블 마지막 수신)
//  시스템 묶음 · 받는 데이터 이름은 base-biz-integration client 주석(테이블 한글명) 기준, 어느 시스템에서 오는지는 제 해석 — 현업 · 개발 확인 필요
var AOP_IG_EVERY = 5;   // 분마다 자동 확인(목업 — 주기는 확인 필요)
var AOP_IG = [
  { id: 'erp', name: 'ERP', what: '회계 · 원가', st: 'ok', ms: 320, data: [
    ['프로젝트 실적', 'BZI_ERP_PRJ_ACRS', 0, '02:10', 1240], ['계정과목', 'ACTL_INF', 0, '02:05', 312], ['CC 조직', 'BZI_CST_CNTR_ORG', 0, '02:05', 96],
    ['비용(카드 · 계좌 · 초과)', 'CST_CARD_TBL 외 2', 0, '02:20', 2018], ['자산', 'BZI_AST_INF', 0, '02:30', 540]] },
  { id: 'hr', name: 'HR', what: '인사 · 근태', st: 'ok', ms: 210, data: [
    ['일일 사원 정보', 'BZI_DD_EMP_INF', 0, '01:30', 3812], ['발령 이력', 'BZI_OFAPT_HST', 0, '01:30', 14], ['근태 내역', 'DCLZ_BRDW', 0, '01:40', 3640], ['근무시간 급여지급', 'BWK_TIME_SAL_PAY', 0, '01:45', 3512]] },
  { id: 'pur', name: '구매', what: '협력사 · 외주', st: 'slow', ms: 4820, data: [
    ['협력사 · 거래조건', 'BZI_CPRTCO_TRD_CND_INF 외', 0, '03:00', 86], ['외주 사원 정보', 'BZI_OTSC_EMP_SKLL 외', 0, '03:05', 410], ['투입 실적', 'BZI_THRW_ACRS', 0, '03:10', 1122], ['최종 검수', 'BZI_LAST_TLLY', 0, '03:15', 57]] },
  { id: 'gp', name: '그룹포털', what: '전자결재', st: 'down', ms: 0, live: true, err: '연결 시간 초과(10초) — 응답 없음', data: [] },
];
var AOP_IG_ST = { ok: ['정상', 'green'], slow: ['느림', 'amber'], down: ['응답 없음', 'red'] };
var AOP_IG_AT = null;   // 마지막 확인 시각
function aopIgSlot(t) { var p = t.split(/[- :]/), m = Math.floor(+p[4] / AOP_IG_EVERY) * AOP_IG_EVERY; return t.slice(0, 11) + aopZ(+p[3]) + ':' + aopZ(m); }
function aopIgAt() { if (!AOP_IG_AT) AOP_IG_AT = aopIgSlot(aopNow()); return AOP_IG_AT; }
function aopIgDays(s) {   // 최근 7일(오래된 것 → 오늘). 오늘은 지금 상태, 지난날은 목업
  var out = [];
  for (var i = 6; i >= 0; i--) {
    var d = aopAddDay(aopToday(), -i), h = aopHash(s.id + d), st = i === 0 ? s.st : (h % 13 === 0 ? 'slow' : h % 29 === 0 ? 'down' : 'ok');
    out.push({ d: d, st: st });
  }
  return out;
}
function aopIgDataCell(s) {
  if (s.live) return '<span class="aig-sub">쌓지 않음 · 화면에서 바로 조회</span>';
  var last = s.data.reduce(function (a, r) { return r[2] === 0 && r[3] > a ? r[3] : a; }, ''), tot = s.data.reduce(function (a, r) { return a + (r[2] === 0 ? r[4] : 0); }, 0);
  return '오늘 ' + last + ' · ' + aasMoney(tot) + '건';   // [2026.12.08] '○○ 어제 뒤로 안 들어옴' 줄 뺌(요청)
}
function aopIgBad(s) { return s.st !== 'ok'; }
function aopIgHtml() {
  var at = aopIgAt(), bad = AOP_IG.filter(aopIgBad).length;
  var rows = AOP_IG.map(function (s, i) {
    var st = AOP_IG_ST[s.st];
    var days = aopIgDays(s).map(function (x) { return '<i class="aig-d ' + x.st + '" title="' + x.d + ' (' + aopWd(x.d) + ') ' + AOP_IG_ST[x.st][0] + '"></i>'; }).join('');
    return '<tr class="' + (aopIgBad(s) ? 'aig-bad' : '') + '" title="눌러서 상세 보기" onclick="aopIgOpen(' + i + ')">'
      + '<td><b>' + aopE(s.name) + '</b> <span class="aig-sub">' + aopE(s.what) + '</span></td>'
      + '<td><span class="adm-pill ' + st[1] + '">' + st[0] + '</span></td>'
      + '<td class="num">' + (s.st === 'down' ? '-' : (s.ms / 1000).toFixed(1) + '초') + '</td>'
      + '<td>' + aopIgDataCell(s) + '</td>'
      + '<td><span class="aig-days">' + days + '</span></td></tr>';
  }).join('');
  return '<div class="aig-wrap"><div class="adm-toolbar aas-bar"><span class="aas-cnt">마지막 확인 <b>' + at.slice(11) + '</b> <span class="aig-sub">· ' + AOP_IG_EVERY + '분마다 자동 확인</span></span>'
    + (bad ? '<span class="aig-badn">확인 필요 ' + bad + '곳</span>' : '<span class="aig-okn">모두 정상</span>')
    + '<span class="aas-sp"></span><span class="aig-legend">최근 7일 <i class="aig-d"></i>정상 <i class="aig-d slow"></i>느림 <i class="aig-d down"></i>응답 없음</span><button class="adm-btn" onclick="aopIgCheck()">지금 확인</button></div>'
    + '<table class="adm-table aas-table aig-table"><colgroup><col style="width:210px"><col style="width:110px"><col style="width:90px"><col><col style="width:150px"></colgroup>'
    + '<thead><tr><th>시스템</th><th>상태</th><th class="num">응답</th><th>마지막 데이터 수신</th><th>최근 7일</th></tr></thead><tbody>' + rows + '</tbody></table>'
    + '<div class="adm-note">※ 연동 추가 · 주소 변경은 개발 작업이라 개발 담당에게 요청합니다.</div></div>';
}
function aopIgCheck() {
  AOP_IG_AT = aopNow().slice(0, 16); asiteRender();
  var bad = AOP_IG.filter(aopIgBad).length;
  admToast(AOP_IG.length + '곳을 확인했습니다. ' + (bad ? '확인 필요 ' + bad + '곳' : '모두 정상'));
}
function aopIgLog(s) {   // 최근 확인 기록 8번(최근 것부터, 목업)
  var at = aopIgAt(), out = [], p = at.split(/[- :]/);
  for (var k = 0; k < 8; k++) {
    var x = new Date(+p[0], +p[1] - 1, +p[2], +p[3], +p[4] - k * AOP_IG_EVERY), t = aopZ(x.getHours()) + ':' + aopZ(x.getMinutes());
    var st = s.st === 'down' ? (k < 3 ? 'down' : 'ok') : s.st === 'slow' ? (k < 4 ? 'slow' : 'ok') : 'ok';
    var ms = st === 'down' ? 0 : st === 'slow' ? s.ms - k * 210 : (s.st === 'ok' ? s.ms : 380) + (aopHash(s.id + k) % 120) - 60;
    out.push({ t: t, st: st, ms: ms, err: st === 'down' ? s.err : st === 'slow' ? '응답이 2초보다 오래 걸림' : '' });
  }
  return out;
}
function aopIgOpen(i) {
  var s = AOP_IG[i]; if (!s) return;
  var st = AOP_IG_ST[s.st];
  var data = s.live ? '<div class="aig-empty">데이터를 쌓아 두지 않고, 결재 대기 · 진행 목록을 화면에서 그때그때 바로 불러옵니다. 응답이 없으면 그 화면이 비어 보입니다.</div>'
    : '<table class="adm-table aas-table aig-pop"><thead><tr><th>받는 데이터</th><th>테이블</th><th>마지막 수신</th><th class="num">건수</th></tr></thead><tbody>'
      + s.data.map(function (r) { return '<tr><td>' + aopE(r[0]) + '</td><td class="adm-code">' + aopE(r[1]) + '</td><td>' + '오늘 ' + r[3] + '</td><td class="num">' + aasMoney(r[4]) + '</td></tr>'; }).join('') + '</tbody></table>';
  var log = '<table class="adm-table aas-table aig-pop"><thead><tr><th>시각</th><th>결과</th><th class="num">응답</th><th>내용</th></tr></thead><tbody>'
    + aopIgLog(s).map(function (l) { var t = AOP_IG_ST[l.st]; return '<tr><td class="adm-code">' + l.t + '</td><td><span class="adm-pill ' + t[1] + '">' + t[0] + '</span></td><td class="num">' + (l.st === 'down' ? '-' : (l.ms / 1000).toFixed(1) + '초') + '</td><td>' + (l.err ? aopE(l.err) : '-') + '</td></tr>'; }).join('') + '</tbody></table>';
  admModal('<div class="adm-modal aig-modal"><div class="adm-modal-head"><b>' + aopE(s.name) + ' <span class="aig-sub">' + aopE(s.what) + '</span> · <span class="adm-pill ' + st[1] + '">' + st[0] + '</span></b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aig-body"><h4>받는 데이터</h4>' + data + '<h4>최근 확인 기록</h4>' + log
    + '<div class="aig-who">문의: ' + aopE(s.name) + ' 운영 담당 <span class="aig-sub">(담당 · 연락처는 현업 확인 필요)</span></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
(function aopIgStyle() {
  if (document.getElementById('aig-style')) return;
  var st = document.createElement('style'); st.id = 'aig-style';
  st.textContent = '.aig-wrap{max-width:1040px}.aig-sub{font-size:12.5px;color:#475569;font-weight:400}.aig-table td{vertical-align:middle}.aig-table tbody tr{cursor:pointer}.aig-table tbody tr:hover td{background:#f1f5f9}'
    + '.aig-bad td{background:#fff7f7}.aig-table tbody tr.aig-bad:hover td{background:#ffe4e6}'
    + '.aig-days{display:inline-flex;gap:3px}.aig-d{display:inline-block;width:14px;height:14px;border-radius:3px;background:#16a34a}.aig-d.slow{background:#f59e0b}.aig-d.down{background:#dc2626}'
    + '.aig-badn{margin-left:10px;padding:3px 10px;border:1px solid #fecaca;border-radius:999px;background:#fff1f2;font-size:12.5px;font-weight:800;color:#b80022}.aig-okn{margin-left:10px;font-size:12.5px;font-weight:700;color:#15803d}'
    + '.aig-wrap .adm-pill{font-size:12px}.aig-wrap .adm-note{color:#475569}'
    + '.aig-modal{width:720px;max-width:calc(100vw - 40px)}.aig-body{padding:6px 22px 14px;max-height:70vh;overflow:auto}.aig-body h4{margin:14px 0 6px;font-size:14px;color:#0f172a}'
    + '.aig-pop td,.aig-pop th{font-size:13px}.aig-pop .adm-code{font-size:12.5px;color:#334155}.aig-empty{padding:12px 14px;border:1px dashed #cbd5e1;border-radius:8px;font-size:13px;color:#334155;background:#f8fafc}'
    + '.aig-who{margin-top:14px;font-size:13px;color:#334155}.aig-legend{display:inline-flex;align-items:center;gap:5px;margin-right:12px;font-size:12.5px;color:#475569}.aig-legend .aig-d{width:11px;height:11px;margin-left:6px}';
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
    + '.adm-table.aop-table{overflow:visible}.aop-table thead th{position:sticky;top:45px;z-index:2;box-shadow:0 1px 0 #e2e8f0}.aop-table tbody tr:hover td{background:#f1f5f9}.aop-table tbody tr.apb-fail:hover td{background:#ffe4e6}.aop-table tbody tr{cursor:pointer}'
    + '.apb-nav .adm-btn:disabled{opacity:.45;cursor:default}'
    + '.apb-fail td{background:#fff7f7}.apb-nav{display:inline-flex;gap:4px;margin-right:10px}.apb-range{display:flex;align-items:center;gap:6px}.apb-range input{width:150px}'
    + '.aco-in{padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}'
    + '.abd-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}.abd-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.abd-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}.abd-pg:disabled{opacity:.4;cursor:default}'
    + '.abd-size select{height:34px;padding:0 10px;margin-right:8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-family:inherit;font-size:13px;color:#334155;background:#fff;cursor:pointer}';
  document.head.appendChild(st);
})();
