// ════════════════════════════════════════
//  관리자 > 거래처 · 환율 조회 > [고객사] · [협력사] · [환율] 탭         작성: 남주
// ════════════════════════════════════════
//
// AS-IS: base-front src/views/admin/client/ClientManagement.vue (「고객사 조회」)
//        base-front src/views/admin/partner/PartnerManagement.vue (「협력사 조회」)
//        base-front src/views/admin/exchange/ExchangeRateManagement.vue (「환율 조회」)
// 고객사 · 협력사 기본 화면은 admin-asis.js 의 aasStdHtml — 이 파일은 그 위에 덮어씁니다(admin-asis.js 는 고치지 않음).
// 환율 기본 화면은 admin.js(수진) 의 admTable('fx') — 아래 [환율] 부분에서 덮어씁니다(admin.js 는 고치지 않음).
// [2026.11.30] AS-IS 목록 칸 채움 — 주소 (AS-IS 그리드 칸 순서대로)
// [2026.11.30] 상세를 오른쪽 칸 → 팝업으로 — 오른쪽 칸이 열리면 표가 좁아져 주소 등 오른쪽 칸이 잘렸음
// [2026.11.30] 회사명을 링크 모양으로(누르면 상세가 열린다는 표시) · 관계사여부 Y/N → 관계사면 '관계사' 표시, 아니면 비움 (팝업은 예/아니오)
// [2026.12.01] 협력사도 고객사와 같게 — AS-IS 목록 칸 채움(회사명 약어 · 신용등급) · 상세 팝업 · 회사명 링크 · 관계사 표시
// [2026.12.03] 고객사 2차 — 전용 화면(abpClientHtml)으로: 페이지 나누기(20 · 50 · 100개씩) · 회사명 가나다순 ·
//   사업자등록번호 칸은 ERP코드로도 찾음(하이픈 무시) · 사업자등록번호가 없으면 ERP코드를 보여 줌(AS-IS 백엔드와 같음) ·
//   상세에 ID 3개(고객사ID = MIS 내부 번호 · ERP코드 · 코드) 따로 · 상세주소 · 최종 수정일 추가. 목업 고객사 60건
// [2026.12.03] 협력사 — 목록에서 회사명 약어 · 신용등급 뺌(AS-IS 숨김 칸) · 회사명 옆 거래 불가 · 사업 종료 표시 · 상세에 상세주소 · 거래 가능 여부 · 사업 종료 여부 · 최종 수정일 · 상세에서 업종 대/중/소분류코드 뺌(AS-IS 도 늘 빈칸) · 회사명 가나다순

function abpNameCell(v) { return '<span class="abp-name">' + aasE(v) + '</span>'; }
function abpRelCell(v) { return v === 'Y' ? '<span class="abp-rel">관계사</span>' : ''; }
function abpRelText(v) { return v === 'Y' ? '예' : v === 'N' ? '아니오' : v; }

