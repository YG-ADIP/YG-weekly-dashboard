// ============================================================
// 브랜드 매칭(광고 파트 전용)
//  · 확정·진행 중 계약: 사업 원장 / 경합 범위·지역: 토탈리스트(읽기 전용)
//  · 담당자가 확인한 경합 범위, 컨택예정·컨택 중·미성사, 유닛은 협업 DB의 매칭 탭에 저장
//  · 저장소가 공개 상태이므로 실제 브랜드·금액·유닛 구성은 코드에 쓰지 않는다.
//  · 공유 보기(shareSection_)에는 넣지 않는다.
// ============================================================

// 화면 대분류 → [품목, 한국방송광고진흥공사 광고 업종 분류 경로(표준에 없어 추가한 품목은 빈칸)]
var MATCH_TAX = [
  ['패션', [['스포츠의류', '패션 > 스포츠전문복'], ['캐주얼·SPA', '패션 > 캐주얼의류'], ['명품 패션', ''], ['언더웨어', '패션 > 내의류'], ['신발', '패션 > 신발류'], ['가방·잡화', '패션 > 가방류, 패션신변용품'], ['주얼리·시계', '패션 > 패션신변용품 / 정밀기기 > 시계'], ['선글라스·안경', '패션 > 패션신변용품 / 정밀기기 > 이광학기기']]],
  ['뷰티', [['기초', '화장품및보건용품 > 기초화장품'], ['색조', '화장품및보건용품 > 색조화장품'], ['선케어', '화장품및보건용품 > 썬탠류'], ['헤어', '화장품및보건용품 > 모발용제'], ['바디', '화장품및보건용품 > 목욕용제'], ['향수', '화장품및보건용품 > 방향화장품'], ['뷰티디바이스', '가정용전기전자 > 전기이미용기기']]],
  ['F&B', [['스낵', '식품 > 제과(스낵)'], ['비스킷', '식품 > 제과(비스켓및쿠키)'], ['초콜릿·캔디', '식품 > 제과(초코릿, 캔디)'], ['빙과', '식품 > 아이스크림'], ['생수', '음료및기호식품 > 생수'], ['탄산음료', '음료및기호식품 > 비알콜음료(콜라, 사이다)'], ['커피', '음료및기호식품 > 커피'], ['차·주스', '음료및기호식품 > 차음료, 과실음료'], ['에너지·스포츠음료', '음료및기호식품 > 스포츠음료'], ['유제품', '식품 > 유제품'], ['건강식품', '식품 > 건강식품'], ['간편식·라면', '식품 > 대용식품, 면류'], ['외식 프랜차이즈', '서비스 > 음식및숙박'], ['카페', ''], ['주류', '음료및기호식품 > 알콜음료']]],
  ['IT·가전', [['휴대폰', '컴퓨터및정보통신 > 통신기기'], ['통신서비스', '컴퓨터및정보통신 > 통신망'], ['PC·태블릿', '컴퓨터및정보통신 > 컴퓨터'], ['음향기기', '가정용전기전자 > 음향기기'], ['카메라', '가정용전기전자 > 영상기기'], ['생활가전', '가정용전기전자 > 가사용·주방용전기전자']]],
  ['금융', [['은행', '금융,보험및증권 > 은행'], ['카드·간편결제', '금융,보험및증권 > 신용카드, 전자지불서비스']]],
  ['유통', [['온라인몰', '유통 > 특수유통(전자상거래)'], ['편의점·마트', '유통 > 소매유통'], ['면세점·백화점', '유통 > 대형유통']]],
  ['여행·자동차', [['항공·여행', '서비스 > 운송, 여행'], ['자동차', '수송기기 > 승용자동차']]],
  ['게임·생활', [['게임', '컴퓨터및정보통신 > 컴퓨터게임'], ['완구·아트토이', '가정용품 > 완구류'], ['생활용품', '가정용품 > 생활잡화']]],
];
var MATCH_REGIONS = ['한국', '일본', '중화권', '동남아', '북미', '유럽·기타'];
var MATCH_BAN = { BABYMONSTER: ['주류'] }; // 미성년 멤버가 있어 제안하지 않는 품목
var MATCH_DRINKS = ['생수', '탄산음료', '커피', '차·주스', '에너지·스포츠음료'];

// ---- 카테고리: 기본 분류(MATCH_TAX) + 관리자가 바꾼 내용(매칭_카테고리) ----
// 저장·판정은 처음 이름(key)으로, 화면에는 표시 이름(name)으로. 이름을 바꿔도 기존 기록을 고치지 않음
var MATCH_TAX_MEMO_ = null;
function matchTax_() {
  if (MATCH_TAX_MEMO_) return MATCH_TAX_MEMO_;
  var t = { cats: [], items: [], cat: {}, item: {} };
  var put = function (list, map, o) { list.push(o); map['$' + o.key] = o; return o; };
  MATCH_TAX.forEach(function (c, n) {
    put(t.cats, t.cat, { key: c[0], name: c[0], order: (n + 1) * 10, off: false, base: true, uid: 'B' + n });
    c[1].forEach(function (x, m) { put(t.items, t.item, { key: x[0], name: x[0], cat: c[0], order: (m + 1) * 10, path: x[1], words: '', off: false, base: true, since: '' }); });
  });
  readTable_('matchTax').forEach(function (r) {
    if (!r.key) return;
    var isCat = r.type === '대분류', map = isCat ? t.cat : t.item, o = map['$' + r.key];
    if (!o) o = put(isCat ? t.cats : t.items, map, { key: r.key, order: 9999, path: '', base: false, uid: r.id });
    o.name = r.name || r.key; o.order = Number(r.order) || o.order; o.off = r.off === 'Y';
    if (!isCat) { o.cat = r.cat || o.cat; o.words = r.words || ''; o.since = r.since || ''; }
  });
  var by = function (a, b) { return a.order - b.order; };
  t.cats.sort(by); t.items.sort(by);
  t.items.forEach(function (x) { var c = t.cat['$' + x.cat]; x.on = !x.off && !!c && !c.off; });
  t.cats.forEach(function (c) { c.on = !c.off && t.items.some(function (x) { return x.cat === c.key && x.on; }); });
  return (MATCH_TAX_MEMO_ = t);
}
function matchCat_(item) { var o = matchTax_().item['$' + item]; return o ? o.cat : ''; } // 숨긴 품목도 포함(판정용)
function matchItems_(cat) { return matchTax_().items.filter(function (x) { return x.on && x.cat === cat; }).map(function (x) { return x.key; }); }
// 화면에서 온 이름(또는 처음 이름) → 처음 이름. 표시 이름은 다른 항목의 처음 이름과 겹치지 않게 저장하므로 하나로 정해짐
function matchKeyOf_(list, v) { var s = String(v == null ? '' : v).trim(), o = list.filter(function (x) { return x.name === s; })[0] || list.filter(function (x) { return x.key === s; })[0]; return o ? o.key : ''; }
function matchItemKey_(v) { return matchKeyOf_(matchTax_().items, v); }
function matchCatKey_(v) { return matchKeyOf_(matchTax_().cats, v); }
function matchOpenItem_(v) { var k = matchItemKey_(v); return k && matchTax_().item['$' + k].on ? k : ''; } // 보이는 품목만
function matchItemName_(k) { var o = matchTax_().item['$' + k]; return o && o.on ? o.name : ''; }
function matchCatName_(k) { var o = matchTax_().cat['$' + k]; return o && o.on ? o.name : ''; }
function matchWords_(s) { return String(s || '').split(',').map(function (w) { return w.toLowerCase().replace(/\s/g, ''); }).filter(function (w) { return w.length >= 2; }); }
function matchBan_(group) { // 제안하지 않는 품목: 주류를 막은 그룹은 새로 추가한 주류 계열 품목도 함께
  var ban = MATCH_BAN[group] || [];
  if (ban.indexOf('주류') < 0) return ban;
  return matchTax_().items.filter(function (x) { return ban.indexOf(x.key) >= 0 || (!x.base && /주류|맥주|소주|와인|위스키|막걸리|하이볼|칵테일|전통주|사케|보드카/.test(x.name + x.words)); }).map(function (x) { return x.key; });
}

// ---- 접근 제한: 관리자 모드. 관리자 설정에서 공개하면 팀원 명단의 파트가 '광고'·'통합'인 사람도 ----
function matchAllowed_(user, isAdmin) {
  if (isAdmin) return true;
  if (!cfg_().match.open || !dbReady_()) return false;
  var u = String(user || '').trim();
  return readTable_('members').some(function (m) { return m.active !== '중지' && String(m.name).trim() === u && /광고|통합/.test(String(m.part)); });
}

