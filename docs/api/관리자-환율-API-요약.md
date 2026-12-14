# [환율] API 요약 — AS-IS → TO-BE

> 관리자 > 거래처 · 환율 조회 > [환율] · 조회 전용 (2026.12.03)
> 자세한 근거 · 테이블 · 배치는 [관리자-환율-API.md](관리자-환율-API.md)
> 모든 API 가 **GET + query string** 이라 request body 는 없음. 테이블: `MIS_BAS.BZM_EXRT`
> **2026.12.07 결정**: TO-BE 조회 = AS-IS 와 같은 **날짜 하나**(통화 고르기 없음) → **새 API 없음**.

| # | API | 변경 |
|---|---|---|
| ① | `GET /exchangeRates` — 가장 최근 고시일 | **그대로** (`size=1` 로 가볍게) |
| ② | `GET /exchangeRates/search/findAllByForeignCurrencySort` — 하루치 | **그대로** (AS-IS 와 같음) |
| ④ | `GET /exchangeRates/{id}` — 상세 | **안 씀** (목록과 같은 값이라 상세 팝업 없음) |

환율 값 칸 `leveragePrice`(DB `AVG_EXRT`) = 배치 '매매 환율' = AS-IS 화면 '기준환율(원)'. 업무 계산도 이 값만 씀. `purchasePrice`(매입)는 화면 · 업무 모두 안 씀.

---

## ① 가장 최근 고시일 — `GET /exchangeRates`

### AS-IS request
```http
GET /exchangeRates?applyDate=&page=0&size=20&sort=applyDate,desc
```
### AS-IS response
```json
{
  "_embedded": { "exchangeRates": [ { "applyDate": "2026-10-14", "...": "환율 한 줄 전체 (아래 ② 참고)" }, "… 20줄" ] },
  "page": { "size": 20, "totalElements": 61240, "totalPages": 3062, "number": 0 }
}
```
화면은 **첫 줄의 `applyDate` 만** 씀 (값은 예시).

### TO-BE request
```http
GET /exchangeRates?page=0&size=1&sort=applyDate,desc
```
### TO-BE response
AS-IS 와 같은 모양, 줄 1개. `_embedded.exchangeRates[0].applyDate` → 기준일 기본값 · '가장 최근 고시일' 표시.

---

## ② 환율 목록 — 하루치

### AS-IS request — 하루치
```http
GET /exchangeRates/search/findAllByForeignCurrencySort?applyDate=2026-10-14
```
| 파라미터 | 뜻 |
|---|---|
| `applyDate` | 적용일 하루 (`yyyy-MM-dd`) |

### AS-IS response
페이지 없음. 그날 모든 통화를 통화 순서(공통코드 정렬)로.
```json
{
  "_embedded": {
    "exchangeRates": [
      {
        "id": 88231,
        "applyDate": "2026-10-14",                                                          // 적용일
        "baseForeignCurrencyDivisionCode": { "ref": 3101, "value": { "name": "미국 달러", "title": "USD" } },  // 통화명 · 통화단위
        "applyForeignCurrencyDivisionCode": { "ref": 3100, "value": { "title": "KRW" } },   // 적용 통화 (화면 미사용)
        "leveragePrice": 1385.2000000,                                                      // ★ 기준환율(원) — 화면 · 업무가 쓰는 값
        "purchasePrice": 1371.4500000                                                       // 매입 환율 (미사용)
      }
    ]
  }
}
```
그날 환율이 없으면(주말 · 공휴일) `exchangeRates` 가 빈 목록.

### TO-BE request
**AS-IS 와 같음 (새 API 없음).** 처음 열 때 `applyDate` = ①의 가장 최근 고시일.
```http
GET /exchangeRates/search/findAllByForeignCurrencySort?applyDate=2026-10-14
```

### TO-BE response
**AS-IS 와 같음.** 화면은 `baseForeignCurrencyDivisionCode.value.title`(통화) · `.value.name`(통화명) · `leveragePrice`(매매기준율(원) — 칸 이름 결정 필요, 소수 둘째 자리)을 읽음. 빈 목록이면 '고시된 환율이 없습니다' 안내 + [가장 최근 고시일 보기](프론트만).

> 예전 제안이던 '기간 + 통화' 새 API(`findAllByApplyDateRangeSort`)는 **만들지 않음** — 2026.12.07 AS-IS 처럼 날짜 하나로 되돌림.

---

## ④ 상세 — `GET /exchangeRates/{id}` (TO-BE 안 씀)

| | 내용 |
|---|---|
| AS-IS request | `GET /exchangeRates/88231` |
| AS-IS response | 목록 한 줄과 같은 JSON. 화면은 적용날짜 · 통화명 · 통화단위 · 기준환율 — 목록과 같은 값 |
| TO-BE | 호출 안 함 |