(function abpCols() {
  if (typeof AAS_SC === 'undefined') return;
  var c = AAS_SC.client;
  if (c) {
    c.cols = [{ k: 'code', label: '코드', code: true }, { k: 'name', label: '회사명', fmt: abpNameCell }, { k: 'ceo', label: '대표자' }, { k: 'credit', label: '신용등급' },
      { k: 'brn', label: '사업자등록번호' }, { k: 'type', label: '업종' }, { k: 'cond', label: '업태' }, { k: 'rel', label: '관계사여부', fmt: abpRelCell },
      { k: 'addr', label: '주소', muted: true }, { k: 'pub', label: '공공구분', tag: true }];
    c.detail = c.detail.map(function (d) { return d[1] === 'rel' ? ['관계사여부', 'rel', abpRelText] : d; });
    c.note = '※ ERP 고객 마스터를 조회만 합니다. 줄을 누르면 상세 정보가 팝업으로 열립니다.';
  }
  var p = AAS_SC.partner;
  if (p) {
    // [2026.12.03] AS-IS 목록에서 회사명 약어 · 신용등급은 숨김(Visible:false)이라 목록에서 뺌(상세에는 둠) —
    //   AS-IS 보이는 칸 순서: 코드 · 회사명 · 대표자 · 사업자등록번호 · 업종 · 업태 · 관계사여부 · 주소
    //   회사명 옆에 '거래 불가'(TRD_PSBL_YN=N) · '사업 종료'(BIZ_END_YN=Y) 표시
    p.cols = [{ k: 'code', label: '코드', code: true }, { k: 'name', label: '회사명', fmt: abpPtNameCell }, { k: 'ceo', label: '대표자' },
      { k: 'brn', label: '사업자등록번호' }, { k: 'type', label: '업종' }, { k: 'cond', label: '업태' },
      { k: 'rel', label: '관계사여부', fmt: abpRelCell }, { k: 'addr', label: '주소', muted: true }];
    // 상세: AS-IS 15개 − 업종 대 · 중 · 소분류코드 + 상세주소 · 거래 가능 여부 · 사업 종료 여부 · 최종 수정일 = 16개 [2026.12.03]
    //   [2026.12.07] 실제 팝업은 abpPtOpen(항목 순서를 고객사와 같은 묶음으로) — 아래 p.detail 은 항목 목록 참고용
    //   업종 대/중/소분류코드는 AS-IS 에서도 늘 빈칸(백엔드에 그 칸이 없음)이고 코드만으로는 뜻을 알기 어려워 뺌 — 업종명으로 충분
    p.detail = p.detail.filter(function (d) { return ['l1', 'l2', 'l3'].indexOf(d[1]) < 0; })
      .map(function (d) { return d[1] === 'rel' ? ['관계사여부', 'rel', abpRelText] : d; });
    var zi = p.detail.findIndex(function (d) { return d[1] === 'addr'; });
    if (zi >= 0 && !p.detail.some(function (d) { return d[1] === 'addrDtl'; })) p.detail.splice(zi + 1, 0, ['상세주소', 'addrDtl']);
    p.detail.push(['거래 가능 여부', 'trade', abpYesNo], ['사업 종료 여부', 'ended', abpYesNo], ['최종 수정일', 'upd']);
    p.note = '※ 구매 협력사 마스터를 매일 받아 조회만 합니다. 거래할 수 없거나 사업을 종료한 협력사는 회사명 옆에 표시됩니다. 줄을 누르면 상세 정보가 팝업으로 열립니다.';
  }
  // 목업 협력사에 새 칸 값 채움 (예전 저장값에도) — 구매 시스템 값이라고 가정한 예시
  var EXTRA = {
    P30011: { addrDtl: '판교세븐벤처밸리 3층', trade: 'Y', ended: 'N', upd: '2026-11-27 03:05' },
    P30024: { addrDtl: '', trade: 'N', ended: 'N', upd: '2026-11-18 03:04' },
    P30037: { addrDtl: '디지털타워 9층', trade: 'N', ended: 'Y', upd: '2026-10-02 03:05' },
    P30052: { addrDtl: '을지트윈타워 12층', trade: 'Y', ended: 'N', upd: '2026-12-02 03:06' },
  };
  (typeof AAS !== 'undefined' && AAS.partner || []).forEach(function (r) {
    var x = EXTRA[r.code]; if (!x) return;
    Object.keys(x).forEach(function (k) { if (r[k] == null) r[k] = x[k]; });
  });
  // 정렬: 회사명 가나다순, 같은 이름이면 먼저 등록된 것 먼저 = sort=companyName,asc&sort=id,asc [2026.12.03]
  //   (AS-IS 는 id,desc — 화면에 없는 내부 번호 순이라 규칙 없이 보였음) 목업 협력사에는 id 가 없어 코드 순으로 대신함
  if (typeof AAS !== 'undefined' && AAS.partner) AAS.partner.sort(function (a, b) {
    return String(a.name || '').localeCompare(String(b.name || ''), 'ko') || String(a.code || '').localeCompare(String(b.code || ''));
  });
})();
function abpYesNo(v) { return v === 'Y' ? '예' : v === 'N' ? '아니오' : v; }
function abpPtNameCell(v, r) {
  return abpNameCell(v) + (r && r.trade === 'N' ? ' <span class="abp-stop">거래 불가</span>' : '') + (r && r.ended === 'Y' ? ' <span class="abp-end">사업 종료</span>' : '');
}

// 줄 클릭 → 상세 팝업 (고객사 · 협력사, 나머지는 원래대로 오른쪽 칸)
var ABP_KEYS = { client: true, partner: true };
var abpPickBefore = aasPick;
aasPick = function (key, i) {
  if (!ABP_KEYS[key]) return abpPickBefore(key, i);
  aasSel[key] = null;
  if (i == null) return;
  if (key === 'partner') abpPtOpen(i);
};

