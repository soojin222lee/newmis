# 11. 관리자 — AS-IS 대비 데이터 · 기능 변경점 (백엔드 API 기준) (2026.12.03)

> 목적: 메뉴별로 AS-IS(base-front 관리자)와 지금 목업이 **데이터 · 기능에서 무엇이 달라졌는지**를 정리해, 백엔드 API 를 어떻게 만들지(그대로 / 바꿈 / 새로) 판단하는 근거로 씁니다.
> 화면 모양 변화는 API 에 영향이 있을 때만 적습니다. 화면별 자세한 변경 이력은 `10-관리자-ASIS메뉴.md`.
> 프론트 근거: AS-IS 프론트 `base-front/src/views/admin` 의 `new RestApi('/경로')` 호출 · 모델(`components/biz/classes`).
> 백엔드 근거: `base-biz-system`(사용자 · 권한 · 메뉴 · IP) · `base-biz-basis`(구성원 · 조직 · 단가 등) · `base-biz-postbox`(메일) · `base-biz-board` · `base-biz-filebox` · `base-biz-batch` · `base-biz-category`(공통코드) 등 `Documents/base-biz-*` 소스.

## 읽는 법

| 표시 | 뜻 |
|---|---|
| **그대로** | AS-IS API 를 그대로 써도 됨 |
| **바꿈** | AS-IS API 는 있지만 조건 · 칸 · 동작을 바꿔야 함 |
| **새로** | AS-IS 에 없는 API · 칸이 필요함 |
| **결정 필요** | 현업 · 백엔드가 정해야 API 를 확정할 수 있음 |

각 메뉴 끝의 **2차 개편 체크**는 사용자 입장에서 불편한 점 · AS-IS 기준으로 빠진 점입니다. '제 해석' · '제안'은 확인 안 된 추정입니다.

---


## 1. 사용자 · 조직 관리

### 1-1. 사용자 탭

> **[12/03 화면 글자 바꿈]** 화면에서는 '임시사용자'를 쓰지 않음 — 버튼은 **[＋ 사용자 등록]**, 구분 값은 **직접 등록**(HR / 직접 등록). 아래 '임시사용자'는 DB 사용자 유형(`사용자_유형_코드`)의 뜻으로 그대로 둠.

> 경로 줄임: `system:` = `base-biz-system/base-biz-system/core/src/main/java/com/sk/mis/base/biz/system/core/` · `basis:` = `base-biz-basis/base-biz-basis/core/src/main/java/com/sk/mis/base/biz/basis/core/` · `front:` = `base-front/src/views/admin/`

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| 사용자(계정) | `BZM_USER` — `system:user/model/User.java` | 이름(한/영) · 이메일 · 사번 · 휴대폰 · 회사 전화 · 사용자 유형 · 비밀번호 · Login ID · 미사용 여부(`isDiscarded`, 컬럼 `USER_UUSE_YN`) · HR 구성원 연결(`memberRef` → `BZM_EMP_RID`). **조직 · 직위 · 직책 칸은 없음** |
| HR 구성원 | `BZM_EMP` — `basis:member/model/Member.java` | 사번 · 이름 · 직위(`positionCode`) · 직책(`dutyCode`) · 이메일 · 연락처 · 재직 상태 · 퇴사 여부 · 입사일 등 |
| 소속 조직 | `BZD_EMP_BLNG_ORG` — `basis:member/model/Department.java` | 구성원 1명당 **여러 줄**(겸직) — 조직(`BZM_ORG_RID`) · 사용 여부 · 직위 · 발령 종류 · 소속 구분 · 정렬 |

- **HR 사람은 HR 이 바뀔 때 자동으로 사용자가 됨** — `system:user/UserLogic.java` `onMemberChangedRequestListener()`. 처음이면 유형 NORMAL · Login ID `사번@skcc.com` · 초기 비밀번호 `1111` 로 만들고, 있으면 이름 · 이메일 · 연락처 · 사번을 HR 값으로 덮어씀. 퇴사(`isRetired`) → `isDiscarded = true` → 로그인 막힘.
- **새 사용자에게 권한이 자동으로 붙음** — `system:userRoleMap/UserRoleMapLogic.java` `onUserCreated()`: 모두 일반사용자 · PM · 영업대표, 유형 ADMIN → 시스템관리자(SYS_MNGR), MANAGER → 운영자(BS_SYS_ADMIN). `isDiscarded = true` 가 되면 `onUserSaved()` 가 그 사람 권한을 모두 끔.
- 즉 사용자 테이블에는 HR 사람 + 임시사용자가 **이미 다 들어 있고**, 조직 · 직위 · 직책은 구성원 쪽(다른 서비스)에만 있음.

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 그대로 | `GET /users` (`system:user/repository/UserRepository.java`, Spring Data REST + QueryDSL) | 이름 · 이메일 · 사번 `contains()`, 페이지 나누기. 화면이 `isDiscarded=false` 를 붙여 사용 중만 받음 | 같은 API. **`isDiscarded` 조건을 안 보내면 사용 중 + 비활성 · 퇴사 모두** 옴(true 를 보내면 비활성 · 퇴사만). 구분(HR / 임시) 조건은 `userType=TEMPORARY` 로 |
| 그대로 | `POST /users/{id}/:changePassword` | 상세 팝업 [초기화] → `사번 + skcc!` (`front:userManagement/UserManagement.vue` `setUserPW`) | 같은 API · 같은 값 |
| 그대로 | `GET /users/:checkLoginIdDuplication` | [중복검사] — Login ID(`사번@skcc.com`)가 이미 있는지 | 저장 전에 같은 검사 |
| 바꿈 | `POST /users/:createUser` (`UserLogic.createUser()`) | 같은 사번이 있으면 새로 만들지 않고 **그 사람의 유형 · Login ID · 비밀번호를 바꿈**. 화면의 구성원 검색(HR 사람을 골라 관리자로 만들기)이 이 길을 씀 | 임시사용자만 등록하므로, **사번이 이미 있으면 서버에서 오류**로 돌려보내게(지금은 중복 검사가 화면에만 있음) |
| 바꿈 | 여러 줄 저장 `POST /grid/users/:save` (`front` 공통 `api/index.ts` `gridSave`, 서버는 공통 프레임워크 — 소스 없음) | 목록 [수정] → 유형만 바꿔 저장 | 임시사용자의 이름 · 이메일 · 조직 · 직위 · 직책 · 연락처 · 상태를 여러 줄 저장. **HR 사람(`memberRef` 있음) 줄은 서버에서 거절** |
| 새로 | 사용자 목록 + 조직 · 직위 · 직책 | 없음(상세 팝업에서 구성원을 따로 불러 봄) | 목록에 조직 · 직위 · 직책을 붙여 주는 조회. 구성원이 다른 서비스라 함께 불러 붙이거나, 사용자 테이블에 복사해 두고 `User.updateUserFromMember()` 에서 갱신 |
| 새로 | 조직(하위 포함)으로 사용자 거르기 | 구성원 조회 `GET /members/findByUseYnAndOrganizationId`(`basis:member/repository/MemberRepository.java`) 는 `dep.organization.ref = :organizationId` — **그 조직만**, 재직자만 | 하위 조직 ID 를 모아 `IN` 으로. 임시사용자는 새 조직 칸으로 |
| 새로 | 임시사용자 조직 · 직위 · 직책 칸 | `BZM_USER` · `NewUserDto` 에 없음 | 칸 3개 추가 + 등록 · 저장 API 반영 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | [초기화] 누르면 '비밀번호 초기화 안내를 보냈습니다' | 확인창 '비밀번호를 초기화 하시겠습니까?' → `사번 + skcc!` 로 바뀜, 안내 메일 없음 | 확인창 + '사번 + skcc! 로 초기화했습니다' |
| 2 | 임시사용자 [삭제] | AS-IS 사용자 화면엔 **삭제가 없음**. 빠지는 건 HR 퇴사 → 미사용뿐 | 정해주실 것 1 |
| 3 | 임시사용자 조직 = 아무 글자 입력 | DB 에 칸 없음. HR 사람 조직은 조직 ID 참조 | 조직 고르기(조직 트리)로 할지 정해주실 것 3 |
| 4 | 조직은 한 사람당 하나 | 소속 조직은 여러 줄(겸직) — AS-IS 상세는 첫 줄(`departmentList[0]`)만 보여 줌 | 겸직이면 대표 조직만 보일지(정해주실 것 4) |
| 5 | 목록 페이지 나누기 없음 | AS-IS 는 있음, 사용자 테이블에 HR 전체 | 페이지 나누기 넣기 |

