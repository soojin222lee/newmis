# 관리자 > 거래처 · 환율 조회 > [협력사] — API · 테이블 · 배치 (AS-IS → TO-BE)

> 작성 2026.12.03 · TO-BE 결정 반영(목록 칸 · 상세 칸 · 업종 분류)
> 근거 소스(모두 `Documents/` 아래)
> - 화면: `base-front/src/views/admin/partner/PartnerManagement.vue`, 모델 `base-front/src/components/biz/classes/Partner.ts`
> - 백엔드: `base-biz-basis/.../core/company/` — `model/PartnersCompany.java` · `repository/PartnerCompanyRepository.java` · `rest/PartnersCompanyController.java`
> - 배치: `base-batch/.../epis/cprtco/cprtco/job/BAS_0001_MI_Cprtco_Job.java` · `resources/db/mariadb/integration.external.epis/BizPtnBatchMapper.xml`(selCI0040) · `resources/db/postgresql/base.batch/epis/CprtcoMapper.xml` · `.../epis/BzmCprtcoMapper.xml`
> - TO-BE 목업: `newmis/public/js/admin-asis-bp.js`(abpCols · abpPtNameCell · abpDetail) · `docs/rawdata/screens/admin-partner.yaml`
> - 요약본: [관리자-협력사-API-요약.md](관리자-협력사-API-요약.md)
>
> '(제 해석)' = 코드로 확인하지 못한 추정. '확인 필요' = 외부 라이브러리 · 설정 서버 · DB 에 있어 이 저장소로는 알 수 없음.

---

## 0. 한눈에