// ── 상세 팝업 공통 [2026.12.07 UX 점검] ──
//   두 탭 항목 순서를 같은 묶음으로: 회사명 · 대표자 → (협력사: 거래 상태) → 코드 → 사업자등록번호 · 신용등급 → 업태 · 업종 → 관계사 등 → 주소 → 우편번호 · 최종 수정일
//   코드 · ID 도 다른 값과 같은 글자 크기(예전엔 작은 고정폭 글자). 설명 · 안내 글자는 대비 4.5:1 이상 색으로(.abp-pop)
//   items: [이름, 값 HTML, (안 씀), 한 줄 전체]   [2026.12.07] 칸 이름 아래 작은 설명(MIS 내부 번호 · 목록의 코드 · ~에서 받은 때)은 뺌 — 요청
function abpPopup(title, items, foot) {
  var dl = items.map(function (d) {
    return '<div class="aas-dt">' + d[0] + '</div><div class="aas-dd"' + (d[3] ? ' style="grid-column:span 3"' : '') + '>' + d[1] + '</div>';
  }).join('');
  admModal('<div class="adm-modal wide abp-pop"><div class="adm-modal-head"><b>' + title + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-dl aas-dl-pop abp-dl">' + dl + '</div>'
    + '<div class="adm-modal-foot"><span class="adm-muted" style="margin-right:auto">' + foot + '</span>'
    + '<button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}
function abpVal(x) { return x == null || x === '' ? '<span class="adm-muted">-</span>' : aasE(x); }

(function abpStyle() {
  if (document.getElementById('abp-style')) return;
  var s = document.createElement('style');
  s.id = 'abp-style';
  s.textContent = '.abp-dl{grid-template-columns:110px 1fr 110px 1fr;gap:10px 14px;font-size:13.5px}'
    + '.abp-name{color:#1d4ed8;font-weight:700;text-decoration:underline;text-decoration-color:rgba(29,78,216,.35);text-underline-offset:3px}'
    + '.aas-table tbody tr:hover .abp-name{text-decoration-color:#1d4ed8}.aas-table tbody tr:hover .abp-name::after{content:" ›";font-weight:700}'
    + '.abp-rel{display:inline-block;padding:1px 8px;border-radius:999px;background:#fff7ed;border:1px solid #fed7aa;color:#c2410c;font-size:12px;font-weight:700}';
  document.head.appendChild(s);
})();

// ════════════════════════════════════════
//  [고객사] 탭 — 2차 (2026.12.03 남주)
// ════════════════════════════════════════
// AS-IS 백엔드: base-biz-basis ClientsCompanyController.searchClientCompanies (목록) · GET /clientsCompanies/{id} (상세)
// 데이터: ERP → (배치 BAS_0001_MI_Cstco_Job) BZI_CSTCO → BZM_CSTCO, 매일 그날 바뀐 줄만. 사용 안 함(USE_YN=false)은 목록에서 빠짐
// ID 3개 — 고객사ID(id, MIS 내부 번호 PK) · ERP코드(ERP_CSTCO_CD) · 코드(CSTCO_ID, 목록 첫 칸)
var ABP_CL_SIZES = [20, 50, 100];
var ABP_CL = { page: 1, size: 20 };
var ABP_CLIENTS = (function () {
  var rows = [   // 예전 목업 5건 (값 유지 + 고객사ID · 상세주소 · 최종 수정일)
    { id: 1021, code: 'C10021', erp: '100021', name: '한빛전자(주)', ceo: '김한빛', credit: 'AA', brn: '214-81-10021', type: '전자부품 제조', cond: '제조업', rel: 'N', addr: '서울특별시 영등포구 국제금융로 10', addrDtl: '원아이에프씨 21층', zip: '07326', pub: '민간', limit: 5000000000, upd: '2026-11-28 03:02' },
    { id: 1045, code: 'C10045', erp: '100045', name: '대한물류(주)', ceo: '박대한', credit: 'A+', brn: '120-86-10045', type: '화물 운송', cond: '운수업', rel: 'N', addr: '인천광역시 중구 공항로 272', addrDtl: '물류센터 B동', zip: '22382', pub: '민간', limit: 2000000000, upd: '2026-10-14 03:01' },
    { id: 1087, code: 'C10087', erp: '100087', name: '미래에너지(주)', ceo: '최미래', credit: 'A', brn: '305-81-10087', type: '전력 공급', cond: '전기업', rel: 'Y', addr: '울산광역시 남구 산업로 400', addrDtl: '', zip: '44776', pub: '민간', limit: 8000000000, upd: '2026-12-02 03:03' },
    { id: 2003, code: 'C20003', erp: '200003', name: '한국공공데이터원', ceo: '정공공', credit: '-', brn: '107-82-20003', type: '공공 행정', cond: '서비스업', rel: 'N', addr: '세종특별자치시 도움6로 11', addrDtl: '정부세종청사 3동', zip: '30103', pub: '공공', limit: 0, upd: '2026-09-30 03:00' },
    { id: 1112, code: 'C10112', erp: '100112', name: '그린리테일(주)', ceo: '윤그린', credit: 'BBB+', brn: '211-87-10112', type: '종합 소매', cond: '도소매업', rel: 'N', addr: '서울특별시 송파구 올림픽로 300', addrDtl: '롯데월드타워 15층', zip: '05551', pub: '민간', limit: 1500000000, upd: '2026-11-05 03:02' },
    // 사업자등록번호가 없는 고객사(해외 등 — 제 해석): 목록에서는 ERP코드를 보여 줌
    { id: 3008, code: 'C30008', erp: 'F30008', name: 'Pacific Data Pte. Ltd.', ceo: 'Tan Wei Ming', credit: '-', brn: '', type: '데이터 처리', cond: '서비스업', rel: 'N', addr: '1 Raffles Place, Singapore', addrDtl: '#40-01 One Raffles Place', zip: '048616', pub: '민간', limit: 0, upd: '2026-08-21 03:01' },
    { id: 3015, code: 'C30015', erp: 'F30015', name: 'Nordic Systems AB', ceo: 'Erik Lindqvist', credit: '-', brn: '', type: '소프트웨어 개발', cond: '서비스업', rel: 'N', addr: 'Kungsgatan 8, Stockholm, Sweden', addrDtl: '', zip: '11143', pub: '민간', limit: 0, upd: '2026-07-09 03:00' },
    { id: 2011, code: 'C20011', erp: '200011', name: '한국도로정보공사', ceo: '서도로', credit: '-', brn: '134-82-20011', type: '도로 관리', cond: '서비스업', rel: 'N', addr: '경상북도 김천시 혁신8로 77', addrDtl: '본관 4층', zip: '39660', pub: '공공', limit: 0, upd: '2026-11-19 03:02' },
    { id: 2019, code: 'C20019', erp: '200019', name: '서울시설안전공단', ceo: '임안전', credit: '-', brn: '104-82-20019', type: '시설 관리', cond: '서비스업', rel: 'N', addr: '서울특별시 성동구 천호대로 346', addrDtl: '', zip: '04779', pub: '공공', limit: 0, upd: '2026-06-17 03:01' },
  ];
  var A = ['한결', '새솔', '다온', '누리', '가람', '라온', '미르', '한별', '해든', '온새', '빛가람', '초록', '바른', '큰들', '푸른'];
  var B = [['정보통신', '소프트웨어 개발', '서비스업'], ['건설', '건축 공사', '건설업'], ['제약', '의약품 제조', '제조업'], ['식품', '식료품 제조', '제조업'], ['화학', '기초 화학', '제조업'], ['캐피탈', '여신 금융', '금융업'],
    ['오토텍', '자동차 부품', '제조업'], ['유통', '종합 소매', '도소매업'], ['에너지', '전력 공급', '전기업'], ['물산', '무역', '도소매업'], ['시스템', '정보 시스템 구축', '서비스업'], ['바이오', '연구 개발', '서비스업']];
  var CR = ['AAA', 'AA+', 'AA', 'AA-', 'A+', 'A', 'A-', 'BBB+', 'BBB', 'BBB-', 'BB+'];
  var AD = [['서울특별시 강남구 테헤란로 ', '06', '타워 '], ['서울특별시 중구 세종대로 ', '04', '빌딩 '], ['경기도 성남시 분당구 판교역로 ', '13', '판교센터 '], ['부산광역시 해운대구 센텀중앙로 ', '48', '센텀 '],
    ['대전광역시 유성구 대덕대로 ', '34', '연구동 '], ['경기도 수원시 영통구 광교로 ', '16', '광교 '], ['광주광역시 서구 상무중앙로 ', '61', '상무 '], ['인천광역시 연수구 송도과학로 ', '21', '송도 ']];
  var SN = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오'], GN = ['민수', '서연', '지훈', '하은', '도윤', '수아', '현우', '지민', '준호', '예린'];
  for (var i = 0; i < 51; i++) {
    var b = B[(i * 7) % 12], ad = AD[(i * 5) % 8], no = 10200 + i * 13, mm = 1 + (i * 7) % 12, dd = 1 + (i * 11) % 28;
    rows.push({
      id: 1200 + i * 17, code: 'C' + no, erp: String(100000 + no - 10000), name: A[i % 15] + b[0] + (i % 6 === 4 ? '' : '(주)'),
      ceo: SN[(i * 5) % 12] + GN[(i * 3) % 10], credit: i % 9 === 8 ? '-' : CR[(i * 3) % 11],
      brn: (100 + (i * 37) % 800) + '-' + (81 + (i % 7)) + '-' + String(no).padStart(5, '0'), type: b[1], cond: b[2], rel: i % 11 === 5 ? 'Y' : 'N',
      addr: ad[0] + (10 + (i * 29) % 480), addrDtl: i % 4 === 1 ? '' : ad[2] + (2 + i % 18) + '층', zip: ad[1] + String(100 + (i * 41) % 900),
      pub: '민간', limit: [0, 500, 1000, 2000, 3000, 5000][(i * 5) % 6] * 1000000,
      upd: '2026-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0') + ' 03:0' + (i % 4),
    });
  }
  rows.forEach(function (r) { if (r.upd > '2026-12-02 23:59') r.upd = '2026-12-02 03:01'; });
  return rows;
})();
function abpClMatch(r) {
  var q = aasApplied.client; if (!q) return true;
  var lc = function (s) { return String(s == null ? '' : s).toLowerCase(); };
  var n = (q.name || '').trim(), b = (q.brn || '').trim().replace(/-/g, ''), t = (q.type || '').trim();
  if (n && lc(r.name).indexOf(lc(n)) < 0) return false;
  // 사업자등록번호(하이픈 무시) 또는 ERP코드 — 어느 하나만 맞아도 됨. 다른 칸과는 모두 맞아야(AND)
  if (b && String(r.brn || '').replace(/-/g, '').indexOf(b) < 0 && lc(r.erp).indexOf(lc(b)) < 0) return false;
  if (t && lc(r.type).indexOf(lc(t)) < 0) return false;
  return true;
}
// 정렬: 회사명 가나다순, 같은 이름이면 고객사ID 작은 것(먼저 등록된 것) 먼저 = sort=companyName,asc&sort=id,asc [2026.12.03]
function abpClRows() { return ABP_CLIENTS.filter(abpClMatch).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko') || (a.id - b.id); }); }
function abpClBrnCell(r) { return r.brn ? aasE(r.brn) : aasE(r.erp) + ' <span class="abp-erp" title="사업자등록번호가 없어 ERP코드를 보여 줍니다">ERP코드</span>'; }
// ── 목록 공통 (고객사 · 협력사) [2026.12.07 UX 점검] ──
//   · 협력사도 고객사와 같게: 페이지 나누기(20 · 50 · 100개씩) · 사업자등록번호 하이픈 무시 · '회사명 가나다순' 표시
//   · 주소 · 건수 설명 · 안내 · 코드 글자를 진하게 · 크게(.abp-wrap) — 예전 연회색 11.5px 는 대비 2.56:1 로 기준(4.5:1) 미달
//   · 공유 스타일(admin.html 의 .adm-muted · .adm-code · .adm-note)은 고치지 않고 이 화면 안에서만 덮음
function abpSizeSel(fn, size) {
  return '<label class="abd-size"><select onchange="' + fn + '(this.value)">' + ABP_CL_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === size ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label>';
}
function abpListHtml(key, o) {   // o: { all, rows, st, heads, row(r, no), go, sizeFn, note }
  var size = o.st.size, last = Math.max(1, Math.ceil(o.rows.length / size)); if (o.st.page > last) o.st.page = last;
  var p = o.st.page, from = (p - 1) * size, slice = o.rows.slice(from, from + size);
  var body = slice.length ? slice.map(function (r, n) { return o.row(r, from + n + 1); }).join('') : aasEmpty(o.heads.length + 1);
  var bar = '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + o.rows.length + '</b>건 <span class="adm-muted">/ 총 ' + o.all + '건 · 회사명 가나다순</span></span><span class="aas-sp"></span>' + abpSizeSel(o.sizeFn, size) + '</div>';
  return '<div class="abp-wrap">' + aasSearchHtml(key) + bar
    + '<table class="adm-table aas-table"><thead><tr><th class="num">No</th>' + o.heads.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table>'
    + (typeof apbPager === 'function' ? apbPager(o.go, p, last) : '')
    + '<div class="adm-note">' + o.note + '</div></div>';
}
function abpAddrCell(v) { return '<span class="abp-addr">' + aasE(v || '') + '</span>'; }

function abpClientHtml() {
  return abpListHtml('client', {
    all: ABP_CLIENTS.length, rows: abpClRows(), st: ABP_CL, go: 'abpClGo', sizeFn: 'abpClSize',
    heads: ['코드', '회사명', '대표자', '신용등급', '사업자등록번호', '업종', '업태', '관계사여부', '주소', '공공구분'],
    row: function (r, no) {
      return '<tr onclick="abpClOpen(' + r.id + ')" style="cursor:pointer"><td class="num adm-muted">' + no + '</td>'
        + '<td><span class="adm-code">' + aasE(r.code) + '</span></td><td>' + abpNameCell(r.name) + '</td><td>' + aasE(r.ceo) + '</td><td>' + aasE(r.credit) + '</td>'
        + '<td style="white-space:nowrap">' + abpClBrnCell(r) + '</td><td>' + aasE(r.type) + '</td><td>' + aasE(r.cond) + '</td><td>' + abpRelCell(r.rel) + '</td>'
        + '<td>' + abpAddrCell(r.addr) + '</td><td>' + (r.pub ? '<span class="adm-tag">' + aasE(r.pub) + '</span>' : '') + '</td></tr>';
    },
    note: '※ ERP 고객 마스터를 매일 받아 조회만 합니다. 사업자등록번호가 없는 고객사(해외 등)는 ERP코드를 보여 줍니다. 줄을 누르면 상세 정보가 팝업으로 열립니다.',
  });
}
function abpClGo(n) { ABP_CL.page = Number(n) || 1; asiteRender(); }
function abpClSize(v) { ABP_CL.size = Number(v) || 20; ABP_CL.page = 1; asiteRender(); }

// ── [협력사] 목록 — 고객사와 같은 방식 [2026.12.07] (예전: admin-asis.js 공통 표 aasStdHtml — 페이지 없음 · 하이픈 넣어야만 찾음) ──
var ABP_PT = { page: 1, size: 20 };
function abpPtMatch(r) {
  var q = aasApplied.partner; if (!q) return true;
  var lc = function (s) { return String(s == null ? '' : s).toLowerCase(); };
  var n = (q.name || '').trim(), b = (q.brn || '').trim().replace(/-/g, ''), t = (q.type || '').trim();
  if (n && lc(r.name).indexOf(lc(n)) < 0) return false;
  if (b && String(r.brn || '').replace(/-/g, '').indexOf(b) < 0) return false;   // 하이픈 있든 없든 찾음 (TO-BE: 하이픈 빼고 보냄)
  if (t && lc(r.type).indexOf(lc(t)) < 0) return false;
  return true;
}
function abpPtRows() {   // AAS.partner 는 위에서 회사명 가나다순으로 정렬해 둠. 팝업은 AAS.partner 의 자리(i)로 엶
  return (AAS.partner || []).map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return abpPtMatch(x.r); });
}
function abpPartnerHtml() {
  return abpListHtml('partner', {
    all: (AAS.partner || []).length, rows: abpPtRows(), st: ABP_PT, go: 'abpPtGo', sizeFn: 'abpPtSize',
    heads: ['코드', '회사명', '대표자', '사업자등록번호', '업종', '업태', '관계사여부', '주소'],
    row: function (x, no) {
      var r = x.r;
      return '<tr onclick="aasPick(\'partner\',' + x.i + ')" style="cursor:pointer"><td class="num adm-muted">' + no + '</td>'
        + '<td><span class="adm-code">' + aasE(r.code) + '</span></td><td>' + abpPtNameCell(r.name, r) + '</td><td>' + aasE(r.ceo) + '</td>'
        + '<td style="white-space:nowrap">' + aasE(r.brn) + '</td><td>' + aasE(r.type) + '</td><td>' + aasE(r.cond) + '</td><td>' + abpRelCell(r.rel) + '</td>'
        + '<td>' + abpAddrCell(r.addr) + '</td></tr>';
    },
    note: AAS_SC.partner.note,
  });
}
function abpPtGo(n) { ABP_PT.page = Number(n) || 1; asiteRender(); }
function abpPtSize(v) { ABP_PT.size = Number(v) || 20; ABP_PT.page = 1; asiteRender(); }
// 협력사 상세 — 거래 상태를 위로(목록과 같은 '거래 불가' · '사업 종료' 표시)
function abpPtOpen(i) {
  var r = AAS.partner && AAS.partner[i];
  if (!r) return;
  var trade = r.trade === 'N' ? '아니오 <span class="abp-stop">거래 불가</span>' : abpVal(abpYesNo(r.trade));
  var ended = r.ended === 'Y' ? '예 <span class="abp-end">사업 종료</span>' : abpVal(abpYesNo(r.ended));
  abpPopup('협력사 상세 정보 — ' + aasE(r.name), [
    ['회사명', abpVal(r.name)], ['대표자', abpVal(r.ceo)],
    ['거래 가능 여부', trade], ['사업 종료 여부', ended],
    ['협력사코드', abpVal(r.code)], ['회사명약어', abpVal(r.abbr)],
    ['사업자등록번호', abpVal(r.brn)], ['신용등급', abpVal(r.credit)],
    ['업태', abpVal(r.cond)], ['업종', abpVal(r.type)],
    ['관계사여부', abpVal(abpRelText(r.rel))], ['URL', abpVal(r.url)],
    ['주소', abpVal(r.addr), '', true], ['상세주소', abpVal(r.addrDtl), '', true],
    ['우편번호', abpVal(r.zip)], ['최종 수정일', abpVal(r.upd)],
  ], '구매 협력사 마스터에서 받은 정보라 여기서 바꿀 수 없습니다.');
}

