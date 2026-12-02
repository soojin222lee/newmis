// ════════════════════════════════════════════════════════════════
//  관리자 > 운영 관리 > [운영 알림] · [로그 · 이력] 탭 — [2026.12.02 남주]
//  AS-IS 에 없는 화면(수진 admin.js 목업에서 새로 만든 것). admin.js 의 admTable('notify') · admLogHtml 을 admSectionBody 데코레이터로 덮는다(admin.js 는 고치지 않음).
//  [외부 연동] 탭은 현업 확인 뒤 정하기로 해 그대로 둠(admin.js)
//
//  운영 알림
//   · 수신 대상: 글자('팀장·PM') → 메일링리스트처럼 수신자유형(개인 / 권한 그룹)을 골라 사람 · 권한 그룹으로 지정
//     개인 = 구성원 검색 팝업(여러 명), 권한 그룹 = 권한 관리 > 권한 그룹 트리 팝업(하나) + 그룹 안에서 고르기(안 고르면 그룹 전체)
//   · 하는 일 없던 [저장] 없앰. 시스템 · SMS · 이메일을 실제로 쓸지는 현업 확인 중
//   · [2026.12.02] 채널: '시스템·이메일' 같은 묶음 고르기 → 시스템 · 이메일 · SMS 를 따로 체크해 여러 개 고름(하나 이상 필수)
//   · 처음 데이터의 '팀장·PM' 처럼 두 역할을 적은 것은 권한 그룹 하나로 옮김(메일링리스트와 같이 권한 그룹은 하나 — 제 해석)
//  로그 · 이력(AS-IS 와 별개 — 새로 만든 화면)
//   · 기간 조회(기본 오늘, 최대 1개월) · 액션 · 결과 · 검색어(사용자 · 대상 · IP) → [조회]. [‹ 오늘 ›]으로 기간 옮기기
//   · 최근 것부터(시간순) · 페이지 나누기(기본 50) + N개씩 보기 · CSV 는 조회 조건에 맞는 것만
//   · 목업 로그는 날짜마다 만들어 보여 줌(평일 많고 주말 적음, 같은 날은 늘 같은 내용). 데이터가 10월에서 멈춰 있던 것 고침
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