#### DB 에 있는데 AS-IS 에 안 나오는 것

| 데이터 | 어디 | AS-IS 화면 | 쓸모 (제 해석) |
|---|---|---|---|
| 영문 이름 | `BZM_USER.USER_ENG_NM` · 구성원 | 안 나옴 | 해외 인력 확인용 정도 |
| 직책 | 구성원 `dutyCode` | 상세에도 안 나옴(직위만) | 목업 목록엔 이미 넣음 |
| 입사일 · 퇴사일 · 퇴사 예정일 | 구성원 `enteredDate` · `retiredDate` · `intendedRetireDate` | 안 나옴 | 퇴사자 확인 |
| 재직 상태 | 구성원 `employeeStatusCode` | 안 나옴 | 휴직 등 구분 |
| P단가 등급 · 경력 연차 | 구성원 `priceCode` · `careerYear` | 안 나옴 | 인건비 계산 근거라 문의 대응에 유용 |
| 겸직 조직 | `BZD_EMP_BLNG_ORG` 여러 줄 | 첫 줄만 | — |
| 최근 접속 | `LAST_LGIN_DTM` | **엔티티에서 주석 처리 — 저장 안 됨** | 쓰려면 새로 저장해야 함 |

AS-IS 상세 팝업이 보여 주는 것: 사진 · 이름 · 직위 · 조직(첫 줄) · 회사 전화 · 이메일 · 휴대폰.

#### 2차 개편

| # | 구분 | 내용 | 제안 |
|---|---|---|---|
| 1 | 빠짐 | 목록 페이지 나누기 없음 | 넣기 |
| 2 | 빠짐 | AS-IS 상세 팝업(사진 · 조직 · 연락처)을 볼 곳이 없음 — 목록 칸으로 대부분 옮겼지만 사진 · 회사 전화는 없음 | 필요하면 줄 누르면 보기 전용 상세 |
| 3 | 불편 | 비활성 · 퇴사자를 어디까지 보일지 기준이 없음(둘 다 `isDiscarded`) | 기본은 사용 중만, [비활성 · 퇴사 포함] 체크 |
| 4 | 불편 | 비활성 → 활성으로 되돌리면 권한이 빠진 채 돌아옴(`onUserSaved` 가 끈 권한은 안 돌아옴) | 되돌릴 때 기본 권한 다시 붙이거나 안내 |
| 5 | 불편 | 임시사용자 사용 기한이 없고 최근 접속도 저장 안 돼 오래 안 쓴 계정을 못 찾음 | 사용 종료일(지나면 자동 비활성) 또는 최근 접속 저장 |
| 6 | 불편 | 권한 그룹 [＋ 사용자 추가] 팝업에 '사용자 유형' 거르기가 남음 | 구분(HR / 임시사용자)으로 |
| 7 | 바꿈 | **2026.12.09** 새 사용자 줄([＋ 행 추가])의 조직 · 직위 · 직책을 막음 — 등록 때 보내지 않음 | 등록 API 에서 세 값은 비워 받기(나중에 넣을 곳이 필요한지는 확인) |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | 임시사용자 [삭제]를 남길지 — AS-IS 에 없고, 미사용으로 처리하면 [비활성]과 같은 일 | 제안: 삭제 빼고 비활성 하나로 |
| 2 | 비활성 때 권한 지우기 | AS-IS 대로 지움(현업 의견, 잠정) |
| 3 | 임시사용자 조직을 조직 트리에서 고르게 할지, 글자로 둘지 | 제안: 고르기 — 왼쪽 조직 트리로 거를 수 있음 |
| 4 | 겸직이면 목록에 대표 조직만 보일지 | 소속 테이블에 **대표 소속 여부(`MAIN_ORNZ_YN`)** 가 있음(조직도 탭 분석 중 확인) — 대표 소속을 보이는 게 맞아 보임 |
| 5 | 비밀번호 초기화 | AS-IS 대로 `사번 + skcc!` (결정) |
| 6 | 로그인 방식 확인 — HR 초기 비밀번호 `1111`, 운영은 SSO(Okta)로 보임(`authenticateUserOnlyLoginId`, 제 해석). 임시사용자만 비밀번호 로그인인지 | 백엔드 확인 |

### 1-2. 조직도 탭 (조직도 + SG&A 조직 합침)

> **[12/03 결정]** 등록을 되살림 — 여기서 만드는 조직은 **무조건 가상 조직**. HR 조직은 가상이든 아니든 **수정 · 삭제 불가**, 가상 여부도 수정 불가. 직접 만든 조직은 종료 일자가 지나 **폐쇄**돼도 수정 가능. 삭제는 실제로 지우지 않고 **삭제됨**으로 남김(기록). 상태 이름 '종료' → **'폐쇄'**.

> 경로 줄임: `basis:` = `base-biz-basis/base-biz-basis/core/src/main/java/com/sk/mis/base/biz/basis/core/` · `batch:` = `base-batch/src/main/` · `front:` = `base-front/src/views/admin/`

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| HR 조직 원본 | `MIS_INF.IF_RCV_COM_ORG` (HR 조직 VIEW) | HR 이 주는 조직. 가상 조직 여부는 없음 |
| 중간 테이블 | `BZI_ORG` | 배치가 HR 조직 + SG&A 에서 만든 조직을 모으는 곳 |
| 조직도 | `BZM_ORG` — `basis:organization/model/Organization.java` | 코드 · 한/영/약어명 · 상위 · 유형 · CC조직 코드 · PC조직 코드 · 단계 · 정렬 · 가상 여부(`VRTL_ORG_YN`) · 실제 조직 코드 · 설명 · 시작 · 종료 · 사용 여부. **조직장 없음**. 조직별칭(`leverKoreanName`) 칸은 **주석 처리돼 없음** |
| SG&A 조직 | `BZM_ORG_SGNA` — `basis:organization/model/SgnaOrganization.java` | 조직도와 같은 칸 + 임원 여부(`BRMR_YN`). **같은 ID** 를 씀 |
| 조직장 | `BZI_ORG_LDR` (HR `IF_RCV_CM_LEADER_V` 에서 받음) | 조직별 조직장 사번 · 이름 · 직위 · 직책, 리더 역할 · 리더 사번 · 이름 |
| 가상 조직 소속 | `BZI_VRTL_ORG_EMP_MAPP` | 가상 조직에 속한 사원(배치가 소속 테이블 `BZD_EMP_BLNG_ORG` 로 옮김) |