// 조회 · 초기화하면 1쪽부터
var abpSearchBefore = aasSearch, abpResetBefore = aasReset;
aasSearch = function (key) { if (key === 'client') ABP_CL.page = 1; if (key === 'partner') ABP_PT.page = 1; return abpSearchBefore(key); };
aasReset = function (key) { if (key === 'client') ABP_CL.page = 1; if (key === 'partner') ABP_PT.page = 1; return abpResetBefore(key); };
function abpClOpen(id) {
  var r = ABP_CLIENTS.find(function (x) { return x.id === id; });
  if (!r) return;
  abpPopup('고객사 상세 정보 — ' + aasE(r.name), [
    ['회사명', abpVal(r.name)], ['대표자', abpVal(r.ceo)],
    ['고객사ID', abpVal(r.id)], ['ERP코드', abpVal(r.erp)],
    ['코드', abpVal(r.code)], ['공공구분', abpVal(r.pub)],
    ['사업자등록번호', r.brn ? aasE(r.brn) : '<span class="adm-muted">없음 — 목록에서는 ERP코드로 보여 줌</span>'], ['신용등급', abpVal(r.credit)],
    ['업태', abpVal(r.cond)], ['업종', abpVal(r.type)],
    ['관계사여부', abpVal(abpRelText(r.rel))], ['여신금액', aasMoney(r.limit) + '원'],
    ['주소', abpVal(r.addr), '', true], ['상세주소', abpVal(r.addrDtl), '', true],
    ['우편번호', abpVal(r.zip)], ['최종 수정일', abpVal(r.upd)],
  ], 'ERP 고객 마스터에서 매일 받는 정보라 여기서 바꿀 수 없습니다.');
}
if (typeof AAS_RENDER !== 'undefined') { AAS_RENDER.client = abpClientHtml; AAS_RENDER.partner = abpPartnerHtml; }
(function abpClStyle() {
  if (document.getElementById('abp-cl-style')) return;
  var s = document.createElement('style');
  s.id = 'abp-cl-style';
  // 색: #475569(대비 7.6:1) · #64748b(4.8:1) — 모두 흰 바탕 4.5:1 이상
  s.textContent = '.abp-erp{display:inline-block;margin-left:4px;padding:0 6px;border-radius:4px;background:#f1f5f9;border:1px solid #e2e8f0;color:#475569;font-size:12px;font-weight:600}'
    + '.abp-stop,.abp-end{display:inline-block;margin-left:4px;padding:0 7px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}'
    + '.abp-stop{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c}.abp-end{background:#f1f5f9;border:1px solid #cbd5e1;color:#475569}'
    + '.abp-wrap .adm-muted{color:#475569;font-size:12.5px}.abp-wrap .adm-code{font-size:13px;color:#334155}'
    + '.abp-wrap .abp-addr{color:#475569;font-size:13px}.abp-wrap .adm-note{color:#475569}'
    + '.abp-pop .adm-muted{color:#64748b;font-size:12.5px}';
  document.head.appendChild(s);
})();

