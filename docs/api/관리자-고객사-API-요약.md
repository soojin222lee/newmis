# [고객사] API 요약 — AS-IS → TO-BE

> 관리자 > 거래처 · 환율 조회 > [고객사] · 조회 전용 · 새 API 없음 (2026.12.03)
> 자세한 근거 · 테이블 · 배치는 [관리자-고객사-API.md](관리자-고객사-API.md)
> 두 API 모두 **GET + query string** 이라 request body 는 없음. 테이블: `MIS_BAS.BZM_CSTCO`

| # | API | 변경 |
|---|---|---|
| ① | `GET /clientsCompanies/searchClientsCompanies` 목록 | **바꿈** — 백엔드 조건 버그 수정 + 보내는 값 사용법 |
| ② | `GET /clientsCompanies/{id}` 상세 | **그대로** — 최종 수정일 응답 여부만 확인 |

---

## ① 목록 — `GET /clientsCompanies/searchClientsCompanies`

### AS-IS request
라디오로 **한 조건만** 골라 그 값만 채우고 나머지 둘은 빈 값.
```http
GET /clientsCompanies/searchClientsCompanies?companyName=한빛&companyRegistrationNumber=&businessTypeDistributionName=&page=0&size=20&sort=id,asc
```
| 파라미터 | 뜻 |
|---|---|
| `companyName` | 회사명 (부분 일치 · 대소문자 무시) |
| `companyRegistrationNumber` | 사업자번호 **또는 ERP코드** (부분 일치) |
| `businessTypeDistributionName` | 업종 (부분 일치) |
| `page` / `size` / `sort` | 0부터 / 20 고정 / `id,desc` (회사명 검색 때만 `id,asc`) |

### AS-IS response
```json
{
  "_embedded": {
    "clientsCompanies": [
      {
        "id": 1021,                                   // 고객사ID (MIS 내부 번호)
        "erpCode": "100021",                          // ERP코드
        "custCoId": "CU00001021",                     // 코드 (목록 첫 칸)
        "companyName": "한빛전자(주)",
        "representativeName": "김한빛",
        "creditRating": { "ref": 812, "value": { "name": "AA" } },
        "companyRegistrationNumber": "2148110021",     // null·"0000000000" 이면 백엔드가 erpCode 를 넣어 줌
        "businessTypeDistributionName": "전자부품 제조",
        "businessConditionName": "제조업",
        "relativeCompany": false,
        "address": { "zipCode": "07326", "basicAddress": "서울특별시 영등포구 국제금융로 10" },
        "detailAddress": "원아이에프씨 21층",
        "erpPublicDivision": { "ref": 77, "value": { "title": "민간" } },
        "loanAmount": 5000000000.000,
        "...": "그 밖의 엔티티 칸 전체",
        "_links": { "self": { "href": ".../clientsCompanies/1021" } }
      }
    ]
  },
  "page": { "size": 20, "totalElements": 4823, "totalPages": 242, "number": 0 }
}
```
값은 예시.

### TO-BE request
**파라미터 이름은 같음.** 바뀌는 것만 굵게 표시.
```http
GET /clientsCompanies/searchClientsCompanies?companyName=한빛&companyRegistrationNumber=2148110021&businessTypeDistributionName=전자&page=0&size=50&sort=companyName,asc&sort=id,asc
```
| 파라미터 | AS-IS | TO-BE |
|---|---|---|
| 세 조건 | 하나만 채움 | **여러 개 함께 · 모두 맞는 것만(AND)** |
| `companyRegistrationNumber` | 입력 그대로 | **하이픈 빼고 보냄** (`214-81-10021` → `2148110021`). 사업자번호 OR ERP코드 |
| `size` | 20 고정 | **20 · 50 · 100** |
| `sort` | `id,desc` / `id,asc` | **`companyName,asc` + `id,asc`** (회사명 가나다순 · 같은 이름이면 먼저 등록된 것 먼저 — 두 번째 정렬) |

**백엔드 수정 필수** — `ClientsCompanyLogic.searchClientCompanies`
```java
// AS-IS : (사용중 AND 회사명 AND 사업자번호) OR ERP코드   ← ERP코드만 맞아도 미사용·다른 회사가 나옴
spec = spec.and(likeCompanyRegistrationNumber(x)).or(likeErpCode(x));
// TO-BE : 사용중 AND 회사명 AND (사업자번호 OR ERP코드) AND 업종
spec = spec.and(likeCompanyRegistrationNumber(x).or(likeErpCode(x)));
```
같은 API 를 업무 화면 「계약처 검색」 팝업도 씀 → 고친 뒤 함께 확인.

### TO-BE response
**AS-IS 와 같음 (칸 추가 · 삭제 없음).**
- 사업자번호가 없을 때: 백엔드가 이미 `erpCode` 를 넣어 주므로, 프론트가 `companyRegistrationNumber === erpCode` 이면 옆에 'ERP코드' 표시.
- 페이지 · 건수는 `page.totalElements` · `page.totalPages` 그대로.

---

## ② 상세 — `GET /clientsCompanies/{id}`

### AS-IS request
```http
GET /clientsCompanies/1021
```
`{id}` = 목록 응답의 `id`.

### AS-IS response
목록 한 줄과 같은 엔티티 JSON + `_links`. 단, **사업자번호 바꿔치기 없음**(`null` · `"0000000000"` 그대로 옴).
```json
{
  "id": 1021, "erpCode": "100021", "custCoId": "CU00001021",
  "companyName": "한빛전자(주)", "representativeName": "김한빛",
  "creditRating": { "ref": 812, "value": { "name": "AA" } },
  "companyRegistrationNumber": "2148110021",
  "businessConditionName": "제조업", "businessTypeDistributionName": "전자부품 제조",
  "relativeCompany": false,
  "address": { "zipCode": "07326", "basicAddress": "서울특별시 영등포구 국제금융로 10" },
  "detailAddress": "원아이에프씨 21층",
  "erpPublicDivision": { "ref": 77, "value": { "title": "민간" } },
  "loanAmount": 5000000000.000,
  "...": "그 밖의 엔티티 칸 전체"
}
```
AS-IS 화면이 쓰는 값은 13개(회사명 · ERP코드 · 고객사ID · 대표자 · 신용등급 · 사업자등록번호 · 업태 · 업종 · 관계사여부 · 주소 · 우편번호 · 공공구분 · 여신금액)입니다. `custCoId` · `detailAddress` 는 응답에 있지만 화면에는 안 나옴.

### TO-BE request
같음.
```http
GET /clientsCompanies/1021
```

### TO-BE response
**AS-IS 와 같음.** 화면은 16개 칸을 보여 줍니다: AS-IS 13개 + 아래 3개.

| 새로 보이는 값 | 응답 칸 | 할 일 |
|---|---|---|
| 코드 | `custCoId` | 없음 (이미 옴) |
| 상세주소 | `detailAddress` | 없음 (이미 옴) |
| 최종 수정일 | `LAST_UPDT_DTM` (공통 부모 `AbstractEntity` 칸) | **확인 필요** — 응답에 나오면 그 이름을 씀. 없으면 추가(예: `"lastUpdatedAt": "2026-11-28 03:02"`) |
