/**
 * 주간회의 대시보드 플랫폼 — 협업 DB (2026-11)
 *
 * 팀원이 화면에서 직접 입력·수정·저장하고, 저장된 내용이 모두에게 공유되는 저장소.
 * 저장소는 엘라 드라이브의 구글 시트 1개("대시보드_DB") — 탭마다 표 하나, 1행 머리글.
 * 사람이 시트를 직접 열어 확인하거나 엑셀로 내려받아도 그대로 읽히도록 머리글은 한글 이름을 쓴다.
 *
 * - 사업_원장: 광고·IP 사업을 "제안 → 확정/불발"까지 한 줄로 관리. KPI·계약 알림·인사이트가 모두 여기서 계산됨.
 * - KPI 금액은 추산치: 계약금액 × KPI 고정환율(KPI_환율 탭, 연도·통화별). 실입금액은 회계 확인 후 따로 입력.
 * - 날짜는 "2026-07-21"(일자) / "2026-07"(월만) / 빈칸(미정) 모두 허용 — 시트에는 글자로 저장(자동 날짜 변환 방지).
 * - 모든 추가·수정·삭제는 변경로그 탭에 기록(삭제는 행 전체를 남겨 복원 가능).
 * - 두 사람이 같은 행을 동시에 고치면 나중 저장은 거절하고 최신 내용을 돌려줌(덮어쓰기 방지).
 */

// ============================================================
// 표 정의 — 머리글(label)이 곧 시트 1행. type: text|longtext|number|select|date|flexdate|auto
// ============================================================
var DB_TABLES = {
  deals: {
    sheet: '사업_원장', idPrefix: null, editable: true,
    cols: [
      { key: 'id', label: '사업ID', type: 'auto' },
      { key: 'part', label: '파트', type: 'select', codes: 'parts', required: true },
      { key: 'year', label: 'KPI 기준연도', type: 'number', required: true }, // 실적 반영 연도 — 관리자·작성자 지정(실적 반영 ON 건을 작성자가 바꾸면 승인 대기로)
      { key: 'group', label: '아티스트 그룹', type: 'select', codes: 'groups', required: true },
      { key: 'artist', label: '아티스트', type: 'text', required: true },
      { key: 'brand', label: '브랜드/파트너', type: 'text', required: true },
      { key: 'name', label: '사업명(상세내용)', type: 'text' },
      { key: 'ctype', label: '계약유형', type: 'select', codes: 'ctypes', required: true },
      { key: 'ckind', label: '계약구분', type: 'select', codes: 'ckinds', required: true },
      { key: 'item', label: '품목', type: 'select', codes: 'items' },
      { key: 'country', label: '국가', type: 'text' },
      { key: 'cond', label: '계약조건', type: 'text' },
      { key: 'stage', label: '진행 단계', type: 'select', codes: 'stages', required: true },
      { key: 'stageDate', label: '단계 변경일', type: 'auto' },
      { key: 'shortDate', label: '최종 압축일', type: 'flexdate' },
      { key: 'decidedDate', label: '확정/불발일', type: 'flexdate' },
      { key: 'reason', label: '불발·보류 사유', type: 'text' },
      { key: 'startDate', label: '계약 시작일', type: 'flexdate' },
      { key: 'startStatus', label: '시작일 상태', type: 'select', codes: 'dateStatus' },
      { key: 'endDate', label: '계약 종료일', type: 'flexdate' },
      { key: 'endStatus', label: '종료일 상태', type: 'select', codes: 'dateStatus' },
      { key: 'months', label: '계약기간(개월)', type: 'number' },
      { key: 'cur', label: '계약통화', type: 'select', codes: 'currencies' }, // 최종 압축(가중치 70%) 이상이면 필수 — cleanRecord_
      { key: 'amount', label: '계약금액', type: 'number' },
      { key: 'kpiHalfManual', label: 'KPI 인정 반기(직접 지정)', type: 'select', codes: 'halves' }, // 비우면 계약 시작일 월로 자동 — 관리자·작성자 지정
      { key: 'kpiHalf', label: 'KPI 인정 반기', type: 'auto' },
      { key: 'kpiKrw', label: 'KPI 추산금액(KRW)', type: 'auto' },
      { key: 'approval', label: 'KPI 승인', type: 'auto' },
      { key: 'approvedBy', label: '승인자', type: 'auto' },
      { key: 'approvedAt', label: '승인일시', type: 'auto' },
      { key: 'weight', label: '단계 가중치', type: 'auto' },
      { key: 'weighted', label: '가중 예상금액(KRW)', type: 'auto' },
      { key: 'paidKrw', label: '실입금액(KRW)', type: 'number' },
      { key: 'paidDate', label: '입금일', type: 'flexdate' },
      { key: 'owner', label: '담당자', type: 'text' },
      { key: 'note', label: '비고', type: 'longtext' },
      { key: 'source', label: '데이터 출처', type: 'auto' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
      // 2026-11 추가(관리자 전용): 실적 인정 기준 — 'KPI 고정환율'(기본, 계약금액×고정환율) 또는 '실입금액'
      { key: 'kpiBasis', label: '실적 인정 기준', type: 'select', codes: 'kpiBases', adminOnly: true },
      { key: 'kpiCounted', label: '실적 인정금액(KRW)', type: 'auto' },
      // 기준이 '확정 금액'일 때의 원화 금액(관리자 입력 또는 마스터 시트의 KPI 인정 금액)
      { key: 'kpiFixedKrw', label: '확정 KPI 금액(KRW)', type: 'number', adminOnly: true },
      // 관리자 확인 사항: 중복 의심 등(서버가 자동으로 채우고, 관리자가 [확인 완료]로 지움)
      { key: 'dupCheck', label: '관리자 확인 사항', type: 'auto' },
      // 다음 할 일 — 목록에서 직접 선택(목록은 기준 정보에서 관리, 진행 단계와 연동 안 함). 예전에 직접 적은 값도 그대로 인정(loose)
      { key: 'nextAction', label: '다음 할 일', type: 'select', codes: 'nextActions', loose: true },
      // 등록일시 — 처음 저장(화면 입력·엑셀·BIS 업로드)된 시각. 이번 주 등록 건은 '신규' 표시
      { key: 'createdAt', label: '등록일시', type: 'auto' },
      // 신규 사업 섹션에 보여줄지(관리자가 [대시보드 표시]로 켬). 'Y'면 표시
      { key: 'newShow', label: '신규 사업 대시보드 표시', type: 'auto' },
      // 불발·보류 건 중 보고 진행 현황에 보여줄 건(관리자 선택, 기본 숨김)
      { key: 'reportShow', label: '보고 진행 현황 표시(불발·보류)', type: 'auto' },
      // 관리자가 '신규' 라벨을 지운 건(Y) — 신규 라벨·신규 건수·대시보드 신규 사업에서 제외
      { key: 'newHide', label: '신규 라벨 숨김', type: 'auto' },
      // 관리자가 플랫폼에서 직접 고친 BIS 갱신 칸(쉼표 구분) — 다음 BIS 업로드가 덮어쓰지 않음
      { key: 'bisLock', label: 'BIS 고정 칸', type: 'auto' },
      // 등록자(2026-12) — 처음 저장한 사람(화면 입력·엑셀·BIS 업로드). 예전 건은 변경로그의 첫 '추가' 기록으로 채움
      { key: 'createdBy', label: '등록자', type: 'auto' },
      // 전략목표 집계(2026-12) — 담당자가 사업마다 토글로 선택. 빈칸 = 아직 판단 안 함
      // 신규 파트너 여부: 본계약(광고·앰버서더·라이선싱 등) 중 같은 아티스트 기준 신규 브랜드/파트너면 '예' → 신규 파트너 본계약 목표에 집계
      { key: 'newPartner', label: '신규 파트너 여부', type: 'select', codes: 'yesNo' },
      // 부가사업 실적 인정: SNS 시딩·행사·화보 등은 기본 집계, 본계약에 포함된 활동(예: 광고 계약 내 행사)은 '아니오'
      { key: 'addonCount', label: '부가사업 실적 인정', type: 'select', codes: 'yesNo' },
      // 관리자가 추가한 전략목표의 담당자 토글 값 — "목표키=예;목표키=아니오" (위 두 칸은 기본 목표용, 이 칸 값이 있으면 우선)
      { key: 'stratFlags', label: '전략목표 토글', type: 'text' },
    ],
  },
  kpiGoals: {
    sheet: 'KPI_목표', idPrefix: 'KG', editable: true, adminOnly: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'number', required: true },
      { key: 'part', label: '파트', type: 'select', codes: 'goalParts', required: true },
      { key: 'period', label: '기간', type: 'select', codes: 'periods', required: true },
      { key: 'goalS', label: '목표 Stretch(억원)', type: 'number', required: true },
      { key: 'goalB', label: '목표 Base(억원)', type: 'number' },
      { key: 'note', label: '비고', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
      // 2026-12 추가: 아티스트별 목표(비우면 파트 전체 목표 — 기존 목표는 그대로). 아티스트 목표는 연간 기준.
      { key: 'artist', label: '아티스트(비우면 파트 전체)', type: 'select', codes: 'groups' },
    ],
  },
  fx: {
    sheet: 'KPI_환율', idPrefix: 'FX', editable: true, adminOnly: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'number', required: true },
      { key: 'cur', label: '통화', type: 'select', codes: 'currencies', required: true },
      { key: 'unit', label: '기준 단위', type: 'number', required: true },
      { key: 'rate', label: 'KPI 고정환율(원)', type: 'number', required: true },
      { key: 'note', label: '비고', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
      // 2026-11 추가: 같은 연도라도 상반기·하반기 환율이 다름. 빈칸 = 그 해 공통(반기 환율이 없을 때 사용)
      { key: 'half', label: '반기', type: 'select', codes: 'halves' },
    ],
  },
  agenda: {
    sheet: '팀_AGENDA', idPrefix: 'AG', editable: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'number', required: true },
      { key: 'week', label: '주차', type: 'select', codes: 'weeks', required: true },
      { key: 'kind', label: '구분', type: 'select', codes: 'agendaKinds', required: true },
      { key: 'team', label: '팀/파트', type: 'select', codes: 'agendaTeams', loose: true }, // 광고·IP·공통 중 선택(예전 직접 입력값은 그대로 유지)
      { key: 'project', label: '프로젝트', type: 'text', required: true },
      { key: 'content', label: '내용', type: 'longtext', required: true },
      { key: 'updatedBy', label: '작성자', type: 'auto' },
      { key: 'updatedAt', label: '수정일시', type: 'auto' },
    ],
  },
  trend: {
    sheet: '트렌드_리포트', idPrefix: 'TR', editable: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'number', required: true },
      { key: 'week', label: '주차', type: 'select', codes: 'weeks', required: true },
      { key: 'kind', label: '구분', type: 'select', codes: 'trendKinds', required: true },
      { key: 'artist', label: '아티스트', type: 'text', required: true },
      { key: 'brand', label: '브랜드/파트너', type: 'text' },
      { key: 'content', label: '내용', type: 'longtext', required: true },
      { key: 'updatedBy', label: '작성자', type: 'auto' },
      { key: 'updatedAt', label: '수정일시', type: 'auto' },
    ],
  },
  // 전략목표 중 사업 원장으로 집계되지 않는 목표(예: 데이터 기반 전략)의 실적 — 팀원 누구나 등록
  strategyLog: {
    sheet: '전략_실적', idPrefix: 'SR', editable: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'number', required: true },
      { key: 'goal', label: '전략목표', type: 'select', codes: 'strategyManualGoals', required: true, loose: true },
      { key: 'date', label: '일자', type: 'flexdate', required: true },
      { key: 'title', label: '실적 내용', type: 'text', required: true },
      { key: 'owner', label: '담당자', type: 'text' },
      { key: 'link', label: '증빙 링크', type: 'text' },
      { key: 'note', label: '비고', type: 'longtext' },
      { key: 'updatedBy', label: '작성자', type: 'auto' },
      { key: 'updatedAt', label: '수정일시', type: 'auto' },
    ],
  },
  // 전략목표별 공식 평가 기준(가이드) — 관리자 입력. 글이 길어 설정(스크립트 속성, 9KB 한도) 대신 시트에 보관
  strategyGuide: {
    sheet: '전략목표_기준', idPrefix: 'SG', editable: true, adminOnly: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'goalKey', label: '목표 키', type: 'text', required: true },
      { key: 'goalName', label: '목표명', type: 'text' },
      { key: 'guide', label: '공식 평가 기준', type: 'longtext' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  members: {
    sheet: '팀원', idPrefix: 'MB', editable: true, adminOnly: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'name', label: '이름', type: 'text', required: true },
      { key: 'part', label: '파트', type: 'text' },
      { key: 'role', label: '역할', type: 'select', codes: 'roles', required: true },
      { key: 'active', label: '사용여부', type: 'select', codes: 'activeFlags', required: true },
      { key: 'note', label: '비고', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  snapshots: {
    sheet: 'KPI_주간기록', idPrefix: 'SN', editable: false,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'auto' },
      { key: 'week', label: '주차', type: 'auto' },
      { key: 'recordedAt', label: '기록일시', type: 'auto' },
      { key: 'part', label: '파트', type: 'auto' },
      { key: 'period', label: '기간', type: 'auto' },
      { key: 'goalS', label: '목표 Stretch(억원)', type: 'auto' },
      { key: 'goalB', label: '목표 Base(억원)', type: 'auto' },
      { key: 'actual', label: '확정 실적(억원)', type: 'auto' },
      { key: 'pipeline', label: '진행 중 파이프라인(억원)', type: 'auto' },
      { key: 'weighted', label: '가중 예상(억원)', type: 'auto' },
      { key: 'confirmedCount', label: '확정 건수', type: 'auto' },
      { key: 'activeCount', label: '진행 중 건수', type: 'auto' },
      { key: 'source', label: '출처', type: 'auto' },
    ],
  },
  // 브랜드 매칭(광고 파트 전용, Match.gs) — restricted: 일반 목록·저장·복원 요청으로는 접근 불가. DB_TABLE_ORDER에 넣지 않음(처음 열 때 자동 생성)
  matchPicks: {
    sheet: '매칭_후보', idPrefix: 'MP', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'group', label: '아티스트 그룹', type: 'text' },
      { key: 'who', label: '인원(빈칸=전원)', type: 'text' },
      { key: 'brand', label: '브랜드', type: 'text' },
      { key: 'item', label: '품목', type: 'text' },
      { key: 'region', label: '권역 번호', type: 'number' },
      { key: 'state', label: '상태', type: 'text' }, // 컨택예정·제외·컨택 중·미성사·취소
      { key: 'owner', label: '담당자', type: 'text' },
      { key: 'reason', label: '미성사 사유', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  matchScope: {
    sheet: '매칭_경합범위', idPrefix: 'MS', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'key', label: '계약 ID', type: 'text' },
      { key: 'brand', label: '브랜드', type: 'text' },
      { key: 'block', label: '막는 품목', type: 'text' },
      { key: 'regions', label: '권역', type: 'text' },
      { key: 'sell', label: '재고 판매 기간', type: 'text' },
      { key: 'text', label: '확인 당시 경합 문구', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  matchUnits: {
    sheet: '매칭_유닛', idPrefix: 'MU', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'group', label: '아티스트 그룹', type: 'text' },
      { key: 'members', label: '멤버', type: 'text' },
      { key: 'off', label: '해제', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  matchBrands: { // 영업 대상 브랜드·멤버 선호도 — 연락처 유무는 컨택포인트 시트에서 확인하므로 여기 적지 않음
    sheet: '매칭_브랜드', idPrefix: 'MB', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'group', label: '아티스트 그룹', type: 'text' },
      { key: 'brand', label: '브랜드', type: 'text' },
      { key: 'alias', label: '다른 표기', type: 'text' },
      { key: 'items', label: '품목(쉼표로 구분)', type: 'text' },
      { key: 'regions', label: '권역(빈칸=전체)', type: 'text' },
      { key: 'fans', label: '선호 멤버', type: 'text' },
      { key: 'point', label: '매칭 포인트', type: 'text' },
      { key: 'proof', label: '선호 근거(한 줄에 하나: 멤버 | 근거 | 날짜 | 링크)', type: 'text' },
      { key: 'owner', label: '담당자', type: 'text' }, // 품목·권역을 정하기 전에 먼저 지정한 담당자
      { key: 'status', label: '진행 상태', type: 'text' }, // 이관한 값(컨택예정·컨택중·검토중) — 매칭 탭에서 표시를 남기면 그 기록이 우선
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  matchTax: { // 카테고리 편집(관리자) — 기본 분류(Match.gs MATCH_TAX)에서 바꾸거나 추가한 것만 저장
    sheet: '매칭_카테고리', idPrefix: 'MC', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'type', label: '구분', type: 'text' }, // 대분류·품목
      { key: 'key', label: '처음 이름(고정)', type: 'text' }, // 다른 매칭 탭에는 이 이름으로 저장
      { key: 'name', label: '표시 이름', type: 'text' },
      { key: 'cat', label: '대분류(처음 이름)', type: 'text' },
      { key: 'order', label: '순서', type: 'number' },
      { key: 'words', label: '경합 키워드(쉼표로 구분)', type: 'text' },
      { key: 'off', label: '숨김', type: 'text' },
      { key: 'since', label: '추가·재표시 일시', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  matchIdeas: { // 추천 브랜드(미리 만들어 둔 목록): 품목 × 권역 하나가 한 줄. 화면에서는 읽기만 함
    sheet: '매칭_추천', idPrefix: 'MR', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'item', label: '품목(처음 이름)', type: 'text' },
      { key: 'area', label: '권역', type: 'text' },
      { key: 'list', label: '추천 브랜드(한 줄에 하나: 브랜드 | 근거)', type: 'text' },
      { key: 'asOf', label: '기준일', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  matchTop: { // 톱 10 브랜드: 품목 × 권역(또는 나라) 하나가 한 줄
    sheet: '매칭_톱10', idPrefix: 'MT', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'item', label: '품목(처음 이름)', type: 'text' },
      { key: 'area', label: '권역·나라', type: 'text' },
      { key: 'list', label: '순위 내용(화면에서 수정)', type: 'text' },
      { key: 'asOf', label: '기준일', type: 'text' },
      { key: 'updatedBy', label: '최종 수정자', type: 'auto' },
      { key: 'updatedAt', label: '최종 수정일시', type: 'auto' },
    ],
  },
  dealHistory: { // 플랫폼 이전 계약(협업 이력·단가 참고용) — KPI에는 집계하지 않음
    sheet: '계약_이력', idPrefix: 'DH', editable: false, restricted: true,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'year', label: '연도', type: 'number' },
      { key: 'group', label: '아티스트 그룹', type: 'text' },
      { key: 'artist', label: '아티스트', type: 'text' },
      { key: 'kind', label: '계약구분', type: 'text' },
      { key: 'brand', label: '브랜드', type: 'text' },
      { key: 'months', label: '계약기간(개월)', type: 'number' },
      { key: 'country', label: '국가', type: 'text' },
      { key: 'eok', label: '모델료(억원)', type: 'number' },
      { key: 'cat', label: '카테고리', type: 'text' },
    ],
  },
  log: {
    sheet: '변경로그', idPrefix: 'LG', editable: false,
    cols: [
      { key: 'id', label: 'ID', type: 'auto' },
      { key: 'at', label: '일시', type: 'auto' },
      { key: 'user', label: '사용자', type: 'auto' },
      { key: 'table', label: '탭', type: 'auto' },
      { key: 'recordId', label: '레코드ID', type: 'auto' },
      { key: 'action', label: '작업', type: 'auto' },
      { key: 'field', label: '항목', type: 'auto' },
      { key: 'before', label: '변경 전', type: 'auto' },
      { key: 'after', label: '변경 후', type: 'auto' },
    ],
  },
};
var DB_TABLE_ORDER = ['deals', 'kpiGoals', 'fx', 'agenda', 'trend', 'strategyLog', 'strategyGuide', 'members', 'snapshots', 'log'];

// 코드(드롭다운) 기본값 — 진행 단계·아티스트 그룹 등은 관리자 설정에서 바꿀 수 있음(cfg_().codes).
var DEFAULT_CODES = {
  stages: [
    // 보고 진행 체계(2026-11). weight는 가중치가 아니라 내부 구분값: 50 = 진행 중, 100 = 확정, 0 = 종료(불발·보류)
    { name: '제안·논의 중', weight: 50, desc: '브랜드 제안·내부 논의' },
    { name: '부문대표 보고 진행 중', weight: 50, desc: '부문대표 보고 준비·진행' },
    { name: '부문대표 승인 완료', weight: 50, desc: '부문대표 승인' },
    { name: '브랜드 협의 중', weight: 50, desc: '금액·범위 등 조건 협의' },
    { name: '총괄님 보고 진행 중', weight: 50, desc: '총괄님 보고 준비·진행' },
    { name: '총괄님 승인 완료', weight: 50, desc: '총괄님 승인 — 계약통화·금액을 입력해 주십시오(KPI 자동 계산)' },
    { name: '진행 확정', weight: 100, desc: '진행 결정(계약서 작업 중)' },
    { name: '계약 체결 완료', weight: 100, desc: '계약서 서명 완료' },
    { name: '진행 불발', weight: 0, desc: '진행 무산 — 불발 사유 입력' },
    { name: '보류', weight: 0, desc: '일시 중단·재개 시점 미정' },
  ],
  groups: ['BABYMONSTER', 'TREASURE', 'WINNER', 'BIGBANG', '기타'],
  // 그룹별 멤버(사업 원장 아티스트 토글) — 관리자 모드 → 기준 정보에서 편집
  members: {
    BABYMONSTER: ['아현', '로라', '루카', '파리타', '치키타', '아사', '라미'],
    TREASURE: ['최현석', '지훈', '요시', '준규', '윤재혁', '아사히', '도영', '하루토', '박정우', '소정환'],
    WINNER: ['강승윤', '이승훈', '김진우', '송민호'],
    BIGBANG: ['지드래곤', '태양', '대성'],
  },
  ctypes: ['신규계약', '재계약', '추가계약', '권역확장', '소재연장'],
  ckinds: ['광고', '행사', '화보', 'SNS 시딩', 'PPL', 'MG', '로열티', '라이선스', '전시', '기타'],
  items: ['뷰티', '패션', '식품', '게임', '전자기기', '휴대기기', '건기식/제약', '금융', '기타'],
  currencies: ['KRW', 'USD', 'CNY', 'JPY', 'EUR', 'HKD', 'TWD'],
  // 사유 입력 팝업의 '자주 쓰는 사유' 버튼(2026-12) — 관리자 모드 기준 정보에서 편집
  failReasons: ['내부 경영진 피드백 → 브랜드 소통 → 협의 불발', '브랜드측 계획 변경 → 사업 불발', '금액·조건 불일치 → 협의 불발', '아티스트 일정 불가 → 진행 불발', '아티스트 측 진행 사양 → 진행 불발', '브랜드 예산 미확보 → 사업 불발', '경쟁 아티스트 선정 → 사업 불발'],
  holdReasons: ['브랜드 내부 검토 지연 → 보류', '일정 재조율 필요 → 보류', '예산 집행 시기 미정 → 보류'],
  // 전략목표(2026-12) — 관리자 모드 → 기준 정보에서 추가·편집·삭제. 목표 수치·등급 기준·공식 평가 기준은 코드에 두지 않음
  // source: deals = 사업 원장 자동 집계(진행 확정 + 계약구분/계약유형 조건 + 담당자 토글) / manual = 실적 등록
  // toggle.mode: optIn = '예'를 골라야 집계 / optOut = 기본 집계·'제외' 가능 / none = 토글 없이 조건만으로 집계
  strategyGoals: STRATEGY_GOAL_DEFAULTS_(),
};
// 기본 전략목표(처음 설치·예전 설정 변환용) — 이름·조건만. 수치·가이드는 관리자가 입력
function STRATEGY_GOAL_DEFAULTS_() {
  return [
    { key: 'addon', name: '부가사업 확대', short: '부가사업', source: 'deals', kinds: ['행사', '화보', 'SNS 시딩', 'PPL'], ctypes: [], toggle: { label: '부가사업 실적 인정', mode: 'optOut', hint: '본계약에 포함된 활동(예: 광고 계약 내 행사)이면 제외' }, weight: '', target: '', grades: ['', '', '', ''], prev: '' },
    { key: 'newPartner', name: '신규 브랜드·파트너 본계약', short: '신규 파트너', source: 'deals', kinds: ['광고', 'MG', '라이선스', '전시'], ctypes: [], toggle: { label: '신규 파트너 여부', mode: 'optIn', hint: '같은 아티스트 기준 신규 브랜드·파트너사와의 본계약이면 예' }, weight: '', target: '', grades: ['', '', '', ''], prev: '' },
    { key: 'data', name: '데이터 기반 전략 고도화', short: '데이터 전략', source: 'manual', kinds: [], ctypes: [], toggle: { label: '', mode: 'none', hint: '' }, weight: '', target: '', grades: ['', '', '', ''], prev: '' },
  ];
}
// "목표키=예;목표키=아니오" — 키는 영문·숫자·_ , 값은 예/아니오만
function cleanStratFlags_(v) {
  var out = [];
  String(v || '').split(';').forEach(function (p) {
    var i = p.indexOf('='); if (i <= 0) return;
    var k = p.slice(0, i).replace(/[^A-Za-z0-9_]/g, '').slice(0, 30), val = p.slice(i + 1).trim();
    if (k && (val === '예' || val === '아니오') && !out.some(function (x) { return x[0] === k; })) out.push([k, val]);
  });
  return out.slice(0, 20).map(function (x) { return x[0] + '=' + x[1]; }).join(';');
}