**배치 `BAS_0001_DA_Org_Job`** (`batch:java/com/sk/mis/base/batch/basebatch/hr/org/job/BAS_0001_DA_Org_Job.java`, SQL `batch:resources/db/postgresql/base.batch/hr/BzmOrgMapper.xml` · `LegacyHrMapper.xml`)

| 순서 | 하는 일 | SQL |
|---|---|---|
| 1 | SG&A 에서 **관리자가 만든 조직** → `BZI_ORG` 에 넣음(**사용 = false**) | `insertBziOrgFromBzmOrgSgna` |
| 2 | HR 조직 → `BZI_ORG` 고침 · 넣음. 새 HR 조직은 **가상 = false**, 고칠 때는 가상 여부를 건드리지 않음 | `modifyComnOrnzsFromHR` · `addComnOrnzsFromHR` |
| 3 | `BZI_ORG` → `BZM_ORG` 덮어쓰기(**가상 여부 포함 모든 칸**) | `upsertBzmOrg` |
| 4 | `BZM_ORG` 에 새로 생긴 조직 → `BZM_ORG_SGNA` 에 넣음(**사용 = false**). 이미 있는 조직은 안 고침 | `insertBzmOrgSgnaFromBzmOrg` |

- 즉 **조직도(`BZM_ORG`) = HR 조직**, **SG&A(`BZM_ORG_SGNA`) = 관리자가 관리하는 별도 트리**(HR 조직이 사용 안 함으로 복사돼 오고, 가상 조직은 관리자가 직접 만듦). 두 테이블은 ID 만 맞춰 둠.
- 가상 조직은 HR 이 주지 않음 — **SG&A 화면에서 관리자가 [추가]로 만든 조직**이 가상 조직.

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 바꿈 | `GET /organizations/search/:findFirstByParentIsNullAndIsUsedAndIsImagineOrganizationOrderById` (`basis:organization/rest/OrganizationController.java`) | 최상위 조직 하나를 `isUsed` · `isImagineOrganization` 으로 찾고, 하위는 6단계까지 **사용 여부로만** 거름(가상 조건은 최상위에만 걸림). 종료 일자는 안 거름 | 합친 트리 조회로 바꾸거나 새로(아래 '새로') |
| 바꿈 | `GET /sgnaOrganizations/search/:findFirst…` (`basis:organization/rest/SgnaOrganizationController.java`) | 같은 방식(정렬값 순) | 〃 |
| 그대로 + 서버 검사 추가 | `POST /sgnaOrganizations/saveAll` (`basis:organization/SgnaOrganizationLogic.java` `saveAll()`) | 줄 상태 Added(같은 조직 코드면 고침) · Changed(빈 칸 빼고 덮어씀) · Deleted(**사용 = false 로만**, 실제 삭제 아님). 권한: 운영자 · 시스템관리자. HR 조직도 고칠 수 있고 가상 여부도 아무 값이나 받음 | **[12/03 결정] 등록 · 수정 · 삭제(삭제됨으로 남김) · 되살리기에 그대로 씀.** 서버에서 ① Added 는 가상 = true 로 고정 ② Changed · Deleted 는 **관리자가 만든 조직만** 받고 HR 조직이면 거절 ③ 가상 여부는 바꾸지 못하게 ④ Added 의 '같은 조직 코드면 고침'이 HR 조직을 덮지 않게 막기 |
| 새로 | 합친 조직 트리 | 없음(두 화면 · 두 조회) | 조직도(사용 중 HR 조직) + SG&A 가상 조직을 한 트리로. 종료 · 가상 여부 · CC조직 코드 · 영문명 · 조직장 포함. **어느 테이블을 기준으로 할지 결정 필요** |
| 필요 없음 | 가상 조직 여부만 바꾸기 | — | **[12/03 결정] HR 조직의 가상 여부는 바꾸지 않으므로 필요 없음** (예전 목업의 '가상 체크'를 없앰) |
| 새로 | 관리자가 만든 조직인지 가리는 값 | `BZM_ORG_SGNA` 에 따로 칸이 없음 — 배치 1단계 `insertBziOrgFromBzmOrgSgna` 가 무엇으로 '관리자가 만든 조직'을 가리는지 확인 필요 | 목업은 `own` 으로 가림. 백엔드에 같은 뜻의 값(예: HR `BZI_ORG` 에 없는 ID)이 있어야 수정 · 삭제를 막을 수 있음 |
| 새로 | 조직장 | 없음 | `BZI_ORG_LDR` 의 조직장 이름(직위)을 조직에 붙여 주기 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | 조직도 · SG&A 가 '둘 다 HR 조직'이라 한 트리 | 조직도 = HR 조직, SG&A = 관리자가 관리하는 별도 트리(가상 조직은 관리자가 만듦) | 정해주실 것 1 |
| 2 | 등록을 없애고 HR 조직에 가상 체크 | HR 조직은 늘 가상 = false. 가상 조직은 **새로 만들어야** 생김 → 등록이 없으면 가상 조직을 만들 방법이 없음 | **12/03 고침** — 등록을 되살림(무조건 가상), HR 조직은 가상 여부 포함 수정 불가, 상태 '종료' → '폐쇄' |
| 3 | 문서: 'AS-IS 조직도는 가상 조직을 안 불러옴' | 가상 조건은 **최상위 조직에만** 걸림. 하위 가상 조직은 사용 중이면 보임(다만 SG&A 가상 조직은 `BZM_ORG` 에 사용 = false 로 들어가 결국 안 보임) | 문서 문장 고침 |
| 4 | 조직도 칸 '조직별칭' (예전 목업) | `leverKoreanName` 이 엔티티에서 주석 처리 — AS-IS 화면에서 늘 빈칸 | 이미 뺌 |
| 5 | 사용 중 / 종료 | 사용 여부(`USE_YN`)와 종료 일자는 따로. AS-IS 는 사용 여부만 거르고 종료 일자는 안 거름 | 목업 방식(사용 중만 보이고 종료는 표시)과 같음 — 이상 없음 |

#### DB 에 있는데 AS-IS 에 안 나오는 것

| 데이터 | 어디 | 쓸모 (제 해석) |
|---|---|---|
| **조직장** (사번 · 이름 · 직위 · 직책) | `BZI_ORG_LDR` | 목업 [한눈에 보기] · 상세에 이미 넣음 — API 만 있으면 됨 |
| 리더 역할 · 리더(조직장과 다를 수 있음) | `BZI_ORG_LDR` `LEADER_*` | 결재 · 승인자 확인 |
| 가상 조직 소속 사원 | `BZI_VRTL_ORG_EMP_MAPP` | 가상 조직에 누가 있는지 보기 |
| 대표 소속 여부 | 소속 `MAIN_ORNZ_YN` | 사용자 탭의 겸직 → 대표 조직 표시에 바로 씀 |
| ERP 조직 코드 · FnF 조직 여부 | `BZI_ORG` | — |
| 조직 설명 · 전체 조직명 | `BZM_ORG` `ORG_DESC` · `fullOrganizationName` | 상세에 보여 줄 만함 |

#### 2차 개편

