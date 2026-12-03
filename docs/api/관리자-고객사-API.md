# 관리자 > 거래처 · 환율 조회 > [고객사] — API · 테이블 · 배치 (AS-IS → TO-BE)

> 작성 2026.12.03 · 근거 소스(모두 `Documents/` 아래)
> - 화면: `base-front/src/views/admin/client/ClientManagement.vue`, 모델 `base-front/src/components/biz/classes/Client.ts`
> - 백엔드: `base-biz-basis/.../core/company/` — `rest/ClientsCompanyController.java` · `ClientsCompanyLogic.java` · `dto/ClientsCompanySpecification.java` · `model/ClientsCompany.java` · `repository/ClientsCompanyRepository.java`
> - 배치: `base-batch/.../erp/cstco/job/BAS_0001_MI_Cstco_Job.java` · `resources/.../erp/ErpMapper.xml` · `resources/.../epis/BzmCstcoMapper.xml` · `.../serviceflow/cstco/job/BAS_0001_Serviceflow_Cstco_Job.java`
> - TO-BE 목업: `newmis/public/js/admin-asis-bp.js`(abpClientHtml) · `docs/rawdata/screens/admin-client.yaml`
>
> '(제 해석)' = 코드로 확인하지 못한 추정. '확인 필요' = 소스가 외부 라이브러리 · 설정 서버 · DB 에 있어 이 저장소로는 알 수 없음.

---

## 0. 한눈에