var FIXED_CODES = {
  parts: ['광고', 'IP'], goalParts: ['전체', '광고', 'IP'], periods: ['연간', '상반기', '하반기'],
  dateStatus: ['확정', '예정', '미정'], halves: ['상반기', '하반기'],
  agendaKinds: ['WIN', 'SHARE', 'CHALLENGE'], agendaTeams: ['광고', 'IP', '공통'], trendKinds: ['내부', '외부'],
  roles: ['팀원', '관리자'], activeFlags: ['사용', '중지'],
  kpiBases: ['KPI 고정환율', '실입금액', '확정 금액'],
  yesNo: ['예', '아니오'],
};
// 이 사업의 실적 인정금액: 실입금액 기준 = 실입금액, 확정 금액 기준 = 확정 KPI 금액, 그 외 = KPI 추산금액(계약금액×KPI 고정환율)
function basisOf_(d) { return d.kpiBasis === '실입금액' || d.kpiBasis === '확정 금액' ? d.kpiBasis : 'KPI 고정환율'; }
function countedKrw_(d) {
  var b = basisOf_(d);
  var v = b === '실입금액' ? d.paidKrw : b === '확정 금액' ? d.kpiFixedKrw : d.kpiKrw;
  return typeof v === 'number' ? v : '';
}

var OLD_STAGE_NAMES = ['01 제안 중', '02 협의 중', '03 최종 압축', '04 계약 진행 중', '05 진행 확정', '06 진행 불발', '07 보류'];
function dbCodes_() {
  var c = cfg_().codes || {};
  var out = {};
  Object.keys(DEFAULT_CODES).forEach(function (k) { out[k] = c[k] && c[k].length ? c[k] : DEFAULT_CODES[k]; });
  if (Array.isArray(c.strategyGoals)) out.strategyGoals = c.strategyGoals; // 전략목표는 모두 지운 상태(빈 목록)도 그대로
  out.members = c.members && typeof c.members === 'object' && Object.keys(c.members).length ? c.members : DEFAULT_CODES.members;
  if (out.stages !== DEFAULT_CODES.stages && out.stages.some(function (x) { return OLD_STAGE_NAMES.indexOf(x.name || x) >= 0; })) out.stages = DEFAULT_CODES.stages; // 예전 단계 체계 → 새 보고 진행 체계
  Object.keys(FIXED_CODES).forEach(function (k) { out[k] = FIXED_CODES[k]; });
  // 다음 할 일 목록 = 진행 단계 목록(같은 항목·같은 순서, 2026-11). 고르는 건 진행 단계와 따로(자동 연동 없음)
  out.nextActions = out.stages.map(function (x) { return x.name; });
  out.weeks = weekKeysOfYear_();
  out.strategyYear = Number(c.strategyYear) || cfg_().general.year; // 전략목표 목표 수치가 적용되는 연도
  out.strategyManualGoals = out.strategyGoals.filter(function (g) { return g.source === 'manual'; }).map(function (g) { return g.name; });
  return out;
}

function weekKeysOfYear_() { // 그 해에 실제로 있는 주차만(목요일이 5번 있는 달만 5주차)
  var keys = [], y = cfg_().general.year;
  MONTH_ABBR.forEach(function (m, i) {
    var days = new Date(y, i + 1, 0).getDate(), first = new Date(y, i, 1).getDay();
    var firstThu = 1 + ((4 - first + 7) % 7), n = Math.floor((days - firstThu) / 7) + 1;
    for (var w = 1; w <= n; w++) keys.push(m + '_' + w);
  });
  return keys;
}

function stageInfo_(name) {
  var stages = dbCodes_().stages;
  for (var i = 0; i < stages.length; i++) if (stages[i].name === name) return stages[i];
  return { name: name, weight: 0 };
}
function isConfirmedStage_(name) { return stageInfo_(name).weight >= 100; }
// 통화·금액은 저장을 막지 않음 — '총괄님 승인 완료' 이후는 화면 '다음 할 일'로 입력 요청

// KPI 실적 승인제: '진행 확정'이어도 관리자가 승인해야 그 연도 KPI 실적에 집계된다.
// 승인 뒤 아래 칸이 바뀌면(관리자가 아닌 사람이 고친 경우) 승인이 풀리고 다시 승인 대기가 된다.
var KPI_FIELDS = ['part', 'year', 'stage', 'cur', 'amount', 'kpiHalfManual', 'startDate'];
function kpiFieldsChanged_(before, after) {
  return KPI_FIELDS.some(function (k) { return String(before[k] === undefined ? '' : before[k]) !== String(after[k] === undefined ? '' : after[k]); });
}
function isApproved_(d) { return d.approval === '승인'; }
// KPI 실적으로 집계되는 건: 실적 반영 ON + 불발·보류 아님 + 인정금액 있음
function isCounted_(d) { return isApproved_(d) && stageInfo_(d.stage).weight > 0 && countedKrw_(d) !== ''; }
function isActiveStage_(name) { var w = stageInfo_(name).weight; return w > 0 && w < 100; }
// 보고 단계에 들어간 진행 중 단계(기준 정보 순서에서 '보고'가 처음 나오는 단계부터, 확정 전까지) — '전망'·분석 '예상'과 같은 기준
function reportedStageSet_() {
  var act = dbCodes_().stages.filter(function (x) { return x.weight > 0 && x.weight < 100; });
  var first = -1;
  act.forEach(function (x, i) { if (first < 0 && /보고/.test(x.name)) first = i; });
  var out = {};
  if (first >= 0) act.slice(first).forEach(function (x) { out[x.name] = true; });
  return out;
}

// ============================================================
// 저장소 열기 / 만들기
// ============================================================
var DB_SS_CACHE_ = null;
function dbSpreadsheet_() {
  if (DB_SS_CACHE_) return DB_SS_CACHE_;
  var id = cfg_().sources.dbSheet;
  if (!id) throw new Error('협업 DB가 아직 만들어지지 않았습니다. 관리자 설정 → [협업 DB 만들기]를 먼저 실행해 주십시오.');
  DB_SS_CACHE_ = SpreadsheetApp.openById(id);
  return DB_SS_CACHE_;
}
function dbReady_() { return !!cfg_().sources.dbSheet; }

// 탭이 없으면 만들고, 머리글 행과 서식(날짜 칸은 글자 서식)을 맞춘다. 이미 있는 탭은 머리글만 확인.
function ensureTable_(ss, key) {
  var t = DB_TABLES[key];
  var sh = ss.getSheetByName(t.sheet);
  if (!sh) sh = ss.insertSheet(t.sheet);
  var labels = t.cols.map(function (c) { return c.label; });
  var current = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String) : [];
  if (current.join('|') !== labels.join('|')) {
    sh.getRange(1, 1, 1, labels.length).setValues([labels]);
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, labels.length).setFontWeight('bold').setBackground('#2c455d').setFontColor('#ffffff');
  // 날짜·ID 같은 글자 칸이 시트에서 날짜/숫자로 바뀌지 않도록 글자 서식(@) 지정
  t.cols.forEach(function (c, j) {
    if (c.type === 'flexdate' || c.key === 'id' || c.key === 'week' || /At$|Date$/.test(c.key)) {
      sh.getRange(2, j + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@');
    }
  });
  return sh;
}

function createDb_(byUser) {
  if (dbReady_()) throw new Error('이미 협업 DB가 연결되어 있습니다.');
  var ss = SpreadsheetApp.create(cfg_().general.title + '_DB');
  DB_TABLE_ORDER.forEach(function (k) { ensureTable_(ss, k); });
  var first = ss.getSheets()[0];
  if (first.getName() !== DB_TABLES[DB_TABLE_ORDER[0]].sheet && first.getLastRow() === 0) ss.deleteSheet(first);
  DB_SS_CACHE_ = ss;
  var c = JSON.parse(JSON.stringify(cfg_()));
  c.sources.dbSheet = ss.getId();
  saveConfig_(sanitizeConfig_(c), byUser, '협업 DB 생성: ' + ss.getName());
  return { id: ss.getId(), url: ss.getUrl(), name: ss.getName() };
}

// ============================================================
// 읽기 / 쓰기 (행 ↔ 객체)
// ============================================================
function cellToValue_(col, v) {
  if (v === '' || v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    var tz = Session.getScriptTimeZone();
    return /At$/.test(col.key) ? Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm') : Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  }
  if (col.type === 'number') { var n = Number(v); return isNaN(n) ? '' : n; }
  return typeof v === 'number' && col.type !== 'auto' ? String(v) : v;
}

// ---- 표 읽기 캐시(로딩 속도) ----
// ① 한 번 실행 안에서는 같은 표를 다시 읽지 않음(TBL_MEMO_) ② 실행 사이에는 서버 캐시(10분)에 보관.
// 플랫폼에서 저장·삭제·업로드(잠금 안의 작업)가 끝나면 버전을 바꿔 캐시를 즉시 무효화.
// 잠금 안(쓰기 작업 중)에서는 항상 시트를 직접 읽음(충돌 확인·덮어쓰기 판단이 최신 값 기준이 되도록).
// 시트를 손으로 직접 고친 내용은 최대 10분 뒤(또는 화면 [새로고침] 즉시) 반영.
var TBL_MEMO_ = {}, IN_LOCK_ = 0, DB_VER_ = null;
var TBL_CACHE_TTL = 600, TBL_CACHE_SKIP = { log: 1 }, TBL_CHUNK = 30000;
function dbVer_() {
  if (DB_VER_) return DB_VER_;
  var c = CacheService.getScriptCache(), v = c.get('dbver');
  if (!v) { v = String(new Date().getTime()); c.put('dbver', v, 21600); }
  DB_VER_ = v;
  return v;
}
function bumpDbVer_() {
  TBL_MEMO_ = {};
  DB_VER_ = String(new Date().getTime()) + Math.random().toString(36).slice(2, 6);
  try { CacheService.getScriptCache().put('dbver', DB_VER_, 21600); } catch (e) {}
}
// 브랜드 매칭 표(restricted)는 버전을 따로 씀 — 매칭 탭의 저장·새로고침이 주간 대시보드 캐시를 비우지 않게
var MATCH_VER_ = null;
function matchVer_() {
  if (MATCH_VER_) return MATCH_VER_;
  var c = CacheService.getScriptCache(), v = c.get('matchver');
  if (!v) { v = 'm' + new Date().getTime(); c.put('matchver', v, 21600); }
  return (MATCH_VER_ = v);
}
function bumpMatchVer_() {
  Object.keys(TBL_MEMO_).forEach(function (k) { if (k === 'log' || matchRestricted_(k)) delete TBL_MEMO_[k]; });
  MATCH_VER_ = 'm' + new Date().getTime() + Math.random().toString(36).slice(2, 6);
  try { CacheService.getScriptCache().put('matchver', MATCH_VER_, 21600); } catch (e) {}
}
function matchRestricted_(tableKey) { return !!(DB_TABLES[tableKey] && DB_TABLES[tableKey].restricted); }
// 변경 이력에서 매칭 탭 기록은 광고 파트·관리자에게만 보임
function matchFilterLog_(rows) {
  var hide = {};
  Object.keys(DB_TABLES).forEach(function (k) { if (DB_TABLES[k].restricted) hide[DB_TABLES[k].sheet] = 1; });
  return rows.filter(function (r) { return !hide[r.table]; });
}
var MATCH_DENIED_ = { ok: false, error: 'forbidden', message: '브랜드 매칭을 볼 권한이 없습니다. 관리자에게 공개 여부와 팀원 명단의 파트를 확인해 주십시오.' };
function matchReady_() { return typeof matchApi_ === 'function'; } // Match.gs가 빠져도 주간 대시보드는 그대로 동작
function cacheGetBig_(cache, key) {
  var head = cache.get(key);
  if (!head) return null;
  if (head.indexOf('N:') !== 0) return head;
  var n = Number(head.slice(2)), keys = [];
  for (var i = 0; i < n; i++) keys.push(key + ':' + i);
  var parts = cache.getAll(keys), out = '';
  for (var j = 0; j < n; j++) { if (parts[keys[j]] == null) return null; out += parts[keys[j]]; }
  return out;
}
function cachePutBig_(cache, key, text, ttl) {
  if (text.length <= TBL_CHUNK) { cache.put(key, text, ttl); return; }
  var map = {}, n = Math.ceil(text.length / TBL_CHUNK);
  if (n > 40) return; // 너무 크면 캐시하지 않음
  for (var i = 0; i < n; i++) map[key + ':' + i] = text.slice(i * TBL_CHUNK, (i + 1) * TBL_CHUNK);
  cache.putAll(map, ttl);
  cache.put(key, 'N:' + n, ttl);
}
function readTable_(key, fresh) { // fresh: 이 표만 시트에서 다시 읽어 캐시를 새 값으로 바꿈
  if (IN_LOCK_) return readTableRaw_(key);
  if (!fresh && TBL_MEMO_[key]) return JSON.parse(TBL_MEMO_[key]);
  var cache = null, ck = null;
  if (!TBL_CACHE_SKIP[key]) {
    try {
      cache = CacheService.getScriptCache();
      ck = 'tbl:' + String(cfg_().sources.dbSheet).slice(0, 16) + ':' + key + ':' + (matchRestricted_(key) ? matchVer_() : dbVer_()); // 읽기 전에 버전 확정(경합 시에도 옛 버전 키에만 저장)
      var hit = fresh ? null : cacheGetBig_(cache, ck);
      if (hit) { TBL_MEMO_[key] = hit; return JSON.parse(hit); }
    } catch (e) { ck = null; }
  }
  var rows = readTableRaw_(key);
  var json = JSON.stringify(rows);
  TBL_MEMO_[key] = json;
  if (ck) { try { cachePutBig_(cache, ck, json, TBL_CACHE_TTL); } catch (e) {} }
  return rows;
}
function readTableRaw_(key) {
  var t = DB_TABLES[key];
  var sh = dbSpreadsheet_().getSheetByName(t.sheet) || ensureTable_(dbSpreadsheet_(), key);
  if (sh.getLastColumn() < t.cols.length) ensureTable_(dbSpreadsheet_(), key); // 새로 추가된 열의 머리글
  var last = sh.getLastRow();
  if (last < 2) return [];
  var values = sh.getRange(2, 1, last - 1, t.cols.length).getValues();
  var out = [];
  values.forEach(function (row, i) {
    if (row.every(function (v) { return v === '' || v === null; })) return;
    var rec = { _row: i + 2 };
    t.cols.forEach(function (c, j) { rec[c.key] = cellToValue_(c, row[j]); });
    out.push(rec);
  });
  return out;
}

function recordToRow_(key, rec) {
  return DB_TABLES[key].cols.map(function (c) {
    var v = rec[c.key];
    if (v === undefined || v === null) return '';
    if (c.type === 'flexdate' || c.key === 'id' || c.key === 'week') return String(v);
    return v;
  });
}

function nowStamp_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'); }

// 변경 이력 ID: 같은 밀리초에 여러 번 기록돼도 겹치지 않게 실행 내 일련번호 + 임의 글자
var LOG_SEQ_ = 0;
function appendLogs_(entries) {
  if (!entries.length) return;
  var stamp = new Date().getTime(), salt = Math.random().toString(36).slice(2, 6);
  var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.log.sheet) || ensureTable_(dbSpreadsheet_(), 'log');
  var base = sh.getLastRow();
  var rows = entries.map(function (e, i) {
    return recordToRow_('log', {
      id: 'LG-' + stamp + '-' + (LOG_SEQ_++) + salt, at: nowStamp_(), user: e.user || '(이름 없음)', table: DB_TABLES[e.table] ? DB_TABLES[e.table].sheet : e.table,
      recordId: e.recordId || '', action: e.action, field: e.field || '', before: truncate_(e.before), after: truncate_(e.after),
    });
  });
  sh.getRange(base + 1, 1, rows.length, rows[0].length).setValues(rows);
}
// 관리자 공지 — 스크립트 속성(DASH_NOTICE)에 저장(코드·저장소에는 내용 없음). 게시 종료일이 지나면 표시 안 함.
var NOTICE_PROP_ = 'DASH_NOTICE';
function noticeRaw_() {
  try { var n = JSON.parse(PropertiesService.getScriptProperties().getProperty(NOTICE_PROP_) || 'null'); return n && n.text ? n : null; } catch (e) { return null; }
}
function activeNotice_() {
  var n = noticeRaw_();
  if (!n) return null;
  if (n.until && n.until < Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd')) return null;
  return n;
}
function setNotice_(p, user) {
  p = p || {};
  var text = cleanText_(String(p.text || '').replace(/\s*\n\s*/g, ' '), 200, '');
  var old = noticeRaw_(), props = PropertiesService.getScriptProperties();
  var n = null;
  if (text) {
    n = { text: text, level: p.level === 'warn' ? 'warn' : 'info', until: /^\d{4}-\d{2}-\d{2}$/.test(String(p.until || '')) ? String(p.until) : '', by: user, at: nowStamp_().slice(0, 16) };
    props.setProperty(NOTICE_PROP_, JSON.stringify(n));
  } else props.deleteProperty(NOTICE_PROP_);
  if (dbReady_()) withLock_(function () { appendLogs_([{ user: user, table: '공지', recordId: '', action: text ? '공지 게시' : '공지 내리기', field: '공지', before: old ? old.text : '', after: text }]); });
  return n;
}
function truncate_(v) { var s = v === undefined || v === null ? '' : (typeof v === 'string' ? v : JSON.stringify(v)); return s.length > 45000 ? s.slice(0, 45000) + '…' : s; }

// ============================================================
// 입력값 검사 · 자동 계산
// ============================================================
// "2026-07-21" / "2026-07" / "2026.7.21" / "2026/07" / 엑셀 날짜 → 표준 글자. 미정·-·빈칸 → ''.
function normFlexDate_(v) {
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var s = String(v).trim();
  if (!s || s === '-' || s === '미정' || s === 'TBD' || s === '(TBD)') return '';
  if (/^\d{5}(\.\d+)?$/.test(s)) { // 엑셀 날짜 일련번호
    var d = new Date(Math.round((parseFloat(s) - 25569) * 86400000));
    return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd');
  }
  var m = s.match(/^(\d{4})[-./년\s]+(\d{1,2})(?:[-./월\s]+(\d{1,2}))?/);
  if (!m) return null; // 형식 오류
  var mm = ('0' + m[2]).slice(-2);
  if (+m[2] < 1 || +m[2] > 12) return null;
  if (!m[3]) return m[1] + '-' + mm;
  var dd = ('0' + m[3]).slice(-2);
  if (+m[3] < 1 || +m[3] > 31) return null;
  return m[1] + '-' + mm + '-' + dd;
}
function flexMonth_(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})/); return m ? { y: +m[1], m: +m[2] } : null; }

function numOrBlank_(v) {
  if (v === '' || v === null || v === undefined) return '';
  var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[,\s원₩$]/g, ''));
  return isNaN(n) ? null : n;
}

// KPI 고정환율: 사업의 실적 반영 반기 환율 → 없으면 그 해 공통 환율. 반기가 아직 없으면 공통 → 하반기 → 상반기.
function fxRateOf_(fxRows, year, cur, half) {
  if (cur === 'KRW') return 1;
  var rows = fxRows.filter(function (f) { return Number(f.year) === Number(year) && f.cur === cur && Number(f.rate) > 0; });
  var pick = function (h) { return rows.filter(function (f) { return String(f.half || '') === h; })[0]; };
  var f = half === '상반기' || half === '하반기' ? (pick(half) || pick('')) : (pick('') || pick('하반기') || pick('상반기'));
  return f ? Number(f.rate) / (Number(f.unit) || 1) : null;
}

// 사업 원장 자동 칸: KPI 인정 반기·KPI 추산금액·가중치·가중 예상금액·계약기간(빈칸이면)
function computeDeal_(rec, fxRows) {
  var info = stageInfo_(rec.stage);
  var basis = flexMonth_(rec.startDate);
  rec.kpiHalf = rec.kpiHalfManual || (basis ? (basis.m <= 6 ? '상반기' : '하반기') : (info.weight >= 100 ? '미정(직접 지정 필요)' : ''));
  var rate = fxRateOf_(fxRows, rec.year, rec.cur, rec.kpiHalf); // 반기별 환율
  var krw = rate && rec.amount !== '' ? Math.round(Number(rec.amount) * rate) : '';
  rec.weight = info.weight / 100;
  rec.kpiKrw = krw === '' ? (rec.cur && rec.cur !== 'KRW' ? 'KPI 환율 없음' : '') : krw;
  rec.weighted = ''; // 가중치 없음(보고 진행 단계는 순서·확률이 아님)
  if ((rec.months === '' || rec.months === undefined) && flexMonth_(rec.startDate) && flexMonth_(rec.endDate)) {
    var a = flexMonth_(rec.startDate), b = flexMonth_(rec.endDate);
    rec.months = Math.max(0, (b.y - a.y) * 12 + (b.m - a.m));
  }
  if (!rec.startStatus) rec.startStatus = rec.startDate ? (/^\d{4}-\d{2}-\d{2}$/.test(rec.startDate) ? '확정' : '예정') : '미정';
  if (!rec.endStatus) rec.endStatus = rec.endDate ? (/^\d{4}-\d{2}-\d{2}$/.test(rec.endDate) ? '확정' : '예정') : '미정';
  rec.kpiCounted = countedKrw_(rec);
  // 실적 반영(관리자 토글)은 불발·보류(가중치 0)를 뺀 모든 단계에서 가능 — 진행 중이어도 관리자가 실적으로 인정할 수 있음
  if (info.weight > 0) rec.approval = rec.approvedAt ? '승인' : '승인 대기';
  else { rec.approval = ''; rec.approvedBy = ''; rec.approvedAt = ''; }
  return rec;
}

