// ════════════════════════════════════════════════════════════════
//  관리자 > 게시판 · 자료 관리 > [공지사항] · [Q&A] · [첨부파일] 탭 — [2026.12.02 남주]
//  AS-IS: base-front src/views/admin/board/notice/NoticeAdmin.vue · board/qna/QnaAdmin.vue · attachedFile/AttachedFileManagement.vue
//  admin-asis.js 의 aasStdHtml('notice' | 'qna') 를 데코레이터로 감싸고 AAS_RENDER.file 을 덮는다(admin-asis.js · admin-menu-group.js 는 고치지 않음).
//  데이터는 admin-asis.js 의 AAS.notice · AAS.qna · AAS.folder · AAS.file 을 그대로 씀(칸만 더함)
//
//  AS-IS 와 같게: 표 칸
//   · 공지사항: 공지사항ID · 구분 · 제목 · 메인팝업 · 조직 · 작성자 · 등록일 · 조회수 — 제목을 누르면 수정
//   · Q&A: QNA ID · 구분 · 제목 · 조직 · 작성자 · 등록일 · 조회수 · Q&A상태(답변예정이면 [답변등록])
//   · 첨부파일: No. · 폴더경로 · 파일명 · 상세조회 · 등록일 · 다운로드 — 폴더를 고르면 그 폴더 파일만, 파일명 검색은 전체 폴더. 파일 삭제 없음
//  AS-IS 버그 고침
//   · 관리자가 글을 열어 봐도 조회수가 오르지 않음(AS-IS 는 관리자가 열 때마다 +1)
//   · 공지 수정 때 게시일이 앞에 열었던 글 것으로 보이던 문제(글을 불러오기 전에 채움) — 연 글의 게시일
//   · 공지를 고쳐 저장하면 작성자 · 조직이 고친 사람으로 바뀌던 문제 — 처음 쓴 사람 그대로, 최종 수정자 · 일시는 따로 남김
//   · Q&A 상태 칸: 답변예정이 아니면 눌러도 아무 일 없던 문제 — 어느 상태든 눌러 상세를 엶
//   · 폴더 [수정] 중 기존 폴더 이름을 고치면 이름이 바뀌지 않고 새 폴더가 생기던 문제 — 기존 폴더 이름은 고칠 수 없게
//   · 업로드 때 같은 이름 파일 검사가 결과를 쓰지 않던 문제 — 같은 폴더에 같은 이름이 있으면 막음
//  쓸모 있어 더한 것 / 쓸모없어 뺀 것
//   · 15건씩 페이지 나누기(AS-IS 크기) + N개씩 보기
//   · 삭제: AS-IS [행삭제] → [저장] 두 번 → 줄마다 [삭제] → 확인창 한 번. 하는 일 없던 목업 [저장] 없앰. 등록 · 답변 전 '저장하시겠습니까?' 한 번 더 묻기 없앰
//   · 공지: 게시일 · 첨부파일(여러 개) 칸 더함(AS-IS 와 같음). 표 위에 메인팝업 켜진 공지 건수
//   · Q&A: 상세 팝업에 질문 · 첨부 · 지금 답변(답변자 · 일시 · 공개여부) · 답변 입력(공개여부 · 구분). 표 위 '답변 안 한 질문 N건'(누르면 그것만)
//   · [2026.12.02] Q&A 상태는 답변예정([답변등록]) / 답변완료 2가지만 — AS-IS 의 확인 중 · 조치 중 없앰. 답변을 저장하면 답변완료
//   · [2026.12.02] Q&A 작성자 댓글 · 댓글에 답변 없앰(AS-IS 에는 있으나 공수가 커서 뺌 — 남주)
//   · [2026.12.02] 관리 칸 [삭제] 옆에 '…'가 보이던 것(칸이 좁아 버튼이 잘림) 고침
//   · [2026.12.02] Q&A 구분: 서비스(수주 · 플랫폼 · 투자 · 인력추정 — 서비스 통일로 의미 없음) → 문의 유형(사용 방법 문의 · 데이터 확인 요청 · 오류 신고 · 권한 · 계정 요청 · 개선 요청 · 기타). 예전 값은 제목을 보고 옮김
//   · [2026.12.02] Q&A 답변 입력을 서식 편집기로(메일 템플릿과 같은 Toast UI Editor — AS-IS 도 같은 편집기, 처음엔 보이는 그대로 편집 모드). 지금 답변도 서식대로 보임. 편집기를 못 불러오면 글 상자
//   · 첨부파일: 폴더 [수정] → [상위추가] [하위추가] 트리에 바로 → [저장](한 번에 여러 개). 업로드는 폴더를 고른 뒤에만
//  [2026.12.07] UX 점검 반영
//   · 등록일이 '2026-11-…'로 잘리던 것(글자 14px 로 키운 뒤) → 날짜 칸 96 → 110px
//   · 줄마다 [삭제] · 관리 칸 뺌 → 공지 수정 팝업 · Q&A 상세 팝업 아래 왼쪽 [삭제] (제목 칸이 76px 넓어짐, 빨간 버튼 15줄 반복 없어짐). 잘린 제목은 마우스를 올리면 전체 제목
//   · 공지 등록 · 수정 / Q&A 답변 팝업: 쓰던 내용이 있으면 바깥 클릭 · Esc · ✕ · [취소] 때 '저장하지 않고 닫을까요?' (admCloseModal 데코레이터, 게시판 팝업에만)
//   · 글자 대비 4.5:1 이상(흐린 회색 → #475569) · Q&A 문의 유형은 표 · 팝업 모두 같은 회색 태그(팝업은 빨간 배지였음), 표 태그 12px
//   · 첨부파일: '상세조회' 칸 뺌 → 파일명을 누르면 상세. 폴더경로 칸 24 → 22%, 긴 파일명은 두 줄. 회색 [업로드]에 마우스를 올리면 왜 안 되는지 바로 옆에 말풍선
//  확인 필요: 게시일의 쓰임 — AS-IS 프론트(관리자 · 사용자)는 저장만 하고 어디에도 안 씀. 서버(공지 기능은 its-biz-project-master 에 없음)도 확인 못 함
// ════════════════════════════════════════════════════════════════

var ABD_ME = { emp: '13016', name: '신성호', org: 'AX ERP사업부 1팀' };   // 목업 로그인 사용자(IP · P단가 탭과 같은 사람)
var ABD_SIZES = [10, 15, 20, 50, 100];
var ABD_PG = { notice: { page: 1, size: 15, q: null }, qna: { page: 1, size: 15, q: null } };
var ABD_NOTICE_TYPES = ['공지', '작업공지', '안내', '긴급작업공지'];
var ABD_QNA_TYPES = ['사용 방법 문의', '데이터 확인 요청', '오류 신고', '권한 · 계정 요청', '개선 요청', '기타'];   // 문의 유형(무엇을 해 줘야 하는지) — 서비스 구분 대신
// 예전 구분(서비스) → 문의 유형: 목업 질문은 제목으로, 나머지는 예전 값으로
var ABD_QNA_MAP_TITLE = { '외주비 PO가 원가현황에 안 보입니다': '데이터 확인 요청', '데이터 다운로드 권한 요청': '권한 · 계정 요청', '투자 프로젝트 종료 후 실적 수정 가능 여부': '데이터 확인 요청',
  '원가현황 화면이 느립니다': '오류 신고', '외주 업체 추가가 안 됩니다': '오류 신고', '로그인 후 메뉴가 안 보입니다': '권한 · 계정 요청', '경비 실적 반영 기준일 문의': '데이터 확인 요청',
  '엑셀 다운로드 파일이 깨집니다': '오류 신고', '재료비 계획 수정 권한 문의': '권한 · 계정 요청', '실행예산 버전 비교 방법': '개선 요청' };