| # | 구분 | 내용 | 제안 |
|---|---|---|---|
| 1 | ~~빠짐~~ 해결 | 가상 조직을 새로 만드는 기능 — **12/03 되살림** ([＋ 최상위 조직 등록] · 줄마다 [＋ 하위]) | 직접 만든 조직은 폐쇄돼도 수정 가능, 삭제는 삭제됨으로 남김 |
| 2 | 빠짐 | 가상 조직에 속한 사람을 볼 곳이 없음 | 상세 팝업에 '소속 인원' |
| 3 | 불편 | HR 에서 새 조직이 오면 SG&A 에 **사용 안 함**으로 들어가 AS-IS SG&A 화면에 안 보임(사용 중만 보여 줌) — 켤 방법이 화면에 없음(제 해석) | 합친 트리에서는 HR 조직 사용 여부를 따라가게 |
| 4 | 불편 | AS-IS 조회는 하위 6단계까지만 거름(그보다 깊으면 사용 안 함 조직도 섞임) | 새 조회는 단계 제한 없이 |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | 합친 트리의 기준 테이블 — 조직도(`BZM_ORG`, HR) / SG&A(`BZM_ORG_SGNA`, 관리 트리) / 둘을 합쳐 조회 | 제안: HR 조직은 `BZM_ORG`, 가상 조직은 `BZM_ORG_SGNA` 에서 — 둘 다 ID 가 같아 붙이기 쉬움 |
| 2 | ~~가상 조직을 어떻게 만들지~~ | **[12/03 결정]** 등록을 되살리고 여기서 만드는 조직은 무조건 가상. HR 조직은 가상이든 아니든 수정 · 삭제 불가, 가상 여부도 수정 불가. 직접 만든 조직은 종료 일자가 지나 폐쇄돼도 수정 가능. 삭제는 실제 삭제가 아니라 삭제됨으로 남김(기록). 상태 이름은 사용 중 / 폐쇄 / 삭제됨 |
| 3 | ~~가상 여부를 어디에 저장할지~~ | 12/03 결정으로 HR 조직 가상 여부는 안 바꿈 → 가상 조직은 AS-IS 처럼 `BZM_ORG_SGNA` 에 등록(saveAll) |
| 4 | SG&A 조직(`BZM_ORG_SGNA`)을 어디서 쓰는지 — 받은 소스(its-biz-project · base-batch)에선 배치 외에 못 찾음 | 백엔드 확인. 판관비 집계 쪽(인사이트 등)에서 쓰면 SG&A 트리는 따로 남아야 할 수도 있음 |
| 5 | [가상 조직만] 거르기 남길지 (지난번 미결) | — |


---

## 2. 코드 · 단가 관리

> 경로 줄임: `category:` = `base-biz-category-master/base-biz-category/` · `basis:` = `base-biz-basis-master/base-biz-basis/core/src/main/java/com/sk/mis/base/biz/basis/core/` · `batch:` = `base-batch/src/main/` · `its:` = `its-biz-project-master/its-biz-project/core/src/main/java/com/sk/mis/its/biz/project/core/` · `front:` = `base-front/src/views/admin/`

### 2-1. 공통코드 탭

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| 공통코드(분류체계) | `BZM_CTGR` — `category:core/src/main/java/com/sk/mis/base/biz/category/core/category/model/Category.java` | 서비스 구분(`SVC_TP_CD`: BASE · ITS · PLATFORM · ESTIMATE · INVEST · DATA_INSIGHT · UI_GUIDE · HRM) · **식별자**(`CTGR_IDTF_VAL`, 예 `업종_대분류_코드.반도체`) · **AS-IS 코드**(`CTGR_CD_VAL`, 예 `CI0050.1796`) · **분류체계 명**(`CTGR_NM`) · **항목명**(`CTGR_TITL_NM`) · 설명 · 단계(`CTGR_LVL`) · 미사용(`UUSE_YN`) · 정렬 · 상위(`PRNT_CTGR_ID`) |
| 코드를 쓰는 프로그램 | `category:standard/src/main/java/.../client/standard/{base,its,platform,estimate}/*.java` | 공통코드를 **자바 enum 으로 만들어 둔 파일** — 목록 296개(base 21 · its 147 · platform 69 · estimate 59). 값은 **DB ID 로 박혀 있음**(예 `사용자_유형_코드.__ADMIN(200482L)`). 만드는 코드: `category:core/.../code/CodeGeneratorLogic.java`(분류체계 명 `CTGR_NM` 으로 enum 이름을 만듦) |
| 배치가 코드값으로 찾는 곳 | `batch:resources/db/postgresql/base.batch/...` | 예: 조직 유형 `'CI0050.' \|\| 유형코드`(`BzmOrgMapper.xml`), 계정과목 상태 `'PM0039.'`, 위탁 코드 `'PM0232.'`, 약정항목 `CTGR_IDTF_VAL = '중분류_약정항목_코드.'`(`erp/BzlActlCdMapper.xml`) |

- 다른 서비스는 공통코드를 **ID 로 참조**(`Reference<Category>`)하고, 배치는 **AS-IS 코드 · 식별자 글자**로 찾음 → **ID · AS-IS 코드 · 식별자가 바뀌면 프로그램 · 배치가 깨짐**.
- 단계: 목록 296개 중 **10개는 3단계 이상**(하위 묶음이 있음) — 손익_예외_로직_분류_코드 · 도메인_부문_코드 · 리스크_권한_코드 · 모수_본부_코드 · 상위_보정_구분_코드 · 서비스_OFFERING_대분류_코드 · 소싱_그룹_대분류_코드 · 업종_대분류_코드 · 프로젝트_역할_구분_코드 · SV_분류체계_코드.

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 그대로 | `GET /categories` (`category:core/.../category/repository/CategoryRepository.java` `findAll(predicate, pageable)`) | 조건에 맞는 항목의 **최상위 묶음째** 트리로 돌려줌. 이름 · 코드 · 항목명 · 단계는 `contains()` 가능. 화면: 항목명 · 식별자 · 설명 · 미사용 · AS-IS 코드 · 서비스 구분 | 같은 API. 서비스 구분 조건만 안 보냄 |
| 그대로 | 저장 `POST /grid/categories/:save` (front `gridSave`, 서버 공통 프레임워크) | 행 추가 · 수정 · **행삭제(실제 삭제로 보임 — 제 해석)**. 권한: 운영자 · 시스템관리자(`CategoryRepository` `@PreAuthorize`) | 저장 그대로. **삭제는 보내지 않고 미사용(`UUSE_YN`)으로** — 목업이 이미 그렇게 함 |
| 바꿈 | (서버 검사) | 없음 — 식별자 · AS-IS 코드 중복 · 변경을 막지 않음 | **저장된 항목의 식별자 · AS-IS 코드 · 분류체계 명은 바꾸지 못하게**(서버에서도 거절), 식별자 중복 거절 |
| 바꿈 | (서버 검사) 사용 여부 | 위 단계가 미사용이어도 밑 값은 사용일 수 있음 | **2026.12.11** 위 단계(목록 · 상위 값)를 미사용으로 저장하면 밑 값도 모두 미사용 — 화면에서 같이 끄고, 서버 저장에서도 위가 미사용인 값은 사용으로 저장되지 않게 막기 권장 |
| 그대로 | 엑셀 | 화면에서 `size=100000` 으로 다 받아 표를 내보냄 | 같음 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | **목록 → 값 2단계** | 단계 제한 없는 트리. 목록 10개는 3단계 이상 — 2단계 화면으로는 이 10개를 못 고침 | 정해주실 것 1 |
| 2 | 항목명 · 식별자 · AS-IS 코드만 있음 (**분류체계 명 칸 없음**) | 분류체계 명(`CTGR_NM`)과 항목명(`CTGR_TITL_NM`)은 따로. **enum 이름 · 식별자 기본값은 분류체계 명으로 만듦**(`front:category/CategoryManagement.vue` `getDefaultIdentityByRowId` → `node.name`). 항목명은 화면 표시용 글자 | 분류체계 명 칸 추가. 식별자는 항목명이 아니라 분류체계 명으로 자동 |
| 3 | 저장된 값의 AS-IS 코드를 고칠 수 있음 | 배치가 이 글자로 ID 를 찾음(위 표) | 저장 뒤 AS-IS 코드 잠금 |
| 4 | 목업 문서: '프론트가 부르는 곳이 국가_코드 · 사원_소속_조직_구분_코드 뿐이라 2단계로 정리' | 백엔드 · 배치가 enum(296개) · 코드 글자로 훨씬 많이 씀 | 문서 문장 고침 |
| 5 | 서비스 구분 없음 | 296개가 BASE · ITS · PLATFORM · ESTIMATE 로 나뉘어 있고 enum 도 서비스별로 만들어짐 | 화면에서 숨겨도 되지만 **새로 만들 때 서비스 구분 값은 넣어야** enum 이 생김 — 정해주실 것 2 |