// ════════════════════════════════════════
//  [환율] 탭 — 기간 · 통화로 조회, 처음엔 최근 고시일 하루치 (admin.js 의 admTable('fx') 위에 덮어씀)
// ════════════════════════════════════════
// [2026.12.01] 20일 × 4통화 = 80줄을 한 번에 보여주던 표 → 기준일 하나를 골라 그날 환율(통화 4개)만 보기
//   · AS-IS 「환율 조회」처럼 날짜를 고르고 [조회] — 처음 열면 가장 최근 고시일 (조회 조건 통일 규칙: 회색 박스 + [초기화] · [조회])
//   · 고시가 없는 날(주말 · 공휴일)을 고르면 안내 + 가장 최근 고시일 알려 줌
//   · 출처 칸 · 입력칸 뺌 (출처는 탭 설명 줄의 데이터 출처로 충분)
//   · (아래 2026.12.01 조회 전용으로 바뀜)
// [2026.12.01] 등록 · 저장 정리 — [저장] 버튼 없앰(등록 · 수정 · 삭제는 원래 즉시 반영) + 표 아래 안내
//   · [＋ 통화 등록] → [＋ 환율 등록]을 '○○ 기준' 줄 오른쪽으로
//   · 등록 팝업: 통화는 드롭다운(통화명 자동) · 같은 날 같은 통화가 있으면 덮어쓸지 물어봄
// [2026.12.01] 줄마다 있던 [수정][삭제] 없앰 → 줄을 누르면 수정 팝업(통화명 링크 모양), [삭제]는 수정 팝업 왼쪽 아래 — 고객사 · 협력사와 같은 '줄 누르면 팝업'
// [2026.12.01] 기준일 하나 → 기간(시작일 ~ 종료일) + 통화 — 처음엔 시작 = 종료 = 가장 최근 고시일이라 지금처럼 하루치,
//   기간을 넓히고 통화를 고르면 그 통화의 날짜별 흐름. 칸 머리 필터 · 날짜 드롭다운은 쓰지 않음(날짜가 매일 쌓여 드롭다운이 끝없이 길어짐)
//   · 하루: 적용일 칸 없음(표 위 'OOOO-OO-OO 기준') / 기간 + 통화 전체: 날짜마다 묶음 줄 / 기간 + 통화 하나: 적용일 칸
// [2026.12.01] 조회 전용으로 — 등록 · 수정 · 삭제 없앰(AS-IS 「환율 조회」와 같음, 환율은 ERP 에서 자동 수신). [＋ 환율 등록] · 줄 클릭 수정 팝업 · 덮어쓰기 확인 모두 뺌
var AFX = { from: '', to: '', cur: '' }, AFX_D = { from: '', to: '', cur: '' };   // 적용된 조건 / 입력 중 ('' = 가장 최근 고시일 · 전체)
function afxLatest() {
  return (ADM.fx || []).reduce(function (m, r) { return r.apply > m ? r.apply : m; }, '');
}
function afxRange() {
  var f = AFX.from || afxLatest(), t = AFX.to || f;
  return f <= t ? [f, t] : [t, f];
}
function afxSetDraft(k, v) { AFX_D[k] = v; }
function afxSearch() {
  if (AFX_D.from && AFX_D.to && AFX_D.from > AFX_D.to) { var x = AFX_D.from; AFX_D.from = AFX_D.to; AFX_D.to = x; admToast('시작일이 종료일보다 늦어 서로 바꿨습니다.'); }
  AFX = JSON.parse(JSON.stringify(AFX_D)); asiteRender();
}
function afxReset() { AFX = { from: '', to: '', cur: '' }; AFX_D = { from: '', to: '', cur: '' }; asiteRender(); }
function afxDow(d) { var t = new Date(d + 'T00:00:00'); return isNaN(t) ? '' : '일월화수목금토'.charAt(t.getDay()); }