// ---- 국가 문구 → 권역·국가 수 ----
var MATCH_COUNTRIES = [
  [0, ['대한민국', '한국', '국내']],
  [1, ['일본']],
  [2, ['중국', '대만', '홍콩', '마카오']],
  [3, ['인도네시아', '베트남', '태국', '말레이시아', '필리핀', '싱가포르', '싱가폴', '캄보디아', '라오스', '미얀마', '브루나이', '동티모르']],
  [4, ['미국', '캐나다']],
  [5, ['인도', '몽골', '호주', '뉴질랜드', '영국', '프랑스', '독일', '이탈리아', '스페인', '포르투갈', '네덜란드', '벨기에', '스위스', '오스트리아', '폴란드', '체코', '슬로바키아', '헝가리', '루마니아', '불가리아', '그리스', '아일랜드', '스웨덴', '노르웨이', '덴마크', '핀란드', '터키', '튀르키예', '러시아', '우크라이나', '카자흐스탄', '우즈베키스탄', '사우디아라비아', '사우디', '아랍에미리트', 'UAE', '카타르', '쿠웨이트', '이스라엘', '이집트', '남아프리카공화국', '멕시코', '브라질', '아르헨티나', '칠레', '페루', '콜롬비아']],
];
var MATCH_AREAS = [[2, /중화권/], [3, /동남아/], [4, /북미/], [5, /유럽|중동|남미|오세아니아/]];
function matchFindCountries_(text) {
  var all = [], rest = text, out = [];
  MATCH_COUNTRIES.forEach(function (g) { g[1].forEach(function (n) { all.push([n, g[0]]); }); });
  all.sort(function (a, b) { return b[0].length - a[0].length; }); // '인도네시아'를 '인도'보다 먼저
  all.forEach(function (x) { if (rest.indexOf(x[0]) >= 0) { rest = rest.split(x[0]).join(' '); out.push({ name: x[0], r: x[1] }); } });
  return out;
}
// { r: 권역 번호[], k: {권역: 일부 국가 표시}, n: 국가 수 | 'G'(글로벌) | null }
function matchArea_(text, countText) {
  var s = String(text || '').replace(/\s+/g, ' ').trim(), k = {}, r = [];
  var ex = [], body = s.replace(/\(([^)]*?)제외\s*\)/g, function (_, x) { ex = ex.concat(matchFindCountries_(x)); return ' '; });
  if (!s) return { r: [], k: {}, n: null };
  if (/글로벌|전\s*세계|worldwide|global/i.test(body) && !/국내\s*\+/.test(body)) {
    for (var i = 0; i < 6; i++) {
      var out = ex.filter(function (x) { return x.r === i; }).map(function (x) { return x.name; });
      if (out.length && i < 2) continue; // 한국·일본은 한 나라뿐이므로 권역 전체 제외
      r.push(i);
      if (out.length) k[i] = out.join(', ') + ' 제외';
    }
    return { r: r, k: k, n: 'G' };
  }
  var found = matchFindCountries_(body);
  for (var j = 0; j < 6; j++) {
    var names = found.filter(function (x) { return x.r === j; }).map(function (x) { return x.name; });
    var area = MATCH_AREAS.some(function (a) { return a[0] === j && a[1].test(body); });
    if (!names.length && !area) continue;
    r.push(j);
    if (j > 1 && names.length && !(j === 2 && names.length === 4)) k[j] = names.length <= 2 ? names.join(', ') : names.length + '개국';
  }
  var m = (String(countText || '') + ' ' + body).match(/(\d+)\s*개국/);
  return { r: r, k: k, n: Math.max(found.length, m ? Number(m[1]) : 0) || null };
}

// ---- 토탈리스트 경합 문구 → 막는 품목(c)·확인 필요 품목(q). 못 읽으면 null(담당자 확인) ----
var MATCH_RULES = [
  [/음료\s*(카테고리)?\s*(전체|일체)|모든\s*음료/, MATCH_DRINKS],
  [/음료\s*프랜차이즈|카페|커피\s*전문/, ['카페'], [], /음료\s*프랜차이즈|커피\s*전문점?/g],
  [/에너지\s*(음료|드링크)|스포츠\s*음료|이온\s*음료/, ['에너지·스포츠음료'], [], /스포츠\s*음료/g],
  [/이커머스|e-?commerce|온라인\s*(몰|쇼핑)|쇼핑\s*(몰|앱)/i, ['온라인몰']],
  [/스포츠|아웃도어|애슬레저|athleisure|sports?\b/i, ['스포츠의류'], ['신발']],
  [/SPA|캐주얼/i, ['캐주얼·SPA']], [/속옷|언더웨어|이너웨어/, ['언더웨어']],
  [/신발|슈즈|스니커즈|풋웨어/, ['신발']], [/가방|악세|액세|패션\s*잡화/, ['가방·잡화']],
  [/주얼리|쥬얼리|시계|워치/, ['주얼리·시계']], [/선글라스|썬글라스|안경|아이웨어/, ['선글라스·안경']],
  [/기초|스킨\s*케어|클렌/, ['기초']], [/색조|메이크업/, ['색조']], [/선케어|선크림|썬/, ['선케어']],
  [/헤어|샴푸|염모|염색/, ['헤어']], [/바디\s*(케어|제품|워시|로션)|목욕/, ['바디']], [/향수|프래그런스/, ['향수']], [/뷰티\s*디바이스|미용\s*기기/, ['뷰티디바이스']],
  [/감자칩|스낵|과자/, ['스낵']], [/비스킷|비스켓|쿠키|크래커/, ['비스킷']], [/초콜|캔디|젤리|껌/, ['초콜릿·캔디']], [/빙과|아이스크림/, ['빙과']],
  [/생수|먹는\s*샘물/, ['생수']], [/탄산|콜라|사이다/, ['탄산음료']], [/커피/, ['커피']], [/주스|차\s*음료|티\s*음료|밀크티|녹차|홍차/, ['차·주스']],
  [/유제품|우유|요거트|치즈/, ['유제품']], [/건강\s*기능|건강\s*식품|건기식|이너\s*뷰티|비타민|영양제/, ['건강식품']],
  [/간편식|라면|즉석\s*식품|HMR/i, ['간편식·라면']], [/외식|버거|치킨|피자|패스트\s*푸드|프랜차이즈/, ['외식 프랜차이즈']], [/맥주|소주|주류|와인|위스키/, ['주류']],
  [/핸드폰|휴대폰|스마트폰|모바일\s*기기/, ['휴대폰']], [/이동\s*통신|통신\s*(사|서비스)/, ['통신서비스']], [/노트북|태블릿|\bPC\b/, ['PC·태블릿']],
  [/이어폰|헤드폰|스피커|음향/, ['음향기기']], [/카메라/, ['카메라']], [/가전/, ['생활가전']],
  [/은행/, ['은행']], [/신용\s*카드|체크\s*카드|간편\s*결제|페이/, ['카드·간편결제']], [/편의점|마트/, ['편의점·마트']], [/면세|백화점/, ['면세점·백화점']],
  [/항공|여행|호텔|관광/, ['항공·여행']], [/자동차|차량/, ['자동차']], [/게임/, ['게임']], [/완구|토이|피규어/, ['완구·아트토이']], [/생활용품|세제/, ['생활용품']],
];
function matchScope_(text) {
  var s = String(text || '').replace(/\([^)]*제외\s*\)/g, ' ').trim();
  if (!s || s === '-') return null;
  if (/비\s*경합/.test(s)) return { c: [], q: [], none: true };
  var c = [], q = [], put = function (a, x) { if (a.indexOf(x) < 0) a.push(x); };
  MATCH_RULES.forEach(function (r) {
    if (!r[0].test(s)) return;
    r[1].forEach(function (x) { put(c, x); });
    (r[2] || []).forEach(function (x) { put(q, x); });
    if (r[3]) s = s.replace(r[3], ' ');
  });
  var raw = String(text).replace(/\([^)]*제외\s*\)/g, ' ').toLowerCase().replace(/\s/g, '');
  matchTax_().items.forEach(function (x) { if (x.words && matchWords_(x.words).some(function (w) { return raw.indexOf(w) >= 0; })) put(c, x.key); }); // 관리자가 적은 경합 키워드
  if (/럭셔리|명품/.test(s)) put(c.length ? q : c, '명품 패션'); // 다른 업종 문구에 섞여 있으면 명품 브랜드까지 막는지 확인
  if (!c.length) return null;
  return { c: c, q: q.filter(function (x) { return c.indexOf(x) < 0; }) };
}
// 사업 원장 '품목' → 대분류 또는 품목
var MATCH_LEDGER_ITEM = { '뷰티': ['뷰티'], '패션': ['패션'], '식품': ['F&B'], '게임': ['게임·생활', '게임'], '전자기기': ['IT·가전'], '휴대기기': ['IT·가전', '휴대폰'], '건기식/제약': ['F&B', '건강식품'], '금융': ['금융'] };

function matchMembers_(group, artist) {
  var list = dbCodes_().members[group] || [], t = String(artist || '');
  var hit = list.filter(function (m) { return t.indexOf(m) >= 0 || (m.length === 3 && /^[가-힣]+$/.test(m) && t.split(/[,\s·&]+/).indexOf(m.slice(1)) >= 0); });
  return hit.length === list.length ? [] : hit; // 빈 목록 = 전원
}
function matchDate_(v, isEnd) {
  var m = String(v || '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) { var p = parseTotalDate_(v, isEnd); return p ? matchYmd_(p.year, p.month, p.day) : ''; }
  return m[3] ? m[0] : matchYmd_(+m[1], +m[2], isEnd ? new Date(+m[1], +m[2], 0).getDate() : 1);
}
function matchYmd_(y, m, d) { return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2); }
function matchToday_() { return nowStamp_().slice(0, 10); }
function matchPlus_(ymd, days) { var p = ymd.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + days)).toISOString().slice(0, 10); }

// 토탈리스트 광고 행 → 비교하기 쉬운 형태(10분 보관)
function matchTotalRows_(notes, fresh) {
  var id = cfg_().sources.totalList;
  if (!id) { notes.push('토탈리스트가 연결되어 있지 않아 경합 범위를 불러오지 못했습니다.'); return []; }
  var cache = CacheService.getScriptCache(), ck = 'matchTotal:' + String(id).slice(0, 20);
  if (!fresh) { try { var hit = cacheGetBig_(cache, ck); if (hit) return JSON.parse(hit); } catch (e) {} }
  var t;
  try { t = readTotalList_(id); } catch (e) { notes.push('토탈리스트를 읽지 못했습니다: ' + (e && e.message || e)); return []; }
  var rows = t.rows.filter(function (x) { return /광고/.test(x.kind) && !/IP/.test(x.kind); }).map(function (x) {
    var parts = x.name.replace(/\s+/g, ' ').split(/\s+[-–]\s+/), g = groupOf_(x.artist.replace(/\s+/g, ''));
    var so = String(x.note || '').match(/(?:sell\s*-?\s*off|재고)[\s\S]*?~\s*(\d{4}[.\-\/]\s*\d{1,2}(?:[.\-\/]\s*\d{1,2})?)/i);
    return { g: g, b: parts[0].trim(), mem: parts[1] ? matchMembers_(g, parts.slice(1).join(' ')) : [], s: matchDate_(x.start), e: matchDate_(x.end, true), so: so ? matchDate_(so[1], true) : '', t: x.area || x.count || '', cnt: x.count || '', q: String(x.scope || '').replace(/\s+/g, ' ').trim(), f: Number(x.eok) || null, cat: String(x.cat || '') };
  });
  try { cachePutBig_(cache, ck, JSON.stringify(rows), MATCH_KEEP); } catch (e) {}
  return rows;
}