// 화면/엑셀에서 온 값 → 표준 레코드. errors에 사람이 읽을 메시지를 쌓는다.
function cleanRecord_(key, input, errors) {
  var t = DB_TABLES[key], codes = dbCodes_(), rec = {};
  t.cols.forEach(function (c) {
    if (c.type === 'auto') return;
    var v = input[c.key];
    if (c.type === 'flexdate') {
      var d = normFlexDate_(v);
      if (d === null) { errors.push(c.label + ': 날짜 형식 오류("' + v + '") — 2026-07-21 또는 2026-07처럼 입력'); d = ''; }
      rec[c.key] = d;
    } else if (c.type === 'number') {
      var n = numOrBlank_(v);
      if (n === null) { errors.push(c.label + ': 숫자가 아님("' + v + '")'); n = ''; }
      rec[c.key] = n;
    } else {
      rec[c.key] = v === undefined || v === null ? '' : String(v).trim();
    }
    if (c.type === 'select' && rec[c.key] !== '' && !c.loose) {
      var list = codes[c.codes] || [];
      var names = list.map(function (x) { return typeof x === 'string' ? x : x.name; });
      if (names.indexOf(rec[c.key]) < 0) errors.push(c.label + ': 목록에 없는 값("' + rec[c.key] + '") — ' + names.slice(0, 8).join(', ') + (names.length > 8 ? ' …' : ''));
    }
    if (c.required && (rec[c.key] === '' || rec[c.key] === undefined)) errors.push(c.label + ': 필수 입력');
  });
  if (key === 'deals' && rec.stage && stageInfo_(rec.stage).weight === 0 && /불발/.test(rec.stage) && !rec.reason) errors.push('불발·보류 사유: 진행 불발이면 사유를 입력해 주십시오');

  return rec;
}

// ============================================================
// 저장 / 삭제 / 복원 (모두 잠금 안에서, 변경로그 기록)
// ============================================================
// 여러 건 한 번에 추가(팀 AGENDA·트렌드 리포트) — 하나라도 저장할 수 없으면 아무것도 저장하지 않음
function dbSaveMany_(key, records, user, isAdmin, allowBlank) {
  if (!WEEKLY_TABLES[key]) return { ok: false, error: 'forbidden', message: '여러 건 저장은 팀 AGENDA·트렌드 리포트에서만 됩니다.' };
  records = (records || []).filter(function (r) { return r && !r.id; });
  if (!records.length) return { ok: false, error: 'empty', message: '저장할 내용이 없습니다.' };
  if (records.length > 50) return { ok: false, error: 'too_many', message: '한 번에 50건까지 저장할 수 있습니다.' };
  return withLock_(function () {
    var bad = [];
    records.forEach(function (r, i) {
      var errs = []; cleanRecord_(key, autoWeekYear_(key, r, null), errs);
      errs = dropBlankErrors_(key, errs, allowBlank);
      if (errs.length) bad.push({ index: i, errors: errs });
    });
    if (bad.length) return { ok: false, error: 'invalid', rows: bad, errors: bad.map(function (b) { return (b.index + 1) + '번째 줄 — ' + b.errors.join(' / '); }) };
    var saved = records.map(function (r) { return dbSave_(key, r, user, undefined, isAdmin, allowBlank).record; });
    return { ok: true, count: saved.length, records: saved };
  });
}

function nextId_(key, rec, rows) {
  if (key === 'deals') {
    var prefix = (rec.part === 'IP' ? 'IP' : 'AD') + '-' + rec.year + '-';
    var max = 0;
    rows.forEach(function (r) { if (String(r.id).indexOf(prefix) === 0) max = Math.max(max, parseInt(String(r.id).slice(prefix.length), 10) || 0); });
    return prefix + ('000' + (max + 1)).slice(-4);
  }
  var p = DB_TABLES[key].idPrefix + '-', m2 = 0;
  rows.forEach(function (r) { if (String(r.id).indexOf(p) === 0) m2 = Math.max(m2, parseInt(String(r.id).slice(p.length), 10) || 0); });
  return p + ('0000' + (m2 + 1)).slice(-5);
}

function withLock_(fn, matchOnly) { // matchOnly: 매칭 표만 쓰는 작업
  if (IN_LOCK_) return fn(); // 이미 잠금 안(여러 건 저장 등) — 안쪽에서 잠금을 다시 잡거나 먼저 풀지 않음
  var lock = LockService.getScriptLock();
  waitLockOrBusy_(lock, 30000); // 30초 넘게 기다려야 하면 'busy'로 안내(아무것도 저장하지 않음)
  IN_LOCK_++;
  try { return fn(); } finally { IN_LOCK_--; if (!IN_LOCK_) { if (matchOnly) bumpMatchVer_(); else bumpDbVer_(); } lock.releaseLock(); }
}

// 레코드 하나 저장. input.id가 있으면 수정(baseUpdatedAt이 현재 값과 다르면 충돌), 없으면 추가.
// 팀 AGENDA·트렌드 리포트: 연도는 고른 주차로 자동(작성 주차 목록의 연도 · 주차를 안 바꾼 수정은 원래 연도 유지)
var WEEKLY_TABLES = { agenda: 1, trend: 1 };
function autoWeekYear_(key, input, existing) {
  if (!WEEKLY_TABLES[key]) return input;
  input = JSON.parse(JSON.stringify(input || {}));
  if (existing && String(existing.week) === String(input.week || '')) { input.year = existing.year; return input; }
  var hit = writeWeeks_().filter(function (w) { return w.key === input.week; })[0];
  input.year = hit ? hit.year : (input.year || (existing && existing.year) || cfg_().general.year);
  return input;
}
// 빈칸 허용 저장(팀 AGENDA·트렌드 리포트: 작성자가 '빈칸 있어도 저장'을 확인한 경우) — 연도·주차·구분은 그래도 필수
function dropBlankErrors_(key, errors, allowBlank) {
  if (!allowBlank || !WEEKLY_TABLES[key]) return errors;
  return errors.filter(function (e) { return !/: 필수 입력$/.test(e) || /^(연도|주차|구분):/.test(e); });
}

function dbSave_(key, input, user, baseUpdatedAt, isAdmin, allowBlank) {
  var t = DB_TABLES[key];
  if (!t || !t.editable) throw new Error('저장할 수 없는 탭입니다.');
  if (t.adminOnly && !isAdmin) return { ok: false, error: 'forbidden', message: t.sheet + '은(는) 관리자 모드에서만 수정할 수 있습니다.' };
  return withLock_(function () {
    var errors = [];
    if (WEEKLY_TABLES[key]) input = autoWeekYear_(key, input, input && input.id ? readTable_(key).filter(function (r) { return r.id === input.id; })[0] : null);
    if (key === 'deals' && !isAdmin) {
      input = JSON.parse(JSON.stringify(input || {}));
      if (!input.year) { var prev = input.id ? readTable_('deals').filter(function (r) { return r.id === input.id; })[0] : null; input.year = prev ? prev.year : cfg_().general.year; }
    }
    var rec = cleanRecord_(key, input, errors);
    errors = dropBlankErrors_(key, errors, allowBlank);
    if (errors.length) return { ok: false, error: 'invalid', errors: errors };
    var rows = readTable_(key);
    var existing = input.id ? rows.filter(function (r) { return r.id === input.id; })[0] : null;
    if (input.id && !existing) return { ok: false, error: 'not_found', message: '다른 사람이 이미 삭제한 항목입니다.' };
    if (existing && baseUpdatedAt !== undefined && String(existing.updatedAt || '') !== String(baseUpdatedAt || '')) {
      return { ok: false, error: 'conflict', message: (existing.updatedBy || '다른 사람') + '님이 ' + existing.updatedAt + '에 먼저 수정했습니다. 최신 내용을 확인한 뒤 다시 저장해 주십시오.', current: stripRow_(existing) };
    }
    var fxRows = key === 'deals' ? readTable_('fx') : [];
    rec.id = existing ? existing.id : nextId_(key, rec, rows);
    var approvalLog = null;
    if (key === 'deals') {
      if (existing && !Object.prototype.hasOwnProperty.call(input, 'nextAction')) rec.nextAction = existing.nextAction || '';
      ['newPartner', 'addonCount', 'stratFlags'].forEach(function (k) { // 전략목표 토글을 보내지 않는 저장(엑셀·예전 화면 등)은 기존 값 유지
        if (existing && !Object.prototype.hasOwnProperty.call(input, k)) rec[k] = existing[k] || '';
      });
      rec.stratFlags = cleanStratFlags_(rec.stratFlags); // '다음 할 일' 칸은 화면에서 삭제(2026-12) — 저장해도 기존 값 유지
      var copyOf = existing ? '' : String(input.copyOf || '').trim(); // [복사해서 새로 만들기]의 원본 ID
      rec.source = existing ? existing.source : (copyOf ? '화면 입력(복사: ' + copyOf + ')' : (input.source || '화면 입력'));
      rec.dupCheck = existing ? (existing.dupCheck || '') : dupSuspect_(rec, rows, copyOf);
      rec.createdAt = existing ? (existing.createdAt || '') : nowStamp_();
      rec.createdBy = existing ? (existing.createdBy || '') : (user || '(이름 없음)');
      if (!isAdmin) { // 실적 인정 기준·확정 금액은 관리자만
        rec.kpiBasis = existing ? (existing.kpiBasis || '') : '';
        rec.kpiFixedKrw = existing ? existing.kpiFixedKrw : '';
      }
      rec.stageDate = existing && existing.stage === rec.stage ? existing.stageDate : nowStamp_().slice(0, 10);
      rec.bisLock = existing ? (existing.bisLock || '') : '';
      if (existing && isAdmin) { // 관리자가 직접 고친 BIS 갱신 칸은 고정(다음 BIS 업로드가 덮어쓰지 않음)
        var lk = bisLockList_(rec.bisLock);
        BIS_FIELDS.forEach(function (f) {
          var a = existing[f] === undefined || existing[f] === null ? '' : String(existing[f]), b = rec[f] === undefined || rec[f] === null ? '' : String(rec[f]);
          if (a !== b && lk.indexOf(f) < 0) lk.push(f);
        });
        rec.bisLock = lk.join(',');
      }
      if (existing && existing.approvedAt) {
        if (!isAdmin && kpiFieldsChanged_(existing, rec)) {
          approvalLog = { user: user, table: key, recordId: existing.id, action: '승인 해제', field: 'KPI 승인', before: '승인', after: 'KPI 관련 내용 변경 → 승인 대기' };
        } else { rec.approvedBy = existing.approvedBy; rec.approvedAt = existing.approvedAt; }
      }
      computeDeal_(rec, fxRows);
    }
    rec.updatedBy = user || '(이름 없음)';
    rec.updatedAt = nowStamp_();
    var sh = dbSpreadsheet_().getSheetByName(t.sheet);
    var row = recordToRow_(key, rec);
    var logs = [];
    if (existing) {
      sh.getRange(existing._row, 1, 1, row.length).setValues([row]);
      t.cols.forEach(function (c) {
        if (c.type === 'auto') return;
        if (String(existing[c.key]) !== String(rec[c.key])) logs.push({ user: user, table: key, recordId: rec.id, action: '수정', field: c.label, before: existing[c.key], after: rec[c.key] });
      });
    } else {
      sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setValues([row]);
      logs.push({ user: user, table: key, recordId: rec.id, action: '추가', field: '', before: '', after: summaryOf_(key, rec) });
    }
    if (approvalLog) logs.push(approvalLog);
    appendLogs_(logs);
    if (key === 'fx') recalcDeals_(user);
    return { ok: true, record: rec, approvalReset: !!approvalLog, dupCheck: key === 'deals' && !existing ? (rec.dupCheck || '') : '' };
  });
}

function summaryOf_(key, r) {
  if (key === 'deals') return [r.part, r.group, r.brand, r.name, r.stage, r.cur + ' ' + r.amount].filter(Boolean).join(' · ');
  if (key === 'agenda') return [r.week, r.kind, r.project].join(' · ');
  if (key === 'trend') return [r.week, r.kind, r.artist, r.brand].join(' · ');
  if (key === 'members') return [r.name, r.part, r.role, r.active].filter(Boolean).join(' · ');
  if (key === 'kpiGoals') return [r.year, r.artist || '', r.part, r.period, 'S ' + r.goalS + '억', r.goalB !== '' ? 'B ' + r.goalB + '억' : ''].filter(Boolean).join(' · ');
  if (key === 'fx') return [r.year + (r.half ? ' ' + r.half : ' 공통'), r.cur, (r.unit || 1) + '단위 = ' + r.rate + '원'].join(' · ');
  return JSON.stringify(stripRow_(r));
}
function stripRow_(r) { var o = {}; Object.keys(r).forEach(function (k) { if (k !== '_row') o[k] = r[k]; }); return o; }

function dbDelete_(key, id, user, isAdmin) {
  var t = DB_TABLES[key];
  if (!t || !t.editable) throw new Error('삭제할 수 없는 탭입니다.');
  if (t.adminOnly && !isAdmin) return { ok: false, error: 'forbidden', message: t.sheet + '은(는) 관리자 모드에서만 삭제할 수 있습니다.' };
  return withLock_(function () {
    var row = readTable_(key).filter(function (r) { return r.id === id; })[0];
    if (!row) return { ok: false, error: 'not_found', message: '이미 삭제된 항목입니다.' };
    dbSpreadsheet_().getSheetByName(t.sheet).deleteRow(row._row);
    // 행 전체를 남겨 두면 변경로그에서 [복원] 가능
    appendLogs_([{ user: user, table: key, recordId: id, action: '삭제', field: '', before: stripRow_(row), after: '' }]);
    return { ok: true };
  });
}

// 여러 건 한 번에 삭제(관리자 모드). 각 건은 변경 이력에 행 전체를 남겨 [복원] 가능.
function dbDeleteMany_(key, ids, user) {
  var t = DB_TABLES[key];
  if (!t || !t.editable) throw new Error('삭제할 수 없는 탭입니다.');
  return withLock_(function () {
    var want = {}; (ids || []).forEach(function (id) { want[id] = true; });
    var rows = readTable_(key).filter(function (r) { return want[r.id]; }).sort(function (a, b) { return b._row - a._row; }); // 아래 행부터 지워야 번호가 안 밀림
    var sh = dbSpreadsheet_().getSheetByName(t.sheet);
    rows.forEach(function (r) { sh.deleteRow(r._row); });
    appendLogs_(rows.map(function (r) { return { user: user, table: key, recordId: r.id, action: '삭제', field: '일괄 삭제', before: stripRow_(r), after: '' }; }));
    return { ok: true, done: rows.length, missing: (ids || []).length - rows.length };
  });
}

function dbRestore_(logId, user, isAdmin) {
  return withLock_(function () {
    var entry = readTable_('log').filter(function (l) { return l.id === logId && l.action === '삭제'; })[0]; // 예전 기록은 ID가 겹칠 수 있어 '삭제' 기록만 찾음
    if (!entry || entry.action !== '삭제') throw new Error('복원할 수 있는 삭제 기록이 아닙니다.');
    var key = Object.keys(DB_TABLES).filter(function (k) { return DB_TABLES[k].sheet === entry.table; })[0];
    if (DB_TABLES[key].adminOnly && !isAdmin) throw new Error(entry.table + ' 항목은 관리자 모드에서만 복원할 수 있습니다.');
    var rec = JSON.parse(entry.before);
    if (readTable_(key).some(function (r) { return r.id === rec.id; })) throw new Error('같은 ID(' + rec.id + ')가 이미 있습니다.');
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES[key].sheet);
    var row = recordToRow_(key, rec);
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setValues([row]);
    appendLogs_([{ user: user, table: key, recordId: rec.id, action: '복원', field: '', before: '', after: summaryOf_(key, rec) }]);
    return { ok: true, record: rec };
  });
}

// KPI 환율이 바뀌면 사업 원장의 KPI 추산금액·가중 예상금액을 다시 계산
function recalcDeals_(user) {
  var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
  var deals = readTable_('deals');
  if (!deals.length) return 0;
  var fxRows = readTable_('fx');
  var rows = deals.map(function (d) { return recordToRow_('deals', computeDeal_(d, fxRows)); });
  sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  return rows.length;
}

// ============================================================
// 엑셀 업로드 — 미리보기 → 확정
// ============================================================
// BIS 엑셀 머리글 → 사업 원장 항목(같은 뜻 다른 이름)
var DEAL_ALIASES = {
  'KPI 기준년도': 'year', '광고 시작일': 'startDate', '광고 종료일': 'endDate', '시작일 확정': 'startStatus', '종료일 확정': 'endStatus',
  '계약 유형': 'ctype', '계약 구분': 'ckind', '상세내용': 'name', '브랜드': 'brand', '진행 상태': 'stage', '최종 압축 날짜': 'shortDate',
  '확정/불발 날짜': 'decidedDate', '최종입금금액(KRW)': 'paidKrw', '계약기간': 'monthsText', '분류 (광고/IP)': 'part', '브랜드/파트너사명': 'brand',
  // 간편 양식(사업 원장 정리용 16칸)
  '사업명': 'name', '다음 할 일': 'nextAction', '다음할일': 'nextAction', '그룹': 'group', '실적 연도': 'year', '반기': 'kpiHalfManual', '실적 반기': 'kpiHalfManual',
  'KPI 인정 금액(원)': 'kpiFixedKrw', 'KPI 인정 금액': 'kpiFixedKrw', '실적 반영': 'countFlag', '실적 반영(O/X)': 'countFlag',
};
// 간편 양식 머리글 순서(다운로드·안내에 사용)
var SIMPLE_DEAL_COLS = ['사업ID', '파트', '아티스트 그룹', '아티스트', '브랜드', '사업명', '계약구분', '진행 단계', '계약통화', '계약금액', '계약 시작일', '계약 종료일', '비고', '실적 반영', '실적 연도', '반기', 'KPI 인정 금액(원)'];
// 예전 단계·BIS·마스터 시트·짧은 표기 → 지금 보고 진행 단계 이름(관리자가 이름을 바꿨으면 같은 뜻의 단계로)
var STAGE_ALIASES = {
  '01 제안 중': '제안·논의 중', '02 협의 중': '브랜드 협의 중', '03 최종 압축': '총괄님 승인 완료', '04 계약 진행 중': '진행 확정', '05 진행 확정': '진행 확정', '06 진행 불발': '진행 불발', '07 보류': '보류',
  '진행확정': '진행 확정', '진행불발': '진행 불발', '진행중': '브랜드 협의 중', '최종압축': '총괄님 승인 완료',
  '제안/논의중': '제안·논의 중', '조건협의중': '브랜드 협의 중', '계약체결중': '진행 확정', '계약완료': '계약 체결 완료',
};
function stageFromText_(text) {
  var t = String(text || '').trim();
  if (!t) return '';
  var stages = dbCodes_().stages, names = stages.map(function (x) { return x.name; });
  if (names.indexOf(t) >= 0) return t;
  var target = STAGE_ALIASES[t] || STAGE_ALIASES[t.replace(/\s/g, '')] || '';
  if (!target) {
    target = /불발|드랍|무산|drop/i.test(t) ? '진행 불발' : /보류|홀드|hold/i.test(t) ? '보류'
      : /체결\s*완료|계약\s*완료/.test(t) ? '계약 체결 완료' : /확정|계약\s*(진행|중)|체결/.test(t) ? '진행 확정'
      : /총괄.*승인|압축/.test(t) ? '총괄님 승인 완료' : /총괄.*보고/.test(t) ? '총괄님 보고 진행 중'
      : /부문.*승인/.test(t) ? '부문대표 승인 완료' : /부문.*보고/.test(t) ? '부문대표 보고 진행 중'
      : /협의/.test(t) ? '브랜드 협의 중' : /제안|논의/.test(t) ? '제안·논의 중' : '';
  }
  if (!target) return t;
  if (names.indexOf(target) >= 0) return target;
  // 관리자가 이름을 바꾼 경우: 같은 구분(확정·종료)의 첫 단계로
  var w = /확정|체결/.test(target) ? 100 : /불발|보류/.test(target) ? 0 : 50;
  return stageNameByWeight_(w) || t;
}
var BIS_STAGE_MAP = { '진행확정': '진행 확정', '진행불발': '진행 불발', '진행중': '브랜드 협의 중', '최종압축': '총괄님 승인 완료' };

// rows: [{머리글: 값}] (화면에서 SheetJS로 읽은 것)
// 팀원·AGENDA·트렌드 엑셀에서 흔히 쓰는 다른 머리글
var OTHER_ALIASES = {
  members: { '성명': 'name', '이름(성명)': 'name', 'name': 'name', '부서': 'part', '팀': 'part', '소속': 'part', '권한': 'role', '상태': 'active', '사용': 'active' },
  agenda: { '프로젝트명': 'project', '안건': 'project', '내용(설명)': 'content', '팀': 'team', '파트': 'team' },
  trend: { '브랜드': 'brand', '파트너': 'brand', '내용 ': 'content' },
};
// 엑셀 머리글 하나 → 항목 키(없으면 null). 공백 차이는 무시.
function importKeyOf_(key, header) {
  var hk = String(header).trim(), nospace = hk.replace(/\s/g, '');
  var t = DB_TABLES[key];
  for (var i = 0; i < t.cols.length; i++) if (t.cols[i].label.replace(/\s/g, '') === nospace && t.cols[i].type !== 'auto' || (t.cols[i].key === 'id' && t.cols[i].label.replace(/\s/g, '') === nospace)) return t.cols[i].key;
  if (key === 'deals' && DEAL_ALIASES[hk]) return DEAL_ALIASES[hk];
  var a = OTHER_ALIASES[key] || {};
  return a[hk] || a[nospace] || null;
}

// 업로드 미리보기용: 인식한 열 / 인식 못 한 열
function importColumns_(key, rawRows) {
  var seen = {}, matched = [], unknown = [];
  (rawRows || []).slice(0, 5).forEach(function (raw) {
    Object.keys(raw).forEach(function (h) {
      if (seen[h]) return;
      seen[h] = true;
      var k = importKeyOf_(key, h);
      var col = k ? DB_TABLES[key].cols.filter(function (c) { return c.key === k; })[0] : null;
      var isAuto = !k && DB_TABLES[key].cols.some(function (c) { return c.type === 'auto' && c.label.replace(/\s/g, '') === String(h).replace(/\s/g, ''); });
      if (k) matched.push(String(h).trim() + (col && col.label.replace(/\s/g, '') !== String(h).replace(/\s/g, '') ? '→' + col.label : ''));
      else if (!isAuto) unknown.push(String(h).trim()); // 자동 계산 열(내려받은 파일에 있는 것)은 조용히 무시
    });
  });
  return { matched: matched, unknown: unknown };
}