#### DB 에 있는데 AS-IS 에 안 나오는 것

| 데이터 | 어디 | 쓸모 (제 해석) |
|---|---|---|
| 단계(`CTGR_LVL`) | `BZM_CTGR` | 숨은 칸 — 화면엔 안 보여도 저장 때 필요 |
| 이 코드를 쓰는 프로그램(enum 이름) | `category:standard` | '이 값을 끄면 어디에 영향이 있는지' 안내에 쓸 만함 |

AS-IS 버그(따라 하지 않음): 조회 조건 '식별자' 칸 값이 `name`(분류체계 명) 조건으로 보내짐(`CategoryManagement.vue` `searchCategoryList`).

#### 2차 개편

| # | 구분 | 내용 | 제안 |
|---|---|---|---|
| 1 | 빠짐 | 3단계 이상 목록 10개를 고칠 방법 없음 | 정해주실 것 1 |
| 2 | 빠짐 | 분류체계 명 칸 | 넣기(목업에서 틀린 곳 2) |
| 3 | 불편 | 값을 '사용 안 함'으로 끄면 그 값을 쓰는 화면 · 배치에 영향이 있는데 안내가 없음 | 끌 때 확인창 + (가능하면) 쓰는 곳 안내 |
| 4 | 불편 | 새 코드를 만들어도 enum 파일은 **개발자가 다시 생성 · 배포**해야 프로그램에서 씀(`CodeGeneratorLogic`) | 화면에 '새 목록은 개발 반영이 필요할 수 있음' 안내 |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | ~~2단계(목록 → 값) 화면을 유지할지 — 3단계 이상 10개는 트리가 필요~~ | **[12/09 결정] 여러 단계로** — 왼쪽 목록은 그대로, 오른쪽 값 표를 접고 펼치는 트리 표로. 목록 포함 최대 10단계(보통 3단계), 수정 중 [＋ 하위]. 부모 옮기기는 없음. 백엔드: 기존 `parent.id` · `level` 그대로 쓰면 됨, 10단계 제한 검사를 서버에도 |
| 2 | 서비스 구분을 완전히 없앨지 — 데이터 · enum 생성에 필요 | 제안: 화면 칸은 숨기고 새 목록 만들 때만 고르게(또는 기본값) |
| 3 | 저장된 항목의 식별자 · AS-IS 코드 · 분류체계 명 잠금 | 잠그는 게 맞아 보임 |

### 2-2. 계정과목 탭

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| ERP 원본 | ERP 계정 정보 → `BZI_ACTL_INF` (배치 `batch:java/com/sk/mis/base/batch/basebatch/erp/actlinf/job/BAS_0001_DA_ActlInf_Job.java` 1단계 `ErpMapper` `modifyAccsInf` · `addAccsInf`) | — |
| 계정과목 | `BZL_ACTL_CD` — `basis:accountTitle/model/AccountTitle.java` (2단계 `batch:resources/.../erp/BzlActlCdMapper.xml` `upsertBzlActlCd`) | 계정코드 · 한글명 · 한글 약칭 · 영문명 · 영문 약칭 · 구분 코드 · **상태**(공통코드 `PM0039`) · 통제 구분 · **위탁 코드 = 화면의 'CI'**(공통코드 `PM0232`) · 위탁 코드값 · 중계정 코드 · 대계정 코드 · **원가 사용 · 예산 사용** · **약정항목 = 화면의 '중계정명'**(공통코드 `중분류_약정항목_코드`) |

- 배치 2단계는 **그날 바뀐 줄만**(`WHERE DATE_TRUNC('day', last_updt_dtm) = 오늘`) 덮어씀. 화면은 조회 전용.
- 'CI명' · '중계정명'은 계정과목 테이블 글자가 아니라 **공통코드 ID** 를 따라가 보여 줌 → 공통코드가 바뀌면 여기 표시도 바뀜.

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 그대로 | `GET /accountTitles` (`basis:accountTitle/repository/AccountTitleRepository.java`, Spring Data REST + QueryDSL) | 계정명 = **대소문자 무시 부분 일치**(`koreanName` → `containsIgnoreCase`), 계정코드 `contains()`, 페이지 나누기 | 같은 API |
| 바꿈 | CI(위탁 코드) 조건 | 화면에 없음 (`consignmentCode` 조건은 QueryDSL 에 있음) | `consignmentCode` 조건으로 거르기 — API 는 그대로, 조건만 보냄 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | CI 고르기 = 매출 · 인건비 · 외주비 · 재료비 · 경비 · A/S비 | 'CI' = **위탁 코드(공통코드 `PM0232`)** — 값은 DB 에서 확인해야 함. 목업 선택지는 its 공통코드 `계정과목_상위_구분_코드`(매출 · 매출원가 · 인건비 · IT전문가비 · 외주비 · 재료비 · 경비 · 사내간접비 · A/S비 …)와 비슷한데, **이 코드는 계정과목 테이블과 연결된 칸이 없음** | PM0232 실제 값으로 바꾸기(정해주실 것 1) |
| 2 | 목업 문서: 'AS-IS 계정명은 정확히 같아야 찾음(제 해석)' | 서버가 계정명을 **부분 일치 · 대소문자 무시**로 찾음 | 문서 문장 고침 |
| 3 | '중계정명' 칸 | 실제로는 **약정항목**(공통코드 `중분류_약정항목_코드`) 이름. 숨은 칸 '중계정코드'엔 위탁 코드값이 들어감(AS-IS 칸 이름 오류) | 칸 이름 그대로 둘지 정해주실 것 2 |

#### DB 에 있는데 AS-IS 에 안 나오는 것

| 데이터 | 쓸모 (제 해석) |
|---|---|
| 상태(`PM0039`) | 폐기된 계정 거르기 — 쓸모 큼 |
| **원가 사용 · 예산 사용** | 수행원가 · 실행예산에서 쓰는 계정인지 바로 보임 |
| 중계정 코드 · 대계정 코드 | 계정 묶음 확인 |
| 통제 구분 · 구분 코드 · 약칭 · 영문명 | 지난번 '굳이 필요 없다'로 정함 |