// ---- 컨택포인트 시트(읽기 전용): 브랜드별 연락처 유무만. 이름·번호·메일은 캐시·화면 어디에도 넘기지 않음 ----
function matchContactKey_(id) { return 'matchContact:' + String(id).slice(0, 20); }
function matchContactArea_(s) { // 권역 표기 → 권역 번호, 글로벌·표기 없음은 [](전 권역)
  if (/글로벌|global/i.test(s)) return { hit: true, r: [] };
  if (/APAC|아시아/i.test(s)) return { hit: true, r: [1, 2, 3] };
  if (/\bSEA\b/i.test(s)) return { hit: true, r: [3] };
  if (/^미주$|북미/.test(s.trim())) return { hit: true, r: [4] };
  var a = matchArea_(s); return { hit: a.r.length > 0, r: a.r };
}
function readContactPoints_(id) {
  var sh = SpreadsheetApp.openById(id).getSheetByName('컨택포인트');
  if (!sh) throw new Error("'컨택포인트' 탭을 찾지 못했습니다");
  var v = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), Math.max(1, sh.getLastColumn())).getDisplayValues(), col = null, out = [];
  v.forEach(function (row) {
    if (!col) {
      var find = function (re) { for (var c = 0; c < row.length; c++) if (re.test(String(row[c]).replace(/\s/g, ''))) return c; return -1; };
      var h = { kind: find(/^소속유형/), b: find(/^파트너사/), n: find(/^이름/), p: find(/휴대폰|전화|연락처/), m: find(/이메일|메일/) };
      if (h.b >= 0 && h.n >= 0 && (h.p >= 0 || h.m >= 0)) col = h;
      return;
    }
    if (col.kind >= 0 && String(row[col.kind]).trim() !== '브랜드') return;
    var raw = String(row[col.b] || '').replace(/\s+/g, ' ').trim(); if (!raw) return;
    var ok = (col.p >= 0 && /\d{4}/.test(row[col.p])) || (col.m >= 0 && /\S@\S/.test(row[col.m]));
    if (!ok && !String(row[col.n] || '').trim()) return;
    var inside = (raw.match(/\(([^)]*)\)/) || [])[1] || '', body = raw.replace(/\([^)]*\)/g, ' ').trim(), area = matchContactArea_(inside), names = body.split('/');
    if (!area.hit) { names = names.concat(inside.split(/[,\/]/)); area = body.split(' ').map(function (w) { // 회사명 속 글자(예: 섬 이름)를 나라로 읽지 않게 낱말 전체가 나라·권역일 때만
      w = w.replace(/지사$/, ''); return /^(한국|일본|APAC|SEA|글로벌)$/i.test(w) || matchFindCountries_(w).some(function (x) { return x.name === w; }) ? matchContactArea_(w) : { hit: false, r: [] };
    }).filter(function (x) { return x.hit; })[0] || area; }
    names = names.map(function (n) { return n.replace(/\s*(등|코리아|APAC|SEA)\s*$/, '').trim(); }).filter(function (n) { return brandKey_(n).length >= 2; });
    out.push({ n: names, r: area.r, ok: ok });
  });
  if (!col) throw new Error("'컨택포인트' 탭에서 파트너사명·이름·휴대폰·이메일 제목줄을 찾지 못했습니다");
  return out;
}
function matchContacts_(notes, fresh) { // 연결 안 됨·읽기 실패면 null(미확인)
  var id = cfg_().sources.contactSheet;
  if (!id) { notes.push('브랜드·컨택포인트 관리 시트가 연결되어 있지 않아 연락처 유무를 확인하지 못했습니다(관리자 설정 ② 데이터 연결).'); return null; }
  var cache = CacheService.getScriptCache(), ck = matchContactKey_(id);
  if (!fresh) { try { var hit = cacheGetBig_(cache, ck); if (hit) return JSON.parse(hit); } catch (e) {} }
  var by = {}, list;
  try {
    readContactPoints_(id).forEach(function (x) { var k = x.n.join('|') + '#' + x.r.join(','); if (!by[k]) by[k] = x; else by[k].ok = by[k].ok || x.ok; });
    list = Object.keys(by).map(function (k) { return by[k]; });
  } catch (e) { notes.push('브랜드·컨택포인트 관리 시트를 읽지 못했습니다: ' + (e && e.message || e)); return null; }
  try { cachePutBig_(cache, ck, JSON.stringify(list), MATCH_KEEP); } catch (e) {}
  return list;
}

