// ════════════════════════════════════════
//  관리자 > 권한 관리 > [IP접근제어] 탭                                 작성: 남주
// ════════════════════════════════════════
//
// AS-IS: base-front src/views/admin/ipAccessControl/IPAccessControlManagement.vue · IPAccessControl.ts
// 기본 화면은 admin-asis.js 의 aasIpHtml — 이 파일이 AAS_RENDER.ip 를 덮어씁니다(admin-asis.js 는 고치지 않음).
// [2026.12.01] AS-IS 맞춤 + UI/UX
//   · 사용여부 칸(AS-IS isUsed) — 저장된 IP 는 지우지 않고 사용여부를 끔(AS-IS 행삭제와 같음). 아직 저장 안 한 새 줄은 [삭제]로 바로 없앰
//   · 등록자 = 로그인한 사람 자동(AS-IS _loginUser.user.employeeNo, 고칠 수 없음)
//   · 엑셀 업로드 칸 = 사번 · 성명 · IP(AS-IS uploadExcel) — 올리면 줄로 들어가고, 이미 있는 IP 는 빨간 줄 + '유효하지 않은 데이터가 존재합니다.'
//   · 저장할 때 IP 주소 + IP 소유자 사번 + 사용여부가 겹치면 빨간 줄로 막음(AS-IS getRowsByDup)
//   · 날짜는 목업대로 시:분까지(AS-IS 는 날짜만)
//   · 줄마다 [수정][삭제] · 하는 일 없는 [저장] 없앰 → 목록 [수정]을 누르면 그 자리에서 입력칸, [저장]으로 한 번에(사용자 탭과 같은 방식, AS-IS setEditFlag 도 같은 방식)
//   · 운영모드 줄: 지금 상태(평상시 / 운영모드 중 · 전환 시각 · 전환자) + 전환 확인창에 영향 요약(사용 중인 IP 수 · 서비스모드 ON 화면 수). 두 번 확인은 AS-IS 그대로
//   · [2026.12.01] 운영모드 해제 추가(AS-IS 에 없음) — 운영모드 중이면 [운영모드 해제] → 확인 → 평상시. 상태는 localStorage 에 남김(새로고침해도 유지)
//   · [2026.12.07] UX 점검: 글자 대비(날짜 · 이름 · 건수 진하게, IP 13px) · 조회 칸 이름 띄어쓰기 · 최대 너비 1000px · 안내의 AS-IS 비교 문장 뺌 · 저장 안 한 수정은 탭 닫기 때 확인(admin-asis-role.js aarAskClose)
//   · [2026.12.01] IP 소유자 사번: 직접 입력 → 칸(또는 돋보기)을 누르면 구성원 검색 팝업(이름/사번 + 조직 트리, 결재라인 결재자 지정과 같은 모양)에서 고름
//   · [2026.12.22] 목록에 페이지 — AS-IS API(GET /iPAccessControls page · size · sort) 그대로 쓰도록(백엔드 수정 없음)
//       20줄씩 · 아래 쪽 번호 · [조회] · [초기화] 하면 1쪽부터. 건수는 '검색결과 N건'만(서버가 주는 건 page.totalElements 하나 — '/ 총 M건' 뺌)
//       [수정]은 지금 쪽 줄만 고침(AS-IS 그리드도 지금 쪽만). 수정 중에는 쪽 넘김 막음 — 저장하거나 취소한 뒤 넘김
//       엑셀로 넣은 줄은 저장된 IP 전체와 비교(AS-IS validateData: 같은 사번 + 같은 IP 가 사용 중이면 빨간 줄), 손으로 넣은 줄은 지금 쪽 안에서만(AS-IS getRowsByDup)
//       새 IP 를 저장하면 1쪽으로(새 IP 가 맨 위 — AS-IS sort=id,desc). 쪽 넘김을 보이려고 예시 IP 를 30줄 더 넣음(aipRows)
//   · [2026.12.23] 저장 전 겹침 검사를 저장된 IP 전체와 — 쪽을 나눠 화면엔 지금 쪽만 있으므로 55번 POST /iPAccessControls/:validateData 를 저장 전에도 부름(백엔드 수정 없음)
//       대상 = 새 줄(손 · 엑셀) · IP/소유자를 바꾼 줄 · 사용을 켬으로 바꾼 줄(사용 켬일 때만). 이번에 고친 줄끼리는 화면이 따로 봄

