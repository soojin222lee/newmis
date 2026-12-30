// ════════════════════════════════════════════════════════════════
//  관리자 > 코드 · 단가 관리 > [계정과목] 탭 — [2026.12.02 남주]
//  AS-IS: base-front src/views/admin/accountTitle/AccountTitleManagement.vue ("계정과목 조회", 조회 전용)
//  admin-asis.js 의 AAS_RENDER.acct(aasStdHtml)를 덮는다(admin-asis.js 는 고치지 않음).
//
//  바꾼 것
//   · 조회 조건에 CI 고르기(전체 · 매출 · 인건비 · 외주비 · 재료비 · 경비 · A/S비) — 계정코드 · 계정명 칸은 admin-asis-search.js 그대로
//   · 페이지 나누기(기본 20건씩 — AS-IS 스크롤 1회분과 같은 크기, 10 · 15 · 20 · 50 · 100개씩 보기 드롭다운). AS-IS 건수 '총 0 건' · 끝없는 스크롤 버그는 따르지 않음
//   · 목업 데이터를 ERP 계정처럼 늘림(페이지가 보이도록) — 처음 10건(AAS.acct)은 그대로
//  [2026.12.07] UX 점검 — 계정코드 13px · 진하게(예전 11px 회색), 건수 · 안내 글자 진하게(대비 4.5:1 이상)
// ════════════════════════════════════════════════════════════════

var AAC_CI = ['매출', '인건비', '외주비', '재료비', '경비', 'A/S비'];
var AAC_SIZE = 20, AAC_SIZES = [10, 15, 20, 50, 100];
// 몇 건씩 볼지 — 보기 설정이라 [조회] 없이 바로 바뀜. 보던 첫 줄이 들어 있는 쪽으로 감
function aacSize(v) { var first = (AAC_PAGE - 1) * AAC_SIZE; AAC_SIZE = Number(v) || 20; AAC_PAGE = Math.floor(first / AAC_SIZE) + 1; asiteRender(); }
var AAC_PAGE = 1, aacLastQ = null;

// 목업 계정 더하기 — [계정코드, 계정명, 중계정명, CI명]
var AAC_MORE = [
  ['41110200', '유지보수매출', '매출액', '매출'], ['41110300', '상품매출', '매출액', '매출'], ['41110400', '라이선스매출', '매출액', '매출'], ['41110500', '임대매출', '매출액', '매출'],
  ['51110200', '잡급', '인건비', '인건비'], ['51110400', '제수당', '인건비', '인건비'], ['51110500', '퇴직급여', '인건비', '인건비'], ['51110600', '복리후생비', '인건비', '인건비'],
  ['51110700', '국민연금', '인건비', '인건비'], ['51110800', '건강보험료', '인건비', '인건비'], ['51110900', '고용보험료', '인건비', '인건비'], ['51111000', '산재보험료', '인건비', '인건비'],
  ['51111100', '초과근무수당', '인건비', '인건비'], ['51111200', '이관인건비', '인건비', '인건비'],
  ['51210200', '외주개발비', '외주비', '외주비'], ['51210300', '외주인력비', '외주비', '외주비'], ['51210400', '전문직수수료', '외주비', '외주비'], ['51210500', '외주출장비', '외주비', '외주비'],
  ['51210600', '공사MA비', '외주비', '외주비'], ['51210700', '이관외주비', '외주비', '외주비'],
  ['51310300', '소모품비', '재료비', '재료비'], ['51310400', '라이선스구입비', '재료비', '재료비'], ['51310500', '클라우드사용료', '재료비', '재료비'], ['51310600', '상품원가', '재료비', '재료비'],
  ['52110200', '숙박비', '경비', '경비'], ['52110400', '접대비', '경비', '경비'], ['52110500', '통신비', '경비', '경비'], ['52110600', '도서인쇄비', '경비', '경비'],
  ['52110700', '교육훈련비', '경비', '경비'], ['52110800', '차량유지비', '경비', '경비'], ['52110900', '임차료', '경비', '경비'], ['52111000', '수선비', '경비', '경비'],
  ['52111100', '보험료', '경비', '경비'], ['52111200', '세금과공과', '경비', '경비'], ['52111300', '감가상각비', '경비', '경비'], ['52111400', '광고선전비', '경비', '경비'],
  ['52120200', '운반비', '경비', '경비'], ['52120300', '포장비', '경비', '경비'], ['52120400', '견본비', '경비', '경비'], ['52120500', '잡비', '경비', '경비'],
  ['52130200', '하자보수충당금전입', 'A/S비', 'A/S비'], ['52130300', '무상유지보수비', 'A/S비', 'A/S비'], ['52130400', 'A/S부품비', 'A/S비', 'A/S비'],
];
function aacRows() {
  var base = (typeof AAS !== 'undefined' && AAS.acct) || [], seen = {};
  base.forEach(function (r) { seen[r.code] = 1; });
  return base.concat(AAC_MORE.filter(function (x) { return !seen[x[0]]; }).map(function (x) { return { code: x[0], name: x[1], mid: x[2], ci: x[3] }; }))
    .slice().sort(function (a, b) { return a.code < b.code ? -1 : a.code > b.code ? 1 : 0; });
}