(function afxSchema() {
  if (typeof ADM_SCHEMA === 'undefined' || !ADM_SCHEMA.fx) return;
  var sc = ADM_SCHEMA.fx;
  sc.cols = sc.cols.filter(function (c) { return c.k !== 'source' && c.k !== 'apply'; });   // 적용일은 표 위 '○○ 기준'으로 한 번만
  sc.note = '※ ERP 에서 매일 자동으로 받는 매매기준율을 조회만 합니다(등록 · 수정 · 삭제 없음).<br>※ 매매기준율은 외화 포함 계약 · 경비 환산에 사용됩니다.';
  if (typeof ADMIN_SECTIONS !== 'undefined') {
    var sec = ADMIN_SECTIONS.find(function (s) { return s.key === 'fx'; });
    if (sec) sec.desc = '기준일을 골라 그날의 매매기준율을 봅니다. 처음 열면 가장 최근 고시일입니다.';
  }
})();

// 통화 목록 = 기본 4개 + 데이터에 있는 통화 (코드 · 이름)
function afxCurList() {
  var list = [['USD', '미국 달러'], ['EUR', '유로'], ['JPY', '일본 엔(100)'], ['CNY', '중국 위안']];
  (ADM.fx || []).forEach(function (r) { if (!list.some(function (c) { return c[0] === r.cur; })) list.push([r.cur, r.name]); });
  return list;
}
function afxCurName(cur) { var c = afxCurList().find(function (x) { return x[0] === cur; }); return c ? c[1] : ''; }