function mapImportRow_(key, raw, defaultsUsed) {
  var out = {};
  Object.keys(raw).forEach(function (h) {
    var k = importKeyOf_(key, h);
    if (k) out[k] = raw[h];
  });
  var fill = function (k, v, label) { if (out[k] === undefined || out[k] === '') { out[k] = v; if (defaultsUsed) defaultsUsed[label] = true; } };
  if (key === 'members') { fill('role', '팀원', '역할=팀원'); fill('active', '사용', '사용여부=사용'); }
  if (key === 'agenda' || key === 'trend' || key === 'kpiGoals' || key === 'fx') fill('year', cfg_().general.year, '연도=' + cfg_().general.year);
  if (key === 'fx') fill('unit', 1, '기준 단위=1');
  if (key === 'deals') {
    // 자동으로 채운 칸(_defaulted)은 새 사업에만 쓰고, 기존 사업을 갱신할 때는 기존 값을 유지
    var dflt = out._defaulted = [];
    if (out.year !== undefined) out.year = String(out.year).replace(/[^\d]/g, '');
    if (!out.year) { out.year = cfg_().general.year; dflt.push('year'); } // BIS 진행현황처럼 연도 칸이 없으면 현재 기준연도
    if (out.stage) out.stage = stageFromText_(out.stage);
    // 그룹 약칭(BM·TR·WN·BB·YG) · 한글 이름
    if (out.group) { var gx = String(out.group).replace(/\s+/g, '').trim(); out.group = MASTER_GROUP[gx.toUpperCase()] || groupOf_(gx) || (dbCodes_().groups.indexOf(gx) >= 0 ? gx : (gx ? '기타' : '')); }
    if (out.part && /IP/i.test(out.part)) out.part = 'IP';
    if (out.ctype === undefined || out.ctype === '') { fill('ctype', '신규계약', '계약유형=신규계약'); dflt.push('ctype'); }
    if (!out.artist && out.group) { out.artist = out.group; dflt.push('artist'); }
    if (out.countFlag !== undefined) { var cf = String(out.countFlag).trim().toUpperCase(); out.countFlag = /^(O|Y|ON|예|반영)$/.test(cf) ? 'O' : /^(X|N|OFF|아니오|제외)$/.test(cf) ? 'X' : ''; }
    if (out.kpiHalfManual !== undefined) { var hv = String(out.kpiHalfManual).trim(); out.kpiHalfManual = /상/.test(hv) ? '상반기' : /하/.test(hv) ? '하반기' : ''; }
    if (out.kpiFixedKrw !== undefined && out.kpiFixedKrw !== '' && out.kpiBasis === undefined) out.kpiBasis = '확정 금액';
    if (!out.stage && raw['최종입금금액(KRW)'] !== undefined) out.stage = stageNameByWeight_(100); // 매출현황 = 확정 건
    if (!out.part) { out.part = '광고'; dflt.push('part'); }
    ['startStatus', 'endStatus'].forEach(function (f) { if (out[f] === '-' || out[f] === '') out[f] = ''; });
    if (out.monthsText && out.months === undefined) { var mm = String(out.monthsText).match(/(\d+)\s*개월/); out.months = mm ? mm[1] : (/일/.test(out.monthsText) ? 0 : ''); }
    delete out.monthsText;
    ['note', 'reason', 'cond', 'name'].forEach(function (f) { if (out[f] === '-') out[f] = ''; });
    if (out.paidKrw === 0 || out.paidKrw === '0') out.paidKrw = '';
    if (out.stage && /불발/.test(out.stage) && !out.reason && out.note) { out.reason = out.note; out.note = ''; }
  }
  return out;
}
function stageNameByWeight_(w) { var s = dbCodes_().stages.filter(function (x) { return x.weight === w; })[0]; return s ? s.name : ''; }

// ============================================================
// BIS 통합 업로드(광고팀): 매출현황 + 진행현황을 함께 받아 판정
//  · 매출현황에 있으면 무조건 '진행 확정'(진행현황이 최종 압축이어도 확정으로 정정)
//  · 진행현황의 최종 압축·진행 중은 진행현황 기준, 불발은 운영 연도 건만
//  · 진행현황의 과거 건(운영 연도 이전에 확정·불발)은 제외, '진행확정'인데 매출현황에 없으면 확인 필요
// ============================================================
// 기존 사업 중 '이름은 조금 달라도 같은 사업'인 1건 찾기(같은 그룹 안에서):
//  ① 비슷한 브랜드 + 같은 계약구분  ② 비슷한 브랜드 + (같은 금액 또는 같은 시작 월)  ③ 같은 통화·금액 + (같은 시작 월 또는 같은 계약구분)
//  후보가 여럿이면 금액 → 사업명 단어로 하나를 고름. 하나로 안 좁혀지면 null(새 사업 + 중복 의심 표시)
function sameMonth_(a, b) { var x = flexMonth_(a), y = flexMonth_(b); return !!(x && y && x.y === y.y && x.m === y.m); }
function findSameDeal_(rec, pool) {
  // 같은 그룹 안에서 점수로 판단: 비슷한 브랜드 2 · 같은 계약구분 1 · 같은 통화·금액 3 · 같은 시작 월 2 · 사업명 단어 겹침 1
  // 인정 조건: (비슷한 브랜드 + 계약구분·금액·시작 월 중 하나) 또는 (같은 금액 + 시작 월·계약구분 중 하나). 최고점이 하나일 때만.
  var g = String(rec.group || '').toUpperCase(), amt = numOrBlank_(rec.amount), words = wordsOf_([rec.brand, rec.name, rec.cond].join(' '));
  var scored = pool.filter(function (d) { return String(d.group || '').toUpperCase() === g; }).map(function (d) {
    var b = sameBrand_(d.brand, rec.brand), k = d.ckind === rec.ckind;
    var a = typeof amt === 'number' && amt > 0 && numOrBlank_(d.amount) === amt && String(d.cur || '') === String(rec.cur || '');
    var m = sameMonth_(d.startDate, rec.startDate);
    var dw = wordsOf_([d.brand, d.name, d.cond].join(' ')), w = Object.keys(words).filter(function (x) { return dw[x]; }).length;
    var okd = (b && (k || a || m)) || (a && (m || k));
    // 겹치는 사업명 단어 수는 동점을 가르는 데만 씀(예: KOTRA 하노이 ↔ 멜버른)
    return { d: d, ok: okd, n: (b ? 2 : 0) + (k ? 1 : 0) + (a ? 3 : 0) + (m ? 2 : 0) + Math.min(w, 9) * 0.1, b: b, k: k, a: a };
  }).filter(function (x) { return x.ok; }).sort(function (x, y) { return y.n - x.n; });
  if (!scored.length || (scored.length > 1 && scored[0].n === scored[1].n)) return null;
  var top = scored[0], d = top.d;
  var how = !top.b ? '같은 금액·시기(' + d.brand + ' ↔ ' + rec.brand + ')'
    : brandKey_(d.brand) !== brandKey_(rec.brand) ? '브랜드 표기 다름(' + d.brand + ' ↔ ' + rec.brand + ')'
    : !top.k ? '계약구분 표기 다름(' + d.ckind + ' ↔ ' + rec.ckind + ')' : '브랜드·계약 일치';
  return { deal: d, how: how };
}
// 새로 들어가는 사업이 기존 사업과 겹쳐 보이면 관리자 확인 사항 문구(아니면 '')
function dupSuspect_(rec, deals, selfId) {
  var g = String(rec.group || '').toUpperCase(), amt = numOrBlank_(rec.amount);
  var hits = deals.filter(function (d) {
    if (d.id === selfId || String(d.group || '').toUpperCase() !== g || stageInfo_(d.stage).weight === 0) return false;
    if (notDupPair_(rec, d)) return false; // 관리자가 '다른 사업'으로 정리한 조합
    var sameAmt = typeof amt === 'number' && amt > 0 && numOrBlank_(d.amount) === amt && String(d.cur || '') === String(rec.cur || '');
    var month = sameMonth_(d.startDate, rec.startDate), noDates = !d.startDate || !rec.startDate;
    return (sameBrand_(d.brand, rec.brand) && (sameAmt || month || (noDates && d.ckind === rec.ckind))) || (sameAmt && month);
  });
  return hits.length ? '중복 의심: ' + hits.slice(0, 3).map(function (d) { return d.id + '(' + [d.brand, String(d.name || '').slice(0, 20)].filter(Boolean).join(' ') + ')'; }).join(', ') + '과 같은 사업인지 확인' : '';
}

function wordsOf_(text) {
  var set = {};
  (String(text || '').toLowerCase().match(/[a-z0-9]{2,}|[가-힣]{2,}/g) || []).forEach(function (w) { set[w] = true; });
  return set;
}
// 후보 중 사업명·브랜드 단어가 가장 많이 겹치는 1건(동점이면 null)
function bestByWords_(cands, text) {
  var w = wordsOf_(text), scored = cands.map(function (c) {
    var cw = wordsOf_([c.brand, c.name, c.cond].join(' ')), n = 0;
    Object.keys(w).forEach(function (k) { if (cw[k]) n++; });
    return { c: c, n: n };
  }).sort(function (a, b) { return b.n - a.n; });
  return scored.length && scored[0].n > 0 && (scored.length === 1 || scored[0].n > scored[1].n) ? scored[0].c : null;
}

function bisLockList_(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
function bisReconcile_(salesRaw, pipeRaw, forceKeys) {
  var op = cfg_().general.year, today = nowStamp_().slice(0, 10);
  var force = {}; (forceKeys || []).forEach(function (k) { force[k] = true; });
  var keyOf = function (m) { return [String(m.group || '').toUpperCase(), brandKey_(m.brand), m.ckind || ''].join('|'); };
  var confirmed = stageNameByWeight_(100);
  var sales = [], excluded = [], byKey = {};
  (salesRaw || []).forEach(function (r, i) {
    var m = mapImportRow_('deals', r, {});
    if (!m.brand && !m.group) return;
    m.stage = confirmed; m._src = '매출현황'; m._line = i + 2; m._cat = '확정(매출현황)'; m._source = 'BIS 매출현황 (' + today + ')';
    var sig = JSON.stringify([m.group, m.brand, m.ckind, m.name, m.cur, m.amount, m.startDate, m.endDate]);
    var twin = sales.filter(function (x) { return x._sig === sig; })[0];
    m._sig = sig;
    if (twin) { m._note = '매출현황 ' + twin._line + '행과 내용이 완전히 같음 — 중복 입력인지 확인'; twin._note = twin._note || '매출현황 ' + (i + 2) + '행과 내용이 완전히 같음 — 중복 입력인지 확인'; m._dup = '중복 의심: 매출현황 ' + twin._line + '행과 ' + (i + 2) + '행이 완전히 같음 — BIS 중복 입력인지 확인'; }
    sales.push(m); (byKey[keyOf(m)] = byKey[keyOf(m)] || []).push(m);
  });
  // 같은 사업 찾기(두 파일의 표기가 달라도): ① 그룹·브랜드·계약구분 일치 → ② 비슷한 브랜드·같은 계약구분
  // → ③ 비슷한 브랜드(계약구분 표기 다름, 1건) → ④ 같은 그룹·같은 통화·같은 계약금액(1건, 예: 'CK' ↔ '캘빈클라인')
  var findSales = function (m) {
    var hit = byKey[keyOf(m)];
    if (hit) return hit;
    var g = String(m.group || '').toUpperCase();
    var sameG = sales.filter(function (s) { return String(s.group || '').toUpperCase() === g; });
    var t2 = sameG.filter(function (s) { return s.ckind === m.ckind && sameBrand_(s.brand, m.brand); });
    if (t2.length) return t2;
    var amt = numOrBlank_(m.amount);
    var sameAmt = function (s) { return typeof amt === 'number' && amt > 0 && numOrBlank_(s.amount) === amt && String(s.cur || '') === String(m.cur || ''); };
    var t3 = sameG.filter(function (s) { return sameBrand_(s.brand, m.brand); });
    if (t3.length === 1) return t3;
    if (t3.length > 1) {
      var t3a = t3.filter(sameAmt); // 같은 브랜드 계약이 여럿이면 금액으로, 그래도 여럿이면 사업명 단어로 구분
      if (t3a.length === 1) return t3a;
      var best = bestByWords_(t3a.length ? t3a : t3, [m.brand, m.name, m.cond].join(' '));
      if (best) return [best];
    }
    var t4 = sameG.filter(function (s) { return s.ckind === m.ckind && sameAmt(s); });
    if (t4.length === 1) return t4;
    return null;
  };
  var out = sales.slice();
  (pipeRaw || []).forEach(function (r, i) {
    var m = mapImportRow_('deals', r, {});
    if (!m.brand && !m.group) return;
    m._src = '진행현황'; m._line = i + 2;
    var w = stageInfo_(m.stage).weight, dec = flexMonth_(m.decidedDate);
    var label = [m.group, m.brand, m.ckind, m.stage].filter(Boolean).join(' · ');
    var rowKey = '진행현황:' + (i + 2);
    // 반영 안 함으로 판정된 건: 관리자가 미리보기에서 [반영]을 고르면 진행현황 내용 그대로 반영
    var exclude = function (reason) {
      if (force[rowKey]) { m._cat = '관리자 선택 반영'; m._note = '자동 판정은 반영 안 함(' + reason + ') — 관리자가 반영 선택'; m._source = 'BIS 진행현황 (' + today + ')'; out.push(m); return; }
      excluded.push({ key: rowKey, file: '진행현황', line: i + 2, summary: label, reason: reason });
    };
    var hit = findSales(m);
    if (hit) {
      hit.forEach(function (s) { if (!s.shortDate && m.shortDate) s.shortDate = m.shortDate; if (!s.decidedDate && m.decidedDate) s.decidedDate = m.decidedDate; });
      if (w >= 100) { exclude('매출현황에 있는 확정 건 — 매출현황 기준으로 반영'); return; }
      if (w > 0) {
        hit.forEach(function (s) { s._cat = '단계 자동 정정'; s._note = '진행현황은 "' + m.stage + '"이지만 매출현황에 있어 확정으로 정정'; });
        exclude('매출현황에 있어 확정으로 정정(매출현황 행으로 반영)'); return;
      }
      hit.forEach(function (s) { s._note = '진행현황은 불발로 표시 — 매출현황 기준 확정으로 반영, 확인 필요'; });
      exclude('매출현황에 있어 확정으로 반영(불발 표시 확인 필요)'); return;
    }
    if ((w >= 100 || w === 0) && dec && dec.y < op) { exclude('과거 건(' + dec.y + '년 ' + (w ? '확정' : '불발') + ')'); return; }
    if (w >= 100) { m._cat = '확정(매출현황 누락 확인)'; m._note = '진행현황은 진행확정인데 매출현황에 없음 — 확인 필요'; m._source = 'BIS 진행현황(매출현황 누락 확인)'; }
    else if (w === 0) { m._cat = '불발·보류'; m._source = 'BIS 진행현황 (' + today + ')'; }
    else { m._cat = '진행 중(진행현황)'; m._source = 'BIS 진행현황 (' + today + ')'; }
    out.push(m);
  });
  return { rows: out, excluded: excluded };
}
function dbBisImport_(payload, user, commit) {
  var rc = bisReconcile_(payload.sales || [], payload.pipe || [], payload.force || []);
  var result = dbImport_('deals', rc.rows, user, commit, { premapped: true, bis: true, skip: payload.skip || [] });
  result.excluded = rc.excluded;
  result.salesCount = (payload.sales || []).length; result.pipeCount = (payload.pipe || []).length;
  var cats = {};
  result.rows.forEach(function (r) { if (r.status !== 'error') cats[r.category] = (cats[r.category] || 0) + 1; });
  result.categories = cats;
  return result;
}

// 같은 사업 찾기: ID가 있으면 ID, 없으면 (브랜드+아티스트 그룹+계약구분+시작 월)
function dealFingerprint_(r) {
  var start = flexMonth_(normFlexDate_(r.startDate) || '');
  return [String(r.brand || '').replace(/\s/g, '').toLowerCase(), String(r.group || '').toUpperCase(), r.ckind || '', start ? start.y + '-' + start.m : ''].join('|');
}

function dealFingerprint2_(r) {
  return [String(r.brand || '').replace(/\s/g, '').toLowerCase(), String(r.group || '').toUpperCase(), r.ckind || ''].join('|');
}

// BIS 업로드가 덮어쓰는 칸(그 외 KPI 인정 시기·실적 반영·확정 금액·비고·담당자 등은 플랫폼 값 유지)
var BIS_FIELDS = ['stage', 'cur', 'amount', 'startDate', 'startStatus', 'endDate', 'endStatus', 'months', 'paidKrw', 'shortDate', 'decidedDate', 'reason'];
function dbImport_(key, rawRows, user, commit, opts) {
  opts = opts || {};
  var t = DB_TABLES[key];
  if (!t || !t.editable) throw new Error('업로드할 수 없는 탭입니다.');
  var run = function () {
    var existing = readTable_(key);
    var byId = {}, byFp = {}, byFp2 = {};
    existing.forEach(function (r) {
      byId[r.id] = r;
      if (key !== 'deals') return;
      (byFp[dealFingerprint_(r)] = byFp[dealFingerprint_(r)] || []).push(r);
      (byFp2[dealFingerprint2_(r)] = byFp2[dealFingerprint2_(r)] || []).push(r);
    });
    var fxRows = key === 'deals' ? readTable_('fx') : [];
    var defaultsUsed = {};
    var result = { added: 0, updated: 0, unchanged: 0, errors: 0, rows: [], columns: importColumns_(key, rawRows) };
    var toAppend = [], toUpdate = [], logs = [];
    var seq = existing.slice();
    var claimed = {};
    var skipSet = {}; (opts.skip || []).forEach(function (k) { skipSet[k] = true; });
    var pickOne = function (cands, rec) {
      var free = (cands || []).filter(function (c) { return !claimed[c.id]; });
      if (free.length <= 1) return free[0] || null;
      var fields = ['amount', 'cur', 'startDate', 'endDate', 'name', 'artist'];
      var scored = free.map(function (c) { return { c: c, n: fields.filter(function (f) { return String(c[f] === undefined ? '' : c[f]) === String(rec[f] === undefined ? '' : rec[f]); }).length }; })
        .sort(function (a, b) { return b.n - a.n; });
      return scored[0].c; // 동점이면(완전히 같은 행) 앞의 것부터 차례로
    };
    rawRows.forEach(function (raw, i) {
      var mapped = opts.premapped ? raw : mapImportRow_(key, raw, defaultsUsed);
      var errors = [];
      var rec = cleanRecord_(key, mapped, errors);
      var bisNotes = [];
      if (opts.bis) { // BIS 불발 건은 사유가 없어도 반영(사업 원장 '확인 필요'에 사유 입력 안내)
        var e0 = errors.length;
        errors = errors.filter(function (e) { return !/^불발·보류 사유/.test(e); });
        if (errors.length < e0) bisNotes.push('불발 사유 없음 — 반영 후 사업 원장에서 사유 입력');
      }
      var rowKey = (mapped._src || '') + ':' + (mapped._line || i + 2);
      var match = null;
      if (mapped.id && byId[mapped.id]) match = byId[mapped.id];
      else if (key === 'members' && rec.name) match = existing.filter(function (m) { return m.name === rec.name; })[0] || null;
      else if (key === 'deals') {
        var c = byFp[dealFingerprint_(rec)];
        if (c && c.length) match = pickOne(c, rec);
        // 시작일이 없는 엑셀(예: BIS 진행현황)은 브랜드+아티스트 그룹+계약구분으로
        if (!match) { var c2 = (byFp2[dealFingerprint2_(rec)] || []).filter(function (x) { return !rec.startDate || !x.startDate; }); if (c2.length === 1 && !claimed[c2[0].id]) match = c2[0]; }
        var how = '';
        if (!match && !errors.length) { var fz = findSameDeal_(rec, existing.filter(function (d) { return !claimed[d.id]; })); if (fz) { match = fz.deal; how = fz.how; } }
      }
      if (match) claimed[match.id] = true;
      if (opts.bis && match && rec.stage) {
        var wm = stageInfo_(match.stage).weight, wr = stageInfo_(rec.stage).weight;
        if ((wm >= 100 && wr >= 100) || (wm > 0 && wm < 100 && wr > 0 && wr < 100)) rec.stage = match.stage; // BIS는 보고 단계를 모름 → 플랫폼 단계 유지
      }
      var srcNew = mapped._source || '', rowCat = mapped._cat || '', rowNote = mapped._note || '';
      if (opts.bis && match) { // 관리자가 직접 고친 칸은 BIS 값으로 덮어쓰지 않음(변경·오류로 보지 않음)
        var lk = bisLockList_(match.bisLock), kept = [];
        lk.forEach(function (f) {
          if (rec[f] === undefined || rec[f] === '' || String(rec[f]) === String(match[f] === undefined ? '' : match[f])) { if (rec[f] !== undefined) rec[f] = ''; return; }
          var col = t.cols.filter(function (c) { return c.key === f; })[0];
          kept.push((col ? col.label : f) + '(BIS: ' + rec[f] + ')'); rec[f] = '';
        });
        if (kept.length) bisNotes.push('관리자 직접 수정 유지 — ' + kept.join(', '));
        if ((lk.indexOf('stage') >= 0 || /관리자 확인 완료/.test(match.source || '')) && /누락|정정|불발로 표시/.test(srcNew + rowNote + rowCat)) {
          srcNew = ''; rowNote = ''; rowCat = '관리자 확인 유지';
        }
      }
      var autoNote = key === 'deals' && how ? '기존 ' + match.id + '과 같은 사업으로 자동 인식 — ' + how : '';
      var suspect = key === 'deals' && !match && !errors.length ? (mapped._dup || dupSuspect_(rec, existing, '')) : ''; // 같은 파일 안의 다른 행끼리는 비교하지 않음(따로 적은 계약)
      if (match && key === 'deals') {
        (mapped._defaulted || []).forEach(function (k) { rec[k] = ''; }); // 자동 채움 값으로 기존 값을 덮어쓰지 않음
        // 간편 양식으로 내려받은 '반기'(자동 계산값)를 그대로 올린 경우는 변경 아님
        if (rec.kpiHalfManual && !match.kpiHalfManual && rec.kpiHalfManual === match.kpiHalf) rec.kpiHalfManual = '';
      }
      var status = errors.length ? 'error' : match ? 'update' : 'new';
      if (opts.bis) rec.bisLock = ''; // 새로 들어오는 건은 고정 없음(기존 건은 아래에서 원래 값 유지)
      var changes = [];
      var flag = key === 'deals' ? (mapped.countFlag || '') : '';
      // O = 실적 반영 ON, X = OFF (불발·보류이거나 인정금액·반기가 없으면 켜지 않고 안내)
      var applyFlag = function (d) {
        if (!flag) return '';
        if (flag === 'X') { d.approvedBy = ''; d.approvedAt = ''; return ''; }
        computeDeal_(d, fxRows);
        if (stageInfo_(d.stage).weight <= 0) return '실적 반영 O지만 불발·보류 단계라 반영 안 함';
        if (countedKrw_(d) === '') return '실적 반영 O지만 인정 금액이 없어 반영 안 함(KPI 인정 금액·환율 확인)';
        if (!d.kpiHalf || String(d.kpiHalf).indexOf('미정') === 0) return '실적 반영 O지만 반기가 없어 반영 안 함(반기 또는 계약 시작일 입력)';
        if (!d.approvedAt) { d.approvedBy = user; d.approvedAt = nowStamp_(); }
        return '';
      };
      if (match && !errors.length) {
        t.cols.forEach(function (c) {
          if (c.type === 'auto' || rec[c.key] === '' ) return; // 빈 칸은 기존 값 유지
          if (opts.bis && BIS_FIELDS.indexOf(c.key) < 0) return; // BIS는 정해진 칸만 갱신
          if (String(match[c.key]) !== String(rec[c.key])) changes.push({ field: c.label, before: match[c.key], after: rec[c.key] });
        });
        if (flag && (flag === 'O') !== !!match.approvedAt) changes.push({ field: '실적 반영', before: match.approvedAt ? 'ON' : 'OFF', after: flag === 'O' ? 'ON' : 'OFF' });
        if (!changes.length) status = 'same';
      }
      var flagNote = '';
      if (!errors.length && flag) { var probe = match ? stripRow_(match) : JSON.parse(JSON.stringify(rec)); if (match) t.cols.forEach(function (c) { if (c.type !== 'auto' && rec[c.key] !== '') probe[c.key] = rec[c.key]; }); flagNote = applyFlag(probe); }
      var notes = [];
      if (flagNote) notes.push(flagNote);
      if (rowNote) notes.push(rowNote);
      bisNotes.forEach(function (n) { notes.push(n); });
      if (autoNote) notes.push(autoNote);
      if (suspect) notes.push(suspect + ' → 관리자 확인 필요로 표시');
      if (suspect) result.suspects = (result.suspects || 0) + 1;
      if (autoNote) result.autoMatched = (result.autoMatched || 0) + 1;
      if ((status === 'new' || status === 'update') && skipSet[rowKey]) status = 'skip'; // 관리자가 미리보기에서 [반영]을 끈 건(이번 업로드만)
      result.rows.push({ key: rowKey, line: mapped._line || i + 2, file: mapped._src || '', category: rowCat, suspect: suspect, autoMatched: !!autoNote, status: status, id: match ? match.id : '', summary: summaryOf_(key, rec), errors: errors, changes: changes.slice(0, 6), changeCount: changes.length, notes: notes });
      if (status === 'error') { result.errors++; return; }
      if (status === 'skip') { result.skipped = (result.skipped || 0) + 1; return; }
      if (status === 'same') { result.unchanged++; return; }
      if (!commit) { status === 'new' ? result.added++ : result.updated++; return; }
      if (status === 'new') {
        rec.id = nextId_(key, rec, seq);
        rec.source = srcNew || '엑셀 업로드 (' + nowStamp_().slice(0, 10) + ')';
        if (key === 'deals') { rec.dupCheck = suspect; rec.createdAt = nowStamp_(); rec.createdBy = user; }
        // 엑셀로 들어온 사업은 '오늘 단계가 바뀐 것'이 아니므로 엑셀의 확정/불발일을 단계 변경일로 씀(없으면 빈칸)
        if (key === 'deals') { rec.stageDate = rec.decidedDate || ''; applyFlag(rec); computeDeal_(rec, fxRows); }
        rec.updatedBy = user; rec.updatedAt = nowStamp_();
        seq.push(rec); toAppend.push(rec); result.added++;
        logs.push({ user: user, table: key, recordId: rec.id, action: '엑셀 업로드-추가', before: '', after: summaryOf_(key, rec) });
      } else {
        var merged = stripRow_(match);
        t.cols.forEach(function (c) { if (c.type !== 'auto' && rec[c.key] !== '' && (!opts.bis || BIS_FIELDS.indexOf(c.key) >= 0)) merged[c.key] = rec[c.key]; });
        if (srcNew) merged.source = srcNew;
        if (key === 'deals') {
          if (merged.stage !== match.stage) merged.stageDate = nowStamp_().slice(0, 10);
          if (match.approvedAt && !opts.bis && kpiFieldsChanged_(match, merged)) { // BIS 업로드는 실적 반영을 유지(플랫폼 값)
            merged.approvedBy = ''; merged.approvedAt = '';
            logs.push({ user: user, table: key, recordId: match.id, action: '승인 해제', field: 'KPI 승인', before: '승인', after: '엑셀 업로드로 KPI 관련 내용 변경 → 승인 대기' });
          }
          applyFlag(merged);
          computeDeal_(merged, fxRows);
        }
        merged.updatedBy = user; merged.updatedAt = nowStamp_();
        toUpdate.push({ row: match._row, rec: merged }); result.updated++;
        changes.forEach(function (ch) { logs.push({ user: user, table: key, recordId: match.id, action: '엑셀 업로드-수정', field: ch.field, before: ch.before, after: ch.after }); });
      }
    });
    result.columns.defaults = Object.keys(defaultsUsed);
    if (commit) {
      var sh = dbSpreadsheet_().getSheetByName(t.sheet);
      toUpdate.forEach(function (u) { var row = recordToRow_(key, u.rec); sh.getRange(u.row, 1, 1, row.length).setValues([row]); });
      if (toAppend.length) {
        var rows = toAppend.map(function (r) { return recordToRow_(key, r); });
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      }
      appendLogs_(logs);
    }
    return result;
  };
  return commit ? withLock_(run) : run();
}

// ============================================================
// 대시보드용 계산 — 화면이 원래 받던 모양 그대로 만들어 준다(화면 코드는 그대로 재사용)
// ============================================================
// 주차 기준(2026-11 변경): 월~일을 한 주로, 그 주 목요일이 속한 달의 n번째 목요일이면 'n주차'.
// 예) 11/30(월)~12/6(일) = 12월 1주차. 작성자가 목·금에 쓰는 내용은 항상 그 주로 들어감.
function weekThursday_(date) {
  var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  var back = (d.getDay() + 6) % 7; // 월요일까지 며칠 전인지
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back + 3);
}
function weekKeyOf_(date) {
  var thu = weekThursday_(date);
  return MONTH_ABBR[thu.getMonth()] + '_' + Math.ceil(thu.getDate() / 7);
}
function weekYearOf_(date) { return weekThursday_(date).getFullYear(); }
function weekRange_(year, key) {
  var p = String(key).split('_'), m = MONTH_ABBR.indexOf(p[0]), w = parseInt(p[1], 10);
  var first = new Date(year, m, 1);
  var thuDay = 1 + ((4 - first.getDay() + 7) % 7) + 7 * (w - 1);
  var start = new Date(year, m, thuDay - 3);
  var end = new Date(year, m, thuDay + 3, 23, 59, 59);
  return { start: start, end: end };
}
// 작성 주차 선택용: 지난 주 · 이번 주 · 다음 주
function writeWeeks_(now) {
  now = now || new Date();
  var tz = Session.getScriptTimeZone();
  return [-7, 0, 7].map(function (off) {
    var d = new Date(now.getTime() + off * 86400000), key = weekKeyOf_(d), y = weekYearOf_(d), r = weekRange_(y, key);
    return { key: key, year: y, start: Utilities.formatDate(r.start, tz, 'yyyy-MM-dd'), end: Utilities.formatDate(r.end, tz, 'yyyy-MM-dd'), current: off === 0 };
  });
}
function parseFlexToDate_(s) {
  var m = String(s || '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  return m ? new Date(+m[1], +m[2] - 1, m[3] ? +m[3] : 1) : null;
}
function eok_(krw) { return Math.round(krw / 1e6) / 100; } // 원 → 억원(소수 둘째 자리)

// 사업 원장 → {annual,h1,h2,parts:[광고,IP], pipeline}
function kpiStatusFromDeals_(year, deals, goals) {
  var goalOf = function (part, period) {
    var g = goals.filter(function (x) { return Number(x.year) === year && !x.artist && x.part === part && x.period === period; })[0]; // 아티스트 목표 행은 제외
    return g ? { goal: Number(g.goalS), goalBase: g.goalB === '' ? NaN : Number(g.goalB) } : { goal: NaN, goalBase: NaN };
  };
  var sum = function (part, half) {
    var t = 0;
    deals.forEach(function (d) {
      if (Number(d.year) !== year || !isCounted_(d)) return;
      if (part !== '전체' && d.part !== part) return;
      if (half && d.kpiHalf !== half) return;
      t += countedKrw_(d);
    });
    return eok_(t);
  };
  var rec = function (part, period) {
    var g = goalOf(part, period);
    return { goal: g.goal, goalBase: g.goalBase, actual: sum(part, period === '연간' ? null : period) };
  };
  var pipe = { active: 0, weighted: 0, activeCount: 0, confirmedCount: 0, pending: 0, pendingCount: 0 };
  deals.forEach(function (d) {
    if (Number(d.year) !== year) return;
    if (isCounted_(d)) { pipe.confirmedCount++; return; } // 이미 실적에 들어간 건은 파이프라인에서 제외(이중 집계 방지)
    var est = typeof d.kpiKrw === 'number' ? d.kpiKrw : (typeof d.kpiFixedKrw === 'number' ? d.kpiFixedKrw : null);
    if (est === null) return;
    if (isConfirmedStage_(d.stage)) { pipe.pending += est; pipe.pendingCount++; return; }
    if (isActiveStage_(d.stage)) { pipe.active += est; pipe.activeCount++; }
  });
  // 전망(2026-12): 아직 실적은 아니지만 들어올 가능성이 높은 건 = 실적 반영 대기(확정 단계) + 보고 단계에 들어간 진행 중 건.
  // 금액은 계약금액 × KPI 고정환율(확정 KPI 금액이 있으면 그 값). 파트·아티스트별로 함께 집계.
  var reported = reportedStageSet_();
  var estOf = function (d) { return typeof d.kpiFixedKrw === 'number' ? d.kpiFixedKrw : (typeof d.kpiKrw === 'number' ? d.kpiKrw : null); };
  var isForecast = function (d) { return !isCounted_(d) && (isConfirmedStage_(d.stage) || reported[d.stage]); };
  var fc = { '전체': { krw: 0, count: 0, missing: 0 }, '광고': { krw: 0, count: 0, missing: 0 }, 'IP': { krw: 0, count: 0, missing: 0 } };
  var groups = dbCodes_().groups.slice();
  var art = {};
  var artOf = function (g) {
    if (!art[g]) { art[g] = {}; ['전체', '광고', 'IP'].forEach(function (p) { art[g][p] = { actual: 0, forecast: 0, count: 0, fcCount: 0 }; }); }
    return art[g];
  };
  groups.forEach(artOf);
  deals.forEach(function (d) {
    if (Number(d.year) !== year) return;
    var g = d.group || '기타';
    if (groups.indexOf(g) < 0) groups.push(g);
    var parts = ['전체'].concat(d.part === '광고' || d.part === 'IP' ? [d.part] : []);
    if (isCounted_(d)) { parts.forEach(function (p) { var a = artOf(g)[p]; a.actual += countedKrw_(d); a.count++; }); return; }
    if (!isForecast(d)) return;
    var v = estOf(d);
    parts.forEach(function (p) { var f = fc[p]; if (v === null) f.missing++; else { f.krw += v; f.count++; var a = artOf(g)[p]; a.forecast += v; a.fcCount++; } });
  });
  var artGoal = function (g, part) {
    var r = goals.filter(function (x) { return Number(x.year) === year && x.artist === g && x.part === part && (x.period === '연간' || !x.period); })[0];
    return r ? { goal: r.goalS === '' ? NaN : Number(r.goalS), goalBase: r.goalB === '' ? NaN : Number(r.goalB) } : { goal: NaN, goalBase: NaN };
  };
  var forecast = {};
  Object.keys(fc).forEach(function (p) { forecast[p] = { krw: eok_(fc[p].krw), count: fc[p].count, missing: fc[p].missing }; });
  var artists = groups.map(function (g) {
    var o = { name: g };
    ['전체', '광고', 'IP'].forEach(function (p) {
      var a = artOf(g)[p], gl = artGoal(g, p);
      o[p] = { actual: eok_(a.actual), forecast: eok_(a.forecast), count: a.count, fcCount: a.fcCount, goal: gl.goal, goalBase: gl.goalBase };
    });
    return o;
  });
  return {
    annual: rec('전체', '연간'), h1: rec('전체', '상반기'), h2: rec('전체', '하반기'),
    forecast: forecast, artists: artists,
    parts: ['광고', 'IP'].map(function (p) { return { name: p, annual: rec(p, '연간'), h1: rec(p, '상반기'), h2: rec(p, '하반기') }; }),
    pipeline: { active: eok_(pipe.active), weighted: eok_(pipe.weighted), activeCount: pipe.activeCount, confirmedCount: pipe.confirmedCount,
      pending: eok_(pipe.pending), pendingCount: pipe.pendingCount },
  };
}

// 이번 주 KPI를 KPI_주간기록에 남김(같은 주는 덮어씀) — 지난 주차 조회·추이 그래프의 근거.
// force(주간 예약 기록): 캐시와 관계없이 기록하고, 다른 저장이 진행 중이면 최대 30초 기다림.
function upsertSnapshot_(year, week, status, force) {
  var cache = CacheService.getScriptCache(), ck = 'snap_' + year + '_' + week;
  var sig = JSON.stringify([status.annual, status.h1, status.h2, status.pipeline]);
  if (!force && cache.get(ck) === sig) return;
  var SNAP_KEYS = ['goalS', 'goalB', 'actual', 'pipeline', 'weighted', 'confirmedCount', 'activeCount'];
  var buildRecs = function () {
    var lines = [];
    [['전체', status]].concat(status.parts.map(function (p) { return [p.name, p]; })).forEach(function (pair) {
      [['연간', 'annual'], ['상반기', 'h1'], ['하반기', 'h2']].forEach(function (pp) {
        var r = pair[1][pp[1]];
        lines.push({ part: pair[0], period: pp[0], goalS: isNaN(r.goal) ? '' : r.goal, goalB: isNaN(r.goalBase) ? '' : r.goalBase, actual: r.actual });
      });
    });
    return lines.map(function (l) {
      return { year: year, week: week, recordedAt: nowStamp_(), part: l.part, period: l.period, goalS: l.goalS, goalB: l.goalB, actual: l.actual,
        pipeline: l.part === '전체' && l.period === '연간' ? status.pipeline.active : '', weighted: l.part === '전체' && l.period === '연간' ? status.pipeline.weighted : '',
        confirmedCount: l.part === '전체' && l.period === '연간' ? status.pipeline.confirmedCount : '', activeCount: l.part === '전체' && l.period === '연간' ? status.pipeline.activeCount : '', source: force ? '자동 기록(주간 예약)' : '자동 기록' };
    });
  };
  var same = function (a, b) { return String(a === undefined ? '' : a) === String(b === undefined ? '' : b) || (a !== '' && b !== '' && Number(a) === Number(b)); };
  var plan = function (rows) { // 바뀐 줄만: [{rec, ex}]
    return buildRecs().map(function (rec) {
      var ex = rows.filter(function (r) { return Number(r.year) === year && r.week === week && r.part === rec.part && r.period === rec.period && r.source !== '시트 이관'; })[0];
      rec.id = ex ? ex.id : 'SN-' + year + '-' + week + '-' + rec.part + '-' + rec.period;
      return { rec: rec, ex: ex };
    }).filter(function (x) { return !x.ex || SNAP_KEYS.some(function (k) { return !same(x.ex[k], x.rec[k]); }); });
  };
  // 잠금 없이 먼저 확인 — 값이 그대로면 아무것도 쓰지 않음(대시보드 열 때 쓰기 작업 제거)
  if (!plan(readTable_('snapshots')).length) { cache.put(ck, sig, 600); return; }
  var lock = LockService.getScriptLock();
  if (force) waitLockOrBusy_(lock, 30000);
  else if (!lock.tryLock(0)) return; // 다른 저장이 진행 중이면 이번엔 건너뜀(다음 조회 때 기록)
  IN_LOCK_++;
  try {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.snapshots.sheet);
    var todo = plan(readTable_('snapshots')), add = [];
    todo.forEach(function (x) {
      var row = recordToRow_('snapshots', x.rec);
      if (x.ex) sh.getRange(x.ex._row, 1, 1, row.length).setValues([row]);
      else add.push(row);
    });
    if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, add[0].length).setValues(add); // 새 줄은 한 번에
  } finally { IN_LOCK_--; if (!IN_LOCK_) bumpDbVer_(); lock.releaseLock(); }
  cache.put(ck, sig, 600);
}