function matchShift_(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
function matchContracts_(notes, fresh, history) {
  var today = matchToday_(), groups = matchGroups_(), cut = matchShift_(today, -31); // 끝난 지 한 달이 안 된 계약은 '최근 종료'로 함께 보냄
  var deals = readTable_('deals').filter(function (d) { return d.part === '광고' && d.ckind === '광고' && groups.indexOf(d.group) >= 0; });
  var saved = {}; readTable_('matchScope').forEach(function (x) { saved[x.key] = x; });
  var started = readTable_('matchPicks').filter(function (p) { return p.state === '컨택 중'; });
  var total = matchTimed_('total', function () { return matchTotalRows_(notes, fresh); }), used = {}, out = [];
  var kOf = function (a) { return a.slice().sort().join(','); };
  var open = deals.filter(function (d) { return isActiveStage_(d.stage) || isConfirmedStage_(d.stage); });
  open.forEach(function (d) {
    var neg = !isConfirmedStage_(d.stage), mem = matchMembers_(d.group, d.artist), area = matchArea_(d.country);
    var s = matchDate_(d.startDate), e = matchDate_(d.endDate, true), i = [];
    var cand = total.map(function (x, n) { return { x: x, n: n }; }).filter(function (o) { return o.x.g === d.group && sameBrand_(o.x.b, d.brand); });
    if (!neg) cand = cand.filter(function (o) { return !(o.x.s && e && o.x.s > e) && !(o.x.e && s && (o.x.so || o.x.e) < s); }); // 기간이 겹치는 행만
    if (!cand.length && !neg) { // 이름이 달라도 인원·국가가 같은 유닛 계약이면 같은 건으로 보고 확인 표시
      cand = total.map(function (x, n) { return { x: x, n: n }; }).filter(function (o) { return o.x.g === d.group && mem.length && kOf(o.x.mem) === kOf(mem) && kOf(matchArea_(o.x.t).r) === kOf(area.r) && !deals.some(function (y) { return y.group === d.group && sameBrand_(y.brand, o.x.b); }); });
      if (cand.length) i.push("토탈리스트에는 '" + cand[0].x.b + "'로 표기");
    }
    cand.forEach(function (o) { used[o.n] = 1; });
    var t = cand.length ? cand[0].x : null;
    if (t && !neg && t.e && e && t.e !== e) i.push('토탈리스트 기간은 ' + (t.s || '미정') + ' ~ ' + t.e);
    var x = { id: d.id, g: d.group, b: d.brand, mem: mem, s: s, e: e, so: t && !neg ? t.so : '', f: typeof d.kpiKrw === 'number' ? Math.round(d.kpiKrw / 1e6) / 100 : null, t: d.country, item: d.item, q: t ? t.q : '', neg: neg, stage: d.stage, owner: String(d.owner || ''), i: i };
    if (!x.t && t) x.t = t.t;
    if (x.f === null) { // 원장에 금액이 없으면 이력 → 토탈리스트
      var h = (history || []).filter(function (y) { return y.group === d.group && y.kind === '광고' && typeof y.eok === 'number' && String(y.year) === s.slice(0, 4) && sameBrand_(y.brand, d.brand); })[0];
      x.f = h ? h.eok : (t && !neg ? t.f : null);
    }
    if (!x.t || !x.item) { // 재계약 논의 등 빈칸은 직전 확정 계약에서 이어 받음
      var prev = deals.filter(function (y) { return y.id !== d.id && y.group === d.group && isConfirmedStage_(y.stage) && sameBrand_(y.brand, d.brand); }).sort(function (a, b) { return String(b.startDate) < String(a.startDate) ? -1 : 1; })[0];
      if (prev) { if (!x.t && prev.country) { x.t = prev.country; i.push('국가는 직전 계약 기준'); } x.item = x.item || prev.item; }
    }
    if (neg) x.pick = started.filter(function (p) { return p.group === d.group && p.who === mem.join(',') && sameBrand_(p.brand, d.brand); })[0];
    if (!neg && x.e && (x.so && x.so > x.e ? x.so : x.e) < cut) return; // 끝난 계약
    out.push(matchFinish_(x, t, saved[d.id]));
  });
  total.forEach(function (t, n) { // 원장에 확정·진행 중 건이 없는 운영 계약
    if (used[n] || groups.indexOf(t.g) < 0 || (t.e && (t.so || t.e) < cut)) return;
    out.push(matchFinish_({ id: 'TL:' + t.g + ':' + brandKey_(t.b) + ':' + t.s, g: t.g, b: t.b, mem: t.mem, s: t.s, e: t.e, so: t.so, f: t.f, cat: matchCatKey_(t.cat), t: t.t, item: '', q: t.q, neg: false, stage: '', owner: '', i: ['사업 원장에 없음'] }, null, saved['TL:' + t.g + ':' + brandKey_(t.b) + ':' + t.s]));
  });
  // 재계약은 따로 표기하지 않음: 같은 브랜드의 다음 계약이 등록되면 이어진 것으로 봄(rn 재계약으로 이어진 계약, nx 다음 계약이 있음)
  var conf = deals.filter(function (d) { return isConfirmedStage_(d.stage); }).map(function (d) { return { id: d.id, g: d.group, b: d.brand, mem: matchMembers_(d.group, d.artist), s: matchDate_(d.startDate), e: matchDate_(d.endDate, true) }; });
  var over = function (a, b) { return !a.length || !b.length || a.some(function (m) { return b.indexOf(m) >= 0; }); };
  var after = function (a, b) { return a.id !== b.id && a.g === b.g && a.s && b.s && a.e && b.s > a.s && b.s <= matchShift_(a.e, 62) && (!b.e || b.e > a.e) && over(a.mem, b.mem) && sameBrand_(a.b, b.b); };
  out.forEach(function (x) {
    if (x.neg) return;
    var all = conf.concat(out.filter(function (y) { return !y.neg && String(y.id).indexOf('TL:') === 0; }));
    if (all.some(function (y) { return after(y, x); })) x.rn = true;
    if (all.some(function (y) { return after(x, y); })) x.nx = true;
    if (x.e && (x.so && x.so > x.e ? x.so : x.e) < today) x.ended = true;
  });
  return out;
}
// 권역·품목 판정 + 담당자가 확인해 둔 값 반영
function matchFinish_(x, t, sv) {
  var a = matchArea_(x.t), b = t && !x.neg ? matchArea_(t.t) : null, sc = matchScope_(x.q), li = MATCH_LEDGER_ITEM[x.item] || [];
  x.r = a.r.slice(); x.k = a.k; x.n = a.n; x.rq = []; x.c = []; x.cq = []; x.cat = li[0] || x.cat || ''; x.none = false;
  if (b && b.r.length && a.r.length) {
    for (var i = 0; i < 6; i++) if ((a.r.indexOf(i) >= 0) !== (b.r.indexOf(i) >= 0)) { x.rq.push(i); if (x.r.indexOf(i) < 0) x.r.push(i); }
    if (x.rq.length) x.i.push('국가가 다름 — 원장: ' + x.t + ' / 토탈리스트: ' + t.t);
  }
  if (sc) { x.c = sc.c; x.cq = sc.q; x.none = !!sc.none; }
  else if (li[1]) x.c = [li[1]];
  else if (!x.neg) { x.cq = matchItems_(x.cat); x.wide = true; } // 경합 범위 미확인: 대분류 전체를 확인 필요로
  if (x.pick) { // 제안 등록 때 고른 품목·권역을 이어 받음
    if (!x.c.length) x.c = [x.pick.item];
    if (!x.r.length) x.r = [Number(x.pick.region)];
    delete x.pick;
  }
  if (x.c.length) x.cat = matchCat_(x.c[0]);
  if (sv) {
    x.ok = true; x.wide = false;
    x.c = sv.block ? String(sv.block).split(',') : []; x.cq = []; x.none = !x.c.length;
    if (x.c.length) x.cat = matchCat_(x.c[0]);
    if (sv.regions !== '') { x.r = String(sv.regions).split(' / ').map(function (n) { return MATCH_REGIONS.indexOf(n); }).filter(function (n) { return n >= 0; }); x.rq = []; }
    if (sv.sell === '종료') x.so = ''; else if (sv.sell === '유지') x.sk = true;
    if (String(sv.text || '') !== x.q) x.i.push('확인 이후 토탈리스트 경합 문구가 바뀜');
  }
  if (!x.neg && !x.none && !x.wide) matchTax_().items.forEach(function (a) { // 새로 추가한 품목: 같은 대분류 계약과 경합하는지 담당자가 확인할 때까지 '검토 필요'
    if (!a.since || !a.on || x.c.indexOf(a.key) >= 0 || x.cq.indexOf(a.key) >= 0 || (sv && String(sv.updatedAt) >= a.since)) return;
    if (x.cat === a.cat || x.c.some(function (k) { return matchCat_(k) === a.cat; })) x.cq.push(a.key);
  });
  x.r.sort();
  if (!x.neg && !x.e) x.i.push('계약 종료일 미정');
  if (!x.r.length) x.i.push('국가 미입력');
  return x;
}
// 처음 이름 → 표시 이름. 숨긴 품목은 hid로 따로 보내 경합 범위를 다시 저장해도 기록이 남게 함
function matchShow_(x) {
  var names = function (a) { return a.map(matchItemName_).filter(Boolean); };
  var hid = x.c.filter(function (k) { return !matchItemName_(k); });
  x.hid = hid.map(function (k) { return matchTax_().item['$' + k] ? matchTax_().item['$' + k].name : k; });
  x.cat = matchCatName_(x.cat); x.c = names(x.c); x.cq = names(x.cq);
  if (hid.length) { x.i.push('숨긴 품목: ' + x.hid.join(', ')); if (!x.c.length && !x.cq.length) x.cat = ''; } // 현황 아래 '카테고리·국가 미지정'에 표시
  return x;
}
function matchGroups_() { return dbCodes_().groups.filter(function (g) { return g !== '기타'; }); }

// 모델료 집계용 인원: 명단에 없는 이름(활동 종료 그룹·탈퇴 멤버)도 적힌 이름 그대로 개인·유닛으로 구분
var MATCH_PERSON = { GD: '지드래곤', 'G-DRAGON': '지드래곤' };
function matchPeople_(group, artist) {
  var s = String(artist || '').replace(/\([^)]*\)/g, ' ').trim();
  var flat = function (v) { return String(v).toUpperCase().replace(/[^A-Z0-9가-힣]/g, ''); };
  if (!s || flat(s) === flat(group) || GROUP_KO[s] === group || /단체|전원|전체|완전체/.test(s)) return [];
  var list = s.split(/\s*[,&·\/]\s*/).filter(Boolean).map(function (n) { return MATCH_PERSON[n.toUpperCase()] || n; }), known = dbCodes_().members[group] || [];
  var hit = matchMembers_(group, list.join(', '));
  if (known.length && known.every(function (m) { return list.indexOf(m) >= 0; })) return [];
  return hit.length >= list.length ? hit : list;
}
var MATCH_PAST_KO = { BLACKPINK: '블랙핑크' };
function matchPast_(history) { // 현재 영업 대상(아티스트 그룹 목록)은 아니지만 모델료 이력이 있는 그룹. 최근 계약 순
  var last = {}, cur = dbCodes_().groups;
  history.forEach(function (h) { if (h.group && cur.indexOf(h.group) < 0 && h.kind === '광고' && typeof h.eok === 'number' && h.eok) last[h.group] = Math.max(last[h.group] || 0, Number(h.year) || 0); });
  return Object.keys(last).sort(function (a, b) { return last[b] - last[a]; });
}

// 단가 계산용 계약: 과거 이력 + 사업 원장 확정 광고 건(같은 그룹·브랜드·연도는 원장 우선, 단 원장이 추가계약이면 본계약 금액이 있는 이력 우선)
function matchFees_(history, contracts) {
  var groups = matchGroups_().concat(matchPast_(history)), rows = [], cats = {};
  contracts.forEach(function (x) { cats[x.id] = x.cat; });
  readTable_('deals').forEach(function (d) {
    if (d.part !== '광고' || d.ckind !== '광고' || !isConfirmedStage_(d.stage) || typeof d.kpiKrw !== 'number' || !d.kpiKrw || groups.indexOf(d.group) < 0) return;
    if (/추가계약|권역확장/.test(d.ctype) && history.some(function (h) { return h.group === d.group && h.kind === '광고' && typeof h.eok === 'number' && (String(h.year) === String(d.startDate).slice(0, 4)) && sameBrand_(h.brand, d.brand); })) return;
    var li = MATCH_LEDGER_ITEM[d.item] || [], s = matchDate_(d.startDate), e = matchDate_(d.endDate, true);
    var m = s && e ? Math.max(1, Math.round((Date.parse(e) - Date.parse(s)) / 2629800000)) : Number(d.months) || 0;
    rows.push({ g: d.group, y: Number(String(s).slice(0, 4)) || Number(d.year), ky: Number(d.year), b: d.brand, mem: matchPeople_(d.group, d.artist), m: m, t: d.country, f: Math.round(d.kpiKrw / 1e6) / 100, cat: cats[d.id] || li[0] || '기타' });
  });
  var ledger = rows.slice();
  history.forEach(function (h) {
    if (h.kind !== '광고' || typeof h.eok !== 'number' || !h.eok || groups.indexOf(h.group) < 0) return;
    if (ledger.some(function (x) { return x.g === h.group && (x.y === h.year || x.ky === h.year) && sameBrand_(x.b, h.brand); })) return;
    rows.push({ g: h.group, y: h.year, b: h.brand, mem: matchPeople_(h.group, h.artist), m: Number(h.months) || 0, t: h.country, f: h.eok, cat: matchCatKey_(h.cat) });
  });
  contracts.forEach(function (x) { // 원장에 없는 운영 계약(토탈리스트 금액)
    if (x.stage || !x.f || !x.s || rows.some(function (y) { return y.g === x.g && y.y === Number(x.s.slice(0, 4)) && sameBrand_(y.b, x.b); })) return;
    rows.push({ g: x.g, y: Number(x.s.slice(0, 4)), b: x.b, mem: x.mem, m: x.e ? Math.max(1, Math.round((Date.parse(x.e) - Date.parse(x.s)) / 2629800000)) : 0, t: x.t, f: x.f, cat: x.cat || '기타' });
  });
  rows.forEach(function (x) { var a = matchArea_(x.t); x.cat = matchCatName_(x.cat) || '기타'; x.n = a.n; x.rg = !x.t ? '' : a.n !== 'G' && a.r.length === 1 ? MATCH_REGIONS[a.r[0]] : '다권역·글로벌'; delete x.ky; });
  return rows;
}