// ════ 로그 · 이력 ════
var AOP_ACT = [   // [액션, 대상 만들기, 가중치]
  ['로그인', function () { return '-'; }, 30], ['로그아웃', function () { return '-'; }, 10], ['로그인 실패', function () { return '-'; }, 3],
  ['실행예산 상신', function (h) { return 'IV1078' + (10 + h % 40); }, 6], ['예산 승인', function (h) { return 'IV1078' + (10 + h % 40); }, 4], ['예산 반려', function (h) { return 'IV1078' + (10 + h % 40); }, 1],
  ['원가 조정 저장', function (h) { return 'IV1078' + (10 + h % 40); }, 8], ['엑셀 다운로드', function (h) { return ['원가 현황', '변경 이력', 'AI 레포트'][h % 3]; }, 6],
  ['사용자 수정', function (h) { return ['정우성', '윤가은', '장재호', '오세린'][h % 4]; }, 1], ['권한 수정', function (h) { return ['PM', '팀장', '담당자', '뷰어'][h % 4] + ' 권한 그룹'; }, 1],
  ['공통코드 수정', function (h) { return ['프로젝트 유형', '조직 유형 코드', '마감 구분'][h % 3]; }, 1], ['P단가 수정', function (h) { return (2026) + '년 P' + (h % 11); }, 1],
  ['회계결산일자 수정', function (h) { return '2026-' + aopZ(1 + h % 11); }, 1], ['공지사항 등록', function (h) { return '공지 #' + (1000 + h % 30); }, 1],
  ['ERP 예산 전송', function () { return '배치'; }, 1], ['실적 집계(STAC)', function () { return '배치'; }, 1],
];
function aopLogsOn(d) {   // 그날 로그(목업 — 같은 날은 늘 같음, 오늘은 지금까지만)
  var mem = ((typeof AAS !== 'undefined' && AAS.member) || []).filter(function (m) { return m.emp; });
  if (!mem.length) mem = [{ name: '신성호', emp: '13016' }];
  var wd = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay(), n = (wd === 0 || wd === 6) ? 3 + aopHash(d) % 4 : 28 + aopHash(d) % 14;
  var tot = AOP_ACT.reduce(function (s, a) { return s + a[2]; }, 0), now = aopNow(), out = [];
  for (var i = 0; i < n; i++) {
    var h = aopHash(d + '#' + i), pick = h % tot, a = AOP_ACT[0];
    for (var k = 0, acc = 0; k < AOP_ACT.length; k++) { acc += AOP_ACT[k][2]; if (pick < acc) { a = AOP_ACT[k]; break; } }
    var sys = a[1](h) === '배치', m = mem[aopHash(d + '@' + i) % mem.length], ht = aopHash(i + '%' + d);
    var t = sys ? (a[0] === 'ERP 예산 전송' ? '08:00:' + aopZ(h % 60) : '01:00:' + aopZ(h % 60)) : aopZ(8 + ht % 11) + ':' + aopZ((ht >>> 5) % 60) + ':' + aopZ((ht >>> 11) % 60);
    var ts = d + ' ' + t; if (ts > now) continue;
    var fail = a[0] === '로그인 실패' || (sys && h % 9 === 0) || (!sys && h % 47 === 0);
    out.push({ ts: ts, user: sys ? 'SYSTEM' : m.name, emp: sys ? '' : m.emp, action: a[0], target: a[1](h), result: fail ? '실패' : '성공', ip: sys ? '-' : '10.20.' + (1 + h % 6) + '.' + (10 + (h >>> 4) % 90) });
  }
  return out;
}
var AOP_LQ = null, AOP_LD = null, AOP_LPG = { page: 1, size: 50 }, AOP_SIZES = [20, 50, 100];
function aopLDef() { var t = aopToday(); return { from: t, to: t, action: '', result: '', q: '' }; }
function aopLSet(k, v) { AOP_LD[k] = v; }
function aopLSearch() {
  var q = AOP_LD;
  if (!q.from || !q.to) { admToast('기간을 선택해 주세요.'); return; }
  if (q.from > q.to) { admToast('시작일이 종료일보다 뒤입니다.'); return; }
  if (aopDays(q.from, q.to) > 31) { admToast('최대 조회기간은 1개월 이내입니다.'); return; }
  AOP_LQ = JSON.parse(JSON.stringify(q)); AOP_LPG.page = 1; asiteRender();
}
function aopLReset() { AOP_LD = aopLDef(); AOP_LQ = aopLDef(); AOP_LPG.page = 1; asiteRender(); }
function aopLDay(n) { var q = AOP_LQ, len = aopDays(q.from, q.to) + 1, r = n === 0 ? { from: aopToday(), to: aopToday() } : { from: aopAddDay(q.from, n * len), to: aopAddDay(q.to, n * len) }; AOP_LD.from = AOP_LQ.from = r.from; AOP_LD.to = AOP_LQ.to = r.to; AOP_LPG.page = 1; asiteRender(); }
function aopLGo(n) { AOP_LPG.page = n; asiteRender(); }
function aopLSize(v) { AOP_LPG.size = Number(v) || 50; AOP_LPG.page = 1; asiteRender(); }
function aopLRows() {
  var q = AOP_LQ, w = String(q.q || '').trim().toLowerCase(), out = [];
  for (var x = q.from; x <= q.to; x = aopAddDay(x, 1)) out = out.concat(aopLogsOn(x));
  return out.filter(function (l) {
    return (!q.action || l.action === q.action) && (!q.result || l.result === q.result) && (!w || [l.user, l.emp, l.target, l.ip].join(' ').toLowerCase().indexOf(w) >= 0);
  }).sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });   // 최근 것부터
}
function aopLogHtml() {
  if (!AOP_LQ) { AOP_LQ = aopLDef(); AOP_LD = aopLDef(); }
  var q = AOP_LQ, d = AOP_LD, rows = aopLRows(), one = q.from === q.to;
  var lp = Math.max(1, Math.ceil(rows.length / AOP_LPG.size)); if (AOP_LPG.page > lp) AOP_LPG.page = lp;
  var st = (AOP_LPG.page - 1) * AOP_LPG.size, part = rows.slice(st, st + AOP_LPG.size);
  var fail = rows.filter(function (l) { return l.result === '실패'; }).length;
  var body = part.length ? part.map(function (l, n) {
    return '<tr class="' + (l.result === '실패' ? 'apb-fail' : '') + '"><td class="num adm-muted">' + (st + n + 1) + '</td><td class="adm-code">' + aopE(one ? l.ts.slice(11) : l.ts) + '</td>'
      + '<td><b>' + aopE(l.user) + '</b>' + (l.emp ? ' <span class="adm-muted">' + aopE(l.emp) + '</span>' : '') + '</td><td><span class="adm-tag">' + aopE(l.action) + '</span></td><td>' + aopE(l.target) + '</td>'
      + '<td>' + (l.result === '실패' ? '<span class="adm-pill red">실패</span>' : '<span class="adm-pill green">성공</span>') + '</td><td class="adm-muted">' + aopE(l.ip) + '</td></tr>';
  }).join('') : aasEmpty(7, '조건에 맞는 로그가 없습니다.');
  var acts = AOP_ACT.map(function (a) { return a[0]; });
  var search = '<div class="aas-searchbox">'
    + '<div class="aas-sf"><label>기간 <span class="req">*</span></label><div class="apb-range"><input type="date" class="aco-in" value="' + d.from + '" onchange="aopLSet(\'from\',this.value)"><span>~</span><input type="date" class="aco-in" value="' + d.to + '" onchange="aopLSet(\'to\',this.value)"></div></div>'
    + '<div class="aas-sf"><label>액션</label><select class="adm-filter" onchange="aopLSet(\'action\',this.value)"><option value="">전체</option>' + acts.map(function (a) { return '<option' + (d.action === a ? ' selected' : '') + '>' + aopE(a) + '</option>'; }).join('') + '</select></div>'
    + '<div class="aas-sf"><label>결과</label><select class="adm-filter" onchange="aopLSet(\'result\',this.value)"><option value="">전체</option><option' + (d.result === '성공' ? ' selected' : '') + '>성공</option><option' + (d.result === '실패' ? ' selected' : '') + '>실패</option></select></div>'
    + '<div class="aas-sf"><label>검색어</label><input class="adm-search" placeholder="사용자 · 사번 · 대상 · IP" value="' + aopE(d.q) + '" oninput="aopLSet(\'q\',this.value)" onkeydown="if(event.key===\'Enter\')aopLSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aopLReset()">초기화</button><button class="adm-btn pri" onclick="aopLSearch()">조회</button></div></div>';
  var period = one ? q.from + ' (' + aopWd(q.from) + ')' + (q.from === aopToday() ? ' · 오늘' : '') : q.from + ' ~ ' + q.to;
  return search
    + '<div class="adm-toolbar aas-bar"><span class="apb-nav"><button class="adm-btn sm" onclick="aopLDay(-1)" title="앞 기간">‹</button><button class="adm-btn sm" onclick="aopLDay(0)" title="오늘 하루만">오늘</button><button class="adm-btn sm" onclick="aopLDay(1)" title="뒤 기간">›</button></span>'
    + '<span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">· ' + period + '</span></span>' + (fail ? '<span class="aop-fail">실패 ' + fail + '건</span>' : '')
    + '<span class="aas-sp"></span><label class="abd-size"><select onchange="aopLSize(this.value)">' + AOP_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === AOP_LPG.size ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label>'
    + '<button class="adm-btn" onclick="aopLogCsv()">⬇ CSV 다운로드</button></div>'
    + '<table class="adm-table aas-table aop-table"><colgroup><col style="width:52px"><col style="width:' + (one ? 96 : 168) + 'px"><col style="width:150px"><col style="width:150px"><col><col style="width:80px"><col style="width:120px"></colgroup>'
    + '<thead><tr><th class="num">No</th><th>' + (one ? '시각' : '일시') + '</th><th>사용자</th><th>액션</th><th>대상</th><th>결과</th><th>IP</th></tr></thead><tbody>' + body + '</tbody></table>'
    + (typeof apbPager === 'function' ? apbPager('aopLGo', AOP_LPG.page, lp) : '')
    + '<div class="adm-note">※ 로그는 시스템이 자동으로 남깁니다(보기 전용). 기간은 최대 1개월, 기본 오늘 하루이며 최근 것부터 보입니다. [‹ 오늘 ›]으로 하루(또는 지금 기간 길이)씩 옮깁니다.<br>※ CSV 는 지금 조회 조건에 맞는 로그만 내려받습니다. 이 화면은 AS-IS 에 없어 새로 만드는 기능입니다(기록을 남기는 백엔드 필요).</div>';
}
function aopLogCsv() {
  var rows = aopLRows(), q = AOP_LQ;
  var lines = [['일시', '사용자', '사번', '액션', '대상', '결과', 'IP'].join(',')].concat(rows.map(function (l) { return [l.ts, l.user, l.emp, l.action, l.target, l.result, l.ip].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }));
  var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = '로그이력_' + q.from + (q.from === q.to ? '' : '_' + q.to) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  admToast('로그 ' + rows.length + '건을 CSV 로 내려받았습니다.');
}