var AIP_ME = '13016';   // 목업 로그인 사용자 — 등록자 사번으로 자동 입력
var AIP_MODE_KEY = 'budgetai.admin.ipmode.v1';
var AIP_MODE = (function () { try { return JSON.parse(localStorage.getItem(AIP_MODE_KEY) || 'null'); } catch (e) { return null; } })();   // 운영모드 전환 상태 { at, by }
function aipModeSave() { try { if (AIP_MODE) localStorage.setItem(AIP_MODE_KEY, JSON.stringify(AIP_MODE)); else localStorage.removeItem(AIP_MODE_KEY); } catch (e) {} }
var AIP_ED = null;      // 수정 모드 { rows: [{ _key, _new, i, ip, owner, used, by, reg, mod }], err: { _key: { 칸: 메시지 } } }
var aipSeq = 0;
var AIP_RULE_IP = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

var AIP_SIZE = 20, AIP_PAGE = 1, aipLastQ;   // [2026.12.22] 페이지 — AS-IS size · page(0부터, 화면은 1부터)
function aipRows() {
  var a = AAS.ip || (AAS.ip = []);
  // [2026.12.22] 예시 IP 30줄 더 — 쪽 넘김이 보이도록(한 번만, 저장되면 다음부터 그대로)
  if (!a.some(function (r) { return r.pad; })) {
    var mem = (AAS.member || []).map(function (m) { return m.emp; }), by = ['13016', '19032'];
    for (var k = 0; k < 30; k++) {
      var d = '2025-' + String(12 - Math.floor(k / 3)).padStart(2, '0') + '-' + String(28 - (k % 3) * 9).padStart(2, '0') + ' ' + String(9 + (k % 8)).padStart(2, '0') + ':' + String((k * 7) % 60).padStart(2, '0');
      a.push({ reg: d, mod: d, ip: '10.30.' + (10 + Math.floor(k / 10)) + '.' + (101 + k), owner: mem.length ? mem[k % mem.length] : String(11000 + k), by: by[k % 2], used: k % 7 !== 6, pad: true });
    }
    if (typeof aasPersist === 'function') aasPersist();
  }
  a.forEach(function (r) { if (r.used == null) r.used = true; });
  return a;
}
// 조회 조건에 맞는 줄 { r, i } 목록 · 지금 쪽 잘라내기
function aipList() { var all = aipRows(), list = []; all.forEach(function (r, i) { if (aasMatch('ip', r)) list.push({ r: r, i: i }); }); return list; }
function aipLast(n) { return Math.max(1, Math.ceil(n / AIP_SIZE)); }
function aipGo(n) {
  if (AIP_ED) { admToast('수정 중에는 쪽을 넘길 수 없습니다. 저장하거나 취소한 뒤 넘겨 주세요.'); return; }
  AIP_PAGE = n; asiteRender();
  var t = document.querySelector('.aip-wrap .aas-table'); if (t) t.scrollIntoView({ block: 'nearest' });
}
function aipPager(page, last) {
  if (last <= 1) return '';
  var lock = !!AIP_ED;
  var btn = function (n, label, dis, on, title) {
    return '<button class="aip-pg' + (on ? ' on' : '') + '"' + (dis || lock ? ' disabled' : ' onclick="aipGo(' + n + ')"') + (title ? ' aria-label="' + title + '"' : '') + '>' + label + '</button>';
  };
  var from = Math.max(1, Math.min(page - 2, last - 4)), to = Math.min(last, from + 4), nums = '';
  for (var n = from; n <= to; n++) nums += btn(n, n, false, n === page);
  return '<div class="aip-pager">' + btn(1, '«', page === 1, false, '처음') + btn(page - 1, '‹', page === 1, false, '이전') + nums
    + btn(page + 1, '›', page === last, false, '다음') + btn(last, '»', page === last, false, '마지막') + '</div>'
    + (lock ? '<div class="aip-pg-lock">수정 중에는 쪽을 넘길 수 없습니다. 저장하거나 취소한 뒤 넘겨 주세요.</div>' : '');
}
function aipWho(emp) { var n = emp ? aasMemberName(emp) : ''; return aasE(emp || '-') + (n ? ' <span class="adm-muted">' + aasE(n) + '</span>' : ''); }
function aipUsedCnt() { return aipRows().filter(function (r) { return r.used; }).length; }
function aipPageOnCnt() { return ((AAS.page || []).filter(function (p) { return p.mode === 'ON'; })).length; }

