// ════════════════════════════════════════
//  관리자 > 메뉴 · 화면 관리 > [메뉴] 탭 — AS-IS 메뉴 관리 구조        작성: 남주
// ════════════════════════════════════════
//
// AS-IS: base-front src/views/admin/menu/MenuManagement.vue (화면 제목 「메뉴 관리」) · Menu.ts
//   · 조회: 메뉴 구분(LNB · GNB · 바로가기 · 사이트맵) · 서비스 구분 · 서비스 모드
//   · 트리 표: No. · 메뉴 구분 · 서비스 구분 · 메뉴아이콘 · 정렬 순서 · 메뉴명 · 타이틀 · 비고 · 페이지 · 사용 여부 · 운영 모드
//   · [수정]을 누르면 표에서 바로 고침 → [최상위 메뉴 추가] · [하위메뉴 추가] · [메뉴 삭제] · [저장] · [취소], 늘 [엑셀] · [모두 접기] · [모두 펼침]
// admin.js(수진)의 메뉴 화면(한 줄 목록 + 경로 · 노출 역할)은 고치지 않고 이 파일이 'menu' 키를 덮는다.
// 바꾼 것: '노출 역할' 칸 없음 — AS-IS 처럼 누가 보는지는 권한 관리 > 메뉴 권한(admin-asis-role.js)에서 정함.
// 메뉴 목록은 권한 관리의 메뉴 트리(AAR.menus)와 같은 목록 — 저장하면 AAR.menus 도 함께 바꿈(amnSyncPerm).

var AMN_TYPES = ['LNB', 'GNB', '바로가기', '사이트맵'];
var AMN_ICONS = ['📁 폴더', '📊 차트', '💰 비용', '📈 리포트', '🧭 프로젝트', '⚙️ 설정', '🔒 관리자', '⭐ 즐겨찾기'];
function amnSvcList() { return (typeof AAR_SVC !== 'undefined' && AAR_SVC) || ['기반관리 서비스', '수주형 서비스', '플랫폼 서비스', '추정 서비스', '투자 서비스', '데이터 인사이트', 'UI 가이드']; }
function amnPages() { return (typeof AAS !== 'undefined' && AAS.page) || []; }

// 처음 목록 = 권한 관리의 메뉴 트리(AAR.menus)에 AS-IS 칸을 채운 것
var AMN_SEED_EXTRA = {
  M10: { icon: '🧭 프로젝트' }, M20: { icon: '💰 비용' }, M30: { icon: '📈 리포트' }, M40: { icon: '📊 차트' },
  M90: { type: 'GNB', icon: '🔒 관리자', note: '관리자 사이트 이동' },
  M11: { page: '프로젝트 현황' }, M21: { page: '실행예산 원가현황' }, M22: { page: '실행예산 원가조정' }, M23: { page: '변경 이력' },
};
function amnSeed() {
  var src = (typeof AAR !== 'undefined' && AAR.menus) || [];
  var ord = {};
  return src.map(function (m) {
    ord[m.up] = (ord[m.up] || 0) + 1;
    var x = AMN_SEED_EXTRA[m.id] || {};
    var pg = amnPages().find(function (p) { return p.name === (x.page || ''); });
    return { id: m.id, up: m.up || '', type: x.type || 'LNB', svc: m.svc, icon: x.icon || '', order: ord[m.up], name: m.name, title: m.name, note: x.note || '', page: pg ? pg.name : '', used: true, mode: pg ? pg.mode : 'OFF' };
  });
}
var AMN_KEY = 'budgetai.admin.asismenu.v1';
var AMN = { menus: [] };
(function amnLoad() {
  var s = null;
  try { s = JSON.parse(localStorage.getItem(AMN_KEY) || 'null'); } catch (e) { s = null; }
  AMN.menus = s && Array.isArray(s.menus) ? s.menus : amnSeed();
})();
function amnPersist() { try { localStorage.setItem(AMN_KEY, JSON.stringify({ menus: AMN.menus })); } catch (e) {} }
function amnE(s) { return (typeof admEsc === 'function') ? admEsc(s) : String(s == null ? '' : s); }
function amnToast(m) { if (typeof admToast === 'function') admToast(m); }

