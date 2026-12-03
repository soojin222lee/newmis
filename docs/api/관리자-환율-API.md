# 관리자 > 거래처 · 환율 조회 > [환율] — API · 테이블 · 배치 (AS-IS → TO-BE)

> 작성 2026.12.03 · 근거 소스(모두 `Documents/` 아래)
> - 화면: `base-front/src/views/admin/exchange/ExchangeRateManagement.vue` · 업무 팝업 `base-front/src/components/biz/BizBaseExchangeRateSearchPopup.vue`
> - 백엔드: `base-biz-basis/.../core/exchangeRate/` — `model/ExchangeRate.java` · `repository/ExchangeRateRepository.java` · `rest/ExchangeRateRestController.java` · `ExchangeRateLogic.java`
> - 배치: `base-batch/.../erp/exchangerate/job/BAS_0001_DA_ExchangeRate_Job.java` · `resources/.../erp/ErpMapper.xml`(addFxdExrtByDt) · `resources/.../erp/BzmExrtMapper.xml`
> - 업무 사용처: `its-biz-project/.../resource/service/ResourcePlanDetailCreateLogic.java` · `ResourcePlanDetailLogic.java` · `.../materialcost/GdsRsrcPlanLogic.java`
> - TO-BE 목업: `newmis/public/js/admin-asis-bp.js` ([환율] 부분) · `docs/rawdata/screens/admin-fx.yaml`
> - 요약본: [관리자-환율-API-요약.md](관리자-환율-API-요약.md)
>
> '(제 해석)' = 코드로 확인하지 못한 추정. '확인 필요' = 외부 라이브러리 · 설정 서버 · DB 에 있어 알 수 없음. **'결정 필요'** = TO-BE 를 정하지 않음.

---

## 0. 한눈에