// ── 운영모드 ──
// [2026.12.07] 운영모드 줄 잠깐 뺌 — 다시 보이려면 false 로. 전환 · 해제 함수는 그대로 둠
var AIP_MODE_HIDE = true;
function aipModeBar() {
  if (AIP_MODE_HIDE) return '';
  var on = !!AIP_MODE;
  return '<div class="aas-modebar aip-mode' + (on ? ' on' : '') + '"><span>운영모드(긴급)</span>'
    + (on ? '<span class="aip-state on">● 운영모드 중</span><span class="adm-muted">' + aasE(AIP_MODE.at) + ' 전환 · ' + aipWho(AIP_MODE.by) + '</span>'
      : '<span class="aip-state">지금: 평상시</span><span class="adm-muted">장애 · 보안 사고 때 등록 IP 외 접속을 막습니다.</span>')
    + '<span class="aas-sp"></span>'
    + (on ? '<button class="adm-btn pri" onclick="aipModeOff()">운영모드 해제</button>' : '<button class="adm-btn aas-danger-o" onclick="aipMode()">운영모드 전환</button>') + '</div>';
}
function aipMode() {
  aasConfirm('운영모드 전환', '운영모드 전환 하시겠습니까?'
    + '<ul class="aip-impact"><li>사용 중인 등록 IP <b>' + aipUsedCnt() + '개</b>에서만 접속할 수 있습니다.</li>'
    + '<li>서비스모드 ON 화면 <b>' + aipPageOnCnt() + '개</b>만 열립니다. <span class="adm-muted">([메뉴 · 화면 관리 > 화면])</span></li>'
    + '<li><b style="color:#c40025">접속된 모든 사용자가 로그아웃 됩니다.</b></li></ul>', '전환', 'aipMode2()');
}
function aipMode2() {
  aasConfirm('한 번 더 확인', '한번 더 체크 합니다.<br>정말로 운영모드 전환 하시겠습니까?<br><b style="color:#c40025">접속된 모든 사용자가 로그아웃 됩니다.</b>', '운영모드 전환', 'aipModeDo()');
}
function aipModeDo() { AIP_MODE = { at: aasNow(), by: AIP_ME }; aipModeSave(); admCloseModal(); asiteRender(); admToast('운영모드로 전환했습니다. (목업: 실제 로그아웃 없음)'); }
// 해제 — AS-IS 에 없음(추가). 한 번 확인
function aipModeOff() {
  aasConfirm('운영모드 해제', '운영모드를 해제하고 평상시로 돌아가시겠습니까?'
    + '<ul class="aip-impact"><li>등록 IP 가 아니어도 다시 접속할 수 있습니다.</li><li>운영 모드 OFF 화면 · 메뉴도 다시 열립니다.</li></ul>', '해제', 'aipModeOffDo()');
}
function aipModeOffDo() { AIP_MODE = null; aipModeSave(); admCloseModal(); asiteRender(); admToast('운영모드를 해제했습니다. 평상시로 돌아갑니다.'); }

// ── 보기 화면 ──
function aipHtml() {
  if (AIP_ED) return aipModeBar() + aipEditHtml();
  var q = aasApplied.ip || null;
  if (q !== aipLastQ) { AIP_PAGE = 1; aipLastQ = q; }   // [조회] · [초기화] 하면 1쪽부터
  var list = aipList(), last = aipLast(list.length);
  if (AIP_PAGE > last) AIP_PAGE = last;
  var start = (AIP_PAGE - 1) * AIP_SIZE, part = list.slice(start, start + AIP_SIZE);
  var body = part.length ? part.map(function (x, n) {
    var r = x.r;
    return '<tr class="' + (r.used ? '' : 'aas-ended') + '"><td class="num adm-muted">' + (start + n + 1) + '</td><td class="adm-muted">' + aasE(r.reg) + '</td><td class="adm-muted">' + aasE(r.mod) + '</td>'
      + '<td class="adm-code">' + aasE(r.ip) + '</td><td>' + aipWho(r.owner) + '</td><td>' + aipWho(r.by) + '</td>'
      + '<td style="text-align:center">' + (r.used ? '<span class="adm-pill green">사용</span>' : '<span class="adm-pill gray">미사용</span>') + '</td></tr>';
  }).join('') : '<tr><td colspan="7" class="aas-empty">조회된 데이터가 없습니다.</td></tr>';
  return aipModeBar() + aasSearchHtml('ip')
    + '<div class="adm-toolbar aas-bar"><span>검색결과 <b>' + list.length + '건</b>' + (list.length ? ' <span class="adm-muted">· ' + (start + 1) + '–' + (start + part.length) + '번째</span>' : '') + '</span><span class="aas-sp"></span>'
    + '<button class="adm-btn pri" onclick="aipEditStart()">수정</button></div>'
    + '<table class="adm-table aas-table"><thead><tr><th class="num">No</th><th>등록일</th><th>수정일</th><th>IP 주소</th><th>IP 소유자 사번</th><th>등록자 사번</th><th style="text-align:center">사용여부</th></tr></thead><tbody>' + body + '</tbody></table>'
    + aipPager(AIP_PAGE, last)
    + (AIP_MODE_HIDE ? '' : '<div class="adm-note">※ 운영모드(긴급) 전환 시 사용 중인 등록 IP에서만 접속할 수 있습니다.</div>');   // [2026.12.07] 표 아래 ※ 안내 뺌(결정)
}