// 컨택 중이던 건이 사업 원장에 올라왔는지: 컨택 중 표시 뒤 등록됐거나, 같은 인원으로 진행 중인 건이 있으면 원장 기준으로 표시
function matchInLedger_(p) {
  return readTable_('deals').some(function (d) {
    if (d.part !== '광고' || d.ckind !== '광고' || d.group !== p.group || !sameBrand_(d.brand, p.brand)) return false;
    return String(d.createdAt || '') >= String(p.updatedAt) || (isActiveStage_(d.stage) && !isConfirmedStage_(d.stage) && matchMembers_(d.group, d.artist).join(',') === p.who);
  });
}
// 성사되지 않은 건과 사유: 매칭 탭의 미성사 + 사업 원장의 불발(최근 순)
// ---- 브랜드 담당: 한 브랜드는 한 담당자만 진행(아티스트가 달라도 같은 회사에 두 번 연락하지 않게) ----
var MATCH_ACTIVE = ['컨택예정', '컨택 중'];
function matchStaff_() { return readTable_('members').filter(function (m) { return m.active !== '중지' && /광고|통합/.test(String(m.part)); }).map(function (m) { return String(m.name).trim(); }); }
function matchOwned_(owner, user) { return !owner || String(owner).split(/[,\/·&\s]+/).indexOf(user) >= 0 || owner === user; }
function matchSameName_(a, b, brands) { // 막는 기준은 이름이 같거나 '다른 표기'로 등록된 경우만(비슷한 이름은 안내만)
  var x = brandKey_(a), y = brandKey_(b);
  if (!x || !y) return false;
  return x === y || dupRuleHit_('alias', x, y) || (brands || readTable_('matchBrands')).some(function (m) {
    var all = [m.brand].concat(String(m.alias || '').split(',')).map(brandKey_);
    return all.indexOf(x) >= 0 && all.indexOf(y) >= 0;
  });
}
function matchHolder_(brand, user, picks, from) { // 다른 담당자가 맡았으면(담당만 지정한 브랜드 포함) 그 내용. from: 담당을 넘기는 사람의 건은 제외
  var brands = readTable_('matchBrands'), other = function (o) { return o && o !== from && !matchOwned_(o, user); };
  var p = picks.filter(function (x) { return MATCH_ACTIVE.indexOf(x.state) >= 0 && other(x.owner) && matchSameName_(x.brand, brand, brands) && !matchInLedger_(x); })[0];
  if (p) return { owner: p.owner, state: p.state };
  var d = readTable_('deals').filter(function (x) { return x.part === '광고' && x.ckind === '광고' && isActiveStage_(x.stage) && !isConfirmedStage_(x.stage) && other(x.owner) && matchSameName_(x.brand, brand, brands); })[0];
  if (d) return { owner: d.owner, state: '컨택 중' };
  var marks = matchMarks_(picks), b = brands.filter(function (x) { return other(x.owner) && matchBrandState_(x, marks) && matchSameName_(x.brand, brand, brands); })[0];
  return b ? { owner: b.owner, state: matchBrandState_(b, marks) } : null;
}
function matchMarks_(picks) { return picks.filter(function (p) { return ['컨택예정', '컨택 중', '미성사'].indexOf(p.state) >= 0; }); }
// 담당 넘기기: 같은 브랜드에서 같은 담당자의 진행 건과 담당만 지정한 건을 함께 바꿈
function matchMoveOwner_(brand, from, to, user, picks, rowId) {
  var brands = readTable_('matchBrands'), what = ' · 담당 ' + (from || '미지정') + ' → ' + to;
  picks.filter(function (x) { return MATCH_ACTIVE.indexOf(x.state) >= 0 && x.owner === from && matchSameName_(x.brand, brand, brands); }).forEach(function (x) { matchWrite_('matchPicks', Object.assign(stripRow_(x), { owner: to }), x, user, x.brand + what); });
  brands.filter(function (x) { return x.id === rowId || (from && x.owner === from && matchSameName_(x.brand, brand, brands)); }).forEach(function (x) { matchWrite_('matchBrands', Object.assign(stripRow_(x), { owner: to }), x, user, x.brand + what); });
}
function matchLost_() {
  return readTable_('matchPicks').filter(function (p) { return p.state === '미성사'; }).map(function (p) {
    return { g: p.group, who: p.who, b: p.brand, why: p.reason, at: String(p.updatedAt).slice(0, 10), owner: p.owner };
  }).concat(readTable_('deals').filter(function (d) { return d.part === '광고' && d.ckind === '광고' && d.reason && /불발/.test(d.stage); }).map(function (d) {
    return { g: d.group, who: matchMembers_(d.group, d.artist).join(','), b: d.brand, why: d.reason, at: matchDate_(d.decidedDate) || String(d.stageDate || d.year || '').slice(0, 10), owner: d.owner || '' };
  })).sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
}
// 이관한 진행 상태: 매칭 탭에 남긴 기록이 있으면 그 기록을 따르고, 컨택중·검토중은 '컨택 중'으로 통일
function matchBrandState_(b, marks) {
  if (!b.status || marks.some(function (p) { return p.group === b.group && sameBrand_(p.brand, b.brand); })) return '';
  return b.status === '컨택예정' ? '컨택예정' : '컨택 중';
}
// ---- 직전 결과 보관: 탭을 열면 먼저 보여 주고, 화면이 이어서 최신 자료를 다시 요청함. 저장·중복 확인은 이 값을 쓰지 않음 ----
var MATCH_KEEP = 21600, MATCH_MS_ = null; // 토탈리스트·컨택포인트·직전 결과 보관 시간(초, 최대 6시간) — '새로고침'은 바로 다시 읽음
function matchSnapKey_(isAdmin) { return 'matchSnap1:' + [cfg_().sources.dbSheet, cfg_().sources.totalList, cfg_().sources.contactSheet].map(function (x) { return String(x || '').slice(0, 20); }).join(':') + (isAdmin ? ':a' : ':u'); }
function matchQuick_(isAdmin) {
  try { var d = JSON.parse(cacheGetBig_(CacheService.getScriptCache(), matchSnapKey_(isAdmin)) || 'null'); if (d && d.ok) { d.stale = true; return d; } } catch (e) {}
  return matchData_(false, isAdmin);
}
function matchTimed_(k, fn) { var t = new Date().getTime(), r = fn(); if (MATCH_MS_) MATCH_MS_[k] = new Date().getTime() - t; return r; }
function matchData_(fresh, isAdmin) {
  var t = new Date().getTime(); MATCH_MS_ = {};
  var d = matchBuild_(fresh, isAdmin);
  try { cachePutBig_(CacheService.getScriptCache(), matchSnapKey_(isAdmin), JSON.stringify(d), MATCH_KEEP); } catch (e) {}
  if (isAdmin) { MATCH_MS_.all = new Date().getTime() - t; d.ms = MATCH_MS_; }
  return d;
}
function matchBuild_(fresh, isAdmin) {
  if (fresh) { bumpMatchVer_(); MATCH_TAX_MEMO_ = null; readTable_('members', true); readTable_('deals', true); } // 주간 대시보드 캐시는 비우지 않음
  var notes = [], codes = dbCodes_(), groups = matchGroups_(), today = matchToday_();
  var ko = {}; Object.keys(GROUP_KO).forEach(function (k) { if (/[가-힣]/.test(k)) ko[GROUP_KO[k]] = k; });
  var history = readTable_('dealHistory').map(stripRow_);
  var every = matchContracts_(notes, fresh, history), contracts = every.filter(function (x) { return !x.ended; }), fees = matchFees_(history, contracts), tax = matchTax_();
  contracts.forEach(matchShow_);
  var picks = readTable_('matchPicks').map(stripRow_).filter(function (p) { return p.state !== '취소' && p.state !== '미성사' && !(MATCH_ACTIVE.indexOf(p.state) >= 0 && matchInLedger_(p)); }).filter(function (p) { var k = matchItemKey_(p.item); var going = p.state === '컨택 중'; if (!k) return going; var on = tax.item['$' + k].on; p.item = tax.item['$' + k].name; return on || going; });
  readTable_('deals').forEach(function (d) { // 협업 이력: 원장 확정 건(행사·화보·시딩 포함)도 함께
    if (d.part !== '광고' || !isConfirmedStage_(d.stage)) return;
    if (history.some(function (h) { return h.group === d.group && h.kind === d.ckind && String(h.year) === String(d.startDate || d.year).slice(0, 4) && sameBrand_(h.brand, d.brand); })) return;
    history.push({ id: d.id, year: Number(String(d.startDate || d.year).slice(0, 4)), group: d.group, artist: d.artist, kind: d.ckind, brand: d.brand, months: d.months, country: d.country, eok: typeof d.kpiKrw === 'number' ? Math.round(d.kpiKrw / 1e6) / 100 : '' });
  });
  var marks = matchMarks_(readTable_('matchPicks'));
  return {
    ok: true, today: today, tax: tax.cats.filter(function (c) { return c.on; }).map(function (c) { return [c.name, tax.items.filter(function (x) { return x.on && x.cat === c.key; }).map(function (x) { return [x.name, x.path]; })]; }),
    taxAll: isAdmin ? tax.cats.map(function (c) { return { key: c.key, name: c.name, off: c.off, items: tax.items.filter(function (x) { return x.cat === c.key; }).map(function (x) { return { key: x.key, name: x.name, off: x.off, base: x.base, words: x.words, path: x.path }; }) }; }) : null,
    regions: MATCH_REGIONS, nations: MATCH_NATIONS, notes: notes,
    groups: groups.map(function (g) { return { key: g, name: ko[g] || g, members: codes.members[g] || [], ban: matchBan_(g).map(matchItemName_).filter(Boolean) }; }),
    past: matchPast_(history).map(function (g) { return { key: g, name: MATCH_PAST_KO[g] || g }; }),
    units: readTable_('matchUnits').map(stripRow_).filter(function (u) { return u.off !== 'Y'; }).map(function (u) { return { id: u.id, g: u.group, mem: String(u.members).split(',') }; }),
    brands: readTable_('matchBrands').filter(function (b) { return b.group && b.brand; }).map(function (b) {
      return { id: b.id, g: b.group, b: b.brand, alias: b.alias, items: String(b.items).split(/\s*,\s*/).map(matchItemKey_).map(matchItemName_).filter(Boolean), r: String(b.regions).split(/\s*[,\/]\s*/).map(function (n) { return MATCH_REGIONS.indexOf(n); }).filter(function (n) { return n >= 0; }), fans: b.fans ? (codes.members[b.group] || []).filter(function (m) { return b.fans.indexOf(m) >= 0; }) : [], why: b.point, pf: matchProof_(b.proof), o: b.owner || '', status: matchBrandState_(b, marks) };
    }),
    proofs: MATCH_PROOFS, staff: matchStaff_(), contacts: matchTimed_('contact', function () { return matchContacts_(notes, fresh); }),
    contracts: contracts, ended: every.filter(function (x) { return x.ended && !x.nx; }), picks: picks, lost: matchLost_(), failReasons: codes.failReasons || [], fees: fees, history: history,
  };
}

