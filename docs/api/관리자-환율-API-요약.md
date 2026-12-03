# [환율] API 요약 — AS-IS → TO-BE

> 관리자 > 거래처 · 환율 조회 > [환율] · 조회 전용 (2026.12.03)
> 자세한 근거 · 테이블 · 배치는 [관리자-환율-API.md](관리자-환율-API.md)
> 모든 API 가 **GET + query string** 이라 request body 는 없음. 테이블: `MIS_BAS.BZM_EXRT`
> **결정 필요**: TO-BE 조회를 '기간 + 통화'(지금 목업)로 둘지, AS-IS 처럼 '날짜 하나'로 되돌릴지. 아래 TO-BE 는 '기간 + 통화' 기준.

| # | API | 변경 |
|---|---|---|
| ① | `GET /exchangeRates` — 가장 최근 고시일 | **그대로** (`size=1` 로 가볍게) |
| ② | `GET /exchangeRates/search/findAllByForeignCurrencySort` — 하루치 | 관리자 화면은 **③으로 바꿈**. 업무 팝업이 쓰므로 이 API 는 고치지 않음 |
| ③ | `GET /exchangeRates/search/findAllByApplyDateRangeSort` — 기간 + 통화 | **새로** (기간 + 통화 유지 시) |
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
AS-IS 와 같은 모양, 줄 1개. `_embedded.exchangeRates[0].applyDate` → 조회 기간 기본값 · '가장 최근 고시일' 표시.

---

## ② → ③ 환율 목록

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

### TO-BE request — 기간 + 통화 (**새 API**)
```http
GET /exchangeRates/search/findAllByApplyDateRangeSort?startDate=2026-10-01&endDate=2026-10-14&currency=3101
```
| 파라미터 | 뜻 |
|---|---|
| `startDate` · `endDate` | 기간 (`yyyy-MM-dd`). 처음엔 둘 다 ①의 최근 고시일(= 하루치). **최대 1개월**(제안) |
| `currency` | 기준 통화 공통코드 ID = `baseForeignCurrencyDivisionCode.ref`. **비우면 전체** |

백엔드(제안) — `ExchangeRateRepository` 에 추가:
```sql
SELECT EXRT.* FROM BZM_EXRT EXRT JOIN BZM_CTGR CTGR ON EXRT.BASE_FRCR_DIV_RCID = CTGR.ID
 WHERE EXRT.EXRT_APLT_DT BETWEEN TO_DATE(:startDate,'YYYY-MM-DD') AND TO_DATE(:endDate,'YYYY-MM-DD')
   AND (:currency IS NULL OR EXRT.BASE_FRCR_DIV_RCID = :currency)
 ORDER BY EXRT.EXRT_APLT_DT DESC, CTGR.SORT_ORD
```

### TO-BE response
**AS-IS 하루치와 같은 모양**(`_embedded.exchangeRates[]`, 칸 같음, 페이지 없음). 다른 점은 두 가지:
- 여러 날짜가 섞여 옴 → 정렬 = **최근 날짜 → 같은 날 안에서 통화 순서**
- 화면은 `leveragePrice` 를 '기준환율(원)'(이름 **결정 필요**)로, 소수 최대 7자리까지 보여 줌

통화 드롭다운: 공통코드 `PM0022` 를 공통코드 API 로 받음(확인 필요). 지금 목업의 4개 고정(USD · EUR · JPY · CNY)은 실제 목록으로 바꿔야 함.

### '날짜 하나'로 되돌리면
TO-BE = AS-IS 그대로: ① + `findAllByForeignCurrencySort?applyDate=`. 새 API 없음.

---

## ④ 상세 — `GET /exchangeRates/{id}` (TO-BE 안 씀)

| | 내용 |
|---|---|
| AS-IS request | `GET /exchangeRates/88231` |
| AS-IS response | 목록 한 줄과 같은 JSON. 화면은 적용날짜 · 통화명 · 통화단위 · 기준환율 — 목록과 같은 값 |
| TO-BE | 호출 안 함 |