#### 2차 개편

| # | 구분 | 내용 | 제안 |
|---|---|---|---|
| 1 | 불편 | 폐기 · 미사용 계정이 섞여 보임(상태 칸 없음) | 상태 칸 또는 '사용 중만' 체크 |
| 2 | 불편 | "이 계정이 원가 · 예산에 쓰이는지"를 볼 수 없음 | 원가 사용 · 예산 사용 칸(예 · 아니오) |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | CI 고르기의 선택지 — 위탁 코드(PM0232) 실제 값 / 원가 묶음(`계정과목_상위_구분_코드`) | 원가 묶음으로 거르려면 계정과목 ↔ 원가 묶음 연결 데이터가 필요(지금 없음) |
| 2 | '중계정명' 칸 이름을 '약정항목'으로 바꿀지 | 현업이 '중계정명'으로 알고 있으면 그대로 |

### 2-3. P단가 탭

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| 단가표 | `BZM_STD_LBRC_MPM_UNTP` — `basis:unitPrice/UnitPrice.java` | 적용연도(`APLT_YR`) · 적용 시작일(`APLT_DT`) · 종료일(`END_DT`) · 확정일(`DCID_DT`) · 확정 여부(`DCID_YN`) · **구분별 단가 목록은 JSON 한 칸**(`UNTP_LIST_JSN`, jsonb). (적용 시작일 · 연도) 짝은 중복 불가 |
| 구분별 단가 | JSON 안 — `basis:unitPrice/PriceList.java` | 표준단가(= 화면 직접비) · 간접원가(= 간접비) · 반영단가(= 인건비, 표준 + 간접) · 인센티브(= IB) · **등급 코드 `PriceCode`(자바 enum)** |
| 급여단가 | — | **저장 안 함**(`@Transient`). 주석상 '반영단가 − 인센티브'(다른 주석은 '표준단가 − 인센티브') |
| 확정자 | — | **칸 없음**. AS-IS 화면은 마지막 수정자(`audit.modifiedBy`)를 확정자로 보여 줌 |

- 등급 목록은 자바 enum(`PriceCode`) — 받은 소스엔 정의가 없음(공통 spec 라이브러리로 보임). **구분을 늘리려면 코드 배포 필요**.
- 쓰는 곳: 기간이 겹치는 단가표를 찾는 `GET /unitPrices/search/findAllByApplyYearMonthAndEndYearMonth`(`basis:unitPrice/repository/UnitPriceRepository.java` 쿼리 — 시작 · 종료 연월이 조회 기간과 겹치면) → 인건비 계산(its).

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 그대로 | `GET /unitPrices/findApplyYearGroupByApplyYear` (`basis:unitPrice/rest/UnitPriceRestController.java`) | 연도 목록(최근 순) | 같음 |
| 그대로 | `GET /unitPrices/search/findByApplyYear` | 그 연도 단가표 | 같음 |
| 바꿈 | 저장 `POST /unitPrices`(Spring Data REST `save`) — 화면은 `applyUnitPriceApi.save` | 등록 · 수정 · 확정 모두 이걸로(확정 = `confirmed=true` + 확정일 넣어 저장). 권한: **운영자(`BS_SYS_ADMIN`)만** + IP 허용 — 시스템관리자(`SYS_MNGR`)는 못 함 | 같은 저장(12/03: 확정자 칸 안 만듦 — AS-IS 처럼). 확정 · 수정을 누가 할 수 있는지 권한 확인 |
| 고장 | `POST /unitPrices/:confirme` | 경로에 `{id}` 가 없는데 `@PathVariable id` 를 받음 — 부르면 오류. 화면에서 안 씀 | 확정을 따로 부르려면 고쳐야 함(`/unitPrices/{id}/:confirm`) |
| 안 씀 | `POST /unitPrices/save` (`UnitPriceLogic.saveUnitPrice`) | 그냥 저장(예전 '이전 연도 종료일 자동' 로직은 주석) | — |
| 새로 | 엑셀 올리기 · 내려받기 | 없음 | 화면에서 파일을 읽어 저장 API 로 보내면 됨(목업 방식). 서버 새 API 는 필요 없음 |
| 새로 | 다음 연도 등록 검사 | 없음(같은 연도 + 같은 시작일만 막힘) | 연도 겹침 · 기간 겹침 검사를 서버에서도(목업은 화면에서 함). **2026.12.09** 등록 팝업에서 연도를 직접 치거나 고름(AS-IS 는 마지막 연도 + 1 고정) → 이미 있는 연도 막기도 서버에서 |
| 바꿈 | 수정(같은 `POST /unitPrices`) | 확정 뒤에도 고침 | **2026.12.09 화면에서 고치기 없앰**(현업) — 등록만. 저장 API 가 등록 · 수정을 같이 하므로 이미 있는 단가표를 덮어쓰지 못하게 서버에서 막을지 확인 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | **급여단가를 값으로 저장 · 엑셀 칸 · 다음 연도로 복사** | DB 에 **저장 안 됨**(계산값) | 급여단가는 보기 전용 계산값(공식 확인 — 정해주실 것 2), 엑셀 · 복사에서 빼기 |
| 2 | 확정자 = [확정]을 누른 사람(저장됨) · [확정] 버튼 따로 | 확정자 칸이 없음. AS-IS 는 확정일자 옆에 마지막 수정자 이름(사번) · 확정은 [수정] 중 단가 구분 라디오 + [완료] | **12/03 고침** — AS-IS 처럼: [확정] 버튼 없앰, [수정] 중 확정단가 / 임시단가를 골라 [저장], 확정일자 옆에 저장한 사람 |
| 3 | 구분 P0 ~ P10 11줄 | 등급은 enum `PriceCode` — 실제 값 확인 필요(AS-IS 프론트에 `P1B` · `P1P` 거르는 코드) | 실제 enum 값으로 |
| 4 | 연도끼리 기간 겹침 검사 | 서버엔 없음 | 서버에도(위 API) |

#### DB 에 있는데 AS-IS 에 안 나오는 것

| 데이터 | 쓸모 (제 해석) |
|---|---|
| 적용 종료일(`END_DT`) | AS-IS 화면엔 시작일만 강조 — 목업은 적용기간으로 이미 보여 줌 |
| 수정 이력(`audit` 등록자 · 수정자 · 일시) | '누가 언제 고쳤는지' — 확정 뒤 수정이 있으니 쓸모 큼 |

#### 2차 개편

| # | 구분 | 내용 | 제안 |
|---|---|---|---|
| 1 | 불편 | 확정된 단가표를 고쳐도 기록이 안 남음(단가표 1줄을 덮어씀) | 수정 이력(누가 · 언제 · 무엇) 보기 |
| 2 | 확인 | 단가는 인건비 계산 때 그때그때 읽음 — 확정 뒤 고치면 이후 계산부터 바뀜(이미 저장된 실행예산 값은 그대로 — 지난 분석) | 확인창 문구로 충분한지 |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | ~~확정자 칸을 새로 둘지~~ | **[12/03 결정] AS-IS 처럼** — 확정자 칸 없음, 확정일자 옆에 마지막 수정자(`audit.modifiedBy`). 확정은 [수정] 중 단가 구분을 골라 저장. 백엔드 바꿀 것 없음. 엑셀 내려받기 · 올리기는 필요 기능이라 그대로 |
| 2 | 급여단가 공식 — 반영단가 − IB / 표준단가(직접비) − IB (주석 두 개가 다름) | 백엔드 확인 |
| 3 | 확정 · 수정 권한 — 지금 운영자(`BS_SYS_ADMIN`)만 | 시스템관리자도 할지 |
| 4 | ~~고치기를 없애 임시 단가표를 확정으로 바꿀 길이 없음~~ | **[12/09 결정]** 임시 = 확정 금액 엑셀 올리기(올리면 확정)만, 확정 = 아무것도 못 함([확정] 버튼 없음). 저장 API(`POST /unitPrices`)에서도 확정된 단가표 저장을 막기 |