// 표에는 고른 기간 · 통화의 줄만, 최근 날짜부터 · 날짜 안에선 통화 순서대로 
var afxFilteredBefore = admFilteredRows;
admFilteredRows = function (key) {
  var rows = afxFilteredBefore(key);
  if (key !== 'fx') return rows;
  var r = afxRange(), order = afxCurList().map(function (c) { return c[0]; });
  return rows.filter(function (x) { return x.r.apply >= r[0] && x.r.apply <= r[1] && (!AFX.cur || x.r.cur === AFX.cur); })
    .sort(function (a, b) { return a.r.apply !== b.r.apply ? (a.r.apply < b.r.apply ? 1 : -1) : order.indexOf(a.r.cur) - order.indexOf(b.r.cur); });
};

var afxBodyBefore = admSectionBody;
admSectionBody = function (key) {
  if (key !== 'fx') return afxBodyBefore(key);
  var rg = afxRange(), one = rg[0] === rg[1], latest = afxLatest(), list = admFilteredRows('fx'), n = list.length;
  var dateIn = function (k, v) { return '<input type="date" class="adm-search afx-date" value="' + admEsc(v) + '" onchange="afxSetDraft(\'' + k + '\',this.value)" onkeydown="if(event.key===\'Enter\'){afxSetDraft(\'' + k + '\',this.value);afxSearch()}">'; };
  var box = '<div class="aas-searchbox"><div class="aas-sf"><label>기준일</label><div class="afx-range">'
    + dateIn('from', AFX_D.from || rg[0]) + '<span class="afx-tilde">~</span>' + dateIn('to', AFX_D.to || AFX_D.from || rg[1]) + '</div></div>'
    + '<div class="aas-sf"><label>통화</label><select class="adm-filter" onchange="afxSetDraft(\'cur\',this.value)"><option value="">전체</option>'
    + afxCurList().map(function (c) { return '<option value="' + c[0] + '"' + (AFX_D.cur === c[0] ? ' selected' : '') + '>' + c[0] + ' · ' + admEsc(c[1]) + '</option>'; }).join('') + '</select></div>'
    + '<span class="afx-latest">가장 최근 고시일 <b>' + admEsc(latest || '-') + '</b></span>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="afxReset()">초기화</button>'
    + '<button class="adm-btn pri" onclick="afxSearch()">조회</button></div></div>';
  // 표는 여기서 직접 그림 — 공통 admTable 의 도구줄([＋ 등록] · [저장] · 건수)과 줄마다 [수정][삭제] 칸을 뺌(조회 전용) · 표 위 제목 줄에 건수
  var sc = ADM_SCHEMA.fx;
  var showDate = !one && !!AFX.cur, group = !one && !AFX.cur;
  var cols = (showDate ? [{ k: 'apply', label: '적용일', fmt: function (v) { return admEsc(v) + ' <span class="adm-muted">(' + afxDow(v) + ')</span>'; } }] : []).concat(sc.cols);
  var heads = cols.map(function (c) { return '<th class="' + (c.align === 'num' ? 'num' : '') + '">' + c.label + '</th>'; }).join('');
  var lastD = null;
  var body = n ? list.map(function (x) {
    var g = '';
    if (group && x.r.apply !== lastD) { lastD = x.r.apply; g = '<tr class="afx-grp"><td colspan="' + cols.length + '">' + admEsc(lastD) + ' <span class="adm-muted">(' + afxDow(lastD) + ')</span>' + (lastD === latest ? ' <span class="afx-new">최신</span>' : '') + '</td></tr>'; }
    return g + '<tr>'
      + cols.map(function (c) { return '<td class="' + (c.align === 'num' ? 'num' : '') + '">' + admCell(c, x.r) + '</td>'; }).join('') + '</tr>';
  }).join('') : '<tr><td colspan="' + cols.length + '" style="text-align:center;color:#94a3b8;padding:22px">'
    + (one ? admEsc(rg[0]) + ' 에는 고시된 환율이 없습니다. 주말 · 공휴일에는 고시되지 않습니다.' : admEsc(rg[0]) + ' ~ ' + admEsc(rg[1]) + ' 기간에 조건에 맞는 환율이 없습니다.')
    + (latest ? '<br><button class="adm-btn sm" style="margin-top:8px" onclick="afxReset()">가장 최근 고시일(' + admEsc(latest) + ') 보기</button>' : '') + '</td></tr>';
  var html = '<table class="adm-table afx-table"><thead><tr>' + heads + '</tr></thead><tbody id="adm-tbody-fx">' + body + '</tbody></table>'
    + (sc.note ? '<div class="adm-note">' + sc.note + '</div>' : '');
  var days = {}; list.forEach(function (x) { days[x.r.apply] = 1; });
  var title = one ? admEsc(rg[0]) + ' 기준' + (rg[0] === latest ? ' <span class="afx-new">최신</span>' : '')
    : admEsc(rg[0]) + ' ~ ' + admEsc(rg[1]) + (AFX.cur ? ' · ' + admEsc(AFX.cur) + ' ' + admEsc(afxCurName(AFX.cur)) : '');
  var cnt = one ? n + '개 통화' : Object.keys(days).length + '일 · ' + n + '건';
  var head = '<div class="afx-day"><span>' + title + '</span><span class="afx-cnt">' + cnt + '</span></div>';
  return box + head + html;
};

(function afxStyle() {
  if (document.getElementById('afx-style')) return;
  var s = document.createElement('style');
  s.id = 'afx-style';
  s.textContent = '.afx-date{width:160px}.afx-range{display:flex;align-items:center;gap:6px}.afx-tilde{color:#64748b}'
    + '.afx-table tr.afx-grp td{background:#f1f5f9;font-weight:700;color:#0f172a;font-size:13.5px;padding-top:7px;padding-bottom:7px}'
    + '.afx-latest{align-self:flex-end;padding-bottom:9px;font-size:13px;color:#64748b}.afx-latest b{color:#334155}'
    + '.afx-day{display:flex;align-items:center;gap:10px;margin:14px 0 10px;font-size:15px;font-weight:700;color:#0f172a}.afx-cnt{font-size:13px;font-weight:600;color:#64748b}'
    + '.afx-table th:first-child{width:140px}'
    + '.afx-new{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;font-size:12px;font-weight:700;vertical-align:1px}';
  document.head.appendChild(s);
})();