// ---- 주간 자동 기록: 매주 금요일 18시(서울)에 그 주 KPI를 KPI_주간기록에 남김 ----
// 설치: Apps Script 편집기에서 setupWeeklySnapshot 을 한 번 실행(권한 승인). 다시 실행해도 예약은 1개만 유지.
var WEEKLY_SNAPSHOT_HANDLER = 'weeklySnapshotJob';
// 2026-12 보안 보완: 이 함수는 예약 실행용이라 이름 끝에 _를 붙일 수 없어(웹 앱에서도 부를 수 있음),
// 편집기 실행이 아니면 6시간에 한 번만 동작 — 매주 금요일 예약 실행에는 영향 없고 외부 반복 호출은 무력화.
function weeklySnapshotJob() {
  if (!isEditorRun_()) {
    var props = PropertiesService.getScriptProperties(), at = Number(props.getProperty('WEEKLY_SNAPSHOT_AT') || 0), nowMs = new Date().getTime();
    if (nowMs - at < 6 * 3600000) return;
    props.setProperty('WEEKLY_SNAPSHOT_AT', String(nowMs));
  }
  weeklySnapshotRun_();
}
function weeklySnapshotRun_() {
  if (!dbReady_()) return;
  var year = cfg_().general.year, now = new Date();
  if (now.getFullYear() !== year) return; // 운영 연도가 지난(또는 아직인) 해에는 기록하지 않음
  var status = kpiStatusFromDeals_(year, readTable_('deals'), readTable_('kpiGoals'));
  upsertSnapshot_(year, weekKeyOf_(now), status, true);
  purgeOldWeekly_(now); // 팀 AGENDA·트렌드 리포트는 최근 1개월만 보관
  PropertiesService.getScriptProperties().setProperty('WEEKLY_SNAPSHOT_LAST', nowStamp_() + ' · ' + weekKeyOf_(now));
}
// 팀 AGENDA·트렌드 리포트: 주차가 끝난 지 31일이 지난 행은 지움(변경 이력에 행 전체가 남아 [복원] 가능)
var WEEKLY_KEEP_DAYS = 31;
function purgeOldWeekly_(now) {
  var cutoff = new Date((now || new Date()).getTime() - WEEKLY_KEEP_DAYS * 86400000);
  return withLock_(function () {
    var removed = 0;
    ['agenda', 'trend'].forEach(function (key) {
      var old = readTable_(key).filter(function (r) {
        if (!r.year || !r.week) return false;
        try { return weekRange_(Number(r.year), r.week).end < cutoff; } catch (e) { return false; }
      }).sort(function (x, y) { return y._row - x._row; }); // 아래 행부터
      if (!old.length) return;
      var sh = dbSpreadsheet_().getSheetByName(DB_TABLES[key].sheet);
      old.forEach(function (r) { sh.deleteRow(r._row); });
      appendLogs_(old.map(function (r) { return { user: '시스템', table: key, recordId: r.id, action: '삭제', field: '보관 기간(1개월) 지남', before: stripRow_(r), after: '' }; }));
      removed += old.length;
    });
    return removed;
  });
}

function dbSetNewShow_(id, show, user) {
  return withLock_(function () {
    var d = readTable_('deals').filter(function (x) { return x.id === id; })[0];
    if (!d) return { ok: false, error: 'not_found', message: '이미 삭제된 사업입니다.' };
    var v = show ? 'Y' : '';
    if ((d.newShow || '') !== v) {
      d.newShow = v;
      var row = recordToRow_('deals', d);
      dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet).getRange(d._row, 1, 1, row.length).setValues([row]);
      appendLogs_([{ user: user, table: 'deals', recordId: id, action: '수정', field: '신규 사업 대시보드 표시', before: d.newShow ? '' : 'Y', after: v ? '표시' : '숨김' }]);
    }
    return { ok: true, newShow: v };
  });
}

// '신규' 라벨 숨김/다시 표시(관리자) — 여러 건 한 번에
function dbSetNewHide_(ids, hide, user) {
  return withLock_(function () {
    var want = {}; (ids || []).forEach(function (id) { want[id] = true; });
    var v = hide ? 'Y' : '', sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet), logs = [], done = 0;
    readTable_('deals').forEach(function (d) {
      if (!want[d.id] || (d.newHide || '') === v) return;
      d.newHide = v;
      var row = recordToRow_('deals', d);
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
      logs.push({ user: user, table: 'deals', recordId: d.id, action: '수정', field: '신규 라벨', before: hide ? '표시' : '숨김', after: hide ? '숨김(관리자 삭제)' : '다시 표시' });
      done++;
    });
    if (logs.length) appendLogs_(logs);
    return { ok: true, done: done, newHide: v };
  });
}

function dbSetReportShow_(id, show, user) {
  return withLock_(function () {
    var d = readTable_('deals').filter(function (x) { return x.id === id; })[0];
    if (!d) return { ok: false, error: 'not_found', message: '이미 삭제된 사업입니다.' };
    var v = show ? 'Y' : '';
    if ((d.reportShow || '') !== v) {
      d.reportShow = v;
      var row = recordToRow_('deals', d);
      dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet).getRange(d._row, 1, 1, row.length).setValues([row]);
      appendLogs_([{ user: user, table: 'deals', recordId: id, action: '수정', field: '보고 진행 현황 표시(불발·보류)', before: v ? '숨김' : '표시', after: v ? '표시' : '숨김' }]);
    }
    return { ok: true, reportShow: v };
  });
}

function setupWeeklySnapshot() {
  if (!isEditorRun_()) return '편집기에서만 실행할 수 있습니다.'; // 웹 앱으로는 예약을 바꾸지 못하게(2026-12)
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === WEEKLY_SNAPSHOT_HANDLER) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger(WEEKLY_SNAPSHOT_HANDLER).timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(18).inTimezone('Asia/Seoul').create();
  weeklySnapshotRun_(); // 설치하면서 이번 주도 바로 기록
  return '주간 자동 기록 예약 완료: 매주 금요일 18시(서울)';
}
function weeklySnapshotState_() {
  var on = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === WEEKLY_SNAPSHOT_HANDLER; });
  return { installed: on, last: PropertiesService.getScriptProperties().getProperty('WEEKLY_SNAPSHOT_LAST') || '' };
}

function snapshotStatus_(rows) {
  var get = function (part, period) {
    var r = rows.filter(function (x) { return x.part === part && x.period === period; })[0];
    if (!r) return null;
    return { goal: r.goalS === '' ? NaN : Number(r.goalS), goalBase: r.goalB === '' ? NaN : Number(r.goalB), actual: Number(r.actual) };
  };
  var annual = get('전체', '연간');
  if (!annual) return null;
  var top = rows.filter(function (x) { return x.part === '전체' && x.period === '연간'; })[0] || {};
  return {
    annual: annual, h1: get('전체', '상반기'), h2: get('전체', '하반기'),
    parts: ['광고', 'IP'].map(function (p) { return { name: p, annual: get(p, '연간'), h1: get(p, '상반기'), h2: get(p, '하반기') }; })
      .filter(function (p) { return p.annual || p.h1 || p.h2; }),
    pipeline: top.pipeline === '' || top.pipeline === undefined ? null : { active: Number(top.pipeline), activeCount: top.activeCount === '' ? null : Number(top.activeCount), confirmedCount: top.confirmedCount === '' ? null : Number(top.confirmedCount) },
  };
}

function getKpiDataDb_() {
  var year = cfg_().general.year;
  var deals = readTable_('deals'), goals = readTable_('kpiGoals');
  var now = new Date();
  var curKey = weekKeyOf_(now);
  var status = kpiStatusFromDeals_(year, deals, goals);
  if (now.getFullYear() === year) { try { upsertSnapshot_(year, curKey, status); } catch (e) {} }
  var byWeek = {};
  var snaps = readTable_('snapshots').filter(function (s) { return Number(s.year) === year; });
  var weeks = {};
  snaps.forEach(function (s) { (weeks[s.week] = weeks[s.week] || []).push(s); });
  Object.keys(weeks).forEach(function (k) {
    var p = k.split('_');
    // 같은 주에 '시트 이관'과 '자동 기록'이 함께 있으면 자동 기록 우선
    var auto = weeks[k].filter(function (s) { return s.source !== '시트 이관'; });
    var st = snapshotStatus_(auto.length ? auto : weeks[k]);
    if (st) byWeek[k] = { monthAbbr: p[0], weekNum: parseInt(p[1], 10), data: st };
  });
  if (now.getFullYear() === year) {
    var cp = curKey.split('_');
    byWeek[curKey] = { monthAbbr: cp[0], weekNum: parseInt(cp[1], 10), data: status };
  }
  var latestGoal = status.annual.goal, latestH2 = status.h2.goal;
  return {
    ok: true, byWeek: byWeek,
    goal: isNaN(latestGoal) ? null : latestGoal,   // 목표는 'KPI 목표·환율' 탭(DB)에서만(예비 목표 삭제)
    h2Goal: isNaN(latestH2) ? null : latestH2,
    goalBase: isNaN(status.annual.goalBase) ? null : status.annual.goalBase,
    h2GoalBase: isNaN(status.h2.goalBase) ? null : status.h2.goalBase,
    pipeline: status.pipeline, source: 'db',
    current: { forecast: status.forecast, artists: status.artists }, // 전망·아티스트별(원장 현재 상태 기준)
  };
}