### 2-4. 회계결산일자 탭

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| 회계결산일자 | `BZM_ACNTG_STAC_DT` — `basis:accountDay/model/AccountDay.java` | 적용연월(`APLT_YM`, 6자리) · 회계 결산일(`ACNTG_STAC_DT`) · 회계 마감일(`ACNTG_CLOS_DT`) · 이전 결산일(`BF_ACNTG_STAC_DT`) · 이전 마감일(`BF_ACNTG_CLOS_DT`). **모두 날짜(`LocalDate`) — 시각 없음** |

- 넣는 곳: 배치 · 연계 없음. API `saveList` 로만(AS-IS 관리자 화면은 조회 전용 → 실제로는 DB 직접 입력으로 보임 — 제 해석).
- 쓰는 곳 (its):
  - **최종 결산월** = `applyYearMonth` 내림차순 **첫 줄**(`its:budget/total/StacLogic.java` `getLastestAccountDay()`, `its:resource/service/ResourcePlanDetailCreateLogic.java`) — **마감일과 상관없이 가장 큰 연월**.
  - 월 실행예산 집계 = 그 달 **마감일 이전**(`bgtAprvCmplDt.before(마감일)`, 마감일 당일 승인은 빠짐)에 승인된 버전(`its:budget/total/TotalExecutionBudgetCalcLogic.java`). 마감일이 비면 다른 처리.

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 그대로 | `GET /accountDays` (QueryDSL · 페이지) · `GET /accountDays/:applyYearList` · `GET /accountDays/search/findFirstByApplyYearMonth` (`basis:accountDay/rest/AccountDayRestController.java`) | 조회 · 연도 목록 · 한 달 | 같음 |
| 바꿈 | `POST /accountDays/:saveList` (`basis:accountDay/AccountDayLogic.java` `saveListAccountDay`) | 연월 순으로 정렬 → 줄마다 **앞 달 결산일을 이전 결산일에 넣고 저장**. 앞 달이 없으면 오류. **표가 비어 있을 때 첫 줄은 저장하지 않고 넘어감**(버그). 이전 마감일은 안 채움. 같은 연월 중복을 막는 설정이 엔티티에 없음(DB 제약은 확인 필요) | 추가 · 수정을 한 번에. 같은 연월이면 고치기(지금은 새 줄이 생길 수 있음), 결산일 ≤ 마감일 · 앞 달보다 뒤 검사(목업 규칙)를 서버에도 |
| 그대로 | `DELETE /accountDays/:deleteList` | 실제 삭제 | 마감일이 안 온 줄만 지우게 서버에서도 막기 |
| 바꿈 | `POST /accountDays/:saveList` 의 수정 | 마감 지난 달도 고침 | **2026.12.09** 마감일이 지난 달은 화면에서 고치지 못함 → 저장 때 서버에서도 그 달 값 바꿈을 막기 |
| 확인 | 권한 | `saveList` · `deleteList` 에 **권한 검사가 없음** | 운영자 · 시스템관리자 + IP 로 막기 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | **지금 마감월 = 마감일이 오늘 이전인 가장 최근 달**(`admin-asis-closedate.js` `acxCloseYm`, `close-month.js` 같음) | 백엔드 최종 결산월 = **가장 큰 적용연월 한 줄**(마감일 무시) → 목업 [＋ 결산월 추가]로 다음 달을 미리 넣으면 **그 순간부터 백엔드는 그 달을 결산월로 씀** | 정해주실 것 1 |
| 2 | 확인 필요로 남긴 '시각이 있을 수 있음' | 컬럼이 날짜뿐 — **시각 없음** | 날짜만으로 확정(문서 고침) |
| 3 | 이전 두 칸 없앰 | DB 에는 있고 저장 때 자동으로 채움(화면엔 필요 없음) | 그대로 — 단 이전 마감일은 백엔드가 안 채움(버그) |

#### DB 에 있는데 AS-IS 에 안 나오는 것

| 데이터 | 쓸모 (제 해석) |
|---|---|
| 수정 이력(`audit`) | 마감일을 누가 바꿨는지 — 결산 기준이라 쓸모 큼 |

#### 2차 개편

| # | 구분 | 내용 | 제안 |
|---|---|---|---|
| 1 | 불편 | 다음 달을 미리 넣으면 백엔드 기준 결산월이 바로 바뀜(목업 화면은 '마감 전'으로 보여 줘 헷갈림) | 정해주실 것 1 |
| 2 | 불편 | 저장하면 인력계획 반영 · 외주비 계산 기준이 바뀌는데 안내만 토스트 | 저장 전 확인창에 '결산월이 ○○ → ○○ 로 바뀝니다' |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | 최종 결산월 기준 — 백엔드처럼 '가장 큰 연월' / 목업처럼 '마감일이 지난 가장 최근 달' | 미리 넣어 두는 운영을 하려면 **백엔드를 '마감일 지난 달'로 바꿔야 함**(`StacLogic.getLastestAccountDay` 등 2곳). 아니면 목업에서 '다음 달은 마감일이 지난 뒤 추가'로 막기 |
| 2 | 저장 · 삭제 권한(지금 없음) | 운영자 · 시스템관리자 + IP |

---

## 메일 관리 (먼저 적어 둠 — 2026.12.07 [메일] 재구성)

> 메뉴 순서상 뒤쪽이지만, [메일] 화면 재구성(메일별 발송 이력)이 백엔드 변경을 부르므로 먼저 적습니다. 화면 변경은 `10-관리자-ASIS메뉴.md` '메일 관리 — [메일] 한 화면으로 재구성'.

#### 데이터는 어디서 오나

| 데이터 | 테이블 · 파일 | 내용 |
|---|---|---|
| 메일링 | `BZM_EMLG` — `postbox:mailing/model/Mailing.java` | 서비스(`SVC_TP_CD`) · 제목(`EMLG_TITL_NM`) · 연결 이벤트 · 수신자유형 · 수신자(JSON) · 업무키 · 템플릿 id(`BZM_MAIL_TMPLT_ID`) · 연결화면 · 발송형식 · 발송주기(JSON). **사용여부 · 코드 칸 없음** |
| 템플릿 | `Template` — 메일링이 `templateId` 로 가리킴 | 여러 메일링이 같은 템플릿을 가리킬 수 있음(막는 제약 없음) |
| 발송 기록 | `BZH_MAIL_SNDN_HST` — `postbox:history/model/History.java` | 발송일(`SNDN_DT`, **날짜만** `LocalDate`) · JSON(`SNDN_HST_JSN`: 보낸 사람 · 받는 사람 · 제목 · 내용). **메일링 id · 결과(성공 / 실패) 칸 없음** |