| 구분 | 결론 |
|---|---|
| 새 API | **없음** (조회 전용) |
| 목록 API `GET /partnersCompanies` | **그대로 — 백엔드 수정 없음.** 프론트가 보내는 값만 바뀜(여러 조건 함께 · 정렬 · size) |
| 상세 API `GET /partnersCompanies/{id}` | **그대로 — 백엔드 수정 없음.** 프론트가 읽는 칸만 바뀜. 최종 수정일 응답 여부만 확인 |
| 테이블 | 변경 없음 (`MIS_BAS.BZM_CPRTCO` 조회) |
| TO-BE 화면 결정 (12/03) | 목록: 회사명 약어 · 신용등급 **숨김**(AS-IS 와 같음) + 회사명 옆 **'거래 불가' · '사업 종료'** 표시 / 상세: **상세주소 · 거래 가능 여부 · 사업 종료 여부 · 최종 수정일 추가**, **업종 대 · 중 · 소분류코드 뺌** (15 → 16개) |
| AS-IS 화면 버그 | 관계사여부 늘 N · 상세 신용등급 코드 원문 → TO-BE 프론트에서 고침 (업종 대/중/소분류 늘 빈칸은 칸을 빼서 해결) |
| 배치 | 변경 없음. 다만 **신용등급을 채우는 배치가 없음** · 이틀 이상 멈추면 변경 누락 등 → [5. 배치](#5-배치) |

고객사와 다른 점: 고객사는 직접 만든 검색 API(`searchClientsCompanies`)를 쓰고, 협력사는 **Spring Data REST 기본 목록 + Querydsl 조건**을 씁니다. 그래서 조건 버그가 없고, ERP코드로 함께 찾는 기능 · 사업자번호 바꿔치기도 없습니다.

---

## 1. 테이블

### 1-1. `MIS_BAS.BZM_CPRTCO` — 협력사 (화면이 읽는 테이블)

엔티티 `PartnersCompany` · 시퀀스 `BZM_CPRTCO_SG01`. JSON 이름은 엔티티 필드에서 나옴(Lombok getter 기준 — 필드 `IsRelativeCompany` → JSON `isRelativeCompany`).

| 컬럼 | JSON | 화면 이름 | AS-IS 화면 | TO-BE 화면 |
|---|---|---|---|---|
| `ID` | `id` | (MIS 내부 번호) | ✕ (상세 조회 키) | ✕ (같음) |
| `CPRTCO_CD` | `code` | 코드 · 협력사코드 | 목록 · 상세 | 같음 |
| `IF_CPRTCO_ID` | `interfaceId` | (구매 시스템 ID, `VE000`+순번) | ✕ | ✕ |
| `CPRTCO_NM` | `companyName` | 회사명 | 목록 · 상세 · 조회 | 같음 + **정렬** + 옆에 거래 불가 · 사업 종료 표시 |
| `CPRTCO_ABBR_NM` | `abbreviationName` | 회사명 약어 | 상세 (목록 숨김) | 같음 (목록 숨김) |
| `CPRTCO_RPSTR_NM` | `representativeName` | 대표자 | 목록 · 상세 | 같음 |
| `CPRTCO_CRDT_GRD_RCID` | `creditRating` | 신용등급 | 상세 (목록 숨김) | 같음 (목록 숨김). 값이 늘 비어 있을 수 있음(5-3 #1) |
| `BRNO` | `companyRegistrationNumber` | 사업자등록번호 | 목록 · 상세 · 조회 | 같음 |
| `BZTP_CLF_RCID` | `businessTypeDistributionCode` (공통코드 ER0104 소분류) | 업종 대/중/소분류코드 | 상세 — **늘 빈칸**(버그) | **뺌** |
| `BZTP_NM` | `businessTypeDistributionName` | 업종 | 목록 · 상세 · 조회 | 같음 |
| `BZCD_NM` | `businessCondition` | 업태 | 목록 · 상세 | 같음 |
| `CPRTCO_URL` | `companyUrl` | URL | 상세 | 같음 |
| `RELSCO_YN` | `isRelativeCompany` | 관계사여부 | 목록 · 상세 — **늘 N**(버그, 제 해석) | 같음 (버그 고침) |
| `CPRTCO_ADDR` | `address.basicAddress` | 주소 | 목록 · 상세 | 같음 |
| `CPRTCO_ZPCD` | `address.zipCode` | 우편번호 | 상세 | 같음 |
| `CPRTCO_DTL_ADDR` | `detailAddress` | 상세주소 | ✕ | **상세 추가** |
| `TRD_PSBL_YN` | `isTradePosibility` | 거래 가능 여부 | ✕ | **추가** — 목록 회사명 옆 '거래 불가'(false 일 때) + 상세 |
| `BIZ_END_YN` | `isBusinessEnded` | 사업 종료 여부 | ✕ | **추가** — 목록 회사명 옆 '사업 종료'(true 일 때) + 상세 |
| `LAST_UPDT_DTM` | 확인 필요 (공통 부모 `AbstractEntity`) | 최종 수정일 | ✕ | **상세 추가** |
| `USE_YN` | `isUsed` | — | 조회 조건(`true` 만) | 같음 |
| 그 밖 (`CPRTCO_SVC_RCID` 거래 유형 · 대표 전화 · 팩스 · 이메일 · 대표자 연락처 · `CPRTCO_DIV_RCID` · `CORP_DIV_RCID` · `CORP_NO` · `ESTBL_DT` · `natn_rcid` · `FRST_RGST_YR` · `ENTP_SHPE_RCID` · `RGST_RSN_RCID` · `SPCF_RELSCO_YN`) | 엔티티 필드 | — | ✕ | ✕ (더 넣지 않기로 함) |

- 공통코드 연결 칸 JSON 모양: `{ "ref": 공통코드ID, "value": { "id", "code", "name", "title", ... } }`.

### 1-2. 같이 쓰는 테이블

| 테이블 | 용도 |
|---|---|
| 구매 시스템(EPIS, MariaDB) 뷰 `ERMS_BASIC_INFO_PARTNERS_VW` | 원본. 배치 step1 이 읽음 |
| `MIS_BAS.BZI_CPRTCO` | 받은 원본(인터페이스 테이블). 키 `BIZ_PTN_ID` · 시퀀스 `bzi_cprtco_sg01` |
| `MIS_BAS.BZM_CTGR` | 공통코드. 협력사 구분 `ER0044` · 거래 유형 `협력사_서비스_코드` · 업종 소분류 `ER0104` · 법인 구분 `CI0031` · 국가 `CI0026` · 기업 형태 `CI0033` · 등록 사유 `ER0070` |
| `mis_bas.bzi_cprtco_crdt_evl_grd` | 협력사 신용평가등급(별도 배치 `bas_0001_mi_cprtcocrdtevlgrd_job`). **BZM_CPRTCO 신용등급으로 옮기는 코드는 없음** |
| 배치 관리(`BatchJobManagement`, 서비스 구분 `BAS`) | 실행 주기(cron) |

---

## 2. API ① 협력사 목록 — `GET /partnersCompanies`

- Spring Data REST 기본 목록(`PartnerCompanyRepository` — `QuerydslPredicateExecutor` + `customize` 조건). 직접 만든 컨트롤러 메서드 없음.
- 같은 API 를 업무 화면 **「협력사 검색」 팝업**(`BizBasePartnerSearchPopup.vue`)도 씀 — 백엔드를 안 바꾸므로 영향 없음.

### 2-1. AS-IS request (query string, body 없음)

라디오로 **한 조건만** 골라 그 파라미터 하나만 보냄. 회사명은 값 그대로, 사업자번호 · 업종은 `contains(값)` 으로 감싸 보냄(`getSearchParams`).

```http
GET /partnersCompanies?companyName=코드웨이브&isUsed=true&page=0&size=20&sort=id,desc
GET /partnersCompanies?companyRegistrationNumber=contains(2208830011)&isUsed=true&page=0&size=20&sort=id,desc
```

| 파라미터 | 뜻 · 백엔드 처리(`customize`) |
|---|---|
| `companyName` | 회사명 부분 일치 · 대소문자 무시 (`containsIgnoreCase`) |
| `companyRegistrationNumber` | `contains(값)` → 부분 일치 (`ExpressionProviderFactory` — 외부 라이브러리) |
| `businessTypeDistributionName` | `contains(값)` → 부분 일치 |
| `isUsed` | `true` 고정 — 사용 중만 (Querydsl 기본 같음 비교) |
| `page` / `size` / `sort` | 0부터 / 20 고정 / `id,desc` |

### 2-2. AS-IS response

HAL `PagedModel`. 줄마다 엔티티 전체 + `_links`.

```json
{
  "_embedded": {
    "partnersCompanies": [
      {
        "id": 5011,
        "interfaceId": "VE00005011",
        "code": "P30011",
        "companyName": "코드웨이브(주)",
        "abbreviationName": "코드웨이브",
        "representativeName": "이코드",
        "companyRegistrationNumber": "2208830011",
        "creditRating": { "ref": null, "value": null },
        "businessTypeDistributionCode": { "ref": 9120, "value": { "code": "ER0104.J620", "name": "…" } },
        "businessCondition": "서비스업",
        "businessTypeDistributionName": "소프트웨어 개발",
        "companyUrl": "www.codewave.example",
        "address": { "zipCode": "13494", "basicAddress": "경기도 성남시 분당구 판교로 235" },
        "detailAddress": "판교세븐벤처밸리 3층",
        "isRelativeCompany": false,
        "isTradePosibility": true,
        "isBusinessEnded": false,
        "isUsed": true,
        "...": "그 밖의 엔티티 칸 전체 (연락처 포함)",
        "_links": { "self": { "href": ".../partnersCompanies/5011" } }
      }
    ]
  },
  "page": { "size": 20, "totalElements": 3120, "totalPages": 156, "number": 0 }
}
```
값은 예시. 공통코드 `value.code` 형식은 확인 필요.

- AS-IS 화면은 `relativeCompany` 를 읽어 Y/N 으로 바꾸는데 **응답 이름은 `isRelativeCompany`** → 늘 `'N'`(제 해석, Jackson 기본 이름 규칙 기준).
- 신용등급: 목록은 `creditRating.value.code` 를 `.` 로 잘라 뒤만 씀(칸은 숨김).

### 2-3. TO-BE request

**파라미터 이름 · `contains()` 형식은 같음. 백엔드 수정 없음.**

```http
GET /partnersCompanies?companyName=코드&companyRegistrationNumber=contains(22088)&businessTypeDistributionName=contains(소프트웨어)&isUsed=true&page=0&size=50&sort=companyName,asc&sort=id,asc
```

| 파라미터 | AS-IS | TO-BE |
|---|---|---|
| 세 조건 | 하나만 보냄 | **여러 개 함께 · 모두 맞는 것만(AND)** — Querydsl 이 원래 AND 로 묶음 |
| `companyRegistrationNumber` | `contains(입력값)` | `contains(하이픈 뺀 값)` |
| `size` | 20 고정 | **20 · 50 · 100** |
| `sort` | `id,desc` | **`companyName,asc` + `id,asc`** (회사명 가나다순 · 같은 이름이면 먼저 등록된 것 먼저 — 두 번째 정렬) |

> 목업에는 아직 페이지 이동 · 정렬 · 하이픈 처리가 없음(목업 4건). 고객사와 맞출지는 별도로 정함.

### 2-4. TO-BE response

**AS-IS 와 같음 (칸 추가 · 삭제 없음).** 프론트가 읽는 칸만 바뀜.

| TO-BE 목록 | 읽는 칸 | 변경 |
|---|---|---|
| 칸: 코드 · 회사명 · 대표자 · 사업자등록번호 · 업종 · 업태 · 관계사여부 · 주소 | `code` · `companyName` · `representativeName` · `companyRegistrationNumber` · `businessTypeDistributionName` · `businessCondition` · `isRelativeCompany` · `address.basicAddress` | 없음. 관계사는 **`isRelativeCompany`** 로 읽음(AS-IS 버그 고침) |
| 회사명 옆 '거래 불가' | `isTradePosibility === false` | 없음 (이미 옴) |
| 회사명 옆 '사업 종료' | `isBusinessEnded === true` | 없음 (이미 옴) |
| 페이지 · 건수 | `page.*` | 없음 |

---

## 3. API ② 협력사 상세 — `GET /partnersCompanies/{id}`

### 3-1. AS-IS request

```http
GET /partnersCompanies/5011
```
`{id}` = 목록 응답의 `id`.

### 3-2. AS-IS response

목록 한 줄과 같은 엔티티 JSON + `_links`. AS-IS 화면이 쓰는 값은 15개입니다: 회사명 · 협력사코드 · 회사명약어 · 대표자 · 신용등급 · 사업자등록번호 · 업종대/중/소분류코드 · 업태 · 업종 · URL · 관계사여부 · 주소 · 우편번호.

그중 3개가 응답과 맞지 않습니다.

| AS-IS 화면이 읽는 칸 | 실제 응답 | 결과 |
|---|---|---|
| `businessTypeDistributionCode1/2/3` | **없음** (엔티티에서 주석 처리, 소분류 연결값 `businessTypeDistributionCode` 하나만 있음) | 업종 대/중/소분류가 **늘 빈칸** |
| `creditRating.value.code` | 코드 원문(`공통코드.값` 형식) | 목록처럼 자르지 않아 **앞 코드까지 다 보임** |
| `relativeCompany` | `isRelativeCompany` | 관계사여부 **늘 N** (제 해석) |

### 3-3. TO-BE request

같음.

```http
GET /partnersCompanies/5011
```

### 3-4. TO-BE response

**AS-IS 와 같음 (백엔드 수정 없음).** 최종 수정일만 확인 필요.

TO-BE 상세 16개 = AS-IS 15개 − 업종 대/중/소분류코드 3개 + 아래 4개.

| TO-BE 상세 값 | 응답 칸 | 할 일 |
|---|---|---|
| 관계사여부 | `isRelativeCompany` | 프론트만 수정 |
| 신용등급 | `creditRating.value.name` | 프론트만 수정. 값이 늘 비어 있는지 DB 확인 필요(채우는 배치가 없음) |
| 업종 대/중/소분류코드 | — | **뺌** (AS-IS 에서도 늘 빈칸, 코드만으로는 뜻을 알기 어려움 — 업종명으로 충분) |
| 상세주소 | `detailAddress` | 없음 (이미 옴) |
| 거래 가능 여부 · 사업 종료 여부 | `isTradePosibility` · `isBusinessEnded` | 없음 (이미 옴). 화면은 예 / 아니오 |
| 최종 수정일 | `LAST_UPDT_DTM` (공통 부모 `AbstractEntity`) | **확인 필요** — 응답에 나오면 그 이름을 씀. 없으면 추가(예: `"lastUpdatedAt": "2026-11-27 03:05"`) |

---

## 4. 화면이 안 쓰는 협력사 API (참고)

| API | 내용 |
|---|---|
| `GET /partnersCompanies/search/findAllBy` | 전체 목록(페이징 없음) — 안 씀 |

---

## 5. 배치

### 5-1. 흐름

```
구매 시스템(EPIS) 뷰 ERMS_BASIC_INFO_PARTNERS_VW
  │  Job bas_0001_mi_cprtco_job — step1 (BAS_0001_MI_Cprtco_Job)
  │    selCI0040: 등록일 또는 수정일이 '어제 이후'인 줄 (특정 코드 8개 제외)
  │    줄마다 UPDATE BZI_CPRTCO WHERE BIZ_PTN_ID = ? → 0건이면 INSERT
  ▼
MIS_BAS.BZI_CPRTCO
  │  step3 (step1 이 COMPLETED 일 때만. 전체를 다시 받는 step2 는 주석 처리)
  │    ① (hasUpdatedData 또는 force-event 이면) PartnerCompanyProxyUpdate 이벤트
  │    ② upsertBzmCprtco: BZI_CPRTCO **전체** → BZM_CPRTCO, ON CONFLICT (ID) DO UPDATE
  │       TRD_PSBL_YN · USE_YN 은 'Y' → true, 'N' → false, 그 밖 → NULL
  ▼
MIS_BAS.BZM_CPRTCO  ← 관리자 화면 · 업무 화면
```
- 실행 주기: DB 배치 관리의 cron(코드의 `@Scheduled` 는 주석). 수동 실행 `GET /bas_0001_mi_cprtco_job`.
- 고객사와 달리 step3 은 **날짜 조건 없이 BZI 전체**를 옮김 → '1 · 2단계가 다른 날 끝나서 누락'은 없음.

### 5-2. step3 이 안 돌거나 반영이 안 되는 경우

| # | 경우 | 결과 |
|---|---|---|
| 1 | step1 실패 (구매 DB 연결 · 쿼리 오류) | step3 안 돎 → 반영 안 됨 |
| 2 | step1 이 받은 게 0건 | step3 은 돎 — BZI 전체를 다시 옮김(바뀐 것 없음). 이벤트는 force-event 가 아니면 안 나감 |
| 3 | **이틀 이상 안 돌았음** (실패 · cron 꺼짐 · 서버 중단) | step1 은 '어제 이후' 바뀐 것만 가져오므로 **그 전에 바뀐 협력사는 영영 안 들어옴**. 전체를 다시 받는 step2(`addType='ALL'`)는 주석 처리돼 있음 |
| 4 | cron 이 비어 있음 | 안 돎 |

### 5-3. 배치 코드에서 본 문제 (TO-BE 에서 손볼지 결정 필요)

| # | 문제 | 영향 |
|---|---|---|
| 1 | **신용등급 `CPRTCO_CRDT_GRD_RCID` 를 채우는 코드가 없음** — `BzmCprtcoMapper` INSERT · UPDATE 목록에 이 컬럼이 없고, 신용평가등급 배치는 `bzi_cprtco_crdt_evl_grd` 에만 씀 | 협력사 신용등급이 **늘 비어 있을 가능성**(제 해석 — DB 에서 다른 경로로 채웠는지 확인 필요). AS-IS 목록에서 신용등급 칸을 숨긴 이유일 수 있음 |
| 2 | step3 이 **이벤트를 먼저 보내고 표 반영(upsert)을 나중에** 함 | 이벤트를 받은 서비스가 바로 다시 읽으면 **반영 전 값**을 읽을 수 있음(제 해석) |
| 3 | `hasUpdatedData = false` 가 서버 시작 때 한 번만 실행 (고객사와 같음) | 한 번 `true` 가 되면 받은 게 없어도 매번 이벤트가 나감 |
| 4 | selCI0040 조건 `등록일>=어제 OR 수정일>=어제 AND 코드 NOT IN (…)` — 괄호 없음 | SQL 은 AND 가 먼저라 **어제 등록된 협력사는 제외 코드여도 들어옴**(제 해석) |
| 5 | `USE_YN` · `TRD_PSBL_YN` 이 Y/N 이 아니면 `NULL` | `USE_YN` 이 NULL 이면 `isUsed=true` 조건에 안 걸려 목록에서 빠짐. `TRD_PSBL_YN` 이 NULL 이면 화면은 '거래 불가' 표시 없이 상세에 빈칸(제 해석) |

---

## 6. 확인 필요 목록

| # | 무엇 | 누구 |
|---|---|---|
| 1 | 협력사 신용등급이 실제 DB 에 들어 있는지 | 백엔드 · DB |
| 2 | 응답 JSON 의 관계사 칸 이름이 정말 `isRelativeCompany` 인지 (Jackson 설정) | 백엔드 |
| 3 | 최종 수정일 응답 여부 · 이름 (`AbstractEntity`) | 백엔드 |
| 4 | 배치 관리 DB 의 `bas_0001_mi_cprtco_job` cron | 운영 |

결정된 것(12/03): 목록 약어 · 신용등급 숨김 · 상세 4개 칸 추가 · 업종 대/중/소분류코드 뺌 · 그 밖 칸은 더 넣지 않음.