// 멤버 선호 근거: 한 줄에 '멤버 | 근거 | 날짜 | 링크'
var MATCH_PROOFS = ['본인 확인', '영상', 'SNS', '인터뷰', '기타'];
function matchProof_(v) {
  return String(v || '').split('\n').map(function (l) { var c = l.split('|').map(function (x) { return x.trim(); }); return { m: c[0], k: c[1] || '', d: c[2] || '', u: c[3] || '' }; }).filter(function (x) { return x.m && x.k; });
}

// ---- 저장(추가·수정만, 행을 지우지 않음) ----
function matchText_(v, n) { return cleanText_(String(v == null ? '' : v).replace(/^[\s=+@\-]+/, ''), n, ''); } // 시트 수식으로 읽히지 않게
function matchWrite_(key, rec, existing, user, what) {
  var t = DB_TABLES[key];
  rec.id = existing ? existing.id : nextId_(key, rec, readTable_(key));
  rec.updatedBy = user; rec.updatedAt = nowStamp_();
  var row = recordToRow_(key, rec), sh = dbSpreadsheet_().getSheetByName(t.sheet);
  sh.getRange(existing ? existing._row : sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]); // 글자 서식: '7-11' 같은 이름이 날짜로 바뀌지 않게
  appendLogs_([{ user: user, table: key, recordId: rec.id, action: existing ? '수정' : '추가', field: '', before: existing ? existing.state || '' : '', after: what }]);
}
// 카테고리 편집(관리자): 추가·이름·대분류·키워드·순서·숨김. 삭제는 없음
function matchTaxSave_(p, user) {
  var bad = function (m) { return { ok: false, error: 'invalid', message: m }; };
  MATCH_TAX_MEMO_ = null;
  var T = matchTax_(), isCat = p.type === '대분류', list = isCat ? T.cats : T.items, cur = p.key ? list.filter(function (x) { return x.key === p.key; })[0] : null;
  if (p.key && !cur) return bad('이미 바뀐 항목입니다. 새로고침한 뒤 다시 시도해 주십시오.');
  var write = function (type, o, what) {
    var ex = readTable_('matchTax').filter(function (r) { return r.type === type && r.key === o.key; })[0];
    matchWrite_('matchTax', { type: type, key: o.key, name: o.name, cat: o.cat || '', order: o.order, words: o.words || '', off: o.off ? 'Y' : '', since: o.since || '' }, ex, user, type + ' · ' + what);
    MATCH_TAX_MEMO_ = null;
  };
  var sibs = isCat ? T.cats : T.items.filter(function (x) { return x.cat === (cur ? cur.cat : ''); });
  if (p.op === 'move') { // 보이는 바로 옆 항목과 순서를 바꿈
    if (!cur) return bad('항목을 다시 선택해 주십시오.');
    var vis = sibs.filter(function (x) { return !x.off; }), n = vis.indexOf(cur), o = vis[n + (p.dir < 0 ? -1 : 1)];
    if (n < 0 || !o) return { ok: true };
    var t = cur.order; cur.order = o.order; o.order = t;
    write(p.type, cur, cur.name + ' 순서'); write(p.type, o, o.name + ' 순서');
    return { ok: true };
  }
  if (p.op === 'off' || p.op === 'on') {
    if (!cur) return bad('항목을 다시 선택해 주십시오.');
    if (p.op === 'off') { // 진행 중인 건이 화면에서 사라지지 않게 막음
      var keys = isCat ? T.items.filter(function (x) { return x.cat === cur.key; }).map(function (x) { return x.key; }) : [cur.key], today = matchToday_();
      var busy = matchContracts_([], false, []).filter(function (x) { return !x.ended && (x.c.some(function (k) { return keys.indexOf(k) >= 0; }) || (isCat && x.cat === cur.key)); }).map(function (x) { return x.b; })
        .concat(readTable_('matchPicks').filter(function (x) { return x.state === '컨택 중' && keys.indexOf(matchItemKey_(x.item)) >= 0; }).map(function (x) { return x.brand; }));
      busy = busy.filter(function (b, k) { return busy.indexOf(b) === k; });
      if (busy.length) return bad(cur.name + ': 계약 중이거나 컨택 중인 브랜드가 있어 숨길 수 없습니다(' + busy.slice(0, 3).join(', ') + (busy.length > 3 ? ' 외 ' + (busy.length - 3) + '건' : '') + ').');
    }
    cur.off = p.op === 'off';
    if (!cur.off && !isCat) cur.since = nowStamp_(); // 다시 표시하면 숨긴 동안의 계약과 경합하는지 다시 확인
    write(p.type, cur, cur.name + (cur.off ? ' 숨김' : ' 다시 표시'));
    return { ok: true };
  }
  if (p.op !== 'save') return bad('알 수 없는 요청입니다.');
  var check = function (l, self, name, what) {
    if (!name) return what + ' 이름을 입력해 주십시오.';
    if (/[,\/|]/.test(name)) return what + ' 이름에는 쉼표(,)와 빗금(/)을 쓸 수 없습니다. 가운뎃점(·)을 사용해 주십시오.';
    var flat = function (v) { return String(v).replace(/\s/g, '').toLowerCase(); };
    var hit = l.filter(function (x) { return x !== self && (flat(x.name) === flat(name) || flat(x.key) === flat(name)); })[0];
    return hit ? (hit.off ? "숨긴 항목에 같은 이름이 있습니다. 아래 '숨긴 항목'에서 다시 표시해 주십시오." : "'" + hit.name + "'와 겹치는 이름입니다. 다른 이름을 입력해 주십시오.") : '';
  };
  var name = matchText_(p.name, 20), top = function (l) { return l.reduce(function (a, x) { return Math.max(a, x.order < 9999 ? x.order : 0); }, 0) + 10; }, m;
  if (isCat) {
    if (!cur) return bad('대분류는 품목을 추가할 때 함께 만들 수 있습니다.');
    m = check(T.cats, cur, name, '대분류') || (name === '기타' ? "'기타'는 모델료 집계에서 쓰는 이름입니다." : ''); if (m) return bad(m);
    var was = cur.name; cur.name = name; write('대분류', cur, was + ' → ' + name);
    return { ok: true };
  }
  m = check(T.items, cur, name, '품목'); if (m) return bad(m);
  var words = matchText_(p.words, 200).split(',').map(function (w) { return w.trim(); }).filter(Boolean);
  if (words.some(function (w) { return w.replace(/\s/g, '').length < 2; })) return bad('경합 키워드는 두 글자 이상으로 입력해 주십시오.');
  if (!cur && !words.length) return bad('경합 키워드를 하나 이상 입력해 주십시오.');
  var cat = matchCatKey_(p.cat), nc = null;
  if (p.newCat !== undefined && p.newCat !== null) {
    var cn = matchText_(p.newCat, 20);
    m = check(T.cats, null, cn, '대분류') || (cn === '기타' ? "'기타'는 모델료 집계에서 쓰는 이름입니다." : ''); if (m) return bad(m);
    nc = { key: cn, name: cn, order: top(T.cats) }; cat = cn;
  } else if (!cat || T.cat['$' + cat].off) return bad('대분류를 선택해 주십시오.');
  var o2 = cur || { key: name, order: 0, since: nowStamp_() }, before = cur ? cur.name : '';
  if (!cur || cur.cat !== cat) o2.order = top(T.items.filter(function (x) { return x.cat === cat; }));
  o2.name = name; o2.cat = cat; o2.words = words.join(', ');
  if (nc) write('대분류', nc, nc.name + ' 추가');
  write('품목', o2, cur ? (before === name ? name + ' 수정' : before + ' → ' + name) : name + ' 추가');
  return { ok: true };
}
function matchSave_(p, user, isAdmin) {
  var bad = function (m) { return { ok: false, error: 'invalid', message: m }; };
  var dup = function (b, h) { return bad(b + ': ' + h.owner + ' 담당자가 이미 ' + h.state + '입니다. 중복 컨택을 막기 위해 저장하지 않았습니다.'); };
  var groups = matchGroups_(), codes = dbCodes_();
  var memOf = function (g, list) { var all = codes.members[g] || []; var hit = all.filter(function (m) { return (list || []).indexOf(m) >= 0; }); return hit.length === all.length ? [] : hit; };
  return withLock_(function () {
    if (p.kind === 'tax') return isAdmin ? matchTaxSave_(p, user) : { ok: false, error: 'forbidden', message: '카테고리 관리는 관리자 모드에서만 할 수 있습니다.' };
    if (p.kind === 'scope') {
      var key = matchText_(p.key, 120); if (!key) return bad('계약을 찾지 못했습니다.');
      var block = (p.block || []).map(matchItemKey_).filter(function (k, n, a) { return k && a.indexOf(k) === n; }), ex = readTable_('matchScope').filter(function (r) { return r.key === key; })[0];
      var rg = p.regions ? p.regions.map(Number).filter(function (r) { return r >= 0 && r < 6; }).map(function (r) { return MATCH_REGIONS[r]; }).join(' / ') : (ex ? ex.regions : '');
      matchWrite_('matchScope', { key: key, brand: matchText_(p.brand, 80), block: block.join(','), regions: rg, sell: ['유지', '종료'].indexOf(p.sell) >= 0 ? p.sell : (ex ? ex.sell : ''), text: String(p.text || '').slice(0, 500) }, ex, user, matchText_(p.brand, 80) + ' · ' + (block.join('·') || '비경합'));
      return { ok: true };
    }
    if (p.kind !== 'picks' && groups.indexOf(p.group) < 0) return bad('아티스트를 다시 선택해 주십시오.');
    if (p.kind === 'unit') {
      var units = readTable_('matchUnits'), mem = memOf(p.group, p.members), same = units.filter(function (u) { return p.id ? u.id === p.id : u.group === p.group && u.members === mem.join(','); })[0];
      if (!p.id && mem.length < 2) return bad('유닛은 두 명 이상 골라 주십시오.');
      if (p.id && !same) return bad('이미 바뀐 유닛입니다.');
      matchWrite_('matchUnits', { group: p.group, members: same ? same.members : mem.join(','), off: p.off ? 'Y' : '' }, same, user, (same ? same.members : mem.join(',')) + (p.off ? ' 해제' : ''));
      return { ok: true };
    }
    if (p.kind === 'brand') { // 영업 브랜드 추가·수정(items·regions·fans·point는 보낸 값으로 바꿈, 안 보낸 칸은 그대로)
      var name = matchText_(p.brand, 60), rows = readTable_('matchBrands'), row = rows.filter(function (x) { return p.id ? x.id === p.id : x.group === p.group && brandKey_(x.brand) === brandKey_(name); })[0];
      if (p.id ? !row : !brandKey_(name)) return bad('브랜드명을 입력해 주십시오.');
      if (p.owner !== undefined) { // 담당만 먼저 지정
        var next = matchText_(p.owner, 20), all = readTable_('matchPicks');
        if (!row || matchStaff_().indexOf(next) < 0) return bad('담당자를 다시 선택해 주십시오.');
        if (!isAdmin && !matchOwned_(row.owner, user)) return bad(row.owner + ' 담당 건입니다. 담당자 본인이나 관리자만 바꿀 수 있습니다.');
        var hb = matchHolder_(row.brand, next, all, row.owner);
        if (hb) return dup(row.brand, hb);
        matchMoveOwner_(row.brand, row.owner || '', next, user, all, row.id);
        return { ok: true };
      }
      var items = (Array.isArray(p.items) ? p.items : row ? [] : [p.item]).map(matchOpenItem_).filter(function (x, n, a) { return x && a.indexOf(x) === n; });
      if (!items.length && (Array.isArray(p.items) || !row)) return bad('품목을 하나 이상 선택해 주십시오.');
      var b = row ? stripRow_(row) : { group: p.group, brand: name, alias: '', items: '', regions: MATCH_REGIONS[Number(p.region)] || '', fans: '', point: '', proof: '', owner: '', status: '' };
      if (items.length) b.items = items.concat(String(b.items).split(/\s*,\s*/).map(matchItemKey_).filter(function (k) { return k && !matchItemName_(k); })).join(', '); // 숨긴 품목은 그대로 둠
      if (Array.isArray(p.regions)) { var rs = MATCH_REGIONS.filter(function (x, n) { return p.regions.map(Number).indexOf(n) >= 0; }); b.regions = rs.length === MATCH_REGIONS.length ? '' : rs.join(', '); }
      if (Array.isArray(p.fans)) b.fans = (codes.members[b.group] || []).filter(function (m) { return p.fans.indexOf(m) >= 0; }).join(', ');
      if (p.point !== undefined) b.point = matchText_(p.point, 200);
      var pf = matchProof_(b.proof);
      if (Array.isArray(p.proof)) {
        pf = p.proof.map(function (x) { return { m: String(x.m || ''), k: String(x.k || ''), d: String(x.d || ''), u: String(x.u || '').trim() }; }).filter(function (x) { return x.k || x.d || x.u; });
        if (pf.some(function (x) { return MATCH_PROOFS.indexOf(x.k) < 0; })) return bad('선호 근거의 종류를 선택해 주십시오.');
        if (pf.some(function (x) { return (x.d && !/^\d{4}-\d{2}-\d{2}$/.test(x.d)) || (x.u && !/^https?:\/\/[^\s"'<>|]{1,490}$/i.test(x.u)); })) return bad('선호 근거의 날짜와 링크를 확인해 주십시오. 링크는 http 또는 https로 시작해야 합니다.');
      }
      var fl = String(b.fans).split(/\s*,\s*/);
      b.proof = pf.filter(function (x) { return fl.indexOf(x.m) >= 0; }).map(function (x) { return [x.m, x.k, x.d, x.u].join(' | '); }).join('\n'); // 선호에서 뺀 멤버의 근거는 함께 뺌
      matchWrite_('matchBrands', b, row, user, b.brand);
      return { ok: true };
    }
    if (p.kind === 'picks') { // 여러 품목·권역을 한 번에
      var list = Array.isArray(p.list) ? p.list.slice(0, 36) : [], res = bad('품목과 권역을 선택해 주십시오.');
      for (var n = 0; n < list.length; n++) { res = savePick(Object.assign({}, list[n]), n > 0 && !list[n].id && matchText_(list[n].brand, 60) === matchText_(list[n - 1].brand, 60) && list[n].owner === list[n - 1].owner); if (!res.ok) return res; }
      return res;
    }
    return p.kind === 'pick' ? savePick(p) : bad('알 수 없는 요청입니다.');
  }, true);
  function savePick(p, sameAsLast) { // sameAsLast: 바로 앞에서 중복을 확인한 브랜드·담당자
    if (groups.indexOf(p.group) < 0) return bad('아티스트를 다시 선택해 주십시오.');
    if (!p.id) p.item = matchOpenItem_(p.item);
    var picks = readTable_('matchPicks'), today = matchToday_(), brand = matchText_(p.brand, 60), who = memOf(p.group, p.who).join(','), old;
    if (p.id) { old = picks.filter(function (x) { return x.id === p.id; })[0]; if (!old) return bad('이미 바뀐 항목입니다.'); }
    else {
      if (!brand || !p.item || !(Number(p.region) >= 0 && Number(p.region) < 6)) return bad('브랜드·품목·권역을 확인해 주십시오.');
      old = picks.filter(function (x) { return x.group === p.group && x.who === who && x.item === p.item && Number(x.region) === Number(p.region) && x.state !== '취소' && x.state !== '미성사' && brandKey_(x.brand) === brandKey_(brand); })[0];
    }
    if (p.to === undefined && ['컨택예정', '제외', '컨택 중', '미성사', '취소'].indexOf(p.state) < 0) return bad('상태를 확인해 주십시오.');
    if (old && MATCH_ACTIVE.indexOf(old.state) >= 0 && !isAdmin && !matchOwned_(old.owner, user)) return bad(old.owner + ' 담당 건입니다. 담당자 본인이나 관리자만 바꿀 수 있습니다.');
    if (p.to !== undefined) { // 담당 변경: 같은 브랜드의 진행 건을 함께 넘김
      var to = matchText_(p.to, 20), from = old ? old.owner : '';
      if (!old || MATCH_ACTIVE.indexOf(old.state) < 0) return bad('이미 바뀐 항목입니다.');
      if (matchStaff_().indexOf(to) < 0) return bad('담당자를 다시 선택해 주십시오.');
      var busy = matchHolder_(old.brand, to, picks, from);
      if (busy) return dup(old.brand, busy);
      matchMoveOwner_(old.brand, from, to, user, picks);
      return { ok: true };
    }
    var mover = old && MATCH_ACTIVE.indexOf(old.state) >= 0 && old.owner ? old.owner : user; // 관리자가 대신 눌러도 담당자는 그대로
    if (!p.id && p.owner && p.owner !== user && !(old && MATCH_ACTIVE.indexOf(old.state) >= 0)) { // 새 건을 다른 팀원에게
      if (matchStaff_().indexOf(p.owner) < 0) return bad('담당자를 다시 선택해 주십시오.');
      mover = p.owner;
    }
    if (MATCH_ACTIVE.indexOf(p.state) >= 0 && !readTable_('members').some(function (m) { return String(m.name).trim() === mover; })) return bad('담당자를 먼저 선택해 주십시오.'); // 이름을 고르지 않은 관리자
    if (!sameAsLast && MATCH_ACTIVE.indexOf(p.state) >= 0) {
      var held = matchHolder_(old ? old.brand : brand, mover, picks);
      if (held) return dup(old ? old.brand : brand, held);
    }
    var tapped = old && old.state === '컨택 중', why = matchText_(p.reason, 300);
    if (p.state === '미성사' ? !tapped : tapped && p.state !== '컨택 중' && !(p.state === '취소' && String(old.updatedAt).slice(0, 10) === today)) return bad(tapped ? '컨택을 끝내려면 성사되지 않은 사유를 입력해 주십시오.' : '컨택 중인 건만 미성사로 저장할 수 있습니다.'); // 잘못 누른 건은 당일에만 취소
    if (p.state === '미성사' && ((dbCodes_().failReasons || []).indexOf(p.reasonType) < 0 || why.replace(/[^0-9A-Za-z가-힣]/g, '').length < 5)) return bad('사유 구분을 고르고, 구체적인 내용을 다섯 글자 이상 입력해 주십시오.');
    var rec = old ? stripRow_(old) : { group: p.group, who: who, brand: brand, item: p.item, region: Number(p.region), owner: '', reason: '' };
    rec.state = p.state;
    if (p.state === '컨택 중') { if (old && old.state === '컨택 중') return { ok: true }; } // 이미 컨택 중이면 그대로
    if (MATCH_ACTIVE.indexOf(p.state) >= 0) rec.owner = mover;
    if (p.state === '미성사') rec.reason = p.reasonType + ' | ' + why;
    matchWrite_('matchPicks', rec, old, user, [rec.brand, matchItemName_(rec.item) || rec.item, MATCH_REGIONS[rec.region], rec.state].concat(rec.state === '미성사' ? rec.reason : []).join(' · '));
    return { ok: true };
  }
}

// ---- 추천 브랜드: 매칭_추천 시트에 미리 넣어 둔 목록을 읽음(외부 AI 호출 없음). 겹치는 브랜드는 화면에서 뺌 ----
function matchSuggest_(p) {
  var cat = matchCatKey_(p.cat), r = Number(p.region), items = matchItems_(cat), out = {}, asOf = '';
  if (!items.length || !(r >= 0 && r < MATCH_REGIONS.length)) return { ok: false, error: 'invalid', message: '카테고리와 권역을 다시 선택해 주십시오.' };
  readTable_('matchIdeas').forEach(function (x) {
    var k = matchItemKey_(x.item);
    if (x.area !== MATCH_REGIONS[r] || items.indexOf(k) < 0) return;
    var nm = matchItemName_(k), list = out[nm] = out[nm] || [], seen = {};
    list.forEach(function (y) { seen[brandKey_(y.b)] = 1; });
    String(x.list || '').split('\n').forEach(function (s) { var n = s.indexOf('|'), b = matchText_(n < 0 ? s : s.slice(0, n), 40), bk = brandKey_(b); if (bk && !seen[bk]) { seen[bk] = 1; list.push({ b: b, why: n < 0 ? '' : matchText_(s.slice(n + 1), 40) }); } });
    if (list.length && String(x.asOf) > asOf) asOf = String(x.asOf);
  });
  return { ok: true, items: out, asOf: asOf };
}

// ---- 톱 10 브랜드: 품목 × 권역(또는 나라)별 종합(o)·인지도(a)·매출(m) 순위 ----
// 칸마다 근거 구분(k): 'doc' 출처가 있는 자료, 'man' 담당자가 정한 순위, 'ai' AI 추정
var MATCH_NATIONS = { 2: ['중국', '대만', '홍콩'], 3: ['인도네시아', '태국', '베트남', '필리핀', '말레이시아', '싱가포르'], 4: ['미국', '캐나다'], 5: ['영국', '프랑스', '독일', '호주', '인도', '아랍에미리트', '멕시코', '브라질'] };
var MATCH_TOP_KEYS = { o: '종합', a: '인지도', m: '매출' };
function matchTopArea_(v) {
  if (MATCH_REGIONS.indexOf(v) >= 0) return v;
  return Object.keys(MATCH_NATIONS).some(function (r) { return MATCH_NATIONS[r].indexOf(v) >= 0; }) ? v : '';
}
function matchTopParse_(s) { var x = {}; try { x = JSON.parse(s || '{}') || {}; } catch (e) {} return { o: x.o || [], a: x.a || [], m: x.m || [], off: x.off || [] }; }
function matchTopRow_(rows, item, area) { return rows.filter(function (r) { return matchItemKey_(r.item) === item && r.area === area; })[0]; }
function matchTopGet_(p) {
  if (p.all) return { ok: true, all: readTable_('matchTop').map(function (r) { var k = matchItemKey_(r.item), l = matchTopParse_(r.list); l.asOf = r.asOf; return { i: k && matchItemName_(k), a: r.area, l: l }; }).filter(function (x) { return x.i; }) };
  var area = matchTopArea_(p.area), one = p.item ? matchOpenItem_(p.item) : '', items = one ? [one] : matchItems_(matchCatKey_(p.cat)), rows = readTable_('matchTop'), out = {};
  if (!area || !items.length) return { ok: false, error: 'invalid', message: '품목과 권역을 다시 선택해 주십시오.' };
  items.forEach(function (i) { var r = matchTopRow_(rows, i, area); if (r) { var l = matchTopParse_(r.list); l.asOf = r.asOf; out[matchItemName_(i)] = l; } });
  return { ok: true, area: area, lists: out };
}
function matchTopWrite_(item, area, user, asOf, change, what) {
  return withLock_(function () {
    var row = matchTopRow_(readTable_('matchTop'), item, area), l = change(matchTopParse_(row && row.list));
    if (l.error) return l;
    matchWrite_('matchTop', { item: item, area: area, list: JSON.stringify(l), asOf: asOf || (row ? row.asOf : '') }, row, user, matchItemName_(item) + ' · ' + area + ' · ' + what);
    return { ok: true };
  }, true);
}
function matchTopSave_(p, user) {
  var bad = function (m) { return { ok: false, error: 'invalid', message: m }; }, item = matchOpenItem_(p.item), area = matchTopArea_(p.area), b = matchText_(p.brand, 40), k = brandKey_(b), res;
  if (!item || !area) return bad('품목과 권역을 다시 선택해 주십시오.');
  var not = function (x) { return brandKey_(x.b || x) !== k; };
  if (!k) return bad('브랜드명을 입력해 주십시오.');
  else if (p.op === 'set') {
    var rank = Number(p.rank), basis = MATCH_TOP_KEYS[p.basis] ? p.basis : '', url = String(p.u || '').trim(), was = brandKey_(p.was || '');
    if (!basis || !(rank >= 1 && rank <= 10)) return bad('기준과 순위를 선택해 주십시오.');
    if (url && !/^https?:\/\/[^\s"'<>]+$/i.test(url)) return bad('출처 주소는 http 또는 https로 시작해야 합니다.');
    if (url && !matchText_(p.t, 100)) return bad('출처 제목을 입력해 주십시오.');
    var rec = { b: b, why: matchText_(p.why, 80), k: url ? 'doc' : 'man' };
    if (url) { rec.t = matchText_(p.t, 100); rec.u = url.slice(0, 500); rec.y = matchText_(p.y, 20); }
    res = matchTopWrite_(item, area, user, '', function (l) { l[basis] = l[basis].filter(function (x) { return not(x) && brandKey_(x.b) !== was; }); l[basis].splice(rank - 1, 0, rec); l[basis] = l[basis].slice(0, 10); l.off = l.off.filter(not); return l; }, MATCH_TOP_KEYS[basis] + ' ' + rank + '위 ' + b);
  } else if (p.op === 'off') res = matchTopWrite_(item, area, user, '', function (l) { var rec = { b: b }; Object.keys(MATCH_TOP_KEYS).forEach(function (x) { l[x].forEach(function (y, n) { if (!not(y)) rec[x] = [n, y]; }); l[x] = l[x].filter(not); }); l.off = l.off.filter(not).concat(rec); return l; }, b + ' 제외');
  else if (p.op === 'on') res = matchTopWrite_(item, area, user, '', function (l) { var rec = l.off.filter(function (x) { return !not(x); })[0] || {}; Object.keys(MATCH_TOP_KEYS).forEach(function (x) { if (rec[x] && l[x].every(not)) { l[x].splice(rec[x][0], 0, rec[x][1]); l[x] = l[x].slice(0, 10); } }); l.off = l.off.filter(not); return l; }, b + ' 제외 취소');
  else return bad('알 수 없는 요청입니다.');
  return res.ok ? matchTopGet_({ item: p.item, area: area }) : res;
}
// ---- 자료 넣기(관리자): 미리 만든 파일의 브랜드·추천·톱 10·이전 계약을 시트에 추가. 이미 있는 줄은 바꾸지 않음 ----
var MATCH_IMPORT = {
  matchBrands: { name: '영업 브랜드', key: function (r) { return r.group && brandKey_(r.brand) ? r.group + '|' + brandKey_(r.brand) : ''; } },
  matchIdeas: { name: '추천 목록', key: function (r) { var k = matchItemKey_(r.item); return k && MATCH_REGIONS.indexOf(r.area) >= 0 && r.list ? k + '|' + r.area : ''; } },
  matchTop: { name: '톱 10', key: function (r) { var k = matchItemKey_(r.item); return k && matchTopArea_(r.area) && /^\{/.test(r.list) ? k + '|' + r.area : ''; } },
  dealHistory: { name: '이전 계약', keepId: true, key: function (r) { return /^DH-\d+$/.test(r.id) && r.group && r.brand ? r.id : ''; } },
};
function matchImport_(p, user) {
  var src = p.tables && typeof p.tables === 'object' ? p.tables : {}, keys = Object.keys(MATCH_IMPORT).filter(function (k) { return Array.isArray(src[k]); });
  if (!keys.length) return { ok: false, error: 'invalid', message: '브랜드 매칭 자료 파일이 아닙니다.' };
  if (keys.some(function (k) { return src[k].length > 3000; })) return { ok: false, error: 'too_many', message: '한 종류에 3,000줄까지 넣을 수 있습니다.' };
  return withLock_(function () {
    var out = keys.map(function (t) {
      var d = MATCH_IMPORT[t], cols = DB_TABLES[t].cols, rows = readTable_(t), seen = {}, add = [], res = { name: d.name, add: 0, same: 0, bad: 0 };
      rows.forEach(function (r) { var k = d.key(r); if (k) seen['$' + k] = 1; });
      var no = d.keepId ? 0 : Number(nextId_(t, {}, rows).slice(DB_TABLES[t].idPrefix.length + 1));
      src[t].forEach(function (x) {
        var r = {};
        cols.forEach(function (c) { var v = x && x[c.key]; v = v === undefined || v === null || typeof v === 'object' ? '' : v; r[c.key] = c.type === 'number' ? (v === '' || isNaN(Number(v)) ? '' : Number(v)) : String(v).slice(0, 20000); });
        var k = d.key(r); if (!k) { res.bad++; return; }
        if (seen['$' + k]) { res.same++; return; }
        seen['$' + k] = 1; if (!d.keepId) r.id = DB_TABLES[t].idPrefix + '-' + ('0000' + (no++)).slice(-5);
        if ('updatedBy' in r) { r.updatedBy = user; r.updatedAt = nowStamp_(); }
        add.push(recordToRow_(t, r));
      });
      res.add = add.length;
      if (add.length && !p.dry) {
        var sh = dbSpreadsheet_().getSheetByName(DB_TABLES[t].sheet), at = sh.getLastRow() + 1, lack = at + add.length - 1 - sh.getMaxRows();
        if (lack > 0) sh.insertRowsAfter(sh.getMaxRows(), lack);
        cols.forEach(function (c, j) { if (c.type !== 'number') sh.getRange(at, j + 1, add.length, 1).setNumberFormat('@'); });
        sh.getRange(at, 1, add.length, cols.length).setValues(add);
        appendLogs_([{ user: user, table: t, recordId: '', action: '추가', field: '', before: '', after: '자료 넣기 ' + add.length + '줄' }]);
      }
      return res;
    });
    return { ok: true, list: out };
  }, true);
}
function matchApi_(action, payload, user, isAdmin) {
  if (!matchAllowed_(user, isAdmin)) return MATCH_DENIED_;
  MATCH_TAX_MEMO_ = null;
  if (action === 'matchScreen') return { ok: true, html: HtmlService.createHtmlOutputFromFile('MatchView').getContent() }; // 탭을 열 때만 화면을 보냄
  if (action === 'matchData') return payload.quick ? matchQuick_(isAdmin) : matchData_(!!payload.fresh, isAdmin);
  if (action === 'matchSave') { var res = matchSave_(payload, user, isAdmin); return res.ok ? matchData_(false, isAdmin) : res; }
  if (action === 'matchTop') return matchTopGet_(payload);
  if (action === 'matchImport') return isAdmin ? matchImport_(payload, user) : { ok: false, error: 'forbidden', message: '자료 넣기는 관리자 모드에서만 할 수 있습니다.' };
  if (action === 'matchTopSave') return matchTopSave_(payload, user);
  return matchSuggest_(payload);
}