// ── 등록 ──
(function aopRegister() {
  if (typeof admSectionBody !== 'function') return;
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'notify' ? aopNotifyHtml() : key === 'log' ? aopLogHtml() : before(key); };
})();
(function aopStyle() {
  if (document.getElementById('aop-style')) return;
  var st = document.createElement('style'); st.id = 'aop-style';
  st.textContent = ''
    + '.aop-ch{margin:0 4px 2px 0}.aop-chs{display:flex;gap:8px;flex-wrap:wrap;padding-top:2px}'
    + '.aop-chk{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border:1px solid var(--sk-border-strong,#cbd5e1);border-radius:8px;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer;background:#fff;user-select:none}'
    + '.aop-chk.on{border-color:var(--sk-blue,#2563eb);background:#eff6ff;color:#1d4ed8}'
    + '.aop-table td{vertical-align:middle}.aop-fail{margin-left:10px;font-size:12px;font-weight:800;color:#b80022}'
    + '.apb-fail td{background:#fff7f7}.apb-nav{display:inline-flex;gap:4px;margin-right:10px}.apb-range{display:flex;align-items:center;gap:6px}.apb-range input{width:150px}'
    + '.aco-in{padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}'
    + '.abd-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}.abd-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.abd-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}.abd-pg:disabled{opacity:.4;cursor:default}'
    + '.abd-size select{height:34px;padding:0 10px;margin-right:8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-family:inherit;font-size:13px;color:#334155;background:#fff;cursor:pointer}';
  document.head.appendChild(st);
})();