var ABD_QNA_MAP_OLD = { '수주': '사용 방법 문의', '플랫폼': '오류 신고', '투자': '사용 방법 문의', '인력추정': '사용 방법 문의' };
var ABD_QNA_STATES = ['답변예정', '답변완료'];   // 상태 2가지만(답변예정 = 표에서 [답변등록])
var ABD_ATT = null;          // 공지 등록/수정 팝업의 첨부 목록(저장 전)
var ABD_FD = null;           // 첨부파일: 고른 폴더 id(null = 전체)
var ABD_FED = null;          // 첨부파일 폴더 수정 중: { add: [{ id, name, up }], err: { id: 메시지 } }

function abdE(s) { return aasE(s); }
function abdNow() { return aasNow(); }

// ── 데이터 보강(한 번만): ID · 게시일 · 첨부 · 답변자 등 AS-IS 칸, 페이지가 보이도록 목업 글 더함 ──
(function abdSeed() {
  if (typeof AAS === 'undefined' || !AAS.notice || !AAS.qna) return;
  var changed = false;
  if (!AAS.notice.some(function (r) { return r.id; })) {
    var moreN = [
      ['공지', '2026년 하반기 프로젝트 원가 점검 일정', 'N', '재무팀', '고현수', '2026-10-21', 154], ['안내', 'PO 발행 후 실적 반영 시점 안내', 'N', '구매팀', '이수빈', '2026-10-14', 203],
      ['작업공지', '결재 시스템 연동 점검(10/11)', 'N', '데이터플랫폼팀', '배준우', '2026-10-08', 66], ['공지', '추석 연휴 기간 시스템 운영 안내', 'N', '데이터플랫폼팀', '배준우', '2026-09-26', 341],
      ['안내', '프로젝트 개설 신청서 작성 가이드 개정', 'N', 'AX ERP사업부 1팀', '신성호', '2026-09-15', 118], ['공지', '9월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-09-03', 260],
      ['작업공지', '원가현황 화면 성능 개선 배포(8/30)', 'N', '데이터플랫폼팀', '배준우', '2026-08-27', 92], ['안내', '외주비 업체별 예산 입력 방법 안내', 'N', 'AX ERP사업부 2팀', '장재호', '2026-08-19', 175],
      ['공지', '8월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-08-04', 248], ['긴급작업공지', '7/25(금) 긴급 서버 점검', 'N', '데이터플랫폼팀', '배준우', '2026-07-24', 389],
      ['안내', 'AI 레포트 화면 오픈 안내', 'N', '데이터사업부', '오세린', '2026-07-15', 422], ['공지', '7월 실행예산 마감 일정 안내', 'N', '재무팀', '고현수', '2026-07-02', 233],
      ['안내', '권한 신청 절차 변경 안내', 'N', '데이터플랫폼팀', '한민석', '2026-06-20', 137], ['작업공지', 'ERP 계정과목 동기화 배치 추가', 'N', '데이터플랫폼팀', '배준우', '2026-06-10', 58],
    ];
    moreN.forEach(function (x) { AAS.notice.push({ type: x[0], title: x[1], pop: x[2], org: x[3], writer: x[4], date: x[5], views: x[6], body: x[1] + ' — 자세한 내용은 첨부를 확인하세요.' }); });
    AAS.notice.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var n = AAS.notice.length;
    AAS.notice.forEach(function (r, i) { r.id = 1000 + n - i; r.start = r.start || ''; r.files = r.files || []; });
    var p = AAS.notice.find(function (r) { return r.type === '긴급작업공지'; }); if (p) { p.start = '2026-11-26'; p.files = [{ name: '정기점검_안내.pdf', size: 248320 }]; }
    changed = true;
  }
  if (!AAS.qna.some(function (r) { return r.id; })) {
    var moreQ = [
      ['수주', '계획 MM 엑셀 업로드 양식 문의', 'AX ERP사업부 1팀', '윤가은', '2026-10-30', 18, '답변완료'], ['플랫폼', '원가현황 화면이 느립니다', '데이터사업부', '한민석', '2026-10-24', 25, '답변예정'],
      ['인력추정', '인력추정 기준 연차 문의', 'AX ERP사업부 2팀', '장재호', '2026-10-17', 12, '답변완료'], ['수주', '실행예산 버전 비교 방법', '재무팀', '정다희', '2026-10-09', 33, '답변완료'],
      ['투자', '투자 프로젝트 예산 이월 가능 여부', '재무팀', '정다희', '2026-09-29', 21, '답변완료'], ['수주', '외주 업체 추가가 안 됩니다', 'AX ERP사업부 2팀', '장재호', '2026-09-22', 16, '답변완료'],
      ['플랫폼', '로그인 후 메뉴가 안 보입니다', '데이터사업부', '오세린', '2026-09-12', 40, '답변완료'], ['수주', '경비 실적 반영 기준일 문의', 'AX ERP사업부 1팀', '윤가은', '2026-09-03', 27, '답변완료'],
      ['인력추정', 'P레벨 기준 변경 시 반영 시점', 'AX ERP사업부 1팀', '신성호', '2026-08-25', 19, '답변완료'], ['수주', '프로젝트 종료 신청 취소 방법', 'AX ERP사업부 2팀', '장재호', '2026-08-14', 23, '답변완료'],
      ['플랫폼', '엑셀 다운로드 파일이 깨집니다', '데이터사업부', '한민석', '2026-08-05', 31, '답변완료'], ['투자', '투자 심의 자료 첨부 위치', '재무팀', '정다희', '2026-07-28', 14, '답변완료'],
      ['수주', '재료비 계획 수정 권한 문의', 'AX ERP사업부 1팀', '윤가은', '2026-07-16', 20, '답변완료'],
    ];
    moreQ.forEach(function (x) { AAS.qna.push({ type: x[0], title: x[1], org: x[2], writer: x[3], date: x[4], views: x[5], state: x[6], q: x[1] + '에 대해 알려 주세요.', a: x[6] === '답변완료' ? '안내드린 방법으로 처리해 주세요.' : '' }); });
    AAS.qna.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var m = AAS.qna.length;
    AAS.qna.forEach(function (r, i) {
      r.id = 500 + m - i; r.files = r.files || []; r.open = r.open !== false;
      if (r.a && !r.aBy) { r.aBy = '배준우'; r.aOrg = '데이터플랫폼팀'; r.aAt = r.date + ' 17:20'; }
      r.at = r.date + ' 09:' + ('0' + (i % 60)).slice(-2);
    });
    var f = AAS.qna.find(function (r) { return r.title.indexOf('외주비 PO') >= 0; });
    if (f) f.files = [{ name: 'PO_화면캡처.png', size: 182300 }];
    changed = true;
  }
  if (changed) aasPersist();
})();

