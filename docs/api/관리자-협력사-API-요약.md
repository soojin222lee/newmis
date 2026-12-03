# [협력사] API 요약 — AS-IS → TO-BE

> 관리자 > 거래처 · 환율 조회 > [협력사] · 조회 전용 · 새 API 없음 · **백엔드 수정 없음** (2026.12.03)
> 자세한 근거 · 테이블 · 배치는 [관리자-협력사-API.md](관리자-협력사-API.md)
> 두 API 모두 **GET + query string** 이라 request body 는 없음. 테이블: `MIS_BAS.BZM_CPRTCO`

| # | API | 변경 |
|---|---|---|
| ① | `GET /partnersCompanies` 목록 | **그대로** — 프론트가 보내는 값(여러 조건 · 정렬 · size)과 읽는 칸만 바뀜 |
| ② | `GET /partnersCompanies/{id}` 상세 | **그대로** — 프론트가 읽는 칸만 바뀜. 최종 수정일 응답 여부만 확인 |

고객사와 다름: Spring Data REST 기본 목록이라 **조건 버그 없음 · ERP코드 함께 찾기 없음 · 사업자번호 바꿔치기 없음**.

---

## ① 목록 — `GET /partnersCompanies`

### AS-IS request
라디오로 **한 조건만** 보냄. 회사명은 값 그대로, 사업자번호 · 업종은 `contains(값)` 으로 감쌈.
```http
GET /partnersCompanies?companyName=코드웨이브&isUsed=true&page=0&size=20&sort=id,desc
GET /partnersCompanies?companyRegistrationNumber=contains(2208830011)&isUsed=true&page=0&size=20&sort=id,desc
```
| 파라미터 | 뜻 |
|---|---|
| `companyName` | 회사명 (부분 일치 · 대소문자 무시) |
| `companyRegistrationNumber` | `contains(값)` — 사업자번호 부분 일치 |
| `businessTypeDistributionName` | `contains(값)` — 업종 부분 일치 |
| `isUsed` | `true` 고정 (사용 중만) |
| `page` / `size` / `sort` | 0부터 / 20 고정 / `id,desc` |

### AS-IS response
```json
{
  "_embedded": {
    "partnersCompanies": [
      {
        "id": 5011,                                  // MIS 내부 번호 (상세 조회 키, 화면엔 안 보임)
        "code": "P30011",                            // 코드 · 협력사코드
        "companyName": "코드웨이브(주)",
        "abbreviationName": "코드웨이브",              // 회사명 약어 (목록 숨김 · 상세만)
        "representativeName": "이코드",
        "creditRating": { "ref": null, "value": null },  // 신용등급 (목록 숨김 · 값이 늘 비어 있을 수 있음)
        "companyRegistrationNumber": "2208830011",
        "businessTypeDistributionName": "소프트웨어 개발",
        "businessCondition": "서비스업",
        "isRelativeCompany": false,                  // ★ AS-IS 화면은 relativeCompany 를 읽어서 늘 'N'
        "address": { "zipCode": "13494", "basicAddress": "경기도 성남시 분당구 판교로 235" },
        "detailAddress": "판교세븐벤처밸리 3층",        // 상세주소 (AS-IS 화면 미사용)
        "isTradePosibility": true,                   // 거래 가능 여부 (AS-IS 화면 미사용)
        "isBusinessEnded": false,                    // 사업 종료 여부 (AS-IS 화면 미사용)
        "...": "그 밖의 엔티티 칸 전체",
        "_links": { "self": { "href": ".../partnersCompanies/5011" } }
      }
    ]
  },
  "page": { "size": 20, "totalElements": 3120, "totalPages": 156, "number": 0 }
}
```
값은 예시.