function getAgendaDataDb_() {
  var year = cfg_().general.year, byWeek = {};
  var map = { WIN: 'wins', SHARE: 'share', CHALLENGE: 'challenge' };
  readTable_('agenda').filter(function (r) { return Number(r.year) === year; }).forEach(function (r) {
    var p = String(r.week).split('_');
    var e = byWeek[r.week] = byWeek[r.week] || { monthAbbr: p[0], weekNum: parseInt(p[1], 10), data: { wins: [], share: [], challenge: [] } };
    e.data[map[r.kind] || 'share'].push({ label: r.team || '', proj: r.project, content: r.content });
  });
  return { ok: true, byWeek: byWeek };
}

function getTrendDataDb_() {
  var year = cfg_().general.year, byWeek = {};
  readTable_('trend').filter(function (r) { return Number(r.year) === year; }).forEach(function (r) {
    var p = String(r.week).split('_');
    var e = byWeek[r.week] = byWeek[r.week] || { monthAbbr: p[0], weekNum: parseInt(p[1], 10), cats: {} };
    (e.cats[r.kind] = e.cats[r.kind] || []).push({ artist: r.artist, brand: r.brand, label: r.brand ? r.artist + ' · ' + r.brand : r.artist, content: r.content });
  });
  Object.keys(byWeek).forEach(function (k) {
    var e = byWeek[k], sections = [];
    ['내부', '외부'].forEach(function (cat) {
      if (e.cats[cat]) sections.push({ cls: cat === '내부' ? 'extra2' : 'extra1', title: '업계리포트 - ' + cat, items: e.cats[cat] });
    });
    byWeek[k] = { monthAbbr: e.monthAbbr, weekNum: e.weekNum, data: sections };
  });
  return { ok: true, byWeek: byWeek };
}

// 계약 알림: 확정 건의 계약 종료일. 종료일이 '월만' 있으면 그 달 말일로 보고 이름에 (예정) 표기.
function getBusinessCalendarDataDb_() {
  var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var items = [];
  readTable_('deals').forEach(function (d) {
    if (!isConfirmedStage_(d.stage) || !d.endDate) return;
    var m = String(d.endDate).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    if (!m) return;
    var exact = !!m[3];
    var end = exact ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(+m[1], +m[2], 0);
    var sm = String(d.startDate || '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    items.push({
      project: d.brand + (d.group ? ' (' + (d.artist && d.artist !== d.group ? d.artist : d.group) + ')' : '') + (exact ? '' : ' (종료 예정월)'),
      category: d.part,
      startDate: sm ? { year: +sm[1], month: +sm[2], day: sm[3] ? +sm[3] : 1 } : null,
      endDate: { year: end.getFullYear(), month: end.getMonth() + 1, day: end.getDate() },
      months: d.months === '' ? null : Number(d.months),
      dDay: Math.round((end - today) / 86400000),
      markers: [],
    });
  });
  return { ok: true, items: items };
}

// ============================================================
// 사업 캘린더 ← 광고IP사업 토탈리스트(구글 시트, 읽기 전용)
//  · 탭 이름에 '토탈리스트'가 들어간 탭 중 가장 최근 월(예: _26.12월)을 자동 선택
//  · 머리글 이름으로 열을 찾음: 아티스트·분류·요약·광고/사업명·계약시작·계약종료(위치가 바뀌어도 됨)
//  · 계약시작·종료일만 날짜 기준으로 쓰고, 이름은 캘린더 표시용. 사업 원장에는 쓰지 않음.
// ============================================================
function totalListTab_(ss) {
  var best = null, bestKey = -1;
  ss.getSheets().forEach(function (sh, i) {
    var name = sh.getName();
    if (!/토탈\s*리스트/.test(name)) return;
    var m = name.match(/(\d{2,4})\s*[.\-\/년]\s*(\d{1,2})\s*월?/);
    var key = m ? (Number(m[1]) % 100) * 100 + Number(m[2]) : 0;
    if (key > bestKey) { bestKey = key; best = sh; }
  });
  return best || ss.getSheets()[0];
}
function parseTotalDate_(v, isEnd) {
  var s = String(v || '').trim();
  var m = s.match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})(?:\s*[.\-\/월]\s*(\d{1,2}))?/);
  if (!m) return null;
  var y = +m[1], mo = +m[2];
  if (mo < 1 || mo > 12) return null;
  var day = m[3] ? +m[3] : (isEnd ? new Date(y, mo, 0).getDate() : 1);
  return { year: y, month: mo, day: day, exact: !!m[3] };
}
function readTotalList_(id) {
  var ss = SpreadsheetApp.openById(id), sh = totalListTab_(ss);
  var values = sh.getDataRange().getDisplayValues();
  var norm = function (x) { return String(x || '').replace(/\s+/g, ''); };
  var hr = -1;
  for (var i = 0; i < Math.min(values.length, 30); i++) {
    var cells = values[i].map(norm);
    if (cells.indexOf('계약시작') >= 0 && cells.indexOf('계약종료') >= 0) { hr = i; break; }
  }
  if (hr < 0) throw new Error('\'' + sh.getName() + '\' 탭에서 \'계약시작\'·\'계약종료\' 머리글을 찾지 못했습니다.');
  var label = function (c) { return norm(values[hr][c]) || (hr > 0 ? norm(values[hr - 1][c]) : ''); };
  var col = {}, width = values[hr].length;
  for (var c = 0; c < width; c++) {
    var l = label(c);
    if (l === '계약시작' && col.start === undefined) col.start = c;
    else if (l === '계약종료' && col.end === undefined) col.end = c;
    else if (/사업명/.test(l) && col.name === undefined) col.name = c;
    else if (l === '아티스트' && col.artist === undefined) col.artist = c;
    else if (l === '분류' && col.kind === undefined) col.kind = c;
    else if (l === '요약' && col.status === undefined) col.status = c;
    // 브랜드 매칭용(없어도 됨)
    else if (/^지역수/.test(l) && col.count === undefined) col.count = c;
    else if (/^로열티요약/.test(l) && col.eok === undefined) col.eok = c;
    else if (l === '카테고리' && col.cat === undefined) col.cat = c;
    else if (/^지역상세/.test(l) && col.area === undefined) col.area = c;
    else if (/^경합카테고리세부/.test(l) && col.scope === undefined) col.scope = c;
    else if (/^참고사항/.test(l) && col.note === undefined) col.note = c;
  }
  if (col.name === undefined) throw new Error('\'' + sh.getName() + '\' 탭에서 \'광고 / 사업명\' 머리글을 찾지 못했습니다.');
  var get = function (row, k) { return col[k] === undefined ? '' : String(row[col[k]] || '').trim(); };
  var rows = [], artist = '', kind = '';
  for (var r = hr + 1; r < values.length; r++) {
    var row = values[r];
    if (get(row, 'artist')) artist = get(row, 'artist'); // 병합된 칸은 위 값 이어 씀
    if (get(row, 'kind')) kind = get(row, 'kind');
    var name = get(row, 'name');
    if (!name) continue;
    rows.push({ name: name, artist: artist, kind: kind, status: get(row, 'status'), start: get(row, 'start'), end: get(row, 'end'),
      count: get(row, 'count'), area: get(row, 'area'), scope: get(row, 'scope'), note: get(row, 'note'), eok: get(row, 'eok'), cat: get(row, 'cat') });
  }
  return { tab: sh.getName(), file: ss.getName(), rows: rows };
}
function totalListCalendar_(id, fresh) {
  var cache = CacheService.getScriptCache(), ck = 'totalList_' + id;
  if (!fresh) { var hit = cache.get(ck); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var t;
  try { t = readTotalList_(id); }
  catch (e) { return { ok: false, error: 'total_list', message: '토탈리스트를 읽지 못했습니다(주소·공유 권한 확인): ' + (e && e.message || e) }; }
  var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var items = [];
  t.rows.forEach(function (x) {
    var s = parseTotalDate_(x.start, false), e = parseTotalDate_(x.end, true); // '(TBD)' 등은 날짜 없음 → 종료 알림 제외
    var end = e ? new Date(e.year, e.month - 1, e.day) : null;
    items.push({
      project: x.name + (x.artist ? ' (' + x.artist + ')' : '') + (e && !e.exact ? ' (종료 예정월)' : ''),
      category: [x.kind, x.status].filter(Boolean).join(' · '),
      startDate: s ? { year: s.year, month: s.month, day: s.day } : null,
      endDate: e ? { year: e.year, month: e.month, day: e.day } : null,
      months: null,
      dDay: end ? Math.round((end - today) / 86400000) : null,
      markers: [],
    });
  });
  var out = { ok: true, items: items, source: { kind: 'totalList', file: t.file, tab: t.tab } };
  try { cache.put(ck, JSON.stringify(out), 600); } catch (err) {} // 10분([새로고침]이면 즉시 새로 읽음)
  return out;
}

// 인사이트: 그 주에 확정된 사업(확정일 또는 단계 변경일 기준) + 현재 반기 KPI 기여 상위 5건
function getInsightDataDb_() {
  var year = cfg_().general.year;
  var deals = readTable_('deals').filter(function (d) { return Number(d.year) === year && isCounted_(d); })
    .map(function (d) { var o = stripRow_(d); o.kpiKrw = countedKrw_(d); return o; }); // 인사이트도 실적 인정금액 기준
  var weekKeys = {};
  Object.keys(getKpiDataDb_().byWeek).forEach(function (k) { weekKeys[k] = true; });
  var half = new Date().getMonth() < 6 ? '상반기' : '하반기';
  var halfTotal = 0;
  deals.forEach(function (d) { if (d.kpiHalf === half) halfTotal += d.kpiKrw; });
  var top = deals.filter(function (d) { return d.kpiHalf === half; }).sort(function (a, b) { return b.kpiKrw - a.kpiKrw; }).slice(0, 5)
    .map(function (d) { return { artist: d.group, category: d.part, brand: d.brand, name: d.brand + (d.name ? ' ' + d.name : ''), amount: eok_(d.kpiKrw) }; });
  var byWeek = {};
  Object.keys(weekKeys).forEach(function (k) {
    var r = weekRange_(year, k), p = k.split('_');
    var thisWeek = deals.filter(function (d) {
      var dt = parseFlexToDate_(String(d.approvedAt || '').slice(0, 10)); // KPI 실적 인정 시점 = 관리자 승인일
      return dt && dt >= r.start && dt <= r.end;
    }).map(function (d) {
      return { category: d.part, project: d.brand + (d.name ? ' ' + d.name : ''), actual: eok_(d.kpiKrw), contribPct: halfTotal ? Math.round(d.kpiKrw / halfTotal * 1000) / 10 : null };
    });
    byWeek[k] = { monthAbbr: p[0], weekNum: parseInt(p[1], 10), data: { thisWeek: thisWeek, topAnnual: top } };
  });
  return { ok: true, byWeek: byWeek };
}

// ============================================================
// 기존 시트 데이터 이관 (관리자 설정 → [기존 데이터 가져오기]) — 여러 번 눌러도 중복되지 않음
// ============================================================
// ---- 기존 시트의 사업 데이터 → 사업 원장 ----
// ① 실적현황 최신 주차 '실적 인정 사업 리스트'(금액·반기 있음) ② 사업캘린더(main) 계약 목록 ③ 05_검토 Tracker 지난 계약.
// 같은 사업(브랜드 + 아티스트 그룹)이 이미 있으면 새로 만들지 않고 비어 있는 계약 시작·종료일만 채운다.
// 실적 인정 리스트 건도 KPI 중복 집계를 막기 위해 '승인 대기'로 들어간다(관리자가 확인 후 승인).
var OTHER_ARTISTS = ['BLACKPINK', 'YG', 'AKMU', '2NE1', 'BIGBANG', 'JENNIE', 'LISA', 'ROSÉ', 'JISOO'];
var GROUP_KO = { '트레저': 'TREASURE', '베이비몬스터': 'BABYMONSTER', '위너': 'WINNER', '빅뱅': 'BIGBANG', 'TR': 'TREASURE', 'BM': 'BABYMONSTER', 'WN': 'WINNER', 'BB': 'BIGBANG' };
function groupOf_(text) {
  var t = String(text || '').trim();
  if (GROUP_KO[t]) return GROUP_KO[t];
  var up = t.toUpperCase();
  var hit = dbCodes_().groups.filter(function (g) { return g !== '기타' && up.indexOf(g.toUpperCase()) >= 0; })[0];
  return hit || '';
}
function brandKey_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); }
function sameBrand_(a, b) {
  var x = brandKey_(a), y = brandKey_(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (dupRuleHit_('alias', x, y)) return true; // 관리자가 '같은 브랜드 표기'로 등록(예: CK = 캘빈클라인)
  var short = x.length < y.length ? x : y, long = x.length < y.length ? y : x;
  if (short.length >= 2 && long.indexOf(short) === 0) return true;
  if (short.length >= 3 && long.indexOf(short) >= 0) return true; // '가르니에' ⊂ '로레알 가르니에'
  var i = 0; while (i < short.length && x[i] === y[i]) i++;
  return i >= 3; // 'ZUS Coffee' ↔ 'ZUS 커피'처럼 앞 3글자 이상 같으면 같은 브랜드로 봄(그룹도 같아야 함)
}
// ============================================================
// 관리자 모드 기능 — KPI 승인, 운영 연도 전환, 기준 정보, 플랫폼 시작하기
// ============================================================
function approveBlock_(d) {
  if (stageInfo_(d.stage).weight <= 0) return '불발·보류 건은 실적 반영 불가';
  if (basisOf_(d) === '실입금액' && typeof d.paidKrw !== 'number') return '실입금액 기준인데 실입금액이 비어 있음';
  if (basisOf_(d) === '확정 금액' && typeof d.kpiFixedKrw !== 'number') return '확정 금액 기준인데 확정 KPI 금액이 비어 있음';
  if (basisOf_(d) === 'KPI 고정환율' && typeof d.kpiKrw !== 'number') return 'KPI 추산금액 없음(KPI 고정환율 확인)';
  if (!d.kpiHalf || String(d.kpiHalf).indexOf('미정') === 0) return '실적 반영 반기 미정(계약 시작일 또는 반기 지정 필요)';
  return '';
}

// 목록에서 고친 KPI 인정 시기·실적 반영·기준을 한 번에 저장. 작성자는 시기(연도·반기)만, 관리자는 전부.
// 실적 반영 ON인 건을 작성자가 시기를 바꾸면 승인 대기로(관리자 재확인). 다른 사람이 먼저 고친 건은 건너뜀.
function dbBulkKpi_(changes, user, isAdmin) {
  return withLock_(function () {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
    var rows = readTable_('deals'), fxRows = readTable_('fx'), logs = [], done = 0, skipped = [], reset = 0, out = [];
    var BASES = { 'KPI 고정환율': 1, '실입금액': 1, '확정 금액': 1 };
    (changes || []).slice(0, 500).forEach(function (c) {
      var d = rows.filter(function (r) { return r.id === c.id; })[0];
      if (!d) { skipped.push(c.id + ': 이미 삭제된 사업'); return; }
      if (c.baseUpdatedAt !== undefined && String(d.updatedAt || '') !== String(c.baseUpdatedAt || '')) { skipped.push(c.id + ': ' + (d.updatedBy || '다른 사람') + '님이 ' + d.updatedAt + '에 먼저 수정함 — 새로고침 후 다시'); return; }
      var ch = [], when = false;
      if (c.year !== undefined) {
        var y = Number(c.year);
        if (!(y >= 2000 && y <= 2100)) { skipped.push(c.id + ': 연도 형식 오류'); return; }
        if (y !== Number(d.year)) { ch.push(['KPI 기준연도', d.year, y]); d.year = y; when = true; }
      }
      if (c.kpiHalfManual !== undefined) {
        var h = c.kpiHalfManual === '상반기' || c.kpiHalfManual === '하반기' ? c.kpiHalfManual : '';
        if (h !== (d.kpiHalfManual || '')) { ch.push(['KPI 인정 반기(직접 지정)', d.kpiHalfManual || '자동', h || '자동(계약 시작일)']); d.kpiHalfManual = h; when = true; }
      }
      if (isAdmin && c.kpiBasis !== undefined && BASES[c.kpiBasis]) {
        var bNow = basisOf_(d);
        if (c.kpiBasis !== bNow) { ch.push(['실적 인정 기준', bNow, c.kpiBasis]); d.kpiBasis = c.kpiBasis === 'KPI 고정환율' ? '' : c.kpiBasis; }
      }
      computeDeal_(d, fxRows);
      if (isAdmin && c.approval !== undefined) {
        if (c.approval === '승인' && !d.approvedAt) {
          var why = approveBlock_(d);
          if (why) skipped.push(c.id + ': 실적 반영 ON 불가 — ' + why);
          else { d.approvedBy = user; d.approvedAt = nowStamp_(); ch.push(['KPI 승인', '승인 대기', '승인']); }
        } else if (c.approval !== '승인' && d.approvedAt) { d.approvedBy = ''; d.approvedAt = ''; ch.push(['KPI 승인', '승인', '승인 대기']); }
      } else if (!isAdmin && when && d.approvedAt) {
        d.approvedBy = ''; d.approvedAt = ''; reset++; ch.push(['KPI 승인', '승인', 'KPI 인정 시기 변경 → 승인 대기']);
      }
      if (!ch.length) return;
      d.updatedBy = user || '(이름 없음)'; d.updatedAt = nowStamp_();
      computeDeal_(d, fxRows);
      var row = recordToRow_('deals', d);
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
      ch.forEach(function (x) { logs.push({ user: user, table: 'deals', recordId: d.id, action: x[0] === 'KPI 승인' ? (x[2] === '승인' ? '실적 반영 ON' : '실적 반영 OFF') : '일괄 반영', field: x[0], before: x[1], after: x[2] }); });
      done++; out.push(stripRow_(d));
    });
    appendLogs_(logs);
    return { ok: true, done: done, skipped: skipped, approvalReset: reset, rows: out };
  });
}

function dbApprove_(ids, approve, user) {
  return withLock_(function () {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
    var rows = readTable_('deals'), fxRows = readTable_('fx'), logs = [];
    var done = 0, skipped = [];
    (ids || []).forEach(function (id) {
      var d = rows.filter(function (r) { return r.id === id; })[0];
      if (!d) { skipped.push(id + ': 없음'); return; }
      if (approve) {
        if (stageInfo_(d.stage).weight <= 0) { skipped.push(id + ': 불발·보류 건은 실적 반영 불가'); return; }
        if (basisOf_(d) === '실입금액' && typeof d.paidKrw !== 'number') { skipped.push(id + ': 실입금액 기준인데 실입금액이 비어 있음'); return; }
        if (basisOf_(d) === '확정 금액' && typeof d.kpiFixedKrw !== 'number') { skipped.push(id + ': 확정 금액 기준인데 확정 KPI 금액이 비어 있음'); return; }
        if (basisOf_(d) === 'KPI 고정환율' && typeof d.kpiKrw !== 'number') { skipped.push(id + ': KPI 추산금액 없음(KPI 고정환율 확인)'); return; }
        if (!d.kpiHalf || String(d.kpiHalf).indexOf('미정') === 0) { skipped.push(id + ': 실적 반영 반기 미정(계약 시작일 또는 반기 지정 필요)'); return; }
        if (d.approvedAt) return;
        d.approvedBy = user; d.approvedAt = nowStamp_();
      } else {
        if (!d.approvedAt) return;
        d.approvedBy = ''; d.approvedAt = '';
      }
      var row = recordToRow_('deals', computeDeal_(d, fxRows));
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
      logs.push({ user: user, table: 'deals', recordId: id, action: approve ? '실적 반영 ON' : '실적 반영 OFF', field: 'KPI 승인',
        before: approve ? '승인 대기' : '승인', after: approve ? '승인 (' + d.year + ' ' + d.kpiHalf + ' · ' + basisOf_(d) + ' 기준 ' + countedKrw_(d) + '원)' : '승인 대기' });
      done++;
    });
    appendLogs_(logs);
    return { ok: true, done: done, skipped: skipped };
  });
}

// ============================================================
// 중복 판단 규칙(관리자 '해결' 메모) — 스크립트 속성 DUP_RULES_JSON
//  alias  : 두 브랜드 표기는 같은 브랜드(예: CK = 캘빈클라인) → 중복 판단·BIS 자동 인식에 반영
//  notdup : 이름이 비슷해도 다른 사업 → 같은 조합은 다시 중복 의심으로 띄우지 않음
//           (브랜드 표기가 다르면 브랜드 조합으로, 같으면 두 사업 ID 조합으로 기억)
// ============================================================
var DUP_RULES_PROP = 'DUP_RULES_JSON', DUP_RULES_MAX_CHARS = 8500, DUP_RULES_CACHE_ = null;
function dupRules_() {
  if (DUP_RULES_CACHE_) return DUP_RULES_CACHE_;
  var raw = PropertiesService.getScriptProperties().getProperty(DUP_RULES_PROP), arr = [];
  try { arr = JSON.parse(raw || '[]'); } catch (e) { arr = []; }
  DUP_RULES_CACHE_ = Array.isArray(arr) ? arr : [];
  return DUP_RULES_CACHE_;
}
function saveDupRules_(rules) {
  var json = JSON.stringify(rules);
  if (json.length > DUP_RULES_MAX_CHARS) throw new Error('중복 판단 규칙이 너무 많습니다. 관리자 설정 → 중복 판단 규칙에서 필요 없는 규칙을 지운 뒤 다시 해 주십시오.');
  PropertiesService.getScriptProperties().setProperty(DUP_RULES_PROP, json);
  DUP_RULES_CACHE_ = rules;
}
function dupRuleHit_(type, x, y) {
  return dupRules_().some(function (r) {
    if (r.type !== type || !r.a || !r.b) return false;
    var a = brandKey_(r.a), b = brandKey_(r.b);
    return (a === x && b === y) || (a === y && b === x);
  });
}
function notDupPair_(rec, d) {
  var x = brandKey_(rec.brand), y = brandKey_(d.brand);
  if (x && y && x !== y && dupRuleHit_('notdup', x, y)) return true;
  if (!rec.id) return false;
  return dupRules_().some(function (r) { return r.type === 'notdup' && r.ids && r.ids.indexOf(rec.id) >= 0 && r.ids.indexOf(d.id) >= 0; });
}
var DUP_KIND_LABEL = { alias: '같은 브랜드 표기', notdup: '다른 사업', ack: '확인만' };
// 관리자가 중복 의심을 '해결': kind = alias | notdup | ack, memo = 해결 메모
function dbResolveDup_(id, kind, memo, user) {
  if (!DUP_KIND_LABEL[kind]) throw new Error('해결 방법을 골라 주십시오.');
  memo = String(memo || '').trim().slice(0, 100);
  if (kind !== 'ack' && !memo) throw new Error('해결 메모를 남겨 주십시오(예: CK는 캘빈클라인의 약칭).');
  return withLock_(function () {
    var deals = readTable_('deals');
    var d = deals.filter(function (x) { return x.id === id; })[0];
    if (!d) return { ok: false, error: 'not_found', message: '이미 삭제된 사업입니다.' };
    var refIds = (String(d.dupCheck || '').match(/\b(?:AD|IP)-\d{4}-\d{4}\b/g) || []).filter(function (x) { return x !== id; });
    var others = deals.filter(function (x) { return refIds.indexOf(x.id) >= 0; });
    var rules = dupRules_().slice(), added = [], at = nowStamp_();
    var addRule = function (r) {
      var keyOf = function (o) { return o.type + ':' + (o.ids ? o.ids.join('|') : [brandKey_(o.a), brandKey_(o.b)].sort().join('|')); };
      var dupd = rules.some(function (o) { return keyOf(o) === keyOf(r); });
      if (dupd) return;
      r.id = 'DR-' + new Date().getTime() + '-' + rules.length; r.memo = memo; r.by = user; r.at = at;
      rules.push(r); added.push(r);
    };
    others.forEach(function (o) {
      var same = brandKey_(o.brand) === brandKey_(d.brand);
      if (kind === 'alias' && !same && o.brand && d.brand) addRule({ type: 'alias', a: o.brand, b: d.brand });
      if (kind === 'notdup') addRule(same || !o.brand || !d.brand ? { type: 'notdup', ids: [d.id, o.id].sort(), a: d.brand || '', b: o.brand || '' } : { type: 'notdup', a: o.brand, b: d.brand });
    });
    if (added.length) saveDupRules_(rules);
    var before = d.dupCheck || (/매출현황 누락/.test(d.source || '') ? '진행현황은 진행확정인데 매출현황에 없음' : '');
    d.dupCheck = '';
    if (/매출현황 누락/.test(d.source || '')) d.source = String(d.source).replace(/\(?매출현황 누락 확인\)?/, '(관리자 확인 완료)');
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet), row = recordToRow_('deals', d);
    sh.getRange(d._row, 1, 1, row.length).setValues([row]);
    appendLogs_([{ user: user, table: 'deals', recordId: d.id, action: '관리자 확인 완료', field: '관리자 확인 사항', before: before, after: '해결: ' + DUP_KIND_LABEL[kind] + (memo ? ' — ' + memo : '') + (added.length ? ' (규칙 ' + added.length + '개 등록)' : '') }]);
    return { ok: true, rules: added };
  });
}
function dbDeleteDupRule_(ruleId, user) {
  return withLock_(function () {
    var rules = dupRules_(), r = rules.filter(function (x) { return x.id === ruleId; })[0];
    if (!r) return { ok: false, error: 'not_found', message: '이미 지운 규칙입니다.' };
    saveDupRules_(rules.filter(function (x) { return x.id !== ruleId; }));
    appendLogs_([{ user: user, table: '기준 정보', recordId: ruleId, action: '중복 판단 규칙 삭제', field: DUP_KIND_LABEL[r.type] || r.type, before: JSON.stringify(r), after: '' }]);
    return { ok: true };
  });
}