(function abdQnaTwoStates() {
  if (typeof AAS === 'undefined' || !AAS.qna) return;
  var ch = false;
  AAS.qna.forEach(function (r) {
    var st = r.a ? '답변완료' : '답변예정';
    if (r.state !== st) { r.state = st; ch = true; }
    if (ABD_QNA_TYPES.indexOf(r.type) < 0) { r.type = ABD_QNA_MAP_TITLE[r.title] || ABD_QNA_MAP_OLD[r.type] || '기타'; ch = true; }
    if (r.comment || r.reply2) { delete r.comment; delete r.reply2; delete r.reply2By; delete r.reply2At; ch = true; }
  });
  if (ch) aasPersist();
  var sc = typeof AAS_SC !== 'undefined' && AAS_SC.qna;
  if (sc) (sc.search || []).forEach(function (x) { if (x.k === 'state') x.opts = ABD_QNA_STATES.slice(); if (x.k === 'type') x.opts = ABD_QNA_TYPES.slice(); });
})();

// ── 페이지 나누기 ──
function abdPaged(key, rows) {
  var pg = ABD_PG[key], q = aasApplied[key] || null;
  if (q !== pg.q) { pg.page = 1; pg.q = q; }
  var last = Math.max(1, Math.ceil(rows.length / pg.size)); if (pg.page > last) pg.page = last;
  var start = (pg.page - 1) * pg.size;
  return { part: rows.slice(start, start + pg.size), start: start, last: last };
}
function abdGo(key, n) { ABD_PG[key].page = n; asiteRender(); }
function abdSize(key, v) { var pg = ABD_PG[key], first = (pg.page - 1) * pg.size; pg.size = Number(v) || 15; pg.page = Math.floor(first / pg.size) + 1; asiteRender(); }
function abdPager(key, page, last) {
  last = Math.max(1, last || 1);   // [2026.12.23] 1쪽뿐이어도 쪽 번호는 늘 보임(숨기지 않음)
  var btn = function (n, label, dis, on, title) { return '<button class="abd-pg' + (on ? ' on' : '') + '"' + (dis ? ' disabled' : ' onclick="abdGo(\'' + key + '\',' + n + ')"') + (title ? ' title="' + title + '"' : '') + '>' + label + '</button>'; };
  var from = Math.max(1, Math.min(page - 2, last - 4)), to = Math.min(last, from + 4), nums = '';
  for (var n = from; n <= to; n++) nums += btn(n, n, false, n === page);
  return '<div class="abd-pager">' + btn(1, '«', page === 1, false, '처음') + btn(page - 1, '‹', page === 1, false, '이전') + nums + btn(page + 1, '›', page === last, false, '다음') + btn(last, '»', page === last, false, '마지막') + '</div>';
}
function abdSizeSel(key) {
  return '<label class="abd-size"><select onchange="abdSize(\'' + key + '\',this.value)">' + ABD_SIZES.map(function (n) { return '<option value="' + n + '"' + (n === ABD_PG[key].size ? ' selected' : '') + '>' + n + '개씩 보기</option>'; }).join('') + '</select></label>';
}
function abdIdx(key, id) { return AAS[key].findIndex(function (r) { return r.id === id; }); }
function abdFiles(list) {
  return (list || []).length ? '<ul class="abd-files">' + list.map(function (f) { return '<li>📎 ' + abdE(f.name) + ' <span class="adm-muted">' + aasSize(f.size) + '</span></li>'; }).join('') + '</ul>' : '';
}