### TO-BE request
**파라미터 이름 · `contains()` 형식은 같음.** 바뀌는 것만 굵게.
```http
GET /partnersCompanies?companyName=코드&companyRegistrationNumber=contains(22088)&businessTypeDistributionName=contains(소프트웨어)&isUsed=true&page=0&size=50&sort=companyName,asc&sort=id,asc
```
| 파라미터 | AS-IS | TO-BE |
|---|---|---|
| 세 조건 | 하나만 | **여러 개 함께 · 모두 맞는 것만(AND)** — 백엔드가 원래 AND 로 묶음 |
| `companyRegistrationNumber` | `contains(입력값)` | **`contains(하이픈 뺀 값)`** |
| `size` | 20 고정 | **20 · 50 · 100** |
| `sort` | `id,desc` | **`companyName,asc` + `id,asc`** (회사명 가나다순 · 같은 이름이면 먼저 등록된 것 먼저 — 두 번째 정렬) |

### TO-BE response
**AS-IS 와 같음 (칸 추가 · 삭제 없음).** 프론트가 읽는 칸만 바뀜.

| TO-BE 목록 | 읽는 칸 |
|---|---|
| 칸: 코드 · 회사명 · 대표자 · 사업자등록번호 · 업종 · 업태 · 관계사여부 · 주소 (약어 · 신용등급은 **숨김** — AS-IS 와 같음) | `code` · `companyName` · `representativeName` · `companyRegistrationNumber` · `businessTypeDistributionName` · `businessCondition` · **`isRelativeCompany`**(AS-IS 버그 고침) · `address.basicAddress` |
| 회사명 옆 **'거래 불가'** | `isTradePosibility === false` |
| 회사명 옆 **'사업 종료'** | `isBusinessEnded === true` |

---

## ② 상세 — `GET /partnersCompanies/{id}`

### AS-IS request
```http
GET /partnersCompanies/5011
```
`{id}` = 목록 응답의 `id`.

### AS-IS response
목록 한 줄과 같은 엔티티 JSON. AS-IS 화면이 쓰는 값은 15개인데, 그중 3개가 응답과 안 맞습니다.

| AS-IS 화면이 읽는 칸 | 실제 응답 | 결과 |
|---|---|---|
| `businessTypeDistributionCode1/2/3` (업종 대/중/소분류) | **없음** — 소분류 연결값 `businessTypeDistributionCode` 하나뿐 | 늘 빈칸 |
| `creditRating.value.code` (신용등급) | 코드 원문 (`공통코드.값` 형식) | 목록처럼 `.` 뒤만 자르지 않아 앞 코드까지 다 보임 |
| `relativeCompany` (관계사여부) | `isRelativeCompany` | 늘 N |

### TO-BE request
같음.
```http
GET /partnersCompanies/5011
```

### TO-BE response
**AS-IS 와 같음 (백엔드 수정 없음).** 화면 16개 = AS-IS 15개 − 업종 대/중/소분류코드 3개 + 새 4개.

| TO-BE 상세 값 | 응답 칸 | 할 일 |
|---|---|---|
| 관계사여부 | `isRelativeCompany` | 프론트만 수정 |
| 신용등급 | `creditRating.value.name` | 프론트만 수정. 값이 늘 비어 있는지 DB 확인 필요(채우는 배치가 없음) |
| 업종 대/중/소분류코드 | — | **뺌** (AS-IS 에서도 늘 빈칸 · 업종명으로 충분) |
| 상세주소 (새) | `detailAddress` | 없음 (이미 옴) |
| 거래 가능 여부 (새) | `isTradePosibility` → 예 / 아니오 | 없음 (이미 옴) |
| 사업 종료 여부 (새) | `isBusinessEnded` → 예 / 아니오 | 없음 (이미 옴) |
| 최종 수정일 (새) | `LAST_UPDT_DTM` (공통 부모 `AbstractEntity` 칸) | **확인 필요** — 응답에 나오면 그 이름을 씀. 없으면 추가(예: `"lastUpdatedAt": "2026-11-27 03:05"`) |
