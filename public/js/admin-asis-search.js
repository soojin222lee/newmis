// ════════════════════════════════════════
//  관리자 — 조회 조건 통일 (라디오 + 검색어 1칸 → 조건마다 칸 따로)      작성: 남주
// ════════════════════════════════════════
//
// [2026.11.30] 검색 영역 통일 규칙
//   · 회색 조회 박스 + [초기화] · [조회] — 조건은 [조회] 또는 Enter 를 눌러야 적용(드롭다운도 같음)
//   · 조건마다 라벨 + 칸을 따로 둠. 여러 칸에 넣으면 모두 맞는 것만(AND)
//   · 한 칸에 묶는 건 조직명 · 영문명 · 약어처럼 같은 종류 값일 때만. placeholder 에 조건 이름을 늘어놓지 않음
// 이 파일: AS-IS 라디오 방식이던 계정과목 · 고객사 · 협력사를 칸 따로 방식으로 바꿈.
//   AS-IS(라디오로 칸 하나 고르고 검색어 1칸)는 한 번에 한 조건만 찾을 수 있어서 바꿈.
// 렌더 · 필터는 admin-asis.js 의 aasSearchHtml · aasMatch 가 search 설정(t:'text')대로 그대로 처리 — admin-asis.js 는 고치지 않음.

(function asrUnify() {
  if (typeof AAS_SC === 'undefined') return;
  var set = function (key, fields) {
    if (!AAS_SC[key]) return;
    AAS_SC[key].search = fields.map(function (f) { return { t: 'text', k: f[1], label: f[0] }; });
  };
  set('acct', [['계정코드', 'code'], ['계정명', 'name']]);
  // [2026.12.03] 고객사: 사업자등록번호 칸은 ERP코드로도 찾음(AS-IS 백엔드도 같음) — 칸 이름에 드러냄. 필터는 admin-asis-bp.js:abpClMatch
  set('client', [['회사명', 'name'], ['사업자등록번호 · ERP코드', 'brn'], ['업종', 'type']]);
  set('partner', [['회사명', 'name'], ['사업자등록번호', 'brn'], ['업종', 'type']]);
})();