| 구분 | 결론 |
|---|---|
| 조회 방식 | AS-IS = **날짜 하나**. TO-BE 목업 = **기간(시작 ~ 종료) + 통화(선택)** — **결정 필요**(유지 / AS-IS 로 되돌림) |
| 새 API | 기간 + 통화를 유지하면 **1개 필요**(기간 · 통화 · 정렬을 한 번에 주는 목록). 하루만 보면 없음 |
| 최근 고시일 API | 그대로 (요청 값만 가볍게: `size=1`) |
| 하루치 API `findAllByForeignCurrencySort` | 그대로 — 업무 팝업도 쓰므로 **고치지 말고** 새 API 를 따로 |
| 상세 API `GET /exchangeRates/{id}` | **안 씀** (상세 팝업을 넣지 않음 — 목록과 같은 값) |
| 테이블 | 변경 없음 (`MIS_BAS.BZM_EXRT` 조회) |
| 배치 | 변경 없음. 다만 **그날 환율이 늦게 오면 그날 것이 영영 안 들어옴** 등 → [5. 배치](#5-배치) |

---

## 1. 테이블

### 1-1. `MIS_BAS.BZM_EXRT` — 일일 환율

엔티티 `ExchangeRate` · 시퀀스 `BZM_EXRT_SG01` · 겹침 금지 `(EXRT_APLT_DT, BASE_FRCR_DIV_RCID, APLT_FRCR_DIV_RCID)` = 하루 × 기준 통화 × 적용 통화당 한 줄.

| 컬럼 | JSON | 뜻 | AS-IS 화면 | TO-BE 화면 |
|---|---|---|---|---|
| `ID` | `id` | MIS 내부 번호 | ✕ (상세 조회 키) | ✕ |
| `EXRT_APLT_DT` | `applyDate` (`yyyy-MM-dd`) | 적용일 | 상세 · 조회 조건 | 표 위 'OOOO-OO-OO 기준' / 기간이면 적용일 칸 · 날짜 묶음 줄 |
| `BASE_FRCR_DIV_RCID` | `baseForeignCurrencyDivisionCode` (공통코드 **PM0022**) | 기준 통화(USD 등) | 통화명 `value.name` · 통화단위 `value.title` | 같음 |
| `APLT_FRCR_DIV_RCID` | `applyForeignCurrencyDivisionCode` (PM0022) | 적용 통화(원화로 보임 — 제 해석) | ✕ | ✕ |
| `AVG_EXRT` | `leveragePrice` | 배치 'M' = **매매 환율**(엔티티 주석은 '평균 환율') | **'기준환율(원)'**, 소수 7자리까지 | 같음 — 칸 이름은 **결정 필요** |
| `PCH_EXRT` | `purchasePrice` | 배치 'G' = 매입(구매) 환율 | ✕ | ✕ (업무에서 안 씀) |

- **이름이 셋**: 같은 `AVG_EXRT` 를 배치는 '매매 환율', 엔티티는 '평균 환율', AS-IS 화면은 '기준환율(원)' 이라 부름. 지금 목업은 '매매기준율(원)'.
- **업무 계산은 `leveragePrice`(AVG_EXRT)만 씀** — 자원계획 · 재료비의 '매입환율' 칸에도 이 값을 넣음. `purchasePrice` 는 쓰는 곳이 없음.
- 공통코드 연결 칸 JSON 모양: `{ "ref": 공통코드ID, "value": { "id", "code", "name", "title", ... } }`.

### 1-2. 같이 쓰는 테이블

| 테이블 | 용도 |
|---|---|
| ERP(SAP) | 원본 — `erpExchangeRateInfoService.selectExchangeRateInfo` (외부 라이브러리 `integration-external-erp-core`) |
| `MIS_BAS.BZI_EXRT` | 받은 원본. `APY_DT`(YYYYMMDD) · `CRTR_FRCR_DS_CD`(기준 통화) · `APY_FRCR_DS_CD`(적용 통화) · `EXRT` · `EXRT_DIV`(M / G) |
| `MIS_BAS.BZM_CTGR` | 공통코드 — 통화 `PM0022`. 통화 표시 순서 = `SORT_ORD` |
| 배치 관리(`BatchJobManagement`, `BAS`) | 실행 주기(cron) · 파라미터(`currDt`) |

---

## 2. API ① 가장 최근 고시일 — `GET /exchangeRates`

Spring Data REST 기본 목록 + Querydsl. 화면을 처음 열 때 **'가장 최근 적용일'을 알아내는 용도로만** 씀(첫 줄의 `applyDate`).

### 2-1. AS-IS request
```http
GET /exchangeRates?applyDate=&page=0&size=20&sort=applyDate,desc
```

### 2-2. AS-IS response
```json
{
  "_embedded": {
    "exchangeRates": [
      { "id": 88231, "applyDate": "2026-10-14",
        "baseForeignCurrencyDivisionCode": { "ref": 3101, "value": { "name": "미국 달러", "title": "USD" } },
        "applyForeignCurrencyDivisionCode": { "ref": 3100, "value": { "name": "원화", "title": "KRW" } },
        "purchasePrice": 1371.4500000, "leveragePrice": 1385.2000000,
        "_links": { "self": { "href": ".../exchangeRates/88231" } } }
    ]
  },
  "page": { "size": 20, "totalElements": 61240, "totalPages": 3062, "number": 0 }
}
```
값은 예시. 화면은 `_embedded.exchangeRates[0].applyDate` 만 씀.

### 2-3. TO-BE request
**같은 API.** 날짜 하나만 필요하므로 한 줄만 받음.
```http
GET /exchangeRates?page=0&size=1&sort=applyDate,desc
```

### 2-4. TO-BE response
AS-IS 와 같은 모양(줄 1개). 화면은 `_embedded.exchangeRates[0].applyDate` → 조회 기간 기본값 · '가장 최근 고시일 OOOO-OO-OO' 표시.

---

## 3. API ② 환율 목록

### 3-1. AS-IS — 하루치 `GET /exchangeRates/search/findAllByForeignCurrencySort`

**request**
```http
GET /exchangeRates/search/findAllByForeignCurrencySort?applyDate=2026-10-14
```
| 파라미터 | 뜻 |
|---|---|
| `applyDate` | 적용일 (`yyyy-MM-dd`). 하루만 |

**response** — 페이지 없음. 그날 모든 통화, 통화 순서(`BZM_CTGR.SORT_ORD`).
```json
{
  "_embedded": {
    "exchangeRates": [
      { "id": 88231, "applyDate": "2026-10-14",
        "baseForeignCurrencyDivisionCode": { "ref": 3101, "value": { "name": "미국 달러", "title": "USD" } },
        "applyForeignCurrencyDivisionCode": { "ref": 3100, "value": { "title": "KRW" } },
        "purchasePrice": 1371.4500000, "leveragePrice": 1385.2000000 },
      { "id": 88232, "applyDate": "2026-10-14",
        "baseForeignCurrencyDivisionCode": { "ref": 3102, "value": { "name": "유로", "title": "EUR" } },
        "...": "…" }
    ]
  }
}
```
- 그날 환율이 없으면(주말 · 공휴일) 빈 목록 — AS-IS 화면은 안내 없이 빈 표.
- 쿼리는 적용 통화로 거르지 않음 → 원화 말고 다른 적용 통화가 있으면 같은 통화가 두 줄(데이터 확인 필요).

### 3-2. TO-BE — 기간 + 통화 (**결정 필요**: 이 방식을 유지할 때만)

AS-IS 에 '기간 + 통화 + 정렬'을 한 번에 주는 API 가 없음.
- `findAllByApplyDateBetween` — 기간은 되지만 통화 조건 · 정렬 없음
- `findAllByPredicate` — 통화 조건은 되지만 기간 조건은 외부 라이브러리라 확인 불가

`findAllByForeignCurrencySort` 는 업무 화면 「환율 검색」 팝업도 쓰므로 **고치지 말고 새로** 만듭니다.

**새 API (제안)** — `ExchangeRateRepository`
```java
@Query(nativeQuery = true, value =
    "SELECT EXRT.* FROM BZM_EXRT EXRT" +
    "  JOIN BZM_CTGR CTGR ON EXRT.BASE_FRCR_DIV_RCID = CTGR.ID" +
    " WHERE EXRT.EXRT_APLT_DT BETWEEN TO_DATE(:startDate,'YYYY-MM-DD') AND TO_DATE(:endDate,'YYYY-MM-DD')" +
    "   AND (:currency IS NULL OR EXRT.BASE_FRCR_DIV_RCID = :currency)" +
    " ORDER BY EXRT.EXRT_APLT_DT DESC, CTGR.SORT_ORD")
List<ExchangeRate> findAllByApplyDateRangeSort(String startDate, String endDate, Long currency);
```

**request**
```http
GET /exchangeRates/search/findAllByApplyDateRangeSort?startDate=2026-10-01&endDate=2026-10-14&currency=3101
```
| 파라미터 | 뜻 |
|---|---|
| `startDate` · `endDate` | 기간 (`yyyy-MM-dd`). 처음 열 때는 둘 다 ①의 가장 최근 고시일 = 하루치. **최대 1개월** 제한(제안 — 프론트 · 백엔드 둘 다 막기) |
| `currency` | 기준 통화 공통코드 ID(`baseForeignCurrencyDivisionCode.ref`). 비우면 전체 |

**response** — AS-IS 하루치와 같은 모양(`_embedded.exchangeRates[]`, 페이지 없음). 정렬만 '최근 날짜 → 통화 순서'.
- 1개월 × 통화 수라 페이지 없이 보냄(제안). 통화가 많으면 페이지를 붙일지 결정.

**통화 드롭다운 목록**: 공통코드 `PM0022`(통화)를 공통코드 API 로 받음 — 기존 공통코드 조회 방식을 따름(확인 필요). 지금 목업은 USD · EUR · JPY · CNY 4개로 고정돼 있어 실제 목록으로 바꿔야 함.

### 3-3. TO-BE — 하루치로 되돌리면

AS-IS 와 같음: ①(최근 고시일) + `findAllByForeignCurrencySort?applyDate=` 그대로. 새 API 없음.

---

## 4. API ③ 환율 상세 — `GET /exchangeRates/{id}` (TO-BE 안 씀)

| | 내용 |
|---|---|
| AS-IS request | `GET /exchangeRates/88231` |
| AS-IS response | 목록 한 줄과 같은 엔티티 JSON. 화면은 적용날짜 · 통화명 · 통화단위 · 기준환율 4개를 보여 줌 — **목록과 같은 값** |
| TO-BE | 상세 팝업을 넣지 않으므로 **호출 안 함** |

화면이 안 쓰는 환율 API(참고): `GET /exchangeRates/findAllByPredicate`(Querydsl 목록) · `GET /exchangeRates/findExchangeRate?foreignCurrencyRid=&date=`(업무 계산용 — 아래 5-3 #3).

---

## 5. 배치

### 5-1. 흐름
```
ERP(SAP) 환율
  │  Job bas_0001_da_exchangerate_job — step1 (BAS_0001_DA_ExchangeRate_Job)
  │    날짜 currDt = 파라미터, 없으면 DB 오늘 날짜
  │    매입 'G' → 조회 → BZI_EXRT 에 INSERT (줄마다)
  │    매매 'M' → 조회 → BZI_EXRT 에 INSERT (줄마다)
  ▼
MIS_BAS.BZI_EXRT
  │  step2 (step1 이 COMPLETED 일 때만)
  │    upsertBzmExrt: APY_DT = currDt(없으면 오늘) 인 줄을 통화별로 묶어
  │    AVG_EXRT ← 'M' 값, PCH_EXRT ← 'G' 값,  ON CONFLICT (적용일, 적용 통화, 기준 통화) DO UPDATE
  ▼
MIS_BAS.BZM_EXRT  ← 관리자 화면 · 업무 계산
```
- 실행 주기: DB 배치 관리의 cron(코드 `@Scheduled` 는 주석). 수동 실행 `GET /bas_0001_da_exchangerate_job`(파라미터 `currDt` 로 날짜 지정 가능).
- 이벤트 발행 없음(고객사 · 협력사와 다름).

### 5-2. step2 가 안 돌거나 반영이 안 되는 경우

| # | 경우 | 결과 |
|---|---|---|
| 1 | step1 실패 (ERP 호출 · INSERT 오류) | step2 안 돎 → 그날 환율 없음 |
| 2 | **배치가 돌 때 ERP 에 그날 환율이 아직 없음** (고시 전) | step1 은 0건으로 COMPLETED → step2 도 반영할 것 없음. 다음 날 배치는 **다음 날 것만** 가져오므로, `currDt` 로 그날을 다시 돌리지 않으면 **그날 환율은 영영 안 들어옴** |
| 3 | 주말 · 공휴일 | 고시가 없어 0건(정상) |
| 4 | **같은 날 두 번 돌림** (재실행 · 수동 실행) | `BZI_EXRT` INSERT 에 겹침 처리가 없음 → 같은 줄이 또 쌓이거나, 겹침 금지 제약이 있으면 INSERT 오류로 step1 실패 → step2 안 돎(제 해석, BZI 제약 확인 필요). step2 는 `LIMIT 1` · `GROUP BY` 라 겹쳐도 BZM 은 한 줄 |
| 5 | step1 이 자정을 넘겨 끝남 | step2 가 '오늘'을 다시 계산하면 날짜가 달라질 수 있음 — 단, `currDt` 를 넘기면 같은 날짜를 씀(파라미터가 없을 때만 문제, 제 해석) |
| 6 | cron 이 비어 있음 | 안 돎 |

### 5-3. 코드에서 본 문제 (관리자 화면 범위 밖 — 참고)

| # | 문제 | 영향 |
|---|---|---|
| 1 | 이름 혼선: `AVG_EXRT` = 배치 '매매', 엔티티 '평균', 화면 '기준환율' | 명세 · 화면 이름을 하나로 정해야 함 |
| 2 | 업무 '매입환율' 칸에도 `leveragePrice`(매매)를 넣음 | `purchasePrice`(매입)는 받기만 하고 안 씀 — 의도인지 확인 필요 |
| 3 | `findExchangeRate`: 그날 환율이 없으면 그 날짜 직전이 아니라 **전체에서 가장 최근** 환율을 씀 | 과거 공휴일 날짜로 계산하면 오늘 환율이 들어갈 수 있음(제 해석) |

---

## 6. 확인 · 결정 필요 목록

| # | 무엇 | 누구 |
|---|---|---|
| 1 | 조회: 기간 + 통화 유지(새 API 1개) / 날짜 하나(AS-IS) | 남주 |
| 2 | 칸 이름: '기준환율(원)'(AS-IS) / '매매기준율(원)'(지금 목업) / 다른 이름 | 남주 · 현업 |
| 3 | 칸 구성 · 소수 자리: AS-IS 처럼 통화명 · 통화단위 · 기준환율, 소수 7자리까지 | 남주 |
| 4 | 실제 통화 목록(PM0022) · JPY 가 100엔 단위인지(`value.title`) | 백엔드 · DB |
| 5 | 적용 통화가 늘 원화인지 | DB |
| 6 | `BZI_EXRT` 겹침 금지 제약 여부(같은 날 재실행 때) | 백엔드 · DB |