// ── 수정 모드 ──
function aipEditStart() {
  // [2026.12.22] 지금 쪽 줄만 고침(AS-IS 그리드도 지금 쪽 데이터만 가짐)
  var list = aipList(), start = (AIP_PAGE - 1) * AIP_SIZE;
  AIP_ED = { start: start, total: list.length, rows: list.slice(start, start + AIP_SIZE).map(function (x) { var r = x.r; return { _key: 'r' + x.i, i: x.i, ip: r.ip, owner: r.owner, used: !!r.used, by: r.by, reg: r.reg, mod: r.mod }; }), err: {} };
  asiteRender();
}
function aipBlank(ip, owner) { aipSeq++; return { _key: 'n' + aipSeq, _new: true, ip: ip || '', owner: owner || '', used: true, by: AIP_ME, reg: '', mod: '' }; }
function aipEdAdd() { AIP_ED.rows.unshift(aipBlank()); asiteRender(); setTimeout(function () { var el = document.querySelector('.aip-edtable input.aus-in'); if (el) el.focus(); }, 30); }
function aipEdRow(key) { return AIP_ED.rows.find(function (r) { return r._key === key; }); }
function aipEdSet(key, k, v, el) {
  var r = aipEdRow(key); if (!r) return;
  r[k] = v;
  var e = AIP_ED.err[key];
  if (e && (e[k] || e.row)) {
    delete e[k]; delete e.row;
    if (el) { el.classList.remove('aus-bad'); var m = el.nextElementSibling; if (m && m.classList.contains('aus-err')) m.remove(); var tr = el.closest('tr'); if (tr) tr.classList.remove('aip-bad'); }
  }
  if (k === 'owner' && el) { var h = el.parentNode.querySelector('.aip-name'); if (h) h.textContent = aasMemberName(v.trim()) || ''; }
  var c = document.getElementById('aip-ed-cnt'); if (c) c.textContent = aipEdDirty();
}
function aipEdUsed(key, on) { var r = aipEdRow(key); if (r) r.used = on; var c = document.getElementById('aip-ed-cnt'); if (c) c.textContent = aipEdDirty(); }
function aipEdDrop(key) { AIP_ED.rows = AIP_ED.rows.filter(function (r) { return r._key !== key; }); asiteRender(); }
function aipEdCancel() { AIP_ED = null; asiteRender(); }
function aipEdDirty() {
  if (!AIP_ED) return 0;
  var all = aipRows();
  return AIP_ED.rows.filter(function (r) {
    if (r._new) return true;
    var o = all[r.i]; return o && (o.ip !== r.ip.trim() || o.owner !== r.owner.trim() || !!o.used !== r.used);
  }).length;
}
// 검사 — 필수 · IP 형식 + AS-IS 데이터 검사(IP 주소 + IP 소유자 사번 + 사용여부가 같은 줄이 둘 이상이면 새 줄을 빨간 줄로)
function aipCheck() {
  var err = {}, REQ = '※ 필수 항목입니다.';
  var put = function (r, k, m) { (err[r._key] = err[r._key] || {})[k] = m; };
  AIP_ED.rows.forEach(function (r) {
    var ip = r.ip.trim(), ow = r.owner.trim();
    if (!ip) put(r, 'ip', REQ); else if (!AIP_RULE_IP.test(ip)) put(r, 'ip', '※ IP 주소 형식이 올바르지 않습니다. (예: 10.20.31.15)');
    if (!ow) put(r, 'owner', REQ);
  });
  var groups = {};
  AIP_ED.rows.forEach(function (r) { var k = r.ip.trim() + '|' + r.owner.trim() + '|' + r.used; if (r.ip.trim() && r.owner.trim()) (groups[k] = groups[k] || []).push(r); });
  Object.keys(groups).forEach(function (k) {
    var g = groups[k]; if (g.length < 2) return;
    var news = g.filter(function (r) { return r._new; });
    (news.length ? news : g.slice(1)).forEach(function (r) { put(r, 'row', '이미 등록된 IP · 소유자입니다.'); });
  });
  // [2026.12.23] 저장 전에 저장된 IP 전체와 비교 — 쪽을 나눠 화면엔 지금 쪽만 있으므로 55번 POST /iPAccessControls/:validateData 를 부르는 셈
  //   (같은 사번 + 같은 IP + 사용 중이면 isExist). 보내는 줄 = 새 줄(손 · 엑셀) · IP/소유자를 바꾼 줄 · 사용을 켬으로 바꾼 줄 — 모두 사용 켬일 때만.
  //   사용 끄기만 한 줄 · 안 바꾼 줄은 안 보냄(자기 자신과 겹쳐 나옴)
  var saved = aipRows();
  AIP_ED.rows.forEach(function (r) {
    if (!r.used) return;
    var ip = r.ip.trim(), ow = r.owner.trim();
    if (!r._new) { var o = saved[r.i]; if (!o || (o.ip === ip && o.owner === ow && o.used)) return; }
    if (saved.some(function (o) { return o.used && o.ip === ip && o.owner === ow; })) put(r, 'row', '이미 등록된 IP · 소유자입니다.');
  });
  AIP_ED.err = err;
  return Object.keys(err).length === 0;
}
function aipEdSave() {
  if (!aipCheck()) {
    var dup = Object.keys(AIP_ED.err).some(function (k) { return AIP_ED.err[k].row; });
    asiteRender(); admToast(dup ? '유효하지 않은 데이터가 존재합니다.' : '입력 내용을 확인해 주세요.'); return;
  }
  var n = aipEdDirty();
  if (!n) { AIP_ED = null; asiteRender(); admToast('바뀐 내용이 없습니다.'); return; }
  var all = aipRows(), now = aasNow(), add = [];
  AIP_ED.rows.forEach(function (r) {
    var v = { ip: r.ip.trim(), owner: r.owner.trim(), used: r.used };
    if (r._new) { add.push(Object.assign({ reg: now, mod: now, by: AIP_ME }, v)); return; }
    var o = all[r.i]; if (!o) return;
    if (o.ip !== v.ip || o.owner !== v.owner || !!o.used !== v.used) { Object.assign(o, v); o.mod = now; }
  });
  AAS.ip = add.concat(all);   // 새로 넣은 IP 가 위로(AS-IS 정렬 id desc)
  if (add.length) AIP_PAGE = 1;   // [2026.12.22] 새 IP 는 1쪽 맨 위 — 거기로
  AIP_ED = null; aasPersist(); asiteRender(); admToast('저장했습니다. (' + n + '건)');
}
// 엑셀 업로드 — AS-IS 칸: 사번 · 성명 · IP. 목업은 파일을 읽지 않고 예시 3줄을 넣음(그중 1줄은 이미 있는 IP → 빨간 줄)
function aipUpload(el) {
  if (!el || !el.files || !el.files.length) return;
  [['10.20.50.7', '19032'], ['10.20.31.15', '11003'], ['10.20.44.120', '15025']].forEach(function (x) { var b = aipBlank(x[0], x[1]); b._up = true; AIP_ED.rows.unshift(b); });
  el.value = '';
  var ok = aipCheck();
  asiteRender();
  admToast(ok ? '엑셀에서 3줄을 넣었습니다. (목업: 예시 데이터)' : '유효하지 않은 데이터가 존재합니다. 빨간 줄을 고치거나 삭제해 주세요. (목업: 예시 데이터)');
}
function aipEditHtml() {
  var E = AIP_ED.err || {};
  var inp = function (r, k, ph) {
    var m = (E[r._key] || {})[k];
    return '<input class="aus-in' + (m ? ' aus-bad' : '') + '" value="' + aasE(r[k] || '') + '" placeholder="' + ph + '" oninput="aipEdSet(\'' + r._key + '\',\'' + k + '\',this.value,this)">' + (m ? '<div class="aus-err">' + m + '</div>' : '');
  };
  var ownerInp = function (r) {
    var m = (E[r._key] || {}).owner, js = 'aipMemOpen(\'' + r._key + '\')';
    return '<div class="aip-pick"><input class="aus-in aip-pick-in' + (m ? ' aus-bad' : '') + '" readonly value="' + aasE(r.owner || '') + '" placeholder="사번 검색" onclick="' + js + '">'
      + '<button class="aip-pick-b" title="구성원 검색" onclick="' + js + '">' + AIP_SEARCH_IC + '</button></div>' + (m ? '<div class="aus-err">' + m + '</div>' : '');
  };
  var newCnt = 0;
  var rows = AIP_ED.rows.map(function (r, n) {
    if (r._new) newCnt++;
    var bad = (E[r._key] || {}).row;
    return '<tr class="' + (r._new ? 'aip-new' : '') + (bad ? ' aip-bad' : '') + (r.used ? '' : ' aip-unused') + '"><td class="num adm-muted">' + (r._new ? '새' : (AIP_ED.start || 0) + n + 1 - newCnt) + '</td>'
      + '<td class="adm-muted">' + aasE(r.reg || '-') + '</td><td class="adm-muted">' + aasE(r.mod || '-') + '</td>'
      + '<td>' + inp(r, 'ip', '예: 10.20.31.15') + (bad ? '<div class="aus-err">' + bad + '</div>' : '') + '</td>'
      + '<td><div class="aip-owner">' + ownerInp(r) + '<span class="aip-name adm-muted">' + aasE(aasMemberName(r.owner) || '') + '</span></div></td>'
      + '<td>' + aipWho(r.by) + '</td>'
      + '<td style="text-align:center"><input type="checkbox"' + (r.used ? ' checked' : '') + ' onclick="aipEdUsed(\'' + r._key + '\',this.checked)" title="끄면 미사용 — 운영모드에서 이 IP 로 접속할 수 없음"></td>'
      + '<td>' + (r._new ? '<button class="adm-btn sm" onclick="aipEdDrop(\'' + r._key + '\')">삭제</button>' : '') + '</td></tr>';
  }).join('') || '<tr><td colspan="8" class="aas-empty">등록된 IP 가 없습니다. [＋ 행 추가]로 넣으세요.</td></tr>';
  return '<div class="aus-edbar"><b>수정 중</b> <span>IP 주소 · IP 소유자 사번 · 사용여부를 고칩니다.</span><span class="aas-sp"></span>'
    + '<span class="adm-muted">바뀐 것 <b id="aip-ed-cnt">' + aipEdDirty() + '</b>건</span>'
    + '<label class="adm-btn aip-up" title="엑셀 칸: 사번 · 성명 · IP — 이미 있는 IP · 소유자는 빨간 줄로 표시">엑셀 업로드<input type="file" accept=".xlsx,.xls" onchange="aipUpload(this)"></label>'
    + '<button class="adm-btn" onclick="aipEdAdd()">＋ 행 추가</button><button class="adm-btn" onclick="aipEdCancel()">취소</button><button class="adm-btn pri" onclick="aipEdSave()">저장</button></div>'
    + '<table class="adm-table aas-table aip-edtable"><thead><tr><th class="num">No</th><th>등록일</th><th>수정일</th><th>IP 주소 <span class="req">*</span></th><th>IP 소유자 사번 <span class="req">*</span></th><th>등록자 사번</th><th style="text-align:center">사용여부</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'   // [2026.12.07] 표 아래 ※ 안내 뺌(결정)
    + aipPager(AIP_PAGE, aipLast(AIP_ED.total || 0));   // [2026.12.22] 수정 중에는 쪽 넘김 막음(번호는 보이되 못 누름)
}