- 기록은 `postbox:mailing/MailingLogic.java` `sendAndHistory()` 가 **보내기에 성공한 뒤에만** 저장합니다. 보내다 오류가 나면(`MessagingException`) 기록이 남지 않습니다 → 지금 구조로는 '실패' 기록이 없습니다.

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| 그대로 | `GET /mailings` · `POST /mailings` · `DELETE /mailings` | 메일링 목록 · 저장 · 삭제 | 같음. 메일 코드 칸은 아래 '새로' |
| 그대로 | `GET /templates` · `POST /templates` · `DELETE /templates` | 템플릿 | 같음. 목업은 메일링 + 템플릿을 [저장] 한 번에 → 두 번 호출(한 번에 묶을지는 개발 판단) |
| **새로** | 발송 기록에 **메일링 id(또는 메일 코드) 칸** | 없음 — 어느 메일링으로 보냈는지 모름 | `sendAndHistory()` 에서 메일링 id 를 함께 저장. 조회 `GET /histories` 에 메일링 조건. **[메일] > 발송 이력이 이것에 기댐** |
| **새로** | 발송 기록에 **결과 칸(성공 / 실패)** | 성공만 기록, 실패는 서버 로그뿐 | 보내기 실패도 기록(예외를 잡아 실패로 저장) |
| **새로** | 발송 기록 조회 조건 · 쪽 나누기 | 목록 전체 | 기록이 많아 **메일링 id · 발송일시 기간(분 단위 — 2026.12.10, 최대 7일 — 2026.12.09, 서버도 같은 제한 권장) · 수신자 · 상태 + 쪽(page · size)** 으로 조회. 수신자는 지금 JSON(`SNDN_HST_JSN`) 안에 있어 그대로는 거르기 어려움 → 수신자 칸을 따로 두거나 검색 방법 개발 협의 |
| **새로** | 재발송 | 없음 | 기록 id 로 다시 보내고 새 기록을 남김 |
| ~~새로~~ | ~~실패 모두 재발송~~ | 없음 | **필요 없음(2026.12.09)** — 이 버튼이 있던 [발송 현황] 탭을 뺌. 실패는 발송 이력에서 줄마다 재발송 |
| **새로** | 메일 코드 | 업무 코드가 제목 앞부분으로 메일링을 찾음(`findByTitleStartsWith`) | 메일링에 코드 칸 + 코드로 찾기(2026.12.02 제안 그대로) |
| 결정 필요 | 테스트 발송(나에게) | 없음 | 목업 스텁. 넣으려면 '지금 양식 + 예시 값으로 나에게 보내기' API — 발송 기록에는 남기지 않는 쪽 |

#### 목업에서 틀린 곳

| # | 목업 | 실제 (AS-IS · DB) | 고칠 것 |
|---|---|---|---|
| 1 | 발송 이력의 발송일시가 초까지(`2026-12-07 09:15:22`) | `SNDN_DT` 는 날짜뿐. AS-IS 화면은 등록 시각(`audit.createdDateTime`)을 씀 | 시각은 등록 시각으로 — 문제 없음(확인만) |

#### 정해주실 것

| # | 내용 | 지금 생각 |
|---|---|---|
| 1 | 메일별 발송 이력 — 발송 기록에 메일링 id · 결과 칸 추가 | 현업이 요청한 화면의 핵심이라 필요. 칸 이름 · 예전 기록(메일링 id 없음) 처리는 개발 협의 |
| 2 | 사용여부 | 넣지 않기로 함(2026.12.07). 제안(제 해석): 잠깐 멈출 메일은 발송형식을 '수동'으로 바꿔 두면 자동 발송이 안 됨 |

---

## 운영 관리 > 외부 연동 (2026.12.09 연동 작업 목록 + 실행 이력)

> AS-IS 에 없는 화면. 화면 변경은 `10-관리자-ASIS메뉴.md` '외부 연동 — 연동 작업 목록 + 실행 이력'. 12/08 헬스 체크 상태판은 현업 설명으로 뺌. **백엔드에서 연동 범위를 정하면 바뀔 수 있음.**

#### 데이터는 어디서 오나

| 데이터 | 근거 | 내용 |
|---|---|---|
| 연동 작업 목록 | `base-batch` 의 Job(`erp` · `hr` · `epis` · `ams` · `serviceflow` · `salesforce` 패키지) | Job ID(`bas_0001_da_exchangerate_job` 등) · 이름. 실행 주기는 `BaseScheduler` 주석 — 실제 cron 은 설정 서버(`base-batch.schedule.*`)에 있어 저장소에서 못 봄 |
| 받는 곳 | `base-biz-integration` 의 `*Proxy` · `*FeignClient` → `BZI_*` 테이블 | 현업이 말한 'proxy 로 딸 수 있음'의 근거(제 해석) |
| 실행 기록 | Spring Batch 실행 기록(`BATCH_JOB_EXECUTION` 등) — 배치 / 스케줄 실행 현황과 같은 곳 | 시작 · 종료 · 상태 · 건수(읽은 · 쓴 수) · 오류. **송신(전표 생성)처럼 배치가 아닌 프로세스는 기록 자리가 없음 — 개발 확인** |

#### API

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| **새로** | 연동 작업 목록 + 마지막 실행 | 없음 | 시스템 · 작업 이름 · 방향 · 실행 주기 · Job ID · 저장 테이블 + 마지막 실행(시작 · 걸린 시간 · 결과 · 건수). 시스템 · 결과 · 이름 조건 |
| **새로** | 작업별 실행 이력 | 없음(배치 실행 기록 조회는 있음) | Job ID · 실행일 기간(**최대 7일**, 서버도 같은 제한 권장) · 결과 · 쪽(20건) |
| 없앰 | 상대 시스템 헬스 체크 · [지금 확인] · 데이터 수신 기록 | (12/08 목업에만 있었음) | 현업 요청으로 뺌 |
| 없앰 | 연동 등록 · 수정 · 삭제 | (예전 목업에만 있음) | 개발 작업이라 화면 기능으로 두지 않음 |

#### 정해주실 것

- 연동 범위(어떤 작업을 보여 줄지)와 작업 이름 · 시스템 묶음 — 목업은 base-batch Job 기준.
- 'ERP - 전표 생성'(송신)이 실제로 있는지 · 실행 기록을 어디에 남길지.
- Salesforce 고객사 Job 실행 주기 · 실행 이력 보관 기간.


## 배치 / 스케줄 (2026.12.09 — Job명 드롭다운 · 조회 7일)

| 구분 | API | 지금 (AS-IS) | TO-BE 에서 |
|---|---|---|---|
| **새로** | 배치 서버에 등록된 Job(Spring Bean) 목록 | 없음 — [행추가] 때 Job명을 직접 침 | [수정] Job명 드롭다운에 씀. Bean 으로 등록된 Job 만 돌 수 있어 목록에서만 고르게(현업). 저장된 Job 의 Job명은 못 바꿈 — 서버 저장 API 도 이름 변경을 막기 |
| 바뀜 | 실행 이력 조회 기간 | 최대 1개월 | **최대 7일**(화면은 달력에서 막음, 서버도 같은 제한 권장) |
| 바뀜 | 실행 이력 조회 일시 단위 | 날짜(일) | **2026.12.10 분 단위** — 시작 · 종료 일시(YYYY-MM-DD HH:MM)를 넘기고 그 안의 실행만. 화면은 탭을 열어도 저절로 조회하지 않음([조회] 때만 호출) |