// BIS 고정 풀기(관리자): 다음 BIS 업로드부터 그 칸을 다시 BIS 값으로 갱신
function dbBisUnlock_(id, user) {
  return withLock_(function () {
    var d = readTable_('deals').filter(function (r) { return r.id === id; })[0];
    if (!d) return { ok: false, error: 'not_found', message: '사업을 찾지 못했습니다.' };
    if (!d.bisLock) return { ok: true, done: 0 };
    var before = d.bisLock; d.bisLock = '';
    var row = recordToRow_('deals', d);
    dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet).getRange(d._row, 1, 1, row.length).setValues([row]);
    appendLogs_([{ user: user, table: 'deals', recordId: id, action: '수정', field: 'BIS 고정 칸', before: before, after: '고정 해제(다음 BIS 업로드부터 BIS 값 반영)' }]);
    return { ok: true, done: 1 };
  });
}

function dbClearCheck_(ids, user) {
  return withLock_(function () {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet), logs = [], done = 0;
    readTable_('deals').forEach(function (d) {
      var miss = /매출현황 누락/.test(d.source || '');
      if ((ids || []).indexOf(d.id) < 0 || (!d.dupCheck && !miss)) return;
      logs.push({ user: user, table: 'deals', recordId: d.id, action: '관리자 확인 완료', field: '관리자 확인 사항', before: d.dupCheck || '진행현황은 진행확정인데 매출현황에 없음', after: '' });
      d.dupCheck = '';
      if (miss) d.source = String(d.source).replace(/\(?매출현황 누락 확인\)?/, '(관리자 확인 완료)');
      var row = recordToRow_('deals', d);
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
      done++;
    });
    appendLogs_(logs);
    return { ok: true, done: done };
  });
}

function dbSetBasis_(ids, basis, user) {
  if (FIXED_CODES.kpiBases.indexOf(basis) < 0) throw new Error('실적 인정 기준을 확인해 주십시오.');
  return withLock_(function () {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
    var rows = readTable_('deals'), fxRows = readTable_('fx'), logs = [], done = 0;
    (ids || []).forEach(function (id) {
      var d = rows.filter(function (r) { return r.id === id; })[0];
      if (!d || basisOf_(d) === basis) return;
      var before = basisOf_(d);
      d.kpiBasis = basis;
      var row = recordToRow_('deals', computeDeal_(d, fxRows));
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
      logs.push({ user: user, table: 'deals', recordId: id, action: '실적 인정 기준 변경', field: '실적 인정 기준', before: before, after: basis });
      done++;
    });
    appendLogs_(logs);
    return { ok: true, done: done, rows: rows.filter(function (r) { return (ids || []).indexOf(r.id) >= 0; }).map(stripRow_) };
  });
}

// KPI 고정환율 한 번에 저장(관리자 모드): rates = [{cur, unit, rate}] — 비운 환율은 삭제하지 않고 건너뜀
function dbSaveFx_(year, rates, user) {
  var y = parseInt(year, 10);
  if (!(y >= 2000 && y <= 2100)) throw new Error('연도를 확인해 주십시오.');
  var curNames = dbCodes_().currencies.map(function (x) { return typeof x === 'string' ? x : x.name; });
  return withLock_(function () {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.fx.sheet) || ensureTable_(dbSpreadsheet_(), 'fx');
    var rows = readTable_('fx'), logs = [], errors = [], changed = 0;
    (rates || []).forEach(function (r) {
      var cur = String(r.cur || '').trim(), half = r.half === '상반기' || r.half === '하반기' ? r.half : '';
      if (!cur || cur === 'KRW') return;
      if (curNames.indexOf(cur) < 0) { errors.push(cur + ': 통화 목록에 없음'); return; }
      var rate = numOrBlank_(r.rate), unit = numOrBlank_(r.unit);
      if (rate === '' ) return;
      if (rate === null || rate <= 0) { errors.push(cur + (half ? ' ' + half : '') + ': 환율은 0보다 큰 숫자'); return; }
      if (unit === null || unit === '' || unit <= 0) unit = 1;
      var ex = rows.filter(function (x) { return Number(x.year) === y && x.cur === cur && String(x.half || '') === half; })[0];
      if (ex && Number(ex.rate) === rate && Number(ex.unit || 1) === unit) return;
      var rec = ex ? ex : { id: nextId_('fx', {}, rows), year: y, cur: cur, half: half, note: '' };
      var before = ex ? summaryOf_('fx', ex) : '';
      rec.unit = unit; rec.rate = rate; rec.updatedBy = user; rec.updatedAt = nowStamp_();
      var row = recordToRow_('fx', rec);
      if (ex) sh.getRange(ex._row, 1, 1, row.length).setValues([row]);
      else { sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setValues([row]); rows.push(rec); }
      logs.push({ user: user, table: 'fx', recordId: rec.id, action: ex ? '수정' : '추가', field: 'KPI 고정환율', before: before, after: summaryOf_('fx', rec) });
      changed++;
    });
    appendLogs_(logs);
    var recalced = changed ? recalcDeals_(user) : 0;
    return { ok: errors.length === 0 || changed > 0, changed: changed, errors: errors, recalced: recalced };
  });
}

function dbAddMembers_(records, user) {
  return withLock_(function () {
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.members.sheet) || ensureTable_(dbSpreadsheet_(), 'members');
    var rows = readTable_('members');
    var have = {}; rows.forEach(function (r) { have[String(r.name).trim()] = true; });
    var added = [], skipped = [], errors = [], out = [], logs = [];
    (records || []).forEach(function (r, i) {
      var name = String(r && r.name || '').trim();
      if (!name) return;
      if (have[name]) { skipped.push(name); return; }
      var errs = [];
      var rec = cleanRecord_('members', { name: name, part: r.part, role: r.role || '팀원', active: r.active || '사용', note: r.note }, errs);
      if (errs.length) { errors.push((i + 1) + '번째 줄(' + name + '): ' + errs.join(', ')); return; }
      rec.id = nextId_('members', rec, rows.concat(out));
      rec.updatedBy = user; rec.updatedAt = nowStamp_();
      out.push(rec); have[name] = true; added.push(name);
      logs.push({ user: user, table: 'members', recordId: rec.id, action: '추가', field: '', before: '', after: summaryOf_('members', rec) });
    });
    if (out.length) sh.getRange(sh.getLastRow() + 1, 1, out.length, DB_TABLES.members.cols.length).setValues(out.map(function (r) { return recordToRow_('members', r); }));
    appendLogs_(logs);
    return { ok: true, added: added, skipped: skipped, errors: errors };
  });
}

function setOperatingYear_(year, user) {
  var y = parseInt(year, 10);
  if (!(y >= 2000 && y <= 2100)) throw new Error('연도를 확인해 주십시오.');
  var c = JSON.parse(JSON.stringify(cfg_()));
  var before = c.general.year;
  c.general.year = y;
  saveConfig_(sanitizeConfig_(c), user, '운영 연도 전환: ' + before + ' → ' + y);
  if (dbReady_()) withLock_(function () { appendLogs_([{ user: user, table: '기준 정보', recordId: '', action: '운영 연도 전환', field: '운영 연도', before: before, after: y }]); });
  return y;
}

function saveCodes_(codes, user) {
  codes = JSON.parse(JSON.stringify(codes || {}));
  var renames = codes.renames && typeof codes.renames === 'object' ? codes.renames : {};
  delete codes.renames;
  var c = JSON.parse(JSON.stringify(cfg_()));
  var oldStages = dbCodes_().stages.map(function (x) { return x.name; });
  var before = JSON.stringify(dbCodes_().stages);
  if (codes.stages && dbReady_()) {
    // 새 목록에 없고 이름 변경도 아닌(=삭제) 단계를 쓰는 사업이 있으면 저장하지 않음
    var newNames = sanitizeCodes_({ stages: codes.stages }).stages || [];
    newNames = newNames.map(function (x) { return x.name; });
    var removed = oldStages.filter(function (n) { return newNames.indexOf(n) < 0 && !(renames[n] && newNames.indexOf(renames[n]) >= 0); });
    var deals = readTable_('deals');
    var inUse = removed.map(function (n) { return [n, deals.filter(function (d) { return d.stage === n; }).length]; }).filter(function (x) { return x[1] > 0; });
    if (inUse.length) throw new Error('사용 중인 진행 단계는 지울 수 없습니다: ' + inUse.map(function (x) { return x[0] + '(' + x[1] + '건)'; }).join(', ') + ' — 그 사업들의 단계를 먼저 바꾸거나, 지우지 말고 이름만 바꿔 주십시오.');
  }
  c.codes = Object.assign({}, c.codes || {}, codes); // 보낸 항목만 바꿈
  saveConfig_(sanitizeConfig_(c), user, '기준 정보(코드) 변경');
  var renamed = 0;
  if (dbReady_()) {
    withLock_(function () {
      var logs = [{ user: user, table: '기준 정보', recordId: '', action: '기준 정보 변경', field: '진행 단계 등', before: before, after: JSON.stringify(dbCodes_().stages) }];
      var keys = Object.keys(renames).filter(function (o) { return renames[o] && renames[o] !== o; });
      if (keys.length) {
        var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
        readTable_('deals').forEach(function (d) {
          var ch = false;
          if (renames[d.stage] && keys.indexOf(d.stage) >= 0) { logs.push({ user: user, table: 'deals', recordId: d.id, action: '수정', field: '진행 단계(이름 변경)', before: d.stage, after: renames[d.stage] }); d.stage = renames[d.stage]; ch = true; }
          if (renames[d.nextAction] && keys.indexOf(d.nextAction) >= 0) { logs.push({ user: user, table: 'deals', recordId: d.id, action: '수정', field: '다음 할 일(단계 이름 변경)', before: d.nextAction, after: renames[d.nextAction] }); d.nextAction = renames[d.nextAction]; ch = true; } // 다음 할 일도 같은 목록
          if (!ch) return;
          var row = recordToRow_('deals', d);
          sh.getRange(d._row, 1, 1, row.length).setValues([row]);
          renamed++;
        });
      }
      appendLogs_(logs);
      recalcDeals_(user); // 구분(진행 중/확정/종료)이 바뀌었을 수 있으므로 다시 계산
    });
  }
  var out = dbCodes_();
  out.renamedDeals = renamed;
  return out;
}

function startPlatform_(user) {
  var report = [];
  if (!dbReady_()) { var db = createDb_(user); report.push('협업 DB 생성: ' + db.name); }
  else report.push('협업 DB 이미 있음');
  return report; // 기존 시트 가져오기는 2026-11 삭제(모든 데이터는 플랫폼에서 직접 입력)
}

// 등록자(2026-12): 기존 사업은 변경로그에서 가장 이른 '추가' 기록의 작성자로 한 번 채움(기록이 없는 예전 건은 빈칸)
function ensureCreatedByV1_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('CREATED_BY_V1') === '1' || !dbReady_()) return;
  withLock_(function () {
    if (props.getProperty('CREATED_BY_V1') === '1') return;
    var first = {};
    readTable_('log').forEach(function (l) {
      if ((l.table !== DB_TABLES.deals.sheet && l.table !== 'deals') || !/추가/.test(l.action || '')) return;
      var at = String(l.at);
      if (!first[l.recordId] || at < first[l.recordId].at) first[l.recordId] = { at: at, user: String(l.user || '') };
    });
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
    readTable_('deals').forEach(function (d) {
      if (d.createdBy || !first[d.id] || !first[d.id].user) return;
      d.createdBy = first[d.id].user;
      var row = recordToRow_('deals', d);
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
    });
    props.setProperty('CREATED_BY_V1', '1');
  });
}

// 계약유형 기본 목록 확대(2026-12): 관리자가 저장해 둔 목록이 있으면 권역확장·소재연장을 한 번만 덧붙임(설정 변경 이력에 남음)
function ensureCtypesV2_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('CTYPES_V2') === '1') return;
  var c = cfg_();
  var saved = (c.codes || {}).ctypes;
  if (saved && saved.length) {
    var add = ['권역확장', '소재연장'].filter(function (x) { return saved.indexOf(x) < 0; });
    if (add.length) {
      var conf = JSON.parse(JSON.stringify(c));
      conf.codes.ctypes = saved.concat(add);
      saveConfig_(conf, '시스템', '계약유형 목록에 ' + add.join('·') + ' 추가(1회 자동)');
    }
  }
  props.setProperty('CTYPES_V2', '1');
}

// 진행 단계 체계 변경(2026-11): 예전 단계 이름으로 저장된 사업을 새 단계로 한 번 변환
function ensureCreatedAtV1_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('CREATED_AT_V1') === '1' || !dbReady_()) return;
  withLock_(function () {
    if (props.getProperty('CREATED_AT_V1') === '1') return;
    var first = {};
    readTable_('log').forEach(function (l) {
      if ((l.table !== DB_TABLES.deals.sheet && l.table !== 'deals') || !/추가/.test(l.action || '')) return; // 변경로그에는 시트 이름(사업_원장)으로 남음
      if (!first[l.recordId] || String(l.at) < first[l.recordId]) first[l.recordId] = String(l.at);
    });
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet);
    readTable_('deals').forEach(function (d) {
      if (d.createdAt || !first[d.id]) return; // 시트에서 옮겨 온 예전 건(추가 기록 없음)은 비워 둠 → 신규 아님
      d.createdAt = first[d.id];
      var row = recordToRow_('deals', d);
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
    });
    props.setProperty('CREATED_AT_V1', '1');
  });
}

function ensureStagesV2_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('STAGES_V2') === '1' || !dbReady_()) return;
  withLock_(function () {
    if (props.getProperty('STAGES_V2') === '1') return;
    var names = dbCodes_().stages.map(function (x) { return x.name; });
    var sh = dbSpreadsheet_().getSheetByName(DB_TABLES.deals.sheet), fxRows = readTable_('fx'), logs = [];
    readTable_('deals').forEach(function (d) {
      if (!d.stage || names.indexOf(d.stage) >= 0) return;
      var to = stageFromText_(d.stage);
      if (!to || to === d.stage) return;
      logs.push({ user: '시스템', table: 'deals', recordId: d.id, action: '수정', field: '진행 단계(체계 변경)', before: d.stage, after: to });
      d.stage = to;
      var row = recordToRow_('deals', computeDeal_(d, fxRows));
      sh.getRange(d._row, 1, 1, row.length).setValues([row]);
    });
    if (logs.length) appendLogs_(logs);
    props.setProperty('STAGES_V2', '1');
  });
}

function dbYears_() {
  var set = {};
  set[cfg_().general.year] = true;
  if (dbReady_()) {
    ['deals', 'kpiGoals', 'snapshots', 'agenda', 'trend'].forEach(function (k) {
      readTable_(k).forEach(function (r) { var y = parseInt(r.year, 10); if (y >= 2000 && y <= 2100) set[y] = true; });
    });
  }
  return Object.keys(set).map(Number).sort(function (a, b) { return b - a; });
}