| 구분 | 결론 |
|---|---|
| 새 API | **없음** (조회 전용) |
| 목록 API `GET /clientsCompanies/searchClientsCompanies` | **바꿈** — ① 조회 조건 묶음 버그 수정(필수) ② 보내는 값: 여러 조건 함께 · 정렬 · size 선택 |
| 상세 API `GET /clientsCompanies/{id}` | **그대로** — 응답에 최종 수정일이 나오는지만 확인 |
| 테이블 | 변경 없음 (`MIS_BAS.BZM_CSTCO` 조회) |
| 배치 | 변경 없음. 다만 **2단계가 안 돌거나, 돌아도 반영이 안 되는 경우가 있음** → [5. 배치](#5-배치--2단계가-늘-도는-건-아님) |

---

## 1. 테이블

### 1-1. `MIS_BAS.BZM_CSTCO` — 고객사 (화면이 읽는 테이블)

엔티티 `ClientsCompany` · 시퀀스 `BZM_CSTCO_SG01`. **JSON 이름**은 엔티티 필드 이름 그대로(HAL 응답).

| 컬럼 | JSON | 화면 이름 | AS-IS 화면 | TO-BE 화면 |
|---|---|---|---|---|
| `ID` | `id` | 고객사ID (MIS 내부 번호) | 상세 | 상세 |
| `ERP_CSTCO_CD` | `erpCode` | ERP코드 | 상세 | 상세 · 목록(사업자번호 없을 때) · 조회 |
| `CSTCO_ID` | `custCoId` | 코드 | 목록 첫 칸 | 목록 첫 칸 · **상세 추가** |
| `CSTCO_NM` | `companyName` | 회사명 | 목록 · 상세 | 목록 · 상세 · 조회 · **정렬** |
| `CSTCO_RPSTR_NM` | `representativeName` | 대표자 | 목록 · 상세 | 같음 |
| `CSTCO_CRDT_GRD_RCID` | `creditRating` (공통코드 CI0035) | 신용등급 | 목록 · 상세 (`creditRating.value.name`) | 같음 |
| `BRNO` | `companyRegistrationNumber` | 사업자등록번호 | 목록 · 상세 · 조회 | 같음 |
| `BZTP_NM` | `businessTypeDistributionName` | 업종 | 목록 · 상세 · 조회 | 같음 |
| `BZCD_NM` | `businessConditionName` | 업태 | 목록 · 상세 | 같음 |
| `RELSCO_YN` | `relativeCompany` | 관계사여부 | 목록 · 상세 (Y/N) | 목록 '관계사' 표시 · 상세 예/아니오 |
| `CSTCO_ADDR` | `address.basicAddress` | 주소 | 목록 · 상세 | 같음 |
| `CSTCO_ZPCD` | `address.zipCode` | 우편번호 | 상세 | 같음 |
| `CSTCO_ADDR_DTL` | `detailAddress` | 상세주소 | ✕ | **상세 추가** |
| `ERP_PBL_DIV_RCID` | `erpPublicDivision` (CI0029) | 공공구분 | 목록 · 상세 (`erpPublicDivision.value.title`) | 같음 |
| `CRDLN_AMT` | `loanAmount` | 여신금액 | 상세 (숫자 그대로) | 상세 (쉼표 + 원) |
| `LAST_UPDT_DTM` | 확인 필요 (공통 부모 `AbstractEntity`) | 최종 수정일 | ✕ | **상세 추가** |
| `USE_YN` | `isUsed` | — | 조회 조건(`true` 만) | 같음 |
| `BZTP_DIV_RCID` | `businessTypeDistributionCode` (CI0018) | — | ✕ | ✕ |
| `PYMP_PAY_RCID` | `pricePaymentCode` (CI0028) | — | ✕ | ✕ |
| `NATN_RCID` | `nationCode` (CI0026) | — | ✕ | ✕ |
| `SMLA_DMFN_YN` | `isSimilarInn` | — | ✕ | ✕ |
| `CSTCO_ACNTG_NM` | `accountingName` | 회계명 | ✕ | ✕ (현업 확인) |
| `CSTCO_AFLC_NM` | `affiliateName` | 계열명 | ✕ | ✕ (현업 확인) |
| `FRST_RGSTR_RID` · `FRST_RGST_DTM` · `LAST_UPDTR_RID` | 확인 필요 (`AbstractEntity`) | — | ✕ | ✕ |

- **ID 3개는 서로 다른 값**: `id`(MIS 내부 번호) · `erpCode`(ERP) · `custCoId`(MIS 가 매기는 `CU` + 8자리, `ErpMapper.xml addCustCo` 의 `bzi_cstco_sg02`).
- 공통코드 연결 칸(`creditRating` 등)의 JSON 모양: `{ "ref": 공통코드ID, "value": { "id", "code", "name", "title", "level", "isDiscarded", "fullTitle" } }` (`Client.ts` 의 `CreditRating` 클래스).

### 1-2. 같이 쓰는 테이블

| 테이블 | 용도 |
|---|---|
| `MIS_BAS.BZI_CSTCO` | ERP 에서 받은 원본(인터페이스 테이블). 배치 1단계가 쓰고 2단계가 읽음. 시퀀스 `bzi_cstco_sg01`(ID) · `bzi_cstco_sg02`(CU 코드) |
| `MIS_BAS.BZM_CTGR` | 공통코드. 배치 2단계가 ERP 코드값 → 공통코드 ID 로 바꿀 때 씀: 업종 `CI0018` · 신용등급 `CI0035` · 공공구분 `CI0029` · 대금지급 `CI0028` · 국가 `CI0026` |
| 배치 관리(`BatchJobManagement`, 서비스 구분 `BAS`) | 배치 실행 주기(cron) · 파라미터. 관리자 [배치 / 스케줄] 화면의 Job 관리 값 |

---

## 2. API ① 고객사 목록 — `GET /clientsCompanies/searchClientsCompanies`

- 컨트롤러: `ClientsCompanyController.searchClientCompanies` → `ClientsCompanyLogic.searchClientCompanies`
- 같은 API 를 업무 화면 **「계약처 검색」 팝업**(`base-front/src/components/biz/BizBaseClientSearchPopup.vue`)도 씀 → 바꾸면 그 팝업도 함께 확인.

### 2-1. AS-IS request (query string, body 없음)

화면은 라디오로 **한 조건만** 골라 그 값만 채우고, 나머지 둘은 빈 값으로 보냄.

```http
GET /clientsCompanies/searchClientsCompanies
    ?companyName=한빛
    &companyRegistrationNumber=
    &businessTypeDistributionName=
    &page=0&size=20&sort=id,asc
```

| 파라미터 | 값 |
|---|---|
| `companyName` | 라디오 '회사명' 일 때만 |
| `companyRegistrationNumber` | 라디오 '사업자 등록번호' 일 때만. **백엔드가 ERP코드로도 찾음** |
| `businessTypeDistributionName` | 라디오 '업종' 일 때만 |
| `page` | 0부터 |
| `size` | 20 고정 |
| `sort` | `id,desc`. 회사명 검색어가 있을 때만 `id,asc` |

백엔드 검색 규칙(`ClientsCompanySpecification`): 회사명 = 부분 일치 · 대소문자 무시 / 사업자번호 · ERP코드 · 업종 = 부분 일치 · 대소문자 구분 / 늘 `isUsed = true`.

### 2-2. AS-IS response

HAL `PagedModel`. 줄마다 엔티티 전체 + `_links`.

```json
{
  "_embedded": {
    "clientsCompanies": [
      {
        "id": 1021,
        "erpCode": "100021",
        "custCoId": "CU00001021",
        "companyName": "한빛전자(주)",
        "representativeName": "김한빛",
        "companyRegistrationNumber": "2148110021",
        "businessTypeDistributionCode": { "ref": 501, "value": { "id": 501, "code": "CI0018.C26", "name": "…", "title": "…" } },
        "businessConditionName": "제조업",
        "businessTypeDistributionName": "전자부품 제조",
        "address": { "zipCode": "07326", "basicAddress": "서울특별시 영등포구 국제금융로 10" },
        "detailAddress": "원아이에프씨 21층",
        "creditRating": { "ref": 812, "value": { "code": "CI0035.AA", "name": "AA", "title": "…" } },
        "relativeCompany": false,
        "erpPublicDivision": { "ref": 77, "value": { "code": "CI0029.02", "title": "민간" } },
        "loanAmount": 5000000000.000,
        "pricePaymentCode": { "ref": 0, "value": null },
        "nationCode": { "ref": 0, "value": null },
        "isSimilarInn": false,
        "isUsed": true,
        "accountingName": null,
        "affiliateName": null,
        "_links": { "self": { "href": "…/clientsCompanies/1021" } }
      }
    ]
  },
  "page": { "size": 20, "totalElements": 4823, "totalPages": 242, "number": 0 }
}
```
값은 예시. 공통코드 `value` 안 칸은 `Client.ts` 기준이고, 실제 `code` 형식은 확인 필요.

- **사업자번호 바꿔치기**: `companyRegistrationNumber` 가 `null` 이거나 `"0000000000"` 이면 **백엔드가 `erpCode` 를 넣어 내려 줌**(`ClientsCompanyLogic` 마지막 for 문). 목록 API 에만 있고 상세 API 에는 없음.
- 화면은 `relativeCompany` → `'Y'/'N'`, `creditRating.value.name` → `creditRatingName` 으로 바꿔 씀(프론트에서).

### 2-3. AS-IS 버그 — TO-BE 전에 고쳐야 함 (필수)

```java
// ClientsCompanyLogic.searchClientCompanies (AS-IS)
spec = spec.and(likeCompanyRegistrationNumber(x)).or(likeErpCode(x));
```
`.or()` 가 그때까지 쌓인 조건 **전체**에 걸려서 이렇게 됨:
`(사용중 AND 회사명 AND 사업자번호) OR ERP코드 [AND 업종]`
→ ERP코드가 맞으면 **사용 안 하는 고객사 · 회사명이 다른 고객사도 나옴**. AS-IS 는 한 조건만 보내서 잘 안 드러났지만, TO-BE 는 여러 조건을 함께 보내므로 바로 문제가 됨.

```java
// TO-BE — 괄호 묶기
if (!StringUtils.isEmpty(companyRegistrationNumber)) {
    spec = spec.and(
        ClientsCompanySpecification.likeCompanyRegistrationNumber(companyRegistrationNumber)
            .or(ClientsCompanySpecification.likeErpCode(companyRegistrationNumber)));
}
// 결과: 사용중 AND 회사명 AND (사업자번호 OR ERP코드) AND 업종
```

### 2-4. TO-BE request

**파라미터 이름은 그대로.** 바뀌는 건 '여러 개를 함께 보냄' · 정렬 · size 입니다.

```http
GET /clientsCompanies/searchClientsCompanies
    ?companyName=한빛
    &companyRegistrationNumber=2148110021
    &businessTypeDistributionName=전자
    &page=0&size=50&sort=companyName,asc&sort=id,asc
```

| 파라미터 | AS-IS | TO-BE |
|---|---|---|
| `companyName` | 라디오로 골랐을 때만 | 회사명 칸 값(비면 빈 값) |
| `companyRegistrationNumber` | 라디오로 골랐을 때만 | '사업자등록번호 · ERP코드' 칸 값. **프론트가 하이픈을 빼고 보냄**(DB 는 숫자 10자리, 화면 입력은 `214-81-10021` 도 허용) |
| `businessTypeDistributionName` | 라디오로 골랐을 때만 | 업종 칸 값 |
| 세 값의 관계 | 늘 하나만 채움 | **여러 개 함께 · 모두 맞는 것(AND)**. 사업자번호 칸 안에서만 사업자번호 OR ERP코드 |
| `page` | 0부터 | 같음 |
| `size` | 20 고정 | **20 · 50 · 100** (기본 20) |
| `sort` | `id,desc` / `id,asc` | **`companyName,asc` + `id,asc`** (회사명 가나다순 · 같은 이름이면 먼저 등록된 것 먼저 — 두 번째 정렬). 백엔드 변경 없음 — `Pageable` 이 받음 |

### 2-5. TO-BE response

**AS-IS 와 같음 — 칸을 더하거나 뺄 필요 없음.** 화면이 새로 쓰는 값은 이미 응답에 있음.

| 화면에서 새로 쓰는 값 | 응답 칸 | 변경 |
|---|---|---|
| 사업자번호가 없으면 ERP코드 + 'ERP코드' 표시 | `companyRegistrationNumber` · `erpCode` | 없음. 프론트가 `companyRegistrationNumber === erpCode` 이면 'ERP코드' 로 표시 (바꿔치기는 백엔드가 이미 함) |
| 페이지 이동 · 'N개씩 보기' · 건수 | `page.totalElements` · `page.totalPages` · `page.number` | 없음 |

> 선택(권장 아님): 목록 응답이 엔티티 전체라 무겁습니다. 줄이려면 목록용 projection(목록 칸만)을 둘 수 있지만, 「계약처 검색」 팝업이 같은 응답을 쓰므로 이번 범위에서는 그대로 둡니다.

---

## 3. API ② 고객사 상세 — `GET /clientsCompanies/{id}`

- Spring Data REST 기본 단건 조회(`ClientsCompanyRepository` 에 `@RepositoryRestResource`). `{id}` = 목록 응답의 `id`.

### 3-1. AS-IS request

```http
GET /clientsCompanies/1021
```

### 3-2. AS-IS response

목록 한 줄과 같은 엔티티 JSON + `_links`. **사업자번호 바꿔치기 없음**(원래 값 그대로 — `null` · `"0000000000"` 가능).

```json
{
  "id": 1021, "erpCode": "100021", "custCoId": "CU00001021", "companyName": "한빛전자(주)",
  "representativeName": "김한빛", "companyRegistrationNumber": "2148110021",
  "creditRating": { "ref": 812, "value": { "name": "AA" } },
  "businessConditionName": "제조업", "businessTypeDistributionName": "전자부품 제조",
  "relativeCompany": false,
  "address": { "zipCode": "07326", "basicAddress": "서울특별시 영등포구 국제금융로 10" },
  "detailAddress": "원아이에프씨 21층",
  "erpPublicDivision": { "ref": 77, "value": { "title": "민간" } },
  "loanAmount": 5000000000.000,
  "…": "나머지 엔티티 칸",
  "_links": { "self": { "href": "…/clientsCompanies/1021" } }
}
```

AS-IS 화면이 쓰는 값은 13개입니다: 회사명 · ERP코드 · 고객사ID(`id`) · 대표자 · 신용등급 · 사업자등록번호 · 업태 · 업종 · 관계사여부 · 주소 · 우편번호 · 공공구분 · 여신금액.

### 3-3. TO-BE request

같음.

```http
GET /clientsCompanies/1021
```

### 3-4. TO-BE response

**같음.** 다만 최종 수정일이 응답에 있는지 확인해야 합니다.

| TO-BE 상세에 새로 보이는 값 | 응답 칸 | 변경 |
|---|---|---|
| 코드 | `custCoId` | 없음 (이미 있음 — AS-IS 상세는 안 보여 줬을 뿐) |
| 상세주소 | `detailAddress` | 없음 (이미 있음) |
| 최종 수정일 | `LAST_UPDT_DTM` → 공통 부모 `AbstractEntity`(외부 라이브러리 `com.sk.mis.kernel.ddd`) | **확인 필요** — 응답에 나오면 그 이름을 씀. 안 나오면 응답에 추가(예: `lastUpdatedAt`, `yyyy-MM-dd HH:mm`) |
| 사업자등록번호가 없을 때 '없음' | `companyRegistrationNumber` 가 `null` · `""` · `"0000000000"` | 없음 (프론트가 판단) |

TO-BE 상세 16개 = AS-IS 13개 + 코드 · 상세주소 · 최종 수정일.

---

## 4. 화면이 안 쓰는 고객사 API (참고)

| API | 내용 | TO-BE |
|---|---|---|
| `GET /clientsCompanies/search/findAllBy` | 전체 목록(사용 안 함 포함 · 페이징 없음) | 안 씀 |
| `GET /clientsCompanies?…` (Spring Data REST 목록 + Querydsl 조건: 회사명 · 대표자 · 사업자번호 · 업종 · 주소 · 상세주소) | 기본 목록 | 안 씀 — `isUsed` · ERP코드 조건이 없어 목록 API 로 부적합 |
| `findFirstByErpCode` | ERP코드로 한 건 | 화면은 안 씀 (다른 서비스용으로 보임 — 제 해석) |

---

## 5. 배치 — 2단계가 늘 도는 건 아님

### 5-1. 흐름

```
ERP 고객 마스터
  │  ① Job bas_0001_mi_cstco_job — step1 (BAS_0001_MI_Cstco_Job)
  │     erpClientCompanyService.selectClientCompanyList()  ← 외부 라이브러리(integration-external-erp-core)
  │     줄마다: UPDATE BZI_CSTCO WHERE ERP_CUST_CO_CD = ?  → 0건이면 INSERT (ErpMapper.xml modifyCustCo / addCustCo)
  ▼
MIS_BAS.BZI_CSTCO
  │  ① 같은 Job — step2  (step1 이 COMPLETED 일 때만)
  │     INSERT … SELECT FROM BZI_CSTCO WHERE DATE_TRUNC('day', LAST_UPDT_DTM) = 오늘
  │     ON CONFLICT (ID) DO UPDATE  (BzmCstcoMapper.xml upsertBzmCstco)
  │     ERP 코드값 → BZM_CTGR 공통코드 ID, USE_DS_CD='X' → USE_YN=false
  │     (hasUpdatedData 또는 force-event 이면) ClientsCompanyProxyUpdate 이벤트 → 다른 서비스가 고객사 캐시를 다시 읽음 (제 해석)
  ▼
MIS_BAS.BZM_CSTCO  ← 관리자 화면 · 업무 화면이 읽음
  │  ② 별도 Job bas_0001_Serviceflow_cstco_job (BAS_0001_Serviceflow_Cstco_Job)
  │     CSTCO_ID LIKE 'CU%' 이고 최근 1일(daysAgo=1) 안에 바뀐 줄 → 1000건씩 POST (fullDataYn=true 면 전체)
  ▼
Serviceflow(Salesforce)
```

- **실행 주기**: 코드의 `@Scheduled` 는 모두 주석 처리돼 있음. 주기는 **DB 배치 관리(서비스 구분 `BAS`)의 cron** 으로 정함(`BatchBaseController.init` → `getBatchJobSchedulerConfig`). cron 이 비어 있으면 자동 실행 안 됨.
- **수동 실행**: `GET /bas_0001_mi_cstco_job` (`BAS_0001_MI_Cstco_Controller.runJob`). 실행할 때마다 시각을 파라미터로 넣어 늘 새 실행.

### 5-2. 2단계가 안 돌거나, 돌아도 반영이 안 되는 경우

| # | 경우 | 결과 | 근거 |
|---|---|---|---|
| 1 | **step1 실패** (ERP 호출 오류 · DB 오류 · 중간 줄에서 예외) | Job FAILED → **step2 안 돎** → 화면(BZM)에 반영 안 됨. step1 은 tasklet 이라 한 트랜잭션으로 묶여 BZI 쓰기도 되돌려질 것으로 보임(제 해석) | `.on("COMPLETED").to(step2)` |
| 2 | **step1 이 받은 게 0건** | step1 은 COMPLETED → **step2 는 돎**. 오늘 바뀐 BZI 줄이 없으면 반영할 것도 없음. 이벤트는 안 나감(force-event 가 아니면) | `response is empty` 로그 후 FINISHED |
| 3 | **step1 과 step2 가 다른 날에 끝남** (자정 직전 시작 · 오래 걸림) | step1 이 어제 날짜로 고친 BZI 줄은 step2 조건 `LAST_UPDT_DTM = 오늘` 에 안 걸려 **BZM 에 반영 안 됨(누락)**. 다음 날 ERP 가 같은 줄을 다시 주지 않으면 계속 빠짐 | `BzmCstcoMapper.xml` WHERE 절 |
| 4 | **실패한 날 다음 날 다시 돌림** | 3과 같음 — 실패한 날 BZI 에 들어간 줄은 다음 날 step2 에 안 걸림. ERP 서비스가 '바뀐 것만' 주는지 '전체'를 주는지에 따라 누락 여부가 갈림(외부 라이브러리 — 확인 필요) | 같음 |
| 5 | **cron 이 비어 있음 · 스케줄러 꺼짐** | 둘 다 안 돎 | `getBatchJobSchedulerConfig` |
| 6 | **②(Salesforce) Job 이 ① 보다 먼저 돎** | 오늘 바뀐 고객사가 그날 Salesforce 로 안 가고, 다음 날(최근 1일 조건) 감 | `serviceflowCstcoMapper.xml` |

### 5-3. 배치 코드에서 본 문제 (TO-BE 에서 손볼지 결정 필요)

| # | 문제 | 영향 |
|---|---|---|
| 1 | `hasUpdatedData = false` 가 **Job 을 처음 만들 때(서버 시작 때) 한 번만** 실행됨. 한 번 `true` 가 되면 서버를 다시 켤 때까지 `true` | 받은 게 없는 날에도 **매번 고객사 이벤트가 나감**(다른 서비스가 쓸데없이 캐시를 다시 읽음 — 제 해석) |
| 2 | 사업자번호 `0000000000` 규칙(ERP코드가 `000090` · `000091` 로 시작)이 **INSERT 에만** 있고 UPDATE 에는 없음 | 그런 고객사가 ERP 에서 한 번 고쳐지면 BRNO 가 ERP 원래 값(빈 문자열일 수 있음)으로 바뀜. 빈 문자열 `""` 은 목록 API 의 바꿔치기 조건(`null` · `"0000000000"`)에 안 걸려 **목록에 사업자번호가 빈 칸으로 나옴**(제 해석) |
| 3 | step2 의 '오늘 바뀐 것만' 조건 | 5-2 의 3 · 4번 누락. '마지막 성공 실행 이후 바뀐 것'으로 바꾸면 누락이 없어짐(제안) |
| 4 | `force-event` 값은 설정 서버에 있음 | 이 저장소로는 값 확인 불가 |

---

## 6. 확인 필요 목록

| # | 무엇 | 누구 |
|---|---|---|
| 1 | 상세 응답에 최종 수정일(`LAST_UPDT_DTM`)이 나오는지 · JSON 이름 | 백엔드 (`AbstractEntity`) |
| 2 | ERP 서비스 `selectClientCompanyList()` 가 '바뀐 것만' 주는지 '전체'를 주는지 | 백엔드 · 연동 담당 |
| 3 | 배치 관리 DB 의 `bas_0001_mi_cstco_job` · `bas_0001_Serviceflow_cstco_job` cron (몇 시에, 어느 쪽이 먼저) | 운영 |
| 4 | 공통코드 `value.code` 실제 형식(예: `CI0035.AA`) | 백엔드 · DB |
| 5 | 회계명 · 계열명을 화면에 넣을지 | 현업 |
