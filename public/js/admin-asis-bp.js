// ════════════════════════════════════════
//  관리자 > 거래처 · 환율 조회 > [고객사] · [협력사] 탭                  작성: 남주
// ════════════════════════════════════════
//
// AS-IS: base-front src/views/admin/client/ClientManagement.vue (「고객사 조회」)
//        base-front src/views/admin/partner/PartnerManagement.vue (「협력사 조회」)
// 고객사 · 협력사 기본 화면은 admin-asis.js 의 aasStdHtml — 이 파일은 그 위에 덮어씁니다(admin-asis.js 는 고치지 않음).
// [2026.11.30] AS-IS 목록 칸 채움 — 주소 (AS-IS 그리드 칸 순서대로)
// [2026.11.30] 상세를 오른쪽 칸 → 팝업으로 — 오른쪽 칸이 열리면 표가 좁아져 주소 등 오른쪽 칸이 잘렸음
// [2026.11.30] 회사명을 링크 모양으로(누르면 상세가 열린다는 표시) · 관계사여부 Y/N → 관계사면 '관계사' 표시, 아니면 비움 (팝업은 예/아니오)
// [2026.12.01] 협력사도 고객사와 같게 — AS-IS 목록 칸 채움(회사명 약어 · 신용등급) · 상세 팝업 · 회사명 링크 · 관계사 표시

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
  if (p) {   // AS-IS 그리드 칸 순서: 코드 · 회사명 · 회사명 약어 · 대표자 · 신용등급 · 사업자등록번호 · 업종 · 업태 · 관계사여부 · 주소
    p.cols = [{ k: 'code', label: '코드', code: true }, { k: 'name', label: '회사명', fmt: abpNameCell }, { k: 'abbr', label: '회사명 약어' }, { k: 'ceo', label: '대표자' },
      { k: 'credit', label: '신용등급' }, { k: 'brn', label: '사업자등록번호' }, { k: 'type', label: '업종' }, { k: 'cond', label: '업태' },
      { k: 'rel', label: '관계사여부', fmt: abpRelCell }, { k: 'addr', label: '주소', muted: true }];
    p.detail = p.detail.map(function (d) { return d[1] === 'rel' ? ['관계사여부', 'rel', abpRelText] : d; });
    p.note = '※ 구매 협력사 마스터를 조회만 합니다. 줄을 누르면 상세 정보가 팝업으로 열립니다.';
  }
})();

// 줄 클릭 → 상세 팝업 (고객사 · 협력사, 나머지는 원래대로 오른쪽 칸)
var ABP_KEYS = { client: true, partner: true };
var abpPickBefore = aasPick;
aasPick = function (key, i) {
  if (!ABP_KEYS[key]) return abpPickBefore(key, i);
  aasSel[key] = null;
  if (i != null) abpDetail(key, i);
};
function abpDetail(key, i) {
  var sc = AAS_SC[key], r = AAS[key] && AAS[key][i];
  if (!sc || !r) return;
  var dl = sc.detail.map(function (d) {
    var v = r[d[1]]; v = d[2] ? d[2](v) : v;
    return '<div class="aas-dt">' + d[0] + '</div><div class="aas-dd">' + (v == null || v === '' ? '<span class="adm-muted">-</span>' : aasE(v)) + '</div>';
  }).join('');
  admModal('<div class="adm-modal wide"><div class="adm-modal-head"><b>' + sc.noun + ' 상세 정보 — ' + aasE(r.name) + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-dl aas-dl-pop abp-dl">' + dl + '</div>'
    + '<div class="adm-modal-foot"><span class="adm-muted" style="margin-right:auto">' + (key === 'client' ? 'ERP 고객 마스터' : '구매 협력사 마스터') + '에서 받은 정보라 여기서 바꿀 수 없습니다.</span>'
    + '<button class="adm-btn" onclick="admCloseModal()">닫기</button></div></div>');
}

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