// ============================================================
// 협업 API (Index.html → google.script.run.dbApi)
// ============================================================
// ============================================================
// 서버에서 엑셀(.xlsx) 직접 읽기 — 브라우저·외부 서버(엑셀 도구) 영향 없이 업로드되도록
// 화면은 파일을 base64로 보내기만 하고, 여기서 압축을 풀어 시트 XML을 읽는다.
// ============================================================
function xmlText_(s) {
  return String(s || '').replace(/_x000D_/g, '').replace(/&#x([0-9a-fA-F]+);/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(parseInt(d, 10)); })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function xmlAttrs_(tag) {
  var out = {}, re = /([\w:]+)="([^"]*)"/g, m;
  while ((m = re.exec(tag))) out[m[1]] = xmlText_(m[2]);
  return out;
}
function colIndex_(ref) {
  var letters = String(ref).replace(/\d+/g, ''), n = 0;
  for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
  return n - 1;
}
function parseXlsxBase64_(b64) {
  var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'application/zip', 'upload.zip');
  var files = {};
  Utilities.unzip(blob).forEach(function (f) { files[f.getName().replace(/^\//, '')] = f; });
  var read = function (name) { var f = files[name]; return f ? f.getDataAsString('UTF-8') : ''; };
  var wbXml = read('xl/workbook.xml');
  if (!wbXml) throw new Error('엑셀(.xlsx) 파일이 아닙니다. 엑셀에서 "다른 이름으로 저장 → Excel 통합 문서(.xlsx)"로 저장해 주십시오.');
  var date1904 = /date1904="(1|true)"/.test(wbXml);
  // 공유 문자열
  var shared = [];
  (read('xl/sharedStrings.xml').match(/<si>[\s\S]*?<\/si>/g) || []).forEach(function (si) {
    si = si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
    var t = (si.match(/<t\b[^>]*>[\s\S]*?<\/t>/g) || []).map(function (x) { return x.replace(/^<t\b[^>]*>/, '').replace(/<\/t>$/, ''); }).join('');
    shared.push(xmlText_(t));
  });
  // 날짜 서식 판별(셀 서식 번호 → 날짜인지)
  var stylesXml = read('xl/styles.xml'), customFmt = {};
  (stylesXml.match(/<numFmt\b[^>]*\/?>/g) || []).forEach(function (t) { var a = xmlAttrs_(t); customFmt[a.numFmtId] = a.formatCode || ''; });
  var xfBlock = (stylesXml.match(/<cellXfs\b[\s\S]*?<\/cellXfs>/) || [''])[0];
  var isDateFmt = function (id) {
    id = Number(id);
    if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (id >= 27 && id <= 36) || (id >= 50 && id <= 58)) return true;
    var code = customFmt[String(id)];
    if (!code) return false;
    code = code.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '');
    return /[ymd]/i.test(code) && !/^[#0.,%\s]*$/.test(code);
  };
  var xfDate = (xfBlock.match(/<xf\b[^>]*\/?>/g) || []).map(function (t) { return isDateFmt(xmlAttrs_(t).numFmtId); });
  var serialToDate = function (n) {
    var base = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    var d = new Date(base + Math.round(n * 86400000));
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  };
  // 시트 목록(이름 → 파일)
  var rels = {};
  (read('xl/_rels/workbook.xml.rels').match(/<Relationship\b[^>]*\/?>/g) || []).forEach(function (t) { var a = xmlAttrs_(t); rels[a.Id] = a.Target; });
  var sheets = [];
  (wbXml.match(/<sheet\b[^>]*\/?>/g) || []).forEach(function (t) {
    var a = xmlAttrs_(t), target = rels[a['r:id']] || '';
    var path = target.charAt(0) === '/' ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
    var xml = read(path);
    var aoa = [];
    (xml.match(/<row\b[\s\S]*?(?:<\/row>|\/>)/g) || []).forEach(function (rowXml) {
      var rAttr = xmlAttrs_(rowXml.match(/^<row\b[^>]*>/)[0]);
      var rIdx = Number(rAttr.r) - 1, row = [];
      var cre = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, m, ci = 0;
      while ((m = cre.exec(rowXml))) {
        var ca = xmlAttrs_('<c ' + m[1] + '>'), inner = m[2] || '';
        var idx = ca.r ? colIndex_(ca.r) : ci;
        ci = idx + 1;
        var vm = inner.match(/<v>([\s\S]*?)<\/v>/), v = vm ? xmlText_(vm[1]) : '';
        var val;
        if (ca.t === 's') val = shared[Number(v)] || '';
        else if (ca.t === 'inlineStr') val = xmlText_((inner.match(/<t\b[^>]*>([\s\S]*?)<\/t>/g) || []).map(function (x) { return x.replace(/^<t\b[^>]*>/, '').replace(/<\/t>$/, ''); }).join(''));
        else if (ca.t === 'str' || ca.t === 'e') val = v;
        else if (ca.t === 'b') val = v === '1';
        else if (v === '') val = '';
        else { var num = Number(v); val = isNaN(num) ? v : (ca.s !== undefined && xfDate[Number(ca.s)] ? serialToDate(num) : num); }
        row[idx] = val;
      }
      for (var j = 0; j < row.length; j++) if (row[j] === undefined) row[j] = '';
      aoa[isNaN(rIdx) ? aoa.length : rIdx] = row;
    });
    for (var k = 0; k < aoa.length; k++) if (!aoa[k]) aoa[k] = [];
    sheets.push({ name: a.name, aoa: aoa });
  });
  if (!sheets.length) throw new Error('엑셀에서 시트를 찾지 못했습니다.');
  return sheets;
}

// ============================================================
// AI에게 묻기(관리자 모드 전용, 2026-12) — 계산은 서버, 해석·답변 정리는 Gemini
//  ① Gemini: 질문 → 계산 조건(JSON)  ② 서버: 사업 원장으로 합계·건수 계산(대시보드와 같은 기준)
//  ③ Gemini: 계산 결과로 답변 문장 작성(숫자는 결과 값만 사용)
//  키: 스크립트 속성 GEMINI_API_KEY(결제가 연결된 Cloud 프로젝트 키) · 모델: GEMINI_MODEL(없으면 gemini-flash-latest)
// ============================================================
var AI_METRICS = {
  kpiKrw: 'KPI 환산 금액(계약금액 × KPI 고정환율, 원)',
  counted: '인정 실적(실적 반영 ON 건의 실적 인정 기준 금액, 원)',
  amount: '계약금액(계약 통화 그대로 · 통화별 합계)',
  paidKrw: '실입금액(원)',
};
var GEMINI_FALLBACK_MODEL = 'gemini-flash-lite-latest'; // 기본 모델이 혼잡할 때 예비
function geminiCall_(system, user, json) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('NO_KEY');
  var model = props.getProperty('GEMINI_MODEL') || 'gemini-flash-latest';
  var body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: json ? { temperature: 0, responseMimeType: 'application/json' } : { temperature: 0.2 },
  };
  // 혼잡(503)·한도(429)·일시 오류(500·504)면 2~3초 간격으로 최대 2번 더 → 그래도 안 되면 예비 모델로 한 번 더
  var models = [model].concat(model === GEMINI_FALLBACK_MODEL ? [] : [GEMINI_FALLBACK_MODEL]);
  var code = 0, text = '', busy = false;
  for (var mi = 0; mi < models.length; mi++) {
    var tries = mi === 0 ? 3 : 1;
    for (var t = 0; t < tries; t++) {
      if (t > 0 || mi > 0) Utilities.sleep(t > 0 ? 1000 + t * 1000 : 1000);
      var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(models[mi]) + ':generateContent', {
        method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
        payload: JSON.stringify(body), muteHttpExceptions: true,
      });
      code = res.getResponseCode(); text = res.getContentText();
      busy = code === 429 || code === 500 || code === 503 || code === 504;
      if (!busy) break;
    }
    if (!busy) break;
  }
  if (code !== 200) {
    if (busy) throw new Error('Gemini 서버가 혼잡합니다(' + code + '). 잠시 후 다시 시도해 주십시오.');
    var msg = ''; try { msg = JSON.parse(text).error.message; } catch (e) { msg = String(text).slice(0, 200); }
    throw new Error('Gemini 호출 실패(' + code + '): ' + msg);
  }
  var data = JSON.parse(text), parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
  var out = parts.map(function (p) { return p.text || ''; }).join('').trim();
  if (!out) throw new Error('Gemini 응답이 비어 있습니다. 질문을 조금 바꿔 다시 시도해 주십시오.');
  return out;
}
function aiParseJson_(t) {
  var s = String(t || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  return JSON.parse(s);
}
// 계산 조건 1개 → 합계·건수(대시보드와 같은 계산: computeDeal_ · countedKrw_)
function aiRunQuery_(q, deals) {
  var kindOf = function (d) { var w = stageInfo_(d.stage).weight; return w >= 100 ? '확정' : w <= 0 ? '불발·보류' : '진행 중'; };
  var has = function (a) { return a && a.length; };
  var low = function (v) { return String(v || '').toLowerCase().replace(/\s/g, ''); };
  var metric = AI_METRICS[q.metric] ? q.metric : 'kpiKrw';
  var hit = deals.filter(function (d) {
    if (q.year && Number(d.year) !== Number(q.year)) return false;
    if (q.half && String(d.kpiHalf || '').indexOf(q.half) !== 0) return false;
    if (q.part && d.part !== q.part) return false;
    if (has(q.stageKinds) && q.stageKinds.indexOf(kindOf(d)) < 0) return false;
    if (has(q.stages) && q.stages.indexOf(d.stage) < 0) return false;
    if (q.group && low(d.group) !== low(q.group)) return false;
    if (q.artist && low(d.artist).indexOf(low(q.artist)) < 0) return false;
    if (q.brand && low([d.brand, d.name].join(' ')).indexOf(low(q.brand)) < 0) return false;
    if (q.countedOnly === true && d.approval !== '승인') return false;
    if (q.countedOnly === false && d.approval === '승인') return false;
    return true;
  });
  var sum = 0, missing = 0, byCur = {};
  var valOf = function (d) {
    if (metric === 'counted') return d.approval === '승인' ? countedKrw_(d) : '';
    if (metric === 'paidKrw') return typeof d.paidKrw === 'number' ? d.paidKrw : '';
    return typeof d.kpiKrw === 'number' ? d.kpiKrw : '';
  };
  hit.forEach(function (d) {
    if (metric === 'amount') { var a = numOrBlank_(d.amount); if (typeof a === 'number') byCur[d.cur || '통화 미입력'] = (byCur[d.cur || '통화 미입력'] || 0) + a; else missing++; return; }
    var v = valOf(d); if (typeof v === 'number') sum += v; else missing++;
  });
  var byKind = {};
  hit.forEach(function (d) { var k = kindOf(d), v = metric === 'amount' ? null : valOf(d); byKind[k] = byKind[k] || { count: 0, sum: 0 }; byKind[k].count++; if (typeof v === 'number') byKind[k].sum += v; });
  return {
    label: String(q.label || '').slice(0, 60), metric: metric, metricLabel: AI_METRICS[metric], count: hit.length, missing: missing,
    sum: metric === 'amount' ? null : sum, sumEok: metric === 'amount' ? null : Math.round(sum / 1e6) / 100, byCur: metric === 'amount' ? byCur : null, byKind: byKind,
    filters: { year: q.year || '', half: q.half || '', part: q.part || '', stageKinds: q.stageKinds || [], stages: q.stages || [], group: q.group || '', artist: q.artist || '', brand: q.brand || '', countedOnly: q.countedOnly === undefined || q.countedOnly === null ? '' : q.countedOnly },
    items: hit.slice().sort(function (a, b) { return (Number(valOf(b)) || 0) - (Number(valOf(a)) || 0); }).slice(0, 30).map(function (d) {
      return { id: d.id, year: d.year, part: d.part, group: d.group, artist: d.artist, brand: d.brand, name: d.name, stage: d.stage, cur: d.cur, amount: d.amount, value: valOf(d) };
    }),
  };
}
function dbAiAsk_(question, user) {
  question = String(question || '').trim().slice(0, 300);
  if (!question) return { ok: false, error: 'empty', message: '질문을 입력해 주십시오.' };
  if (!PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY')) {
    return { ok: false, error: 'no_key', message: 'Gemini API 키가 아직 없습니다. Apps Script → 프로젝트 설정 → 스크립트 속성에 GEMINI_API_KEY(결제가 연결된 Cloud 프로젝트 키)를 추가해 주십시오.' };
  }
  var codes = dbCodes_(), op = cfg_().general.year, today = nowStamp_().slice(0, 10);
  var stages = codes.stages.map(function (s) { return s.name + '(' + (s.weight >= 100 ? '확정' : s.weight <= 0 ? '불발·보류' : '진행 중') + ')'; });
  var sys1 = [
    '너는 YG 광고IP사업팀 사업 원장 데이터의 질의 해석기다. 사용자의 질문을 계산 조건 JSON으로만 바꾼다. 계산은 하지 않는다.',
    '오늘: ' + today + ' · 운영 연도: ' + op,
    '진행 단계(구분): ' + stages.join(', '),
    '단계 구분(stageKinds): "확정" | "진행 중" | "불발·보류". "미확정"은 "진행 중"을 뜻한다. 예상매출·파이프라인은 기본적으로 확정+진행 중.',
    '파트(part): "광고" | "IP" (없으면 전체). 반기(half): "상반기" | "하반기".',
    '아티스트 그룹(group): ' + (codes.groups || []).join(', '),
    'year는 KPI 기준연도다. 금액 지표(metric): ' + Object.keys(AI_METRICS).map(function (k) { return k + '=' + AI_METRICS[k]; }).join(' / ') + '. 매출·예상매출·금액은 기본 kpiKrw, 실적·인정 실적은 counted, 입금은 paidKrw.',
    'countedOnly: true=실적 반영 ON 건만, false=실적 반영 OFF 건만, null=상관없음.',
    '비교 질문이면 queries에 여러 개를 넣고 label로 구분한다. 사업 원장으로 답할 수 없는 질문이면 queries를 비우고 unsupported에 이유를 쓴다.',
    '출력 형식: {"queries":[{"label":"","year":null,"half":null,"part":null,"stageKinds":[],"stages":[],"group":null,"artist":null,"brand":null,"countedOnly":null,"metric":"kpiKrw"}],"unsupported":null}',
  ].join('\n');
  var plan;
  try { plan = aiParseJson_(geminiCall_(sys1, question, true)); }
  catch (e) { return { ok: false, error: 'ai', message: /NO_KEY/.test(e.message) ? 'Gemini API 키가 없습니다.' : (e.message || String(e)) }; }
  var queries = (plan.queries || []).slice(0, 6);
  if (!queries.length) {
    var why = plan.unsupported || '사업 원장 데이터로 계산할 수 있는 질문이 아닙니다.';
    withLock_(function () { appendLogs_([{ user: user, table: 'AI 질문', recordId: '', action: 'AI 질문', field: '', before: question, after: '답변 불가: ' + why }]); });
    return { ok: true, answer: '현재 사업 원장 데이터로는 답할 수 없습니다. ' + why, results: [] };
  }
  var fxRows = readTable_('fx');
  var deals = readTable_('deals').map(function (d) { var x = stripRow_(d); computeDeal_(x, fxRows); return x; });
  var results = queries.map(function (q) { return aiRunQuery_(q, deals); });
  var forAi = results.map(function (r) { return { label: r.label, metric: r.metricLabel, filters: r.filters, count: r.count, sumKrw: r.sum, sumEok: r.sumEok, byCurrency: r.byCur, byStageKind: r.byKind, missingValueCount: r.missing, top: r.items.slice(0, 10).map(function (i) { return [i.brand, i.artist || i.group, i.stage, i.value].join(' / '); }) }; });
  var sys2 = [
    '너는 YG 광고IP사업팀 경영진 보고용 분석 보조다. 아래 계산 결과만 근거로 한국어 비즈니스 톤(~습니다)으로 간결하게 답한다.',
    '규칙: 숫자는 계산 결과의 값만 쓰고 새로 계산하거나 추정하지 않는다. 금액은 억원(소수 둘째 자리)으로 표기하고, 건수를 함께 쓴다.',
    '금액이 없어 합계에서 빠진 건(missingValueCount)이 있으면 반드시 언급한다. 집계 기준(연도·단계·지표)을 한 줄로 밝힌다. 5줄 이내.',
  ].join('\n');
  var answer;
  try { answer = geminiCall_(sys2, '질문: ' + question + '\n계산 결과(JSON): ' + JSON.stringify(forAi), false); }
  catch (e) { answer = '(답변 문장 작성 실패 — 아래 계산 결과를 확인해 주십시오: ' + (e.message || e) + ')'; }
  withLock_(function () { appendLogs_([{ user: user, table: 'AI 질문', recordId: '', action: 'AI 질문', field: '', before: question, after: String(answer).slice(0, 500) }]); });
  return { ok: true, answer: answer, results: results };
}

// ---- BIS 드라이브에서 가져오기: 회사 보안 프로그램이 브라우저 파일 업로드를 막을 때, 드라이브 폴더의 파일을 서버가 직접 읽음 ----
var BIS_DRIVE_SCAN = 15; // 최근 수정 순으로 살펴볼 파일 수
function bisKindOfAoa_(aoa) {
  var top = (aoa || []).slice(0, 10).map(function (r) { return (r || []).join('|'); }).join('|');
  if (/최종입금금액|KPI 기준년도|광고 시작일/.test(top)) return 'sales';
  if (/진행\s*상태/.test(top)) return 'pipe';
  return '';
}
function readDriveSheets_(file) {
  var mime = file.getMimeType();
  if (mime === MimeType.GOOGLE_SHEETS) {
    var tz = Session.getScriptTimeZone();
    return SpreadsheetApp.openById(file.getId()).getSheets().slice(0, 1).map(function (sh) {
      return { name: sh.getName(), aoa: sh.getDataRange().getValues().map(function (r) {
        return r.map(function (v) { return Object.prototype.toString.call(v) === '[object Date]' ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v; });
      }) };
    });
  }
  return parseXlsxBase64_(Utilities.base64Encode(file.getBlob().getBytes()));
}
function bisDriveFiles_(folderId) {
  var folder = DriveApp.getFolderById(folderId), list = [], it = folder.getFiles();
  while (it.hasNext()) {
    var f = it.next(), name = f.getName(), mime = f.getMimeType();
    if (mime === MimeType.GOOGLE_SHEETS || /\.xlsx$/i.test(name)) list.push(f);
  }
  list.sort(function (a, b) { return b.getLastUpdated().getTime() - a.getLastUpdated().getTime(); });
  var tz = Session.getScriptTimeZone(), cache = {};
  var files = list.slice(0, BIS_DRIVE_SCAN).map(function (f) {
    var kind = '', err = '';
    try { var sheets = readDriveSheets_(f); kind = bisKindOfAoa_(sheets[0].aoa); cache[f.getId()] = sheets; } catch (e) { err = String(e.message || e); }
    return { id: f.getId(), name: f.getName(), updated: Utilities.formatDate(f.getLastUpdated(), tz, 'yyyy-MM-dd HH:mm'), kind: kind, error: err };
  });
  return { folder: folder.getName(), url: folder.getUrl(), files: files, cache: cache };
}
// 폴더 목록 + 고른 파일(없으면 종류별 최신) 내용
function dbBisDrive_(payload) {
  var folderId = cfg_().sources.bisFolder;
  if (!folderId) return { ok: false, error: 'no_folder', message: '관리자 설정 → 데이터 연결에서 "BIS 업로드 폴더"를 먼저 지정해 주십시오.' };
  var r;
  try { r = bisDriveFiles_(folderId); } catch (e) { return { ok: false, error: 'folder', message: 'BIS 업로드 폴더를 열 수 없습니다(주소·공유 권한 확인): ' + (e.message || e) }; }
  var pick = function (kind) {
    var want = payload[kind];
    var f = r.files.filter(function (x) { return want ? x.id === want : x.kind === kind; })[0];
    if (!f) return null;
    var sheets = r.cache[f.id];
    return sheets ? { id: f.id, name: f.name, updated: f.updated, aoa: sheets[0].aoa } : null;
  };
  return { ok: true, folder: r.folder, url: r.url, files: r.files, sales: pick('sales'), pipe: pick('pipe') };
}

// 업로드 창에서 바로 BIS 업로드 폴더 지정(관리자) — 열 수 있는 폴더인지 확인 후 관리자 설정에 저장(변경 이력 남음)
function dbSetBisFolder_(input, user) {
  var id = extractId_(input);
  if (!id) return { ok: false, error: 'invalid', message: '드라이브 폴더 주소를 붙여 넣어 주십시오.' };
  var folder;
  try { folder = DriveApp.getFolderById(id); folder.getName(); }
  catch (e) { return { ok: false, error: 'folder', message: '이 폴더를 열 수 없습니다. 주소가 맞는지, 플랫폼을 배포한 구글 계정에 폴더가 공유(뷰어 이상)돼 있는지 확인해 주십시오.' }; }
  var config = JSON.parse(JSON.stringify(cfg_()));
  config.sources.bisFolder = id;
  saveConfig_(sanitizeConfig_(config), user, 'BIS 업로드 폴더 지정(업로드 창)');
  return { ok: true, id: id, folder: folder.getName() };
}

// 아티스트 그룹 약칭 → 정식 이름(엑셀·BIS 업로드의 그룹 칸 정리용)
var MASTER_GROUP = { 'BM': 'BABYMONSTER', 'TR': 'TREASURE', 'WN': 'WINNER', 'BB': 'BIGBANG', 'YG': '기타', 'BP': '기타' };

function dbApi(action, password, user, payloadJson) {
  var pwDenied = checkTeamPassword_(password);
  if (pwDenied) return JSON.stringify(pwDenied);
  var payload = {};
  try { payload = JSON.parse(payloadJson || '{}') || {}; } catch (e) { payload = {}; }
  user = cleanText_(user, 20, '(이름 없음)');
  // 관리자 모드: 화면이 관리자 비밀번호를 함께 보내면 확인(틀리면 잠금 횟수에 포함)
  var adminDenied = payload.adminPw ? checkAdminPassword_(payload.adminPw) : { error: 'forbidden' };
  var isAdmin = !adminDenied;
  try { ensureStagesV2_(); } catch (e) {} // 진행 단계 체계 변경 — 한 번만
  try { ensureCreatedAtV1_(); } catch (e) {} // 기존 건 등록일시 채우기 — 한 번만
  try { ensureCreatedByV1_(); } catch (e) {} // 기존 건 등록자 채우기 — 한 번만
  try { ensureCtypesV2_(); } catch (e) {} // 계약유형 목록에 권역확장·소재연장 추가 — 한 번만
  var ADMIN_ACTIONS = { importPreview: 1, importCommit: 1, approve: 1, setBasis: 1, saveFx: 1, addMembers: 1, parseFile: 1, bisDrive: 1, setBisFolder: 1, setNewShow: 1, setReportShow: 1, setNewHide: 1, setNotice: 1, bisUnlock: 1, aiAsk: 1, bisPreview: 1, bisCommit: 1, clearCheck: 1, resolveDup: 1, dupRules: 1, deleteDupRule: 1, setYear: 1, saveCodes: 1, start: 1, adminCheck: 1 };
  // 입력·저장은 팀원 명단(사용)에 있는 이름만. 관리자 모드는 예외, 명단이 비어 있으면(최초 설정) 허용.
  var WRITE_ACTIONS = { save: 1, saveMany: 1, delete: 1, restore: 1, bulkKpi: 1, deleteMany: 1, matchSave: 1, matchTopSave: 1, matchImport: 1 };
  if (WRITE_ACTIONS[action] && !isAdmin && dbReady_()) {
    var active = readTable_('members').filter(function (m) { return m.active !== '중지'; }).map(function (m) { return String(m.name).trim(); });
    if (active.length && active.indexOf(user) < 0) return JSON.stringify({ ok: false, error: 'unknown_user', message: '팀원 명단에 없는 이름(' + user + ')입니다. 이름을 다시 고르거나 관리자에게 팀원 등록을 요청해 주십시오.' });
  }
  if (ADMIN_ACTIONS[action] && !isAdmin) {
    return JSON.stringify(adminDenied.error === 'forbidden' ? { ok: false, error: 'forbidden', message: '관리자 모드에서만 할 수 있습니다.' } : adminDenied);
  }
  if (payload.table && matchRestricted_(payload.table)) return JSON.stringify(MATCH_DENIED_); // 매칭 탭은 matchData·matchSave로만
  try {
    var res;
    switch (action) {
      case 'matchScreen': case 'matchData': case 'matchSave': case 'matchSuggest': case 'matchTop': case 'matchTopSave': case 'matchImport': res = !matchReady_() ? { ok: false, error: 'not_ready', message: '브랜드 매칭 파일(Match)이 설치되어 있지 않습니다.' } : matchApi_(action, payload, user, isAdmin); break;
      case 'adminCheck': res = { ok: true }; break;
      case 'approve': res = dbApprove_(payload.ids, payload.approve !== false, user); break;
      case 'setBasis': res = dbSetBasis_(payload.ids, payload.basis, user); break;
      case 'saveFx': res = dbSaveFx_(payload.year, payload.rates, user); break;
      case 'addMembers': res = dbAddMembers_(payload.records, user); break;
      case 'deleteMany':
        res = payload.table === 'deals' || isAdmin ? dbDeleteMany_(payload.table, payload.ids, user) : { ok: false, error: 'forbidden', message: '관리자 모드에서만 할 수 있습니다.' };
        break;
      case 'parseFile': res = { ok: true, sheets: parseXlsxBase64_(String(payload.b64 || '')) }; break;
      case 'clearCheck': res = dbClearCheck_(payload.ids, user); break;
      case 'bisUnlock': res = dbBisUnlock_(String(payload.id || ''), user); break;
      case 'aiAsk': res = dbAiAsk_(payload.question, user); break;
      case 'resolveDup': res = dbResolveDup_(String(payload.id || ''), String(payload.kind || ''), payload.memo, user); break;
      case 'dupRules': res = { ok: true, rules: dupRules_() }; break;
      case 'deleteDupRule': res = dbDeleteDupRule_(String(payload.ruleId || ''), user); break;
      case 'bisDrive': res = dbBisDrive_(payload); break;
      case 'bulkKpi': res = dbBulkKpi_(payload.changes, user, isAdmin); break;
      case 'setNewShow': res = dbSetNewShow_(String(payload.id || ''), !!payload.show, user); break;
      case 'setReportShow': res = dbSetReportShow_(String(payload.id || ''), !!payload.show, user); break;
      case 'setNewHide': res = dbSetNewHide_(payload.ids, !!payload.hide, user); break;
      case 'setBisFolder': res = dbSetBisFolder_(payload.folder, user); break;
      case 'bisPreview': res = { ok: true, result: dbBisImport_(payload, user, false) }; break;
      case 'bisCommit': res = { ok: true, result: dbBisImport_(payload, user, true) }; break;
      case 'setYear': res = { ok: true, year: setOperatingYear_(payload.year, user) }; break;
      case 'setNotice': res = { ok: true, notice: setNotice_(payload, user) }; break;
      case 'saveCodes': res = { ok: true, codes: saveCodes_(payload.codes, user) }; break;
      case 'start': res = { ok: true, report: startPlatform_(user) }; break;
      case 'meta':
        res = { ok: true, ready: dbReady_(), year: cfg_().general.year, operatingYear: cfg_().general.year, years: dbYears_(), isAdmin: isAdmin, matchOpen: cfg_().match.open, currentWeek: weekKeyOf_(new Date()), notice: activeNotice_(),
          tables: DB_TABLE_ORDER.map(function (k) { return { key: k, sheet: DB_TABLES[k].sheet, editable: DB_TABLES[k].editable, adminOnly: !!DB_TABLES[k].adminOnly, cols: DB_TABLES[k].cols }; }),
          stageDefaults: DEFAULT_CODES.stages,
          codes: dbReady_() ? dbCodes_() : null,
          members: dbReady_() ? readTable_('members').filter(function (m) { return m.active !== '중지'; }).map(function (m) { return { name: m.name, role: m.role, part: m.part }; }) : [],
          bisFolder: !!cfg_().sources.bisFolder,
          writeWeeks: writeWeeks_(), startDate: cfg_().general.startDate,
          dbUrl: dbReady_() ? 'https://docs.google.com/spreadsheets/d/' + cfg_().sources.dbSheet + '/edit' : '' };
        break;
      case 'list':
        res = { ok: true, rows: readTable_(payload.table).map(stripRow_) };
        if (payload.table === 'log' && !(matchReady_() && matchAllowed_(user, isAdmin))) res.rows = matchFilterLog_(res.rows);
        break;
      case 'save': res = dbSave_(payload.table, payload.record || {}, user, payload.baseUpdatedAt, isAdmin, !!payload.allowBlank); break;
      case 'saveMany': res = dbSaveMany_(payload.table, payload.records, user, isAdmin, !!payload.allowBlank); break;
      case 'delete': res = dbDelete_(payload.table, payload.id, user, isAdmin); break;
      case 'restore': res = dbRestore_(payload.logId, user, isAdmin); break;
      case 'importPreview': res = { ok: true, result: dbImport_(payload.table, payload.rows || [], user, false) }; break;
      case 'importCommit': res = { ok: true, result: dbImport_(payload.table, payload.rows || [], user, true) }; break;
      default: res = { ok: false, error: 'unknown_action' };
    }
    return JSON.stringify(res);
  } catch (err) {
    if (err && err.busy) return JSON.stringify({ ok: false, error: 'busy', message: String(err.message).replace(/^BUSY:\s*/, '') });
    return JSON.stringify({ ok: false, error: 'server_error', message: String(err && err.message || err) });
  }
}