// ── IP 소유자 고르기 — 구성원 검색 팝업(결재라인 결재자 지정 BizBaseMemberSearchPopup 과 같은 모양, 스타일은 admin-asis-apv.js 의 aav-pop-*) ──
var AIP_SEARCH_IC = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
var aipMem = null;   // { key, by, q, qOn, org, pick, items }
function aipOrgs() { return (AAS.memberOrg || []).filter(function (o) { return o.lv > 0; }); }
function aipInOrg(dept, org) {
  if (!org || org === '전체' || dept === org) return true;
  var d = aipOrgs().find(function (o) { return o.name === dept; });
  return !!(d && d.up === org);
}
function aipMemOpen(key) { aipMem = { key: key, by: 'name', q: '', qOn: '', org: '전체', pick: null, items: [] }; aipMemRender(); }
function aipMemBy(v) { aipMem.by = v; }
function aipMemSearch() {
  var el = document.getElementById('aip-mem-q'); aipMem.q = el ? el.value : aipMem.q;
  var q = (aipMem.q || '').trim();
  if (!q) { admToast('검색어를 입력하세요.'); return; }
  aipMem.qOn = q; aipMem.pick = null; aipMemRender();
}
function aipMemOrg(name) { aipMem.org = name; aipMem.q = ''; aipMem.qOn = ''; aipMem.pick = null; aipMemRender(); }
function aipMemPick(n) { aipMem.pick = n; aipMemRender(); }
function aipMemClose() { aipMem = null; admCloseModal(); }
function aipMemOk() {
  var m = aipMem && aipMem.pick != null ? aipMem.items[aipMem.pick] : null;
  if (!m) { admToast('선택된 항목이 없습니다.'); return; }
  var r = aipEdRow(aipMem.key); aipMem = null; admCloseModal();
  if (!r) return;
  r.owner = m.emp;
  var e = AIP_ED.err[r._key]; if (e) { delete e.owner; delete e.row; if (!Object.keys(e).length) delete AIP_ED.err[r._key]; }
  asiteRender();
}
function aipMemRender() {
  var P = aipMem, picked = P.pick != null ? P.pick : -1;
  var all = AAS.member || [];
  var items = P.qOn ? all.filter(function (m) { return String(P.by === 'emp' ? m.emp : m.name).indexOf(P.qOn) >= 0; })
    : all.filter(function (m) { return aipInOrg(m.dept, P.org); });
  P.items = items;
  var sel = picked >= 0 ? items[picked] : null;
  var radio = '<span class="aav-pop-lbl">조회</span>' + [['name', '이름'], ['emp', '사번']].map(function (o) {
    return '<label class="aav-pop-radio"><input type="radio" name="aip-mem-by"' + (P.by === o[0] ? ' checked' : '') + ' onchange="aipMemBy(\'' + o[0] + '\')"> ' + o[1] + '</label>';
  }).join('');
  var tree = '<button class="aav-tree-i' + (!P.qOn && P.org === '전체' ? ' on' : '') + '" onclick="aipMemOrg(\'전체\')"><b>전체</b></button>' + aipOrgs().map(function (o) {
    return '<button class="aav-tree-i lv' + o.lv + (!P.qOn && P.org === o.name ? ' on' : '') + '" onclick="aipMemOrg(\'' + aasE(o.name).replace(/'/g, "\\'") + '\')">' + aasE(o.name) + '</button>';
  }).join('');
  var rows = items.length ? items.map(function (m, n) {
    return '<tr class="aav-pr' + (n === picked ? ' on' : '') + '" onclick="aipMemPick(' + n + ')" ondblclick="aipMemPick(' + n + ');aipMemOk()"><td class="num adm-muted">' + (n + 1) + '</td><td><b>' + aasE(m.name) + '</b></td><td class="adm-code">' + aasE(m.emp) + '</td><td>' + aasE(m.pos || '') + '</td><td>' + aasE(m.duty || '') + '</td><td>' + aasE(m.dept || '') + '</td></tr>';
  }).join('') : '<tr><td colspan="6" class="aas-empty">조회된 데이터가 없습니다.</td></tr>';
  admModal('<div class="adm-modal aav-pop-wide"><div class="adm-modal-head"><b>IP 소유자 — 구성원 검색</b><button class="adm-modal-x" onclick="aipMemClose()">✕</button></div>'
    + '<div class="aav-pop"><div class="aav-pop-top">' + radio + '<div class="aav-pop-q"><input id="aip-mem-q" maxlength="50" value="' + aasE(P.q) + '" onkeydown="if(event.key===\'Enter\')aipMemSearch()"><button class="adm-btn" onclick="aipMemSearch()">검색</button></div></div>'
    + '<div class="aav-pop-body"><div class="aav-pop-tree">' + tree + '</div><div class="aav-pop-main"><div class="aav-pop-grid"><table class="adm-table aas-table"><thead><tr><th class="num">No</th><th>이름</th><th>사번</th><th>직위</th><th>직책</th><th>부서</th></tr></thead><tbody>' + rows + '</tbody></table></div></div></div>'
    + '<input class="aav-pop-picked" readonly value="' + aasE(sel ? sel.name + ' (' + sel.emp + ')' : '') + '" placeholder="목록에서 고르세요 (두 번 누르면 바로 선택)"></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="aipMemClose()">취소</button><button class="adm-btn pri" onclick="aipMemOk()">선택</button></div></div>');
  setTimeout(function () { var q = document.getElementById('aip-mem-q'); if (q && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 20);
}

(function aipInstall() {
  if (typeof AAS_RENDER === 'undefined') return;
  // [2026.12.07] 화면 안에서만 스타일을 덮도록 래퍼(.aip-wrap) · 조회 칸 이름을 표 제목과 같은 띄어쓰기로(admin-asis.js 는 고치지 않음)
  AAS_RENDER.ip = function () { return '<div class="aip-wrap">' + aipHtml() + '</div>'; };
  if (typeof AAS_SC !== 'undefined' && AAS_SC.ip && AAS_SC.ip.search) { var L = { ip: 'IP 주소', owner: 'IP 소유자 사번', by: '등록자 사번' }; AAS_SC.ip.search.forEach(function (x) { if (L[x.k]) x.label = L[x.k]; }); }
  // 운영모드 숨김 중에는 메뉴 소개 문구에서도 운영모드 말을 뺌(admin-asis.js · admin-menu-group.js 는 고치지 않음)
  if (AIP_MODE_HIDE && typeof ADMIN_SECTIONS !== 'undefined') {
    var ip = ADMIN_SECTIONS.find(function (x) { return x.key === 'ip'; }); if (ip) ip.desc = '접속을 허용할 IP 를 등록하고 관리합니다.';
    // 권한 관리 묶음 설명은 뒤에 로드되는 admin-menu-group.js(AMG_GROUPS)에 있음 → 처음 그리기(DOMContentLoaded) 직전에 고침
    var aipFixPerm = function () { if (typeof AMG_GROUPS === 'undefined') return; var pm = AMG_GROUPS.find(function (x) { return x.key === 'perm'; }); if (pm && pm.desc) pm.desc = pm.desc.replace('운영모드 접속 허용 IP', '접속 허용 IP'); };
    if (document.readyState === 'loading') document.addEventListener('readystatechange', function () { if (document.readyState === 'interactive') aipFixPerm(); }); else aipFixPerm();
  }
})();

(function aipStyle() {
  if (document.getElementById('aip-style')) return;
  var s = document.createElement('style');
  s.id = 'aip-style';
  s.textContent = '.aip-state{font-weight:700;color:#475569;font-size:13px;padding:2px 10px;border-radius:999px;background:#f1f5f9}.aip-state.on{color:#b91c1c;background:#fee2e2}'
    + '.aip-mode.on{background:#fff1f2;border-color:#fecdd3}.aip-off-note{font-size:12.5px}'
    + '.aip-impact{margin:10px 0 0;padding-left:18px;line-height:1.8;font-size:13.5px}'
    + '.aip-edtable td{vertical-align:top;padding-top:8px;padding-bottom:8px}.aip-edtable .aus-in{width:100%;max-width:220px;padding:5px 8px;font-size:13.5px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;box-sizing:border-box}'
    + '.aip-edtable .aus-in.aus-bad{border-color:#dc2626}.aip-edtable .aus-err{color:#dc2626;font-size:12px;margin-top:3px}.aip-edtable th .req{color:#dc2626}'
    + '.aip-owner{display:flex;align-items:center;gap:8px}.aip-pick{position:relative;width:130px}.aip-edtable .aip-pick .aip-pick-in{max-width:none;width:130px;padding-right:30px;cursor:pointer;background:#fff}.aip-pick-b{position:absolute;right:3px;top:50%;transform:translateY(-50%);border:0;background:none;color:#64748b;cursor:pointer;padding:3px;display:flex}.aip-pick-b:hover{color:#1d4ed8}.aip-name{font-size:12.5px;white-space:nowrap}'
    + '.aip-edtable tr.aip-new td{background:#f0f9ff}.aip-edtable tr.aip-bad td{background:#fef2f2!important;color:#b91c1c}.aip-edtable tr.aip-unused td{color:#94a3b8}'
    + '.aip-newtag{font-size:12px;font-weight:700;color:#0369a1}.aip-up{position:relative;overflow:hidden;cursor:pointer}.aip-up input{position:absolute;inset:0;opacity:0;cursor:pointer}'
    + '.aip-wrap{max-width:1000px}.aip-wrap .adm-muted{color:#475569;font-size:12.5px}.aip-wrap .adm-code{font-size:13px;color:#334155}.aip-wrap .adm-note{color:#475569}.aip-wrap .adm-pill{font-size:12px}.aip-wrap .adm-pill.gray{color:#475569}'
    + '.aip-wrap .aas-table tr.aas-ended td,.aip-wrap .aip-edtable tr.aip-unused td{color:#64748b}.aip-wrap .aip-name{font-size:12.5px}.aip-wrap .aus-edbar b,.aip-wrap .aus-edbar .adm-muted{white-space:nowrap}'
    + '.aip-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}'   // [2026.12.22] 쪽 번호(계정과목 aac-pager 와 같은 모양)
    + '.aip-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.aip-pg:hover:not(:disabled){background:#f1f5f9}.aip-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}.aip-pg:disabled{opacity:.4;cursor:default}.aip-pg.on:disabled{opacity:.75}'
    + '.aip-pg-lock{text-align:center;font-size:13px;color:#92400e;margin:2px 0 8px}'
    + '.aus-edbar{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;font-size:13.5px;color:#92400e}.aus-edbar b{color:#78350f}';
  document.head.appendChild(s);
})();