// 권한 관리 > 메뉴 권한 의 메뉴 트리도 같은 목록으로(admin-asis-role.js 는 고치지 않음)
function amnSyncPerm() {
  if (typeof AAR === 'undefined') return;
  AAR.menus = AMN.menus.map(function (m) { return { id: m.id, svc: m.svc, name: m.name, up: m.up }; });
  if (typeof aarPersist === 'function') aarPersist();
}

// ── 화면 상태 ──
var amnQ = { type: '', svc: '', mode: '' };
var amnDraft = { type: '', svc: '', mode: '' };   // [2026.11.30] 고른 값은 [조회]를 눌러야 적용(관리자 검색 영역 통일)
var amnEdit = null;        // 수정 모드면 고치는 중인 복사본
var amnSel = null;         // 고른 줄 id
var amnFold = {};          // 접힌 메뉴 id
var amnSeq = 0;

function amnList() { return amnEdit || AMN.menus; }
function amnKids(list, up) { return list.filter(function (m) { return m.up === up; }).sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); }); }
function amnHit(m) { return (!amnQ.type || m.type === amnQ.type) && (!amnQ.svc || m.svc === amnQ.svc) && (!amnQ.mode || m.mode === amnQ.mode); }
// 트리 순서로 펼친 줄. 조건에 맞는 메뉴와 그 상위만 보임
function amnRows() {
  var list = amnList(), out = [];
  function keep(m) { return amnHit(m) || amnKids(list, m.id).some(keep); }
  (function walk(up, lv, hidden) {
    amnKids(list, up).forEach(function (m) {
      if (!keep(m)) return;
      if (!hidden) out.push({ m: m, lv: lv, kids: amnKids(list, m.id).length });
      walk(m.id, lv + 1, hidden || !!amnFold[m.id]);
    });
  })('', 0, false);
  return out;
}
function amnCount() { return amnList().filter(amnHit).length; }

function amnSel2(id, val, opts, k) {
  return '<select class="amn-in" onclick="event.stopPropagation()" onchange="amnSet(\'' + id + '\',\'' + k + '\',this.value)">' + opts.map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + amnE(o) + '</option>'; }).join('') + '</select>';
}
function amnInp(id, val, k, w) {
  return '<input class="amn-in" style="width:' + (w || 120) + 'px" value="' + amnE(val) + '" onclick="event.stopPropagation()" onchange="amnSet(\'' + id + '\',\'' + k + '\',this.value)">';
}