// ════ 공지사항 ════
function abdNoticeHtml() {
  var all = AAS.notice, rows = all.filter(function (r) { return aasMatch('notice', r); });
  var p = abdPaged('notice', rows), pop = all.filter(function (r) { return r.pop === 'Y'; }).length;
  var tc = function (v) { return v === '긴급작업공지' ? 'red' : v === '작업공지' ? 'amber' : 'abd-blue'; };
  var body = p.part.length ? p.part.map(function (r) {
    return '<tr><td class="num adm-muted">' + r.id + '</td><td><span class="adm-pill ' + tc(r.type) + '">' + abdE(r.type) + '</span></td>'
      + '<td><button class="abd-link" onclick="abdNoticeForm(' + r.id + ')" title="' + abdE(r.title) + '">' + abdE(r.title) + '</button>' + ((r.files || []).length ? ' <span class="adm-muted" title="첨부 ' + r.files.length + '개">📎</span>' : '') + '</td>'
      + '<td style="text-align:center">' + (r.pop === 'Y' ? '<b class="abd-y">Y</b>' : '<span class="adm-muted">N</span>') + '</td>'
      + '<td>' + abdE(r.org) + '</td><td>' + abdE(r.writer) + '</td><td class="adm-muted">' + abdE(r.date) + '</td><td class="num">' + aasMoney(r.views) + '</td></tr>';
  }).join('') : aasEmpty(8);
  var range = rows.length ? ' <span class="adm-muted">· ' + (p.start + 1) + '–' + (p.start + p.part.length) + '번째</span>' : '';
  return '<div class="abd-wrap">' + aasSearchHtml('notice')
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + all.length + '건</span>' + range + '</span>'
    + (pop ? '<span class="abd-chip red" title="사용자가 로그인하면 메인 화면에 팝업으로 뜹니다">메인팝업 켜짐 ' + pop + '건</span>' : '')
    + '<span class="aas-sp"></span>' + abdSizeSel('notice') + '<button class="adm-btn pri" onclick="abdNoticeForm(null)">＋ 공지사항 등록</button></div>'
    + '<table class="adm-table aas-table abd-table"><colgroup><col style="width:88px"><col style="width:108px"><col><col style="width:72px"><col style="width:132px"><col style="width:68px"><col style="width:110px"><col style="width:60px"></colgroup>'
    + '<thead><tr><th class="num">공지사항ID</th><th>구분</th><th>제목</th><th style="text-align:center">메인팝업</th><th>조직</th><th>작성자</th><th>등록일</th><th class="num">조회수</th></tr></thead><tbody>' + body + '</tbody></table>'
    + abdPager('notice', ABD_PG.notice.page, p.last)
    + '<div class="adm-note">※ 제목을 누르면 수정 · 삭제합니다. 메인팝업을 켠 공지는 사용자가 로그인하면 메인 화면에 팝업으로 뜹니다(여러 건이면 여러 개 — 제 해석).<br>※ 관리자가 열어 보는 것은 조회수에 넣지 않습니다. 게시일은 쓰는 사람이 정하는 날짜이며, 표의 등록일은 올린 날(자동)입니다.</div></div>';
}
function abdNoticeForm(id) {
  var i = id == null ? -1 : abdIdx('notice', id), r = i >= 0 ? AAS.notice[i] : { type: '공지', pop: 'N', title: '', body: '', start: '', files: [] };
  ABD_ATT = JSON.parse(JSON.stringify(r.files || []));
  var info = i >= 0 ? '<div class="abd-meta">공지사항ID <b>' + r.id + '</b> · 작성자 <b>' + abdE(r.writer) + '</b> (' + abdE(r.org) + ') · 등록일 ' + abdE(r.date) + ' · 조회수 ' + aasMoney(r.views)
      + (r.modBy ? ' · <span title="처음 쓴 사람은 그대로 둡니다">최종 수정 ' + abdE(r.modBy) + ' ' + abdE(r.modAt) + '</span>' : '') + '</div>' : '';
  admModal('<div class="adm-modal wide abd-modal"><div class="adm-modal-head"><b>' + (i >= 0 ? '공지사항 수정' : '새로운 공지사항') + '</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>' + info
    + '<div class="adm-form abd-form">'
    + '<div class="adm-field"><label>구분<span class="req">*</span></label><select id="abd-n-type">' + ABD_NOTICE_TYPES.map(function (t) { return '<option' + (t === r.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'
    + '<div class="adm-field"><label>게시일</label><input id="abd-n-start" type="date" value="' + abdE(r.start || '') + '"></div>'
    + '<div class="adm-field"><label>메인팝업</label><label class="abd-switch"><input id="abd-n-pop" type="checkbox"' + (r.pop === 'Y' ? ' checked' : '') + '> 로그인하면 메인 화면에 팝업으로 띄움</label></div>'
    + '<div class="adm-field full"><label>제목<span class="req">*</span></label><input id="abd-n-title" value="' + abdE(r.title) + '"></div>'
    + '<div class="adm-field full"><label>내용<span class="req">*</span></label><textarea id="abd-n-body" rows="9">' + abdE(r.body) + '</textarea></div>'
    + '<div class="adm-field full"><label>첨부파일</label><div id="abd-att">' + abdAttHtml() + '</div></div>'
    + '</div><div class="adm-modal-foot">' + (i >= 0 ? '<button class="adm-btn del abd-foot-del" onclick="abdNoticeAskDel(' + r.id + ')">삭제</button>' : '') + '<button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="abdNoticeSave(' + (i >= 0 ? r.id : 'null') + ')">' + (i >= 0 ? '수정' : '등록') + '</button></div></div>');
  ABD_SNAP = abdFormNow();
}
function abdAttHtml() {
  return '<div class="abd-att">' + ABD_ATT.map(function (f, n) { return '<span class="abd-att-i">📎 ' + abdE(f.name) + ' <em>' + aasSize(f.size) + '</em><button onclick="abdAttDel(' + n + ')" title="첨부에서 없앰">✕</button></span>'; }).join('')
    + '<label class="adm-btn sm abd-att-add">＋ 파일 추가<input type="file" multiple onchange="abdAttAdd(this)"></label></div>'
    + '<div class="adm-muted abd-att-h">여러 개 올릴 수 있습니다. (목업: 이름 · 크기만 기록)</div>';
}
function abdAttAdd(el) { Array.prototype.forEach.call(el.files || [], function (f) { ABD_ATT.push({ name: f.name, size: f.size }); }); document.getElementById('abd-att').innerHTML = abdAttHtml(); }
function abdAttDel(n) { ABD_ATT.splice(n, 1); document.getElementById('abd-att').innerHTML = abdAttHtml(); }
function abdNoticeSave(id) {
  var g = function (k) { var el = document.getElementById('abd-n-' + k); return el ? String(el.value).trim() : ''; };
  var type = g('type'), title = g('title'), body = g('body');
  if (!type) { admToast('구분을 선택해 주세요.'); return; }
  if (!title) { admToast('제목을 입력해 주세요.'); document.getElementById('abd-n-title').focus(); return; }
  if (!body) { admToast('내용을 입력해 주세요.'); document.getElementById('abd-n-body').focus(); return; }
  var pop = document.getElementById('abd-n-pop').checked ? 'Y' : 'N', start = g('start');
  if (id == null) {
    var nid = Math.max.apply(null, AAS.notice.map(function (r) { return r.id || 0; }).concat([1000])) + 1;
    AAS.notice.unshift({ id: nid, type: type, title: title, body: body, pop: pop, start: start, files: ABD_ATT, org: ABD_ME.org, writer: ABD_ME.name, date: aasToday(), views: 0 });
  } else {
    var r = AAS.notice[abdIdx('notice', id)];   // 작성자 · 조직 · 등록일은 처음 그대로(AS-IS 는 고친 사람으로 바뀜)
    r.type = type; r.title = title; r.body = body; r.pop = pop; r.start = start; r.files = ABD_ATT; r.modBy = ABD_ME.name; r.modAt = abdNow();
  }
  ABD_ATT = null; ABD_SNAP = null; aasPersist(); admCloseModal(); asiteRender(); admToast('저장했습니다.');
}
function abdNoticeAskDel(id) {
  var r = AAS.notice[abdIdx('notice', id)]; if (!r) return;
  aasConfirm('삭제 확인', '<b>' + abdE(r.title) + '</b> 공지를 삭제하시겠습니까?' + (r.pop === 'Y' ? '<br><b style="color:#c40025">메인팝업이 켜진 공지입니다.</b>' : '') + '<br><span class="adm-muted">삭제 후에는 되돌릴 수 없습니다.</span>', '삭제', 'abdDel(\'notice\',' + id + ')');
}
function abdDel(key, id) { ABD_SNAP = null; var i = abdIdx(key, id); if (i >= 0) AAS[key].splice(i, 1); aasPersist(); admCloseModal(); asiteRender(); admToast('삭제했습니다.'); }

// ════ Q&A ════
function abdQnaWait() { aasDraft.qna = { state: '답변예정' }; aasSearch('qna'); }
function abdQnaHtml() {
  var all = AAS.qna, rows = all.filter(function (r) { return aasMatch('qna', r); });
  var p = abdPaged('qna', rows), wait = all.filter(function (r) { return r.state === '답변예정'; }).length;
  var body = p.part.length ? p.part.map(function (r) {
    var st = r.state === '답변예정' ? '<button class="adm-btn sm pri abd-ans" onclick="abdQnaOpen(' + r.id + ')">답변등록</button>'
      : '<button class="adm-pill green aas-pillbtn" onclick="abdQnaOpen(' + r.id + ')" title="눌러서 상세 · 답변 수정">답변완료</button>';
    return '<tr><td class="num adm-muted">' + r.id + '</td><td><span class="adm-tag">' + abdE(r.type) + '</span></td>'
      + '<td><button class="abd-link" onclick="abdQnaOpen(' + r.id + ')" title="' + abdE(r.title) + '">' + abdE(r.title) + '</button>' + ((r.files || []).length ? ' <span class="adm-muted">📎</span>' : '') + '</td>'
      + '<td>' + abdE(r.org) + '</td><td>' + abdE(r.writer) + '</td><td class="adm-muted">' + abdE(r.date) + '</td><td class="num">' + aasMoney(r.views) + '</td>'
      + '<td class="abd-act" style="text-align:center">' + st + '</td></tr>';
  }).join('') : aasEmpty(8);
  var range = rows.length ? ' <span class="adm-muted">· ' + (p.start + 1) + '–' + (p.start + p.part.length) + '번째</span>' : '';
  return '<div class="abd-wrap">' + aasSearchHtml('qna')
    + '<div class="adm-toolbar aas-bar"><span class="aas-cnt">검색결과 <b>' + rows.length + '</b>건 <span class="adm-muted">/ 총 ' + all.length + '건</span>' + range + '</span>'
    + (wait ? '<button class="abd-chip red abd-chipbtn" onclick="abdQnaWait()" title="답변예정인 질문만 보기">답변 안 한 질문 ' + wait + '건</button>' : '')
    + '<span class="aas-sp"></span>' + abdSizeSel('qna') + '</div>'
    + '<table class="adm-table aas-table abd-table"><colgroup><col style="width:72px"><col style="width:128px"><col><col style="width:132px"><col style="width:68px"><col style="width:110px"><col style="width:60px"><col style="width:104px"></colgroup>'
    + '<thead><tr><th class="num">QNA ID</th><th>구분</th><th>제목</th><th>조직</th><th>작성자</th><th>등록일</th><th class="num">조회수</th><th style="text-align:center">Q&A상태</th></tr></thead><tbody>' + body + '</tbody></table>'
    + abdPager('qna', ABD_PG.qna.page, p.last)
    + '<div class="adm-note">※ 질문은 사용자가 Q&A 화면에서 올립니다. 제목이나 상태를 누르면 질문 · 답변을 보고 답변을 등록 · 수정하거나 질문을 삭제합니다. 상태는 답변예정([답변등록]) · 답변완료 두 가지이며, 답변을 저장하면 답변완료가 됩니다.<br>※ 관리자가 열어 보는 것은 조회수에 넣지 않습니다.</div></div>';
}
function abdQnaOpen(id) {
  var r = AAS.qna[abdIdx('qna', id)]; if (!r) return;
  var q = '<div class="abd-qa"><div class="abd-qa-h"><span class="adm-tag">' + abdE(r.type) + '</span><b class="abd-sym">Q</b><b>' + abdE(r.title) + '</b><span class="aas-sp"></span><span class="adm-muted">' + abdE(r.org) + ' · ' + abdE(r.writer) + ' · ' + abdE(r.at || r.date) + '</span></div>'
    + '<div class="abd-qa-b">' + abdE(r.q) + '</div>' + abdFiles(r.files) + '</div>';
  var a = r.a ? '<div class="abd-qa ans"><div class="abd-qa-h"><b class="abd-sym a">A</b><b>답변</b>' + (r.open === false ? '<span class="adm-pill gray">비공개</span>' : '') + '<span class="aas-sp"></span><span class="adm-muted">' + abdE(r.aOrg || '') + ' · ' + abdE(r.aBy || '') + ' · ' + abdE(r.aAt || '') + '</span></div><div class="abd-qa-b abd-md" data-md="' + abdE(r.a) + '">' + abdE(r.a) + '</div></div>' : '';
  var form = '<div class="abd-qa inp"><div class="abd-qa-h abd-qa-opts"><b class="abd-sym a">A</b><b>' + (r.a ? '답변 수정' : '답변') + '</b>'
    + '<label class="abd-switch"><input id="abd-q-open" type="checkbox"' + (r.open === false ? '' : ' checked') + '> 공개</label>'
    + '<label>구분 <select id="abd-q-type">' + ABD_QNA_TYPES.map(function (s) { return '<option' + (s === r.type ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>'
    + '<span class="aas-sp"></span><span class="adm-muted">저장하면 답변완료</span></div>'
    + '<div id="abd-q-editor" class="ams-editor abd-editor"><textarea id="abd-q-body" rows="6" placeholder="답변 내용">' + abdE(r.a || '') + '</textarea><div class="adm-muted abd-ed-load">서식 편집기를 불러오는 중…</div></div></div>';
  var has = !!r.a;
  admModal('<div class="adm-modal wide abd-modal"><div class="adm-modal-head"><b>Q&A 상세 · 답변</b><span class="adm-muted abd-qid">QNA ID ' + r.id + ' · 조회수 ' + aasMoney(r.views) + '</span><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="abd-qa-wrap">' + q + a + form + '</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn del abd-foot-del" onclick="abdQnaAskDel(' + r.id + ')">삭제</button><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="abdQnaSave(' + r.id + ')">' + (has ? '수정' : '등록') + '</button></div></div>');
  ABD_SNAP = abdFormNow();
  abdQnaEditor();
}
// 서식 편집기 — 메일 템플릿(admin-asis-mail.js amsTuiLoad)과 같은 Toast UI Editor 를 불러와 붙임
var ABD_ED = null, ABD_ED_HOST = null;
function abdQnaEditor() {
  var host = document.getElementById('abd-q-editor'); if (!host) return;
  var done = function () {
    host = document.getElementById('abd-q-editor'); if (!host) return;
    var ta = document.getElementById('abd-q-body'), val = ta ? ta.value : '', ok = typeof AMS_TUI_STATE !== 'undefined' && AMS_TUI_STATE === 'ok' && window.toastui && window.toastui.Editor;
    var ld = host.querySelector('.abd-ed-load');
    if (!ok) { if (ld) ld.textContent = '서식 편집기를 불러오지 못해(인터넷 연결 확인) 글 상자로 입력합니다.'; return; }
    var wasDirty = ABD_SNAP != null && abdFormNow() !== ABD_SNAP;   // 편집기가 뜨기 전에 글 상자에 쓴 것이 있으면 기준을 그대로 둠
    host.innerHTML = ''; ABD_ED_HOST = host;
    ABD_ED = new window.toastui.Editor({ el: host, height: '280px', initialEditType: 'wysiwyg', previewStyle: 'vertical', initialValue: val, language: 'ko-KR', usageStatistics: false, hideModeSwitch: false, placeholder: '답변 내용',
      toolbarItems: [['heading', 'bold', 'italic', 'strike'], ['hr', 'quote'], ['ul', 'ol', 'task', 'indent', 'outdent'], ['table', 'image', 'link'], ['code', 'codeblock']] });
    if (!wasDirty && ABD_SNAP != null) ABD_SNAP = abdFormNow();   // 편집기가 바꿔 쓴 글을 기준으로
    Array.prototype.forEach.call(document.querySelectorAll('.abd-md'), function (el) {   // 지금 답변 — 서식대로
      var md = el.getAttribute('data-md') || ''; el.innerHTML = ''; el.classList.add('abd-md-on');
      if (window.toastui.Editor.factory) window.toastui.Editor.factory({ el: el, viewer: true, initialValue: md, usageStatistics: false });
    });
  };
  if (typeof amsTuiLoad === 'function') amsTuiLoad(done); else done();
}
function abdQnaBody() {
  if (ABD_ED && ABD_ED_HOST && document.body.contains(ABD_ED_HOST)) return String(ABD_ED.getMarkdown() || '').trim();
  var ta = document.getElementById('abd-q-body'); return ta ? String(ta.value).trim() : '';
}
function abdQnaSave(id) {
  var r = AAS.qna[abdIdx('qna', id)]; if (!r) return;
  var body = abdQnaBody();
  if (!body) { admToast('내용을 입력해 주세요.'); if (ABD_ED && ABD_ED_HOST && document.body.contains(ABD_ED_HOST)) ABD_ED.focus(); else { var ta = document.getElementById('abd-q-body'); if (ta) ta.focus(); } return; }
  r.state = '답변완료'; r.type = document.getElementById('abd-q-type').value; r.open = document.getElementById('abd-q-open').checked;
  r.a = body; r.aBy = ABD_ME.name; r.aOrg = ABD_ME.org; r.aAt = abdNow();
  ABD_SNAP = null; aasPersist(); admCloseModal(); asiteRender(); admToast('저장했습니다.');
}
function abdQnaAskDel(id) {
  var r = AAS.qna[abdIdx('qna', id)]; if (!r) return;
  aasConfirm('삭제 확인', '<b>' + abdE(r.title) + '</b> 질문을 삭제하시겠습니까?<br><span class="adm-muted">답변도 함께 지워지며 되돌릴 수 없습니다.</span>', '삭제', 'abdDel(\'qna\',' + id + ')');
}

// ════ 첨부파일 ════
function abdFdAll() { return AAS.folder.concat(ABD_FED ? ABD_FED.add : []); }
function abdFdPath(id) {
  var all = abdFdAll(), p = [], f = all.find(function (x) { return x.id === id; });
  while (f) { p.unshift(f.name || '(새 폴더)'); var up = f.up; f = all.find(function (x) { return x.id === up; }); }
  return '/' + p.join('/');
}
function abdFdPick(id) { ABD_FD = id; aasApplied.file = null; aasDraft.file = null; asiteRender(); }
function abdFileSearch() {
  var w = ((aasDraft.file || {}).name || '').trim();
  if (!w) { aasApplied.file = null; asiteRender(); return; }   // AS-IS 는 '검색할 파일 명을 입력하세요.' — 비우고 [조회]하면 고른 폴더 목록으로
  aasSearch('file');
}
function abdFileHtml() {
  var all = abdFdAll(), tree = [], ed = !!ABD_FED;
  (function walk(up, lv) { all.filter(function (f) { return f.up === up; }).forEach(function (f) { tree.push({ f: f, lv: lv }); walk(f.id, lv + 1); }); })(0, 0);
  var side = '<button class="aas-tree-i lv0' + (ABD_FD == null ? ' on' : '') + '" onclick="abdFdPick(null)">전체 <span class="adm-muted">' + AAS.file.length + '</span></button>'
    + tree.map(function (t) {
      var isNew = ed && ABD_FED.add.indexOf(t.f) >= 0, cnt = AAS.file.filter(function (x) { return x.folder === t.f.id; }).length, m = isNew && ABD_FED.err[t.f.id];
      if (isNew) return '<div class="abd-fd-new lv' + (t.lv + 1) + '"><input id="abd-fd-' + t.f.id + '" class="aco-in' + (m ? ' apr-bad' : '') + '" value="' + abdE(t.f.name) + '" placeholder="폴더명(공백 없이)" oninput="abdFdName(' + t.f.id + ',this.value)">'
        + '<button class="abd-x" onclick="abdFdDrop(' + t.f.id + ')" title="추가 취소">✕</button>' + (m ? '<div class="apr-err">' + m + '</div>' : '') + '</div>';
      return '<button class="aas-tree-i lv' + (t.lv + 1) + (ABD_FD === t.f.id ? ' on' : '') + '" onclick="abdFdPick(' + t.f.id + ')">📁 ' + abdE(t.f.name) + ' <span class="adm-muted">' + cnt + '</span></button>';
    }).join('');
  var sideBtns = ed
    ? '<div class="aas-side-btns abd-fd-btns"><button class="adm-btn sm" onclick="abdFdAdd(0)">＋ 상위추가</button><button class="adm-btn sm" onclick="abdFdAdd(ABD_FD)">＋ 하위추가</button>'
      + '<button class="adm-btn sm" onclick="abdFdCancel()">취소</button><button class="adm-btn sm pri" onclick="abdFdSave()">저장</button></div>'
    : '<div class="aas-side-btns"><button class="adm-btn sm" onclick="abdFdEdit()">수정</button></div>';
  var q = aasApplied.file, w = q && (q.name || '').trim().toLowerCase();
  var rows = AAS.file.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) {
    if (w) return x.r.name.toLowerCase().indexOf(w) >= 0;            // 파일명 검색 = 전체 폴더(AS-IS)
    return ABD_FD == null || x.r.folder === ABD_FD;                   // 폴더를 고르면 그 폴더 파일만(AS-IS)
  });
  var body = rows.length ? rows.map(function (x, n) {
    return '<tr><td class="num adm-muted">' + (n + 1) + '</td><td class="adm-code">' + abdE(abdFdPath(x.r.folder)) + '</td><td class="abd-fname"><button class="abd-link abd-flink" onclick="aasFileDetail(' + x.i + ')" title="눌러서 상세조회">' + abdE(x.r.name) + '</button></td>'
      + '<td class="adm-muted">' + abdE(String(x.r.date).slice(0, 10)) + '</td>'
      + '<td style="text-align:center"><button class="adm-btn sm ghost" onclick="aasFileDown(' + x.i + ')">⬇ 다운로드</button></td></tr>';
  }).join('') : aasEmpty(5, w ? '파일명에 맞는 파일이 없습니다.' : ABD_FD != null ? '이 폴더에 파일이 없습니다.' : '조회된 데이터가 없습니다.');
  var title = w ? '전체 폴더에서 \'' + abdE(q.name.trim()) + '\' 검색' : ABD_FD == null ? '전체 폴더' : abdE(abdFdPath(ABD_FD));
  var up = ABD_FD != null && !w ? '<button class="adm-btn pri" onclick="abdUpload()">⬆ 업로드</button>' : '<span class="abd-tip" data-tip="' + (ABD_FD == null ? '왼쪽에서 올릴 폴더를 먼저 고르세요' : '파일명 검색 중에는 올릴 수 없습니다 — [초기화]를 누르세요') + '"><button class="adm-btn pri" disabled>⬆ 업로드</button></span>';
  var d = aasDraft.file || {};
  return '<div class="abd-wrap"><div class="aas-searchbox"><div class="aas-sf"><label>파일명</label><input class="adm-search abd-fq" placeholder="전체 폴더를 대상으로 검색됩니다." value="' + abdE(d.name || '') + '" oninput="aasSetDraft(\'file\',\'name\',this.value)" onkeydown="if(event.key===\'Enter\')abdFileSearch()"></div>'
    + '<div class="aas-sbtns"><button class="adm-btn" onclick="aasReset(\'file\')">초기화</button><button class="adm-btn pri" onclick="abdFileSearch()">조회</button></div></div>'
    + '<div class="aas-split"><div class="aas-side abd-side"><div class="aas-side-h">폴더' + (ed ? ' <span class="abd-chip">수정 중</span>' : '') + '</div>' + side + sideBtns + '</div>'
    + '<div class="aas-main"><div class="adm-toolbar aas-bar"><span class="abd-ftitle"><b>파일 목록</b> <span class="adm-code">' + title + '</span> <span class="adm-muted">' + rows.length + '건</span></span><span class="aas-sp"></span>' + up + '</div>'
    + '<table class="adm-table aas-table abd-table"><colgroup><col style="width:56px"><col style="width:22%"><col><col style="width:110px"><col style="width:112px"></colgroup>'
    + '<thead><tr><th class="num">No.</th><th>폴더경로</th><th>파일명</th><th>등록일</th><th style="text-align:center">다운로드</th></tr></thead><tbody>' + body + '</tbody></table></div></div>'
    + '<div class="adm-note">※ 공지 · Q&A · 결재 첨부 등 시스템에 올라온 파일을 폴더별로 봅니다. 파일명 검색은 전체 폴더에서 찾고, 파일명을 누르면 상세가 열립니다.<br>'
    + '※ 파일은 여기서 지우지 않습니다(원래 글의 첨부가 깨질 수 있음). 폴더는 [수정]에서 추가만 되고, 이름의 공백은 지우고 저장됩니다.</div></div>';
}
// 폴더 추가(수정 모드)
function abdFdEdit() { ABD_FED = { add: [], err: {} }; asiteRender(); }
function abdFdCancel() { ABD_FED = null; if (ABD_FD != null && !AAS.folder.some(function (f) { return f.id === ABD_FD; })) ABD_FD = null; asiteRender(); }
function abdFdAdd(up) {
  if (up == null) { admToast('하위 폴더를 만들 폴더를 먼저 고르세요.'); return; }
  var id = Math.max.apply(null, abdFdAll().map(function (f) { return f.id; }).concat([0])) + 1;
  ABD_FED.add.push({ id: id, name: '', up: up || 0 }); asiteRender();
  setTimeout(function () { var el = document.getElementById('abd-fd-' + id); if (el) el.focus(); }, 30);
}
function abdFdName(id, v) { var f = ABD_FED.add.find(function (x) { return x.id === id; }); if (f) f.name = v; delete ABD_FED.err[id]; }
function abdFdDrop(id) { ABD_FED.add = ABD_FED.add.filter(function (x) { return x.id !== id && x.up !== id; }); delete ABD_FED.err[id]; asiteRender(); }
function abdFdSave() {
  if (!ABD_FED.add.length) { ABD_FED = null; asiteRender(); admToast('변경사항이 없습니다.'); return; }
  var err = {}, all = abdFdAll();
  ABD_FED.add.forEach(function (f) {
    f.name = String(f.name || '').replace(/\s+/g, '');
    if (!f.name) { err[f.id] = '폴더명을 넣어 주세요.'; return; }
    if (all.some(function (x) { return x !== f && x.up === f.up && x.name === f.name; })) err[f.id] = '같은 위치에 같은 이름이 있습니다.';
  });
  if (Object.keys(err).length) { ABD_FED.err = err; asiteRender(); admToast('입력 내용을 확인해 주세요.'); return; }
  var n = ABD_FED.add.length; ABD_FED.add.forEach(function (f) { AAS.folder.push({ id: f.id, name: f.name, up: f.up }); });
  ABD_FED = null; aasPersist(); asiteRender(); admToast('저장했습니다. (폴더 ' + n + '개)');
}
// 업로드 — 고른 폴더에만, 같은 폴더에 같은 이름이 있으면 막음
function abdUpload() {
  if (ABD_FD == null) return;
  admModal('<div class="adm-modal"><div class="adm-modal-head"><b>첨부파일 업로드</b><button class="adm-modal-x" onclick="admCloseModal()">✕</button></div>'
    + '<div class="aas-confirm">올릴 폴더: <b class="adm-code">' + abdE(abdFdPath(ABD_FD)) + '</b><br>파일을 고른 뒤 [업로드]를 누르세요. 여러 개 고를 수 있습니다.<br><input type="file" id="abd-up-file" multiple style="margin-top:12px"><div id="abd-up-err" class="apr-err" style="text-align:left"></div></div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="admCloseModal()">취소</button><button class="adm-btn pri" onclick="abdUploadSave()">업로드</button></div></div>');
}
function abdUploadSave() {
  var el = document.getElementById('abd-up-file'), fs = el && el.files ? Array.prototype.slice.call(el.files) : [], er = document.getElementById('abd-up-err');
  if (!fs.length) { er.textContent = '업로드할 파일을 선택해 주세요.'; return; }
  var dup = fs.filter(function (f) { return AAS.file.some(function (x) { return x.folder === ABD_FD && x.name === f.name; }); }).map(function (f) { return f.name; });
  if (dup.length) { er.textContent = '같은 폴더에 같은 이름의 파일이 있습니다: ' + dup.join(', '); return; }
  fs.forEach(function (f) { var ext = (f.name.split('.').pop() || '').toLowerCase(); AAS.file.unshift({ folder: ABD_FD, name: f.name, real: Math.random().toString(16).slice(2, 10) + '.' + ext, size: f.size, ext: ext, date: abdNow() }); });
  aasPersist(); admCloseModal(); asiteRender(); admToast('저장했습니다. (' + fs.length + '개 — 목업: 이름 · 크기만 기록)');
}

// ── [2026.12.07] 쓰던 내용이 있는 게시판 팝업을 닫을 때 확인 — admCloseModal 데코레이터(바깥 클릭 · Esc · ✕ · [취소] 모두 이 함수를 부름) ──
var ABD_SNAP = null;   // 팝업을 열 때의 입력값(null = 확인 안 함)
function abdFormNow() {
  if (!document.querySelector('.abd-modal')) return null;
  var v = ['abd-n-type', 'abd-n-start', 'abd-n-pop', 'abd-n-title', 'abd-n-body', 'abd-q-open', 'abd-q-type'].map(function (id) { var el = document.getElementById(id); return !el ? '' : el.type === 'checkbox' ? el.checked : el.value; });
  v.push(ABD_ATT ? JSON.stringify(ABD_ATT) : '');
  if (document.getElementById('abd-q-editor')) v.push(abdQnaBody());
  return JSON.stringify(v);
}
function abdAskRemove() { var a = document.getElementById('abd-ask'); if (a) a.remove(); }
function abdAskClose() {
  if (document.getElementById('abd-ask')) return;
  var a = document.createElement('div'); a.id = 'abd-ask'; a.className = 'adm-modal-ov abd-ask-ov';
  a.innerHTML = '<div class="adm-modal" style="width:400px"><div class="adm-modal-head"><b>저장하지 않고 닫을까요?</b></div>'
    + '<div class="aas-confirm">쓰던 내용이 저장되지 않고 사라집니다.</div>'
    + '<div class="adm-modal-foot"><button class="adm-btn" onclick="abdAskRemove()">계속 쓰기</button><button class="adm-btn del" onclick="abdCloseDiscard()">저장 안 하고 닫기</button></div></div>';
  a.onclick = function (e) { if (e.target === a) abdAskRemove(); };
  document.body.appendChild(a);
}
function abdCloseDiscard() { ABD_SNAP = null; ABD_ATT = null; abdAskRemove(); admCloseModal(); }
var abdCloseModalBefore = admCloseModal;
admCloseModal = function () {
  if (document.getElementById('abd-ask')) { abdAskRemove(); return; }   // 확인 창이 떠 있을 때 Esc = 계속 쓰기
  if (ABD_SNAP != null && document.querySelector('.abd-modal') && abdFormNow() !== ABD_SNAP) { abdAskClose(); return; }
  ABD_SNAP = null;
  return abdCloseModalBefore.apply(this, arguments);
};

// ── 등록 ──
(function abdRegister() {
  if (typeof aasStdHtml === 'function') {
    var before = aasStdHtml;
    aasStdHtml = function (key, opt) { return key === 'notice' ? abdNoticeHtml() : key === 'qna' ? abdQnaHtml() : before(key, opt); };
  }
  if (typeof AAS_RENDER !== 'undefined') AAS_RENDER.file = abdFileHtml;
})();

(function abdStyle() {
  if (document.getElementById('abd-style')) return;
  var st = document.createElement('style'); st.id = 'abd-style';
  st.textContent = ''
    + '.abd-table{table-layout:fixed}.abd-table td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.abd-table td.abd-act{overflow:visible;text-overflow:clip}'
    + '.abd-link{border:0;background:none;padding:0;font:inherit;font-weight:700;color:#0f172a;cursor:pointer;text-align:left;max-width:calc(100% - 52px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}.abd-link:hover{color:var(--sk-blue,#2563eb);text-decoration:underline}'
    + '.adm-pill.abd-blue{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}.abd-y{color:#b80022}.abd-ans{padding:3px 10px}'
    + '.abd-chip{display:inline-flex;align-items:center;margin-left:10px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:800;background:#eef2f7;color:#475569;border:1px solid #dbe2ea}.abd-chip.red{background:#fdecec;color:#b80022;border-color:#f5c2c0}'
    + '.abd-chipbtn{cursor:pointer;font-family:inherit}.abd-chipbtn:hover{filter:brightness(.97);text-decoration:underline}'
    + '.abd-pager{display:flex;justify-content:center;gap:4px;margin:14px 0 4px}'
    + '.abd-pg{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--sk-border,#d6dbe4);background:#fff;border-radius:8px;font-family:inherit;font-size:13.5px;font-weight:600;color:#334155;cursor:pointer}'
    + '.abd-pg:hover:not(:disabled){background:#f1f5f9}.abd-pg.on{background:var(--sk-blue,#2563eb);border-color:var(--sk-blue,#2563eb);color:#fff}.abd-pg:disabled{opacity:.4;cursor:default}'
    + '.abd-size select{height:34px;padding:0 10px;margin-right:8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-family:inherit;font-size:13px;color:#334155;background:#fff;cursor:pointer}'
    + '.abd-modal{width:820px;max-width:calc(100vw - 32px)}.abd-meta{margin:12px 20px 0;padding:8px 12px;border-radius:8px;background:#f8fafc;color:#475569;font-size:12.5px}'
    + '.abd-switch{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#334155;cursor:pointer;padding-top:6px}'
    + '.abd-att{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.abd-att-i{display:inline-flex;align-items:center;gap:6px;padding:4px 6px 4px 10px;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;font-size:12.5px;background:#f8fafc}'
    + '.abd-att-i em{font-style:normal;color:#94a3b8}.abd-att-i button{border:0;background:none;color:#94a3b8;cursor:pointer;font-size:12px}.abd-att-i button:hover{color:#dc2626}'
    + '.abd-att-add{position:relative;overflow:hidden;cursor:pointer}.abd-att-add input{position:absolute;inset:0;opacity:0;cursor:pointer}.abd-att-h{font-size:12px;margin-top:4px}'
    + '.abd-files{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.abd-files li{padding:3px 10px;border:1px solid var(--sk-border,#e5e7eb);border-radius:8px;font-size:12.5px;background:#fff}'
    + '.abd-qid{margin-left:10px;font-size:12px}.abd-qa-wrap{padding:14px 20px;display:flex;flex-direction:column;gap:10px;max-height:62vh;overflow:auto}'
    + '.abd-qa{border:1px solid var(--sk-border,#e5e7eb);border-radius:10px;padding:10px 14px;background:#fff}.abd-qa.ans{background:#f8fafc}.abd-qa.cmt{background:#fffbeb;border-color:#fde68a}.abd-qa.inp{border-color:#bfdbfe;background:#f8fbff}'
    + '.abd-qa-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;color:#0f172a}.abd-qa-h .adm-muted{font-size:12px}'
    + '.abd-qa-b{margin-top:8px;font-size:13.5px;line-height:1.65;color:#334155;white-space:pre-wrap}.abd-md-on{white-space:normal}.abd-md-on .toastui-editor-contents{font-size:13.5px}'
    + '.abd-editor{margin-top:8px}.abd-editor .toastui-editor-defaultUI{border-radius:8px;font-family:inherit;background:#fff}.abd-editor .toastui-editor-contents{font-size:14px}.abd-ed-load{font-size:12px;margin-top:4px}'
    + '.abd-sym{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:#1e293b;color:#fff;font-size:12px}.abd-sym.a{background:var(--sk-blue,#2563eb)}.abd-sym.c{background:#d97706}'
    + '.abd-qa-opts label{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:#475569;margin-left:8px}.abd-qa-opts select{height:30px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-family:inherit;font-size:12.5px;padding:0 6px}'
    + '.abd-qa.inp textarea{width:100%;margin-top:8px;box-sizing:border-box;border:1px solid var(--sk-border,#d6dbe4);border-radius:8px;padding:8px 10px;font-family:inherit;font-size:13.5px;resize:vertical}'
    + '.abd-side{flex:0 0 230px}.abd-fd-new{padding:3px 4px}.abd-fd-new input{width:calc(100% - 26px)}.abd-fd-new.lv2{padding-left:18px}.abd-fd-new.lv3{padding-left:32px}.abd-fd-new.lv4{padding-left:46px}'
    + '.abd-x{border:0;background:none;color:#94a3b8;cursor:pointer;width:22px}.abd-x:hover{color:#dc2626}.abd-fd-btns{flex-wrap:wrap}'
    + '.abd-ftitle{font-size:13.5px;display:inline-flex;align-items:center;gap:8px}.aas-sf .adm-search.abd-fq{width:320px;max-width:320px}'
    + '.abd-wrap .adm-muted,.abd-wrap .adm-note,.abd-modal .adm-muted{color:#475569}.abd-wrap .adm-tag,.abd-modal .adm-tag{font-size:12px}'
    + '.abd-att-i em,.abd-att-i button,.abd-x{color:#475569}.abd-foot-del{margin-right:auto}.abd-ask-ov{z-index:400}'
    + '.abd-table td.abd-fname{white-space:normal}.abd-flink{max-width:100%;white-space:normal;overflow-wrap:anywhere;line-height:1.4}'
    + '.abd-tip{position:relative;display:inline-flex}.abd-tip button:disabled{pointer-events:none}'
    + '.abd-tip:hover::after{content:attr(data-tip);position:absolute;right:calc(100% + 8px);top:50%;transform:translateY(-50%);white-space:nowrap;background:#1e293b;color:#fff;font-size:13px;font-weight:600;padding:6px 10px;border-radius:6px;z-index:20;pointer-events:none}'
    + '.aco-in{padding:5px 8px;border:1px solid var(--sk-border,#d6dbe4);border-radius:7px;font-size:13px;box-sizing:border-box;font-family:inherit}.aco-in.apr-bad{border-color:#dc2626}.apr-err{color:#dc2626;font-size:11.5px;font-weight:700;margin-top:3px}';
  document.head.appendChild(st);
})();