// 조회 조건에 CI 고르기 더함(aasSearchHtml · aasMatch 가 t:'select' 를 그대로 처리 — [조회] 때 적용)
(function aacSearch() {
  if (typeof AAS_SC === 'undefined' || !AAS_SC.acct) return;
  var s = AAS_SC.acct.search || [];
  if (!s.some(function (x) { return x.k === 'ci'; })) s.push({ t: 'select', k: 'ci', label: 'CI', opts: AAC_CI });
  AAS_SC.acct.search = s;
  AAS_SC.acct.note = '※ ERP 계정과목을 조회만 합니다. CI명은 수행원가 계정(인건비 · 외주비 · 재료비 · 경비 · A/S비)과 매출 묶음입니다. 기본 20건씩 나눠 보여 주며, 표 오른쪽 위에서 몇 건씩 볼지 바꿀 수 있습니다.';
})();

function aacGo(n) { AAC_PAGE = n; asiteRender(); var t = document.querySelector('.aac-table'); if (t) t.scrollIntoView({ block: 'nearest' }); }
function aacPager(page, last) {
  last = Math.max(1, last || 1);   // [2026.12.23] 1쪽뿐이어도 쪽 번호는 늘 보임(숨기지 않음)
  var btn = function (n, label, dis, on, title) {
    return '<button class="aac-pg' + (on ? ' on' : '') + '"' + (dis ? ' disabled' : ' onclick="aacGo(' + n + ')"') + (title ? ' title="' + title + '"' : '') + '>' + label + '</button>';
  };
  var from = Math.max(1, Math.min(page - 2, last - 4)), to = Math.min(last, from + 4), nums = '';
  for (var n = from; n <= to; n++) nums += btn(n, n, false, n === page);
  return '<div class="aac-pager">' + btn(1, '«', page === 1, false, '처음') + btn(page - 1, '‹', page === 1, false, '이전') + nums
    + btn(page + 1, '›', page === last, false, '다음') + btn(last, '»', page === last, false, '마지막') + '</div>';
}
function aacHtml() {
  var q = aasApplied.acct || null;
  if (q !== aacLastQ) { AAC_PAGE = 1; aacLastQ = q; }   // [조회] · [초기화] 하면 1쪽부터
  var all = aacRows(), rows = all.filter(function (r) { return aasMatch('acct', r); });
  var last = Math.max(1, Math.ceil(rows.length / AAC_SIZE));
  if (AAC_PAGE > last) AAC_PAGE = last;
  var start = (AAC_PAGE - 1) * AAC_SIZE, part = rows.slice(start, start + AAC_SIZE);
  var body = part.length ? part.map(function (r, n) {
    return '<tr><td class="num adm-muted">' + (start + n + 1) + '</td><td><span class="adm-code">' + aasE(r.code) + '</span></td><td><b>' + aasE(r.name) + '</b></td>'
      + '<td>' + aasE(r.mid || '-') + '</td><td>' + (r.ci ? '<span class="adm-tag">' + aasE(r.ci) + '</span>' : '<span class="adm-muted">-</span>') + '</td></tr>';
  }).join('') : aasEmpty(5);
  var range = rows.length ? ' <span class="adm-muted">· ' + (start + 1) + '–' + (start + part.length) + '번째</span>' : '';
  return '<div class="aac-wrap">' + aasSearchHtml('acct')
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + all.length + '건</span>' + range + '</span><span class="aas-sp"></span>'
      + '<label class="aac-size"><select onchange="aacSize(this.value)">' + AAC_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === AAC_SIZE ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label></div>'
    + '<table class="adm-table aas-table aac-table"><colgroup><col style="width:64px"><col style="width:22%"><col><col style="width:22%"><col style="width:18%"></colgroup>'
    + '<thead><tr><th class="num">No</th><th>계정코드</th><th>계정명</th><th>중계정명</th><th>CI명</th></tr></thead><tbody>' + body + '</tbody></table>'
    + aacPager(AAC_PAGE, last)
    + '<div class="adm-note">' + AAS_SC.acct.note + '</div></div>';
}
(function aacRegister() {
  if (typeof AAS_RENDER === 'undefined') return;
  AAS_RENDER.acct = aacHtml;
})();

(function aacStyle() {
  if (document.getElementById('aac-style')) return;
  var st = document.createElement('style'); st.id = 'aac-style';
  st.textContent = ''
    + '.aac-table{table-layout:fixed}'
    + '.aac-wrap .adm-muted{color:#475569;font-size:12.5px}.aac-wrap .adm-code{font-size:13px;color:#334155}.aac-wrap .adm-note{color:#475569}'   // [2026.12.07 UX 점검] .aac-wrap 안에서만
    + '.aac-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}'
    + '.aac-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.aac-pg:hover:not(:disabled){background:#f1f5f9}.aac-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}'
    + '.aac-pg:disabled{opacity:.4;cursor:default}'
    + '.aac-size select{height:34px;padding:0 30px 0 10px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-family:inherit;font-size:13px;color:#334155;cursor:pointer;-webkit-appearance:none;appearance:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 12 12%22%3E%3Cpath d=%22M2.5 4.5 6 8l3.5-3.5%22 fill=%22none%22 stroke=%22%23475569%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E") no-repeat right 10px center/12px 12px}';
  document.head.appendChild(st);
})();