function amnHtml() {
  var ed = !!amnEdit;
  var q = function (k, label, opts) {
    return '<div class="aas-sf"><label>' + label + '</label><select class="adm-filter" onchange="amnSetQ(\'' + k + '\',this.value)"><option value="">전체</option>'
      + opts.map(function (o) { return '<option' + (amnDraft[k] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>';
  };
  var search = '<div class="aas-searchbox">' + q('type', '메뉴 구분', AMN_TYPES) + q('svc', '서비스 구분', amnSvcList()) + q('mode', '서비스 모드', ['ON', 'OFF'])
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="amnReset()">초기화</button><button class="adm-btn pri" onclick="amnSearch()">조회</button></div></div>';

  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + amnCount() + '</b> 건</span><span class="aas-sp"></span>'
    + (ed ? '<button class="adm-btn sm" onclick="amnAddTop()">＋ 최상위 메뉴 추가</button><button class="adm-btn sm" onclick="amnAddChild()">＋ 하위메뉴 추가</button>'
      + '<button class="adm-btn sm del" onclick="amnAskDel()">메뉴 삭제</button><button class="adm-btn sm pri" onclick="amnSave()">저장</button><button class="adm-btn sm" onclick="amnCancel()">취소</button>'
      : '<button class="adm-btn sm" onclick="amnStartEdit()">수정</button>')
    + '<button class="adm-btn sm" onclick="amnExcel()">⬇ 엑셀</button><button class="adm-btn sm" onclick="amnFoldAll(true)">모두 접기</button><button class="adm-btn sm" onclick="amnFoldAll(false)">모두 펼침</button></div>';

  var rows = amnRows();
  var body = rows.length ? rows.map(function (x, i) {
    var m = x.m, id = m.id;
    var fold = x.kids ? '<button class="aas-fold" onclick="event.stopPropagation();amnToggleFold(\'' + id + '\')">' + (amnFold[id] ? '▸' : '▾') + '</button>' : '<span class="aas-fold-sp"></span>';
    var pages = [''].concat(amnPages().filter(function (p) { return p.svc === m.svc; }).map(function (p) { return p.name; }));
    var name = '<span class="amn-tree" style="padding-left:' + (x.lv * 18) + 'px">' + fold + (ed ? amnInp(id, m.name, 'name', 116) : '<b>' + amnE(m.name) + '</b>') + '</span>';
    return '<tr class="' + (amnSel === id ? 'amn-sel' : '') + (m.used ? '' : ' amn-off') + '" onclick="amnPick(\'' + id + '\')">'
      + '<td class="num">' + (i + 1) + '</td>'
      + '<td>' + (ed ? amnSel2(id, m.type, AMN_TYPES, 'type') : amnE(m.type)) + '</td>'
      + '<td>' + (ed ? amnSel2(id, m.svc, amnSvcList(), 'svc') : amnE(m.svc)) + '</td>'
      + '<td>' + (ed ? amnSel2(id, m.icon, [''].concat(AMN_ICONS), 'icon') : amnE(m.icon) || '<span class="adm-muted">-</span>') + '</td>'
      + '<td class="amn-c">' + (ed ? amnInp(id, m.order, 'order', 46) : amnE(m.order)) + '</td>'
      + '<td>' + name + '</td>'
      + '<td>' + (ed ? amnInp(id, m.title, 'title', 108) : amnE(m.title)) + '</td>'
      + '<td>' + (ed ? amnInp(id, m.note, 'note', 84) : amnE(m.note) || '<span class="adm-muted">-</span>') + '</td>'
      + '<td>' + (ed ? amnSel2(id, m.page, pages, 'page') : amnE(m.page) || '<span class="adm-muted">-</span>') + '</td>'
      + '<td class="amn-c">' + (ed ? '<button class="adm-pill ' + (m.used ? 'green' : 'gray') + ' aas-pillbtn" onclick="event.stopPropagation();amnSet(\'' + id + '\',\'used\',' + !m.used + ')">' + (m.used ? '사용' : '미사용') + '</button>'
        : '<span class="adm-pill ' + (m.used ? 'green' : 'gray') + '">' + (m.used ? '사용' : '미사용') + '</span>') + '</td>'
      + '<td class="amn-c">' + (ed ? amnSel2(id, m.mode, ['ON', 'OFF'], 'mode') : '<span class="adm-pill ' + (m.mode === 'ON' ? 'blue' : 'gray') + '">' + amnE(m.mode) + '</span>') + '</td></tr>';
  }).join('') : '<tr><td colspan="11" class="aas-empty">조건에 맞는 메뉴가 없습니다.</td></tr>';

  return search + bar
    + (ed ? '<div class="amn-editing">수정 중입니다. 줄을 눌러 고른 뒤 [하위메뉴 추가] · [메뉴 삭제]를 쓰고, 끝나면 [저장]하세요. [취소]하면 고친 내용이 사라집니다.</div>' : '')
    + '<div class="aas-scroll amn-scroll"><table class="adm-table aas-table amn-table"><thead><tr><th class="num">No.</th><th>메뉴 구분</th><th>서비스 구분</th><th>메뉴아이콘</th><th class="amn-c">정렬 순서</th><th>메뉴명</th><th>타이틀</th><th>비고</th><th>페이지</th><th class="amn-c">사용 여부</th><th class="amn-c">운영 모드</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<div class="adm-note">※ 메뉴는 트리입니다. 같은 상위 안에서는 정렬 순서대로 나옵니다. 페이지는 [화면] 탭에 등록한 화면 중 같은 서비스의 화면을 고릅니다.<br>'
    + '※ 누가 이 메뉴를 보는지는 [권한 관리 > 메뉴 권한]에서 정합니다. 여기서 추가 · 이름 변경 · 삭제한 메뉴는 메뉴 권한의 메뉴 트리에도 바로 반영됩니다.<br>'
    + '※ 운영 모드 ON = IP접근제어의 운영모드(긴급)로 바꿨을 때도 열리는 메뉴. 사용 여부를 끄면 메뉴가 보이지 않습니다.</div>';
}

// ── 조회 ──
function amnSetQ(k, v) { amnDraft[k] = v; }     // [2026.11.30] AS-IS 는 고르면 바로 조회 → [조회]를 눌러야 적용으로 통일
function amnSearch() { amnQ = JSON.parse(JSON.stringify(amnDraft)); asiteRender(); }
function amnReset() { amnQ = { type: '', svc: '', mode: '' }; amnDraft = { type: '', svc: '', mode: '' }; asiteRender(); }
function amnPick(id) { amnSel = id; asiteRender(); }
function amnToggleFold(id) { amnFold[id] = !amnFold[id]; asiteRender(); }
function amnFoldAll(on) { amnFold = {}; if (on) amnList().forEach(function (m) { if (amnKids(amnList(), m.id).length) amnFold[m.id] = true; }); asiteRender(); }
function amnExcel() { amnToast('메뉴 목록을 엑셀로 내려받습니다. (목업 스텁)'); }

// ── 수정 모드 ──
function amnStartEdit() { amnEdit = JSON.parse(JSON.stringify(AMN.menus)); asiteRender(); }
function amnCancel() { amnEdit = null; asiteRender(); }
function amnFind(id) { return amnList().find(function (m) { return m.id === id; }); }
function amnSet(id, k, v) {
  var m = amnFind(id); if (!m) return;
  if (k === 'svc' && m.svc !== v) m.page = '';
  if (k === 'page') { var pg = amnPages().find(function (p) { return p.name === v; }); if (pg) m.mode = pg.mode; }
  m[k] = v; asiteRender();
}
function amnNewId() { amnSeq++; return 'N' + Date.now().toString(36) + amnSeq; }
function amnAddTop() {
  var m = { id: amnNewId(), up: '', type: 'LNB', svc: amnSvcList()[0], icon: '', order: 0, name: '', title: '', note: '', page: '', used: true, mode: 'ON', isNew: true };
  amnEdit.unshift(m); amnSel = m.id; asiteRender();
}
function amnAddChild() {
  var p = amnSel && amnFind(amnSel);
  if (!p || p.isNew) { amnToast('상위 메뉴 저장 후 하위 메뉴 등록이 가능합니다.'); return; }
  var sib = amnKids(amnEdit, p.id);
  var m = { id: amnNewId(), up: p.id, type: p.type, svc: p.svc, icon: '', order: sib.length ? Math.max.apply(null, sib.map(function (s) { return Number(s.order) || 0; })) + 1 : 1, name: '', title: '', note: '', page: '', used: true, mode: p.mode, isNew: true };
  amnEdit.push(m); amnFold[p.id] = false; amnSel = m.id; asiteRender();
}
function amnAskDel() {
  var m = amnSel && amnFind(amnSel);
  if (!m) { amnToast('삭제할 메뉴를 먼저 고르세요.'); return; }
  if (amnKids(amnEdit, m.id).length) { amnToast('하위 메뉴가 있는 메뉴는 하위 메뉴를 먼저 삭제하세요.'); return; }
  admModal('<div class="adm-modal" style="width:380px"><div class="adm-modal-head"><b>메뉴 삭제</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">정말 삭제하시겠습니까?<br><span class="adm-muted">' + amnE(m.name || '(이름 없는 새 메뉴)') + '</span></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn aas-danger" onclick="amnDel()">삭제</button></div></div>');
}
function amnDel() {
  amnEdit = amnEdit.filter(function (m) { return m.id !== amnSel; });
  amnSel = null; admCloseModal(); asiteRender(); amnToast('삭제했습니다. [저장]을 눌러 확정하세요.');
}
function amnSave() {
  var bad = amnEdit.find(function (m) { return !m.type || !m.svc || String(m.order).trim() === '' || isNaN(Number(m.order)) || !String(m.name).trim() || !String(m.title).trim(); });
  if (bad) { amnSel = bad.id; asiteRender(); amnToast('메뉴 구분 · 서비스 구분 · 정렬 순서(숫자) · 메뉴명 · 타이틀은 필수입니다.'); return; }
  AMN.menus = amnEdit.map(function (m) { var o = Object.assign({}, m); delete o.isNew; o.order = Number(o.order); return o; });
  amnEdit = null; amnPersist(); amnSyncPerm(); asiteRender();
  amnToast('저장했습니다. 리소스 갱신이 필요합니다.');
}

// ── 화면 등록: 'menu' 를 이 화면으로 덮음 ──
(function amnRegister() {
  if (typeof ADMIN_SECTIONS === 'undefined' || typeof admSectionBody !== 'function') return;
  var sec = ADMIN_SECTIONS.find(function (x) { return x.key === 'menu'; });
  if (sec) { sec.desc = '메뉴 트리(메뉴 구분 · 서비스 · 정렬 순서 · 페이지 · 사용 여부 · 운영 모드)를 관리합니다. 누가 보는지는 권한 관리에서 정합니다.'; sec.src = '관리자 직접 설정 (AS-IS 메뉴 관리)'; }
  var before = admSectionBody;
  admSectionBody = function (key) { return key === 'menu' ? amnHtml() : before(key); };
  // 처음 열 때 권한 관리 메뉴 트리와 맞춰 둠(저장값이 있으면 그 목록 기준)
  if (localStorage && (function () { try { return localStorage.getItem(AMN_KEY); } catch (e) { return null; } })()) amnSyncPerm();
})();

(function amnStyle() {
  if (document.getElementById('amn-style')) return;
  var st = document.createElement('style'); st.id = 'amn-style';
  st.textContent = ''
    + '.amn-table td,.amn-table th{white-space:nowrap}.amn-scroll>.adm-table{overflow:visible}'
    + '.amn-table td:nth-last-child(-n+2),.amn-table th:nth-last-child(-n+2){position:sticky;background:#fff;z-index:1;min-width:84px;width:84px}'
    + '.amn-table td:last-child,.amn-table th:last-child{right:0}.amn-table td:nth-last-child(2),.amn-table th:nth-last-child(2){right:84px;box-shadow:-8px 0 8px -8px rgba(15,23,42,.18)}'
    + '.amn-table th:nth-last-child(-n+2){background:var(--sk-head,#f7f9fc)}.amn-sel td:nth-last-child(-n+2){background:#eef5ff!important}'
    + '.amn-c{text-align:center!important}'
    + '.amn-tree{display:inline-flex;align-items:center;gap:2px}'
    + '.amn-sel td{background:#eef5ff!important}'
    + '.amn-off td{color:#94a3b8}'
    + '.amn-in{font:inherit;font-size:13px;padding:4px 6px;border:1px solid var(--sk-border,#e5e7eb);border-radius:6px;background:#fff;max-width:128px}.amn-table td,.amn-table th{padding-left:7px!important;padding-right:7px!important}'
    + '.amn-editing{background:#fffbea;border:1px solid #fde68a;border-radius:8px;padding:8px 12px;font-size:13px;color:#92400e;margin-bottom:10px}';
  document.head.appendChild(st);
})();
