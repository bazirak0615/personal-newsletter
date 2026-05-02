// ============================================================
// 개인 뉴스레터 자동 발송 시스템
// 365일 매일 오전 8:15(KST) 발송
// ============================================================

// ── 설정 ──
var CONFIG = {
  SENDER_EMAIL: 'your-email@example.com',
  RECIPIENT_EMAIL: 'your-email@example.com',
  SENDER_NAME: '모닝 브리핑',
  SUBJECT_PREFIX: '모닝 브리핑',
  TIMEZONE: 'Asia/Seoul',
  MER_BLOG_RSS: 'https://rss.blog.naver.com/ranto28',
  TARGET_COUNTS: {
    DOMESTIC: 8,
    GLOBAL: 6,
    STARTUP: 3,
    HEALTH: 2
  },

  // ── 운세 설정 ──
  FORTUNE: {
    BIRTH_DATE: '1990-01-01',       // 양력 생년월일
    GENDER: '남',
    SIJU_CANDIDATES: ['子시', '丑시'], // 시주 후보 (15:30~17:30 / 17:30~19:30)
    ZODIAC_SIGN: '양자리',
    CHINESE_ZODIAC: '쥐띠',
    CHINESE_ZODIAC_YEAR: '甲子',
    WEEK_START_DAY: 1                // 월요일 (0=일, 1=월)
  },

  // ── Gemini API 설정 ──
  GEMINI_API_KEY: 'YOUR_GEMINI_API_KEY_HERE',

  // ── GNews API 설정 (무료: 100건/일) ──
  // 발급: https://gnews.io 에서 무료 회원가입 후 API 키 복사
  GNEWS_API_KEY: 'YOUR_GNEWS_API_KEY_HERE',
  GNEWS_ENABLED: true  // false로 설정하면 RSS만 사용
};

// ── RSS 피드 소스 ──
var RSS_FEEDS = {
  DOMESTIC: [
    { name: '한국경제 경제', url: 'https://www.hankyung.com/feed/economy' },
    { name: '한국경제 증권', url: 'https://www.hankyung.com/feed/finance' },
    { name: '매일경제', url: 'https://www.mk.co.kr/rss/30000001/' },
    { name: '연합뉴스 경제', url: 'https://www.yonhapnewstv.co.kr/category/news/economy/feed/' },
    { name: '이데일리 증권', url: 'https://rss.edaily.co.kr/edaily_news.xml' },
    { name: '머니투데이', url: 'https://rss.mt.co.kr/mt_news.xml' }
  ],
  GLOBAL: [
    { name: '구글뉴스 나스닥', url: 'https://news.google.com/rss/search?q=%EB%82%98%EC%8A%A4%EB%8B%A5+%EC%A6%9D%EC%8B%9C+%EB%A7%88%EA%B0%90&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '구글뉴스 S&P500', url: 'https://news.google.com/rss/search?q=S%26P500+%EB%8B%A4%EC%9A%B0%EC%A1%B4%EC%8A%A4+%EC%A6%9D%EC%8B%9C&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '구글뉴스 연준금리', url: 'https://news.google.com/rss/search?q=%EC%97%B0%EC%A4%80+%EA%B8%88%EB%A6%AC+%ED%86%B5%ED%99%94%EC%A0%95%EC%B1%85&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '구글뉴스 월가', url: 'https://news.google.com/rss/search?q=%EC%9B%94%EA%B0%80+%EB%89%B4%EC%9A%95%EC%A6%9D%EC%8B%9C+%EC%84%A0%EB%AC%BC&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '구글뉴스 환율', url: 'https://news.google.com/rss/search?q=%EC%9B%90%EB%8B%AC%EB%9F%AC+%ED%99%98%EC%9C%A8+%EC%A0%84%EB%A7%9D&hl=ko&gl=KR&ceid=KR:ko' }
  ],
  STARTUP: [
    { name: '플래텀', url: 'https://platum.kr/feed' },
    { name: '스타트업 투자', url: 'https://news.google.com/rss/search?q=%EC%8A%A4%ED%83%80%ED%8A%B8%EC%97%85+%ED%88%AC%EC%9E%90%EC%9C%A0%EC%B9%98&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '스타트업 인수합병', url: 'https://news.google.com/rss/search?q=%EC%8A%A4%ED%83%80%ED%8A%B8%EC%97%85+%EC%9D%B8%EC%88%98&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '스타트업 서비스출시', url: 'https://news.google.com/rss/search?q=%EC%8A%A4%ED%83%80%ED%8A%B8%EC%97%85+%EC%B6%9C%EC%8B%9C&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '벤처 투자', url: 'https://news.google.com/rss/search?q=%EB%B2%A4%EC%B2%98+%ED%88%AC%EC%9E%90&hl=ko&gl=KR&ceid=KR:ko' },
    { name: '스타트업 협업', url: 'https://news.google.com/rss/search?q=%EC%8A%A4%ED%83%80%ED%8A%B8%EC%97%85+%ED%98%91%EC%97%85&hl=ko&gl=KR&ceid=KR:ko' }
  ],
  // HEALTH 피드는 getHealthFeeds_() 함수로 동적 생성
  HEALTH: []
};

// ── 오늘의 교양 RSS 소스 ──
// ★ 핵심 전략: 한국 주요 언론사의 칼럼/오피니언/문화 RSS를 직접 구독
//   → Google News 리다이렉트 URL 문제 없이, 실제 기사 URL로 본문 스크래핑 가능
function getEditorialFeeds_() {
  return [
    // ── 오피니언·칼럼 (사설·시론·기고·에세이 포함) ──
    { name: '한겨레 칼럼',     url: 'https://www.hani.co.kr/rss/opinion/' },
    { name: '경향 칼럼',       url: 'https://www.khan.co.kr/rss/rssdata/opinion_news.xml' },
    { name: '동아 칼럼',       url: 'https://rss.donga.com/editorials.xml' },
    { name: '한경 칼럼',       url: 'https://www.hankyung.com/feed/opinion' },
    // ── 문화·교양·생활 (서평·인문·에세이 비중 높음) ──
    { name: '한겨레 문화',     url: 'https://www.hani.co.kr/rss/culture/' },
    { name: '경향 문화',       url: 'https://www.khan.co.kr/rss/rssdata/culture_news.xml' },
    { name: '경향 생활',       url: 'https://www.khan.co.kr/rss/rssdata/life_news.xml' },
    { name: '동아 문화',       url: 'https://rss.donga.com/culture.xml' },
    { name: '동아 도서',       url: 'https://rss.donga.com/book.xml' },
    { name: '프레시안 문화',   url: 'https://www.pressian.com/api/v3/site/rss/section/69' },
  ];
}

// ── 운동·건강 RSS 소스 ──
// ★ 핵심 전략: "주제"가 아닌 "정보성 키워드"(방법·루틴·자세·팁)로 검색
//   → 홍보/부고/대회 뉴스가 아닌, 실생활 운동 정보가 검색됨
function getHealthFeeds_() {
  var base = 'https://news.google.com/rss/search?q=';
  var tail = '&hl=ko&gl=KR&ceid=KR:ko';
  function enc(q) {
    return encodeURIComponent(q).replace(/%20/g, '+');
  }
  return [
    { name: '근비대 방법',       url: base + enc('근비대 방법') + tail },
    { name: '홈트레이닝 루틴',   url: base + enc('홈트레이닝 루틴') + tail },
    { name: '스트레칭 방법',     url: base + enc('스트레칭 방법') + tail },
    { name: '자세교정 운동',     url: base + enc('자세교정 운동') + tail },
    { name: '부상방지 스트레칭', url: base + enc('부상방지 스트레칭') + tail },
    { name: '어깨운동 루틴',     url: base + enc('어깨운동 루틴') + tail },
    { name: '코어운동 방법',     url: base + enc('코어운동 방법') + tail },
    { name: '체지방 감량법',     url: base + enc('체지방 감량법') + tail },
  ];
}

// ── 운동·건강 기사 품질 필터 (홍보·부고·대회·교실 안내 제거) ──
function filterHealthArticles_(items) {
  var excludePatterns = [
    // 지자체·보건소·교실·강의 홍보
    /보건소/, /참여자\s*모집/, /교실\s*운영/, /교실\s*개최/, /교실\s*개설/,
    /강의\s*개설/, /강좌\s*개설/, /강의\s*개강/, /강좌\s*운영/,
    /강의\s*개최/, /강좌\s*개최/, /강연\s*개최/,
    /수강\s*신청/, /참가\s*신청/, /접수\s*안내/, /모집\s*안내/, /~\s*\d/, /개강/,
    // 교육기관·학원·양성과정 홍보
    /전문가\s*양성/, /지도자\s*양성/, /트레이너\s*양성/, /강사\s*양성/,
    /학원/, /과학원/, /계열/, /학과/, /입학/, /수강생/,
    // 실제 부고·사건 뉴스 ("사망 위험 감소" 같은 건강 정보는 통과)
    /숨지/, /별세/, /부고/, /돌연사/, /심정지/,
    /추락/, /충돌/,
    // 경기 결과 뉴스 (선수의 운동 노하우 공유는 통과)
    /선수권/, /올림픽/, /경기\s*결과/,
    /우승/, /준우승/, /챔피언/,
    // 연예 가십
    /비키니/, /화보/, /셀럽/,
    // 제품 광고
    /할인/, /쿠폰/, /프로모션/
  ];
  var result = [];
  for (var i = 0; i < items.length; i++) {
    var title = items[i].title;
    var excluded = false;
    for (var p = 0; p < excludePatterns.length; p++) {
      if (excludePatterns[p].test(title)) { excluded = true; break; }
    }
    if (!excluded) {
      result.push(items[i]);
    } else {
      Logger.log('건강 기사 제외: ' + title);
    }
  }
  return result;
}

// ── 오늘의 교양 테스트 함수 (GAS 에디터에서 직접 실행) ──
function testEditorial() {
  Logger.log('========== 오늘의 교양 테스트 ==========');

  // 1단계: 각 피드별 수집 테스트
  var feeds = getEditorialFeeds_();
  Logger.log('피드 수: ' + feeds.length);
  var totalItems = 0;
  var workingFeeds = 0;

  for (var i = 0; i < feeds.length; i++) {
    Logger.log('--- [' + feeds[i].name + '] ---');
    try {
      var items = fetchEditorialRSS_(feeds[i].url, feeds[i].name);
      Logger.log('수집: ' + items.length + '건');
      if (items.length > 0) workingFeeds++;
      totalItems += items.length;
      for (var j = 0; j < Math.min(3, items.length); j++) {
        var qPass = isEditorialQuality_(items[j].title);
        var uPass = isValidEditorialUrl_(items[j].link);
        var score = getEditorialScore_(items[j].title);
        var isGN = items[j].link && items[j].link.indexOf('news.google.com') >= 0;
        Logger.log('  ' + (qPass && uPass ? '✓' : '✗') + ' [' + score + '점] ' + items[j].title);
        Logger.log('    URL: ' + (items[j].link || '없음').substring(0, 80) + (isGN ? ' ⚠️Google뉴스' : ''));
        Logger.log('    본문: ' + (items[j].description || '').length + '자');
      }
    } catch (e) {
      Logger.log('오류: ' + e.message);
    }
  }
  Logger.log('--- 작동 피드: ' + workingFeeds + '/' + feeds.length + ', 전체 수집: ' + totalItems + '건 ---');

  // 2단계: 최종 콘텐츠 선택 테스트
  Logger.log('========== 최종 콘텐츠 선택 ==========');
  var result = fetchEditorialContent_();
  if (result) {
    Logger.log('✓ 제목: ' + result.title);
    Logger.log('  출처: ' + result.source);
    Logger.log('  카테고리: ' + result.category);
    Logger.log('  본문 길이: ' + (result.content || '').length + '자');
    Logger.log('  링크: ' + result.link);
    Logger.log('  링크 유형: ' + (result.link && result.link.indexOf('news.google.com') >= 0 ? '⚠️ Google News (스크래핑 불가)' : '✓ 직접 URL (스크래핑 가능)'));
    Logger.log('  첫 100자: ' + (result.content || '').replace(/<[^>]*>/g, '').substring(0, 100));
  } else {
    Logger.log('✗ 교양 콘텐츠를 찾지 못함');
  }
}

// ============================================================
// GNews API — 카테고리별 검색 쿼리
// ============================================================
var GNEWS_QUERIES = {
  DOMESTIC: [
    { q: '코스피 증시' },
    { q: '코스닥 증시' },
    { q: '한국 경제 환율' }
  ],
  GLOBAL: [
    { q: '나스닥 다우존스' },
    { q: '월가 증시' },
    { q: '연준 금리' }
  ],
  STARTUP: [
    { q: '스타트업 투자유치' },
    { q: '벤처 투자' }
  ],
  HEALTH: [
    { q: '근력운동 방법' },
    { q: '스트레칭 루틴' }
  ]
};

// ============================================================
// GNews API 뉴스 수집 (-24시간 필터)
// ============================================================
function fetchGNews_(category) {
  if (!CONFIG.GNEWS_ENABLED || !CONFIG.GNEWS_API_KEY) return [];

  var queries = GNEWS_QUERIES[category] || [];
  var allItems = [];
  var now = new Date();
  var from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  var fromStr = from.toISOString().replace(/\.\d{3}Z$/, 'Z'); // GNews 형식

  for (var q = 0; q < queries.length; q++) {
    try {
      var url = 'https://gnews.io/api/v4/search'
        + '?q=' + encodeURIComponent(queries[q].q)
        + '&lang=ko&country=kr'
        + '&from=' + fromStr
        + '&sortby=publishedAt'
        + '&max=10'
        + '&apikey=' + CONFIG.GNEWS_API_KEY;

      var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      if (response.getResponseCode() !== 200) {
        Logger.log('GNews API 오류 [' + category + ']: HTTP ' + response.getResponseCode());
        continue;
      }

      var json = JSON.parse(response.getContentText());
      var articles = json.articles || [];

      for (var i = 0; i < articles.length; i++) {
        var a = articles[i];
        allItems.push({
          title: cleanText_(a.title || ''),
          link: a.url || '',
          pubDate: new Date(a.publishedAt),
          source: (a.source && a.source.name) ? ('GNews·' + a.source.name) : 'GNews'
        });
      }

      Logger.log('GNews [' + category + '] "' + queries[q].q.substring(0, 20) + '...": ' + articles.length + '건');
    } catch (e) {
      Logger.log('GNews 수집 오류 [' + category + ']: ' + e.message);
    }
  }

  return allItems;
}

// ── 2025~2027 한국 공휴일 (참고용) ──
var KOREAN_HOLIDAYS = [
  '2025-01-01','2025-01-28','2025-01-29','2025-01-30','2025-03-01',
  '2025-05-05','2025-05-06','2025-06-06','2025-08-15','2025-10-03',
  '2025-10-05','2025-10-06','2025-10-07','2025-10-09','2025-12-25',
  '2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-03-01',
  '2026-03-02','2026-05-05','2026-05-24','2026-06-06','2026-08-15',
  '2026-08-17','2026-09-24','2026-09-25','2026-09-26','2026-10-03',
  '2026-10-05','2026-10-09','2026-12-25',
  '2027-01-01','2027-02-05','2027-02-06','2027-02-07','2027-02-08',
  '2027-03-01','2027-05-05','2027-05-13','2027-06-06','2027-06-07',
  '2027-08-15','2027-08-16','2027-09-14','2027-09-15','2027-09-16',
  '2027-10-03','2027-10-04','2027-10-09','2027-10-11','2027-12-25',
  '2027-12-27'
];


// ============================================================
// 메인 함수 - 365일 매일 실행
// ============================================================
function main() {
  var now = new Date();
  var koreaTime = getKoreaTime(now);

  Logger.log('실행 시각(KST): ' + koreaTime.toLocaleString());

  try {
    // 1. 뉴스 수집 & 선별
    var todayNews = collectAllNews_();
    var selectedNews = selectTopNews_(todayNews);

    // 2. 시장 지수 데이터
    var marketData = fetchMarketData_();

    // 3. 메르 블로그 최신 글
    var merBlog = fetchMerBlog_();

    // 4. 오늘의 교양 콘텐츠
    var editorialContent = fetchEditorialContent_();

    // 5. 운세 데이터 수집
    var fortuneData = fetchFortuneData_(koreaTime);

    // 6. 발송
    sendNewsletter_(selectedNews, koreaTime, marketData, merBlog, editorialContent, fortuneData);

    // 7. 발송 이력 저장 (다음날 중복 방지)
    var sentTitles = [];
    var cats = ['DOMESTIC', 'GLOBAL', 'STARTUP', 'HEALTH'];
    for (var i = 0; i < cats.length; i++) {
      var items = selectedNews[cats[i]] || [];
      for (var j = 0; j < items.length; j++) {
        sentTitles.push(items[j].title);
      }
    }
    saveSentHistory_(sentTitles);
    Logger.log('발송 이력 저장: ' + sentTitles.length + '건');

    Logger.log('뉴스레터 발송 완료!');
  } catch (e) {
    Logger.log('★ main() 치명적 오류: ' + e.message + '\n' + e.stack);
    // 실패 알림 이메일 발송
    try {
      GmailApp.sendEmail(
        CONFIG.RECIPIENT_EMAIL,
        '⚠️ 모닝 브리핑 발송 실패 (' + formatDate(koreaTime) + ')',
        '모닝 브리핑 자동 발송 중 오류가 발생했습니다.\n\n'
        + '시각: ' + koreaTime.toLocaleString() + '\n'
        + '오류: ' + e.message + '\n'
        + '스택: ' + (e.stack || '없음')
      );
    } catch (mailErr) {
      Logger.log('오류 알림 이메일도 실패: ' + mailErr.message);
    }
  }
}


// ============================================================
// 유틸리티
// ============================================================
function getKoreaTime(date) {
  return new Date(date.toLocaleString('en-US', { timeZone: CONFIG.TIMEZONE }));
}

function formatDate(date) {
  var y = date.getFullYear();
  var m = ('0' + (date.getMonth() + 1)).slice(-2);
  var d = ('0' + date.getDate()).slice(-2);
  return y + '-' + m + '-' + d;
}

function formatDateKorean_(date) {
  return date.getFullYear() + '년 ' + (date.getMonth() + 1) + '월 ' + date.getDate() + '일';
}

function formatNumber_(num, decimals) {
  if (num === null || num === undefined || isNaN(num)) return '-';
  decimals = decimals || 2;
  var parts = num.toFixed(decimals).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function escapeHtml_(text) {
  if (!text) return '';
  return text.replace(/&/g, '&amp;')
             .replace(/</g, '&lt;')
             .replace(/>/g, '&gt;')
             .replace(/"/g, '&quot;');
}

function cleanText_(text) {
  if (!text) return '';
  text = text.replace(/<[^>]*>/g, '');
  text = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
             .replace(/&quot;/g, '"').replace(/&#0*34;/g, '"')
             .replace(/&#39;/g, "'").replace(/&#0*39;/g, "'")
             .replace(/&nbsp;/g, ' ');
  text = text.replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '');
  return text.trim();
}


// ============================================================
// 시장 지수 데이터 (국내: 네이버 금융 / 해외: Yahoo Finance)
// ============================================================
function fetchMarketData_() {
  var result = { domestic: [], global: [] };

  // 국내 증시: 네이버 금융 API (실시간 반영, 전일 종가 정확)
  var domesticSymbols = [
    { name: 'KOSPI', code: 'KOSPI' },
    { name: 'KOSDAQ', code: 'KOSDAQ' }
  ];

  for (var i = 0; i < domesticSymbols.length; i++) {
    var data = fetchNaverIndex_(domesticSymbols[i].code, domesticSymbols[i].name);
    if (data) result.domestic.push(data);
  }

  // 해외 증시: Yahoo Finance
  var globalSymbols = [
    { name: 'S&P500', symbol: '%5EGSPC' },
    { name: 'NASDAQ', symbol: '%5EIXIC' },
    { name: 'SOX', symbol: '%5ESOX' },
    { name: 'Nikkei225', symbol: '%5EN225' }
  ];

  for (var i = 0; i < globalSymbols.length; i++) {
    var data = fetchSingleIndex_(globalSymbols[i].symbol, globalSymbols[i].name);
    if (data) result.global.push(data);
  }

  return result;
}

// 네이버 금융 일별 시세에서 국내 지수 데이터 가져오기
// (실시간 페이지는 장 시작 전 변동률이 0으로 나오므로, 일별 시세에서 마지막 2개 거래일 종가로 직접 계산)
function fetchNaverIndex_(code, name) {
  try {
    var url = 'https://finance.naver.com/sise/sise_index_day.naver?code=' + code + '&page=1';
    var response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (response.getResponseCode() !== 200) {
      Logger.log('[' + name + '] 네이버 금융 일별시세 오류: ' + response.getResponseCode());
      return null;
    }

    var html = response.getContentText();

    // 일별 시세 테이블에서 종가 추출 (날짜 행마다 td.number_1에 종가가 있음)
    // 행 패턴: <td ...>YYYY.MM.DD</td> ... <td class="number_1">종가</td>
    var rowRegex = /<td[^>]*>(\d{4}\.\d{2}\.\d{2})<\/td>[\s\S]*?<td[^>]*class="number_1"[^>]*>([0-9,\.]+)<\/td>/g;
    var closes = [];
    var m;
    while ((m = rowRegex.exec(html)) !== null) {
      var closeVal = parseFloat(m[2].replace(/,/g, ''));
      if (!isNaN(closeVal) && closeVal > 0) {
        closes.push({ date: m[1], close: closeVal });
      }
      if (closes.length >= 2) break;
    }

    if (closes.length < 2) {
      Logger.log('[' + name + '] 일별 시세 파싱 실패 (수집 ' + closes.length + '건)');
      return null;
    }

    var price = closes[0].close;        // 전일 종가
    var prevClose = closes[1].close;    // 전전일 종가
    var change = price - prevClose;
    var changePct = prevClose !== 0 ? (change / prevClose) * 100 : 0;

    Logger.log('[' + name + '] 네이버 일별시세: ' + closes[1].date + ' ' + prevClose + ' → ' + closes[0].date + ' ' + price + ' (' + changePct.toFixed(2) + '%)');

    return {
      name: name,
      price: price,
      change: change,
      changePct: changePct,
      isDelayed: false
    };
  } catch (e) {
    Logger.log('[' + name + '] 네이버 금융 오류: ' + e.message);
    // 폴백: Yahoo Finance 시도
    Logger.log('[' + name + '] Yahoo Finance 폴백 시도');
    var yahooSymbol = code === 'KOSPI' ? '%5EKS11' : '%5EKQ11';
    return fetchSingleIndex_(yahooSymbol, name);
  }
}

function fetchSingleIndex_(symbol, name) {
  try {
    var url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + symbol + '?range=5d&interval=1d';
    var response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.getResponseCode() !== 200) {
      Logger.log('Market API ' + response.getResponseCode() + ' for ' + name);
      return null;
    }

    var json = JSON.parse(response.getContentText());
    if (!json.chart || !json.chart.result || !json.chart.result[0]) return null;
    var chartResult = json.chart.result[0];
    if (!chartResult.indicators || !chartResult.indicators.quote || !chartResult.indicators.quote[0]) return null;
    var closes = chartResult.indicators.quote[0].close;
    var timestamps = chartResult.timestamp || [];

    // null이 아닌 유효한 종가와 해당 타임스탬프를 함께 필터링
    var validCloses = [];
    var validTimestamps = [];
    for (var i = 0; i < closes.length; i++) {
      if (closes[i] !== null && closes[i] !== undefined) {
        validCloses.push(closes[i]);
        if (i < timestamps.length) validTimestamps.push(timestamps[i]);
      }
    }

    if (validCloses.length < 1) return null;

    // 타임스탬프 검증: 주말/공휴일은 stale이 정상이므로 재시도 없이 표시만
    var isStale = false;
    if (validTimestamps.length > 0) {
      var lastTimestamp = validTimestamps[validTimestamps.length - 1];
      var lastDataDate = new Date(lastTimestamp * 1000);
      var koreaToday = getKoreaTime(new Date());
      var koreaDataDate = getKoreaTime(lastDataDate);
      var diffDays = Math.floor((koreaToday - koreaDataDate) / (1000 * 60 * 60 * 24));

      // 주말(토/일)이면 stale은 정상 — 재시도 불필요
      var dayOfWeek = koreaToday.getDay(); // 0=일, 6=토
      var isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
      // 월요일 오전(장 개시 전)도 금요일 데이터가 정상
      var isMondayMorning = (dayOfWeek === 1 && koreaToday.getHours() < 16);

      if (diffDays >= 2 && !isWeekend && !isMondayMorning) {
        isStale = true;
        Logger.log('[' + name + '] 데이터 지연 감지: 최신=' + koreaDataDate.toLocaleDateString() + ', 오늘=' + koreaToday.toLocaleDateString());
      } else if (diffDays >= 2) {
        Logger.log('[' + name + '] 주말/월요일 — 마지막 거래일(' + koreaDataDate.toLocaleDateString() + ') 데이터 사용');
      } else {
        Logger.log('[' + name + '] 데이터 날짜 확인: ' + koreaDataDate.toLocaleDateString() + ' (정상)');
      }
    }

    var price = validCloses[validCloses.length - 1];

    var change = null;
    var changePct = null;
    if (validCloses.length >= 2) {
      var prevClose = validCloses[validCloses.length - 2];
      change = price - prevClose;
      changePct = (change / prevClose) * 100;
    }

    return {
      name: name,
      price: price,
      change: change,
      changePct: changePct,
      isDelayed: isStale
    };
  } catch (e) {
    Logger.log('Market data error [' + name + ']: ' + e.message);
    return null;
  }
}

function buildMarketIndexHtml_(indexData) {
  if (!indexData) return '';

  var priceStr = '<span style="font-weight:600;color:#333;">' + escapeHtml_(indexData.name) + '</span> '
               + '<span style="color:#333;">' + formatNumber_(indexData.price) + '</span>';

  // 전일 대비 데이터가 없으면 (주말 등) 종가만 표시
  if (indexData.change === null || indexData.changePct === null) {
    return priceStr;
  }

  var arrow, color;
  if (indexData.change > 0) {
    arrow = '&#9650;'; // ▲
    color = '#D32F2F'; // 빨강 = 상승 (한국식)
  } else if (indexData.change < 0) {
    arrow = '&#9660;'; // ▼
    color = '#1565C0'; // 파랑 = 하락
  } else {
    arrow = '-';
    color = '#757575';
  }

  var sign = indexData.change >= 0 ? '+' : '';
  var delayTag = indexData.isDelayed ? ' <span style="color:#FF8F00;font-size:11px;">(데이터 지연)</span>' : '';
  return priceStr + ' '
       + '<span style="color:' + color + ';font-weight:500;">('
       + arrow + formatNumber_(Math.abs(indexData.change)) + ', '
       + sign + indexData.changePct.toFixed(2) + '%)</span>' + delayTag;
}


// ============================================================
// 메르 블로그 최신 글 가져오기
// ============================================================
function fetchMerBlog_() {
  try {
    var response = UrlFetchApp.fetch(CONFIG.MER_BLOG_RSS, {
      muteHttpExceptions: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GoogleAppsScript)' }
    });

    if (response.getResponseCode() !== 200) {
      Logger.log('메르 블로그 RSS 오류: HTTP ' + response.getResponseCode());
      return null;
    }

    var xml = XmlService.parse(response.getContentText());
    var root = xml.getRootElement();
    var channel = root.getChild('channel');
    if (!channel) return null;

    var items = channel.getChildren('item');
    if (items.length === 0) return null;

    var latest = items[0];
    var title = cleanText_(latest.getChildText('title') || '');
    var link = latest.getChildText('link') || '';
    var description = latest.getChildText('description') || '';

    // RSS 본문 기본값
    var content = cleanText_(description);

    // 블로그 본문 직접 가져오기 (모바일 URL로 전문 접근)
    try {
      var mobileUrl = link.replace('://blog.naver.com/', '://m.blog.naver.com/');
      var blogResponse = UrlFetchApp.fetch(mobileUrl, {
        muteHttpExceptions: true,
        followRedirects: true,
        headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15' }
      });
      if (blogResponse.getResponseCode() === 200) {
        var blogHtml = blogResponse.getContentText();

        // 본문 시작 위치 찾기
        var bodyStart = -1;
        var startMarkers = ['se-main-container', 'postViewArea', '__viewer_content', 'post_ct', 'post-view'];
        for (var sm = 0; sm < startMarkers.length; sm++) {
          bodyStart = blogHtml.indexOf(startMarkers[sm]);
          if (bodyStart >= 0) {
            // ★ 핵심 수정: 마커 텍스트가 아닌, 해당 태그의 닫는 '>' 다음부터 시작
            var tagClose = blogHtml.indexOf('>', bodyStart);
            if (tagClose >= 0) {
              bodyStart = tagClose + 1;
            }
            break;
          }
        }

        if (bodyStart >= 0) {
          // 본문 끝 위치 찾기 (footer/comment/관련글 영역 전까지)
          // ★ 최소 2000자 이후부터 endMarker 탐색 (본문 중간 절단 방지)
          var bodyEnd = blogHtml.length;
          var minSearchOffset = bodyStart + 2000;
          var endMarkers = [
            'post_footer', 'comment_area', 'btn_area', 'wrap_comment',
            'class="aside"', 'id="comment"', 'post-btn', 'related-post',
            'class="writer"', 'class="_category"', 'class="another_category"',
            '"category_area"', '"buddy_area"', '"_related"'
          ];
          for (var em = 0; em < endMarkers.length; em++) {
            var eIdx = blogHtml.indexOf(endMarkers[em], minSearchOffset);
            if (eIdx > 0 && eIdx < bodyEnd) bodyEnd = eIdx;
          }

          var blogContent = cleanBlogHtml_(blogHtml.substring(bodyStart, bodyEnd));
          if (blogContent.length > 100) {
            content = blogContent;
          }
        }
      }
    } catch (blogErr) {
      Logger.log('블로그 직접 접근 실패, RSS 본문 사용: ' + blogErr.message);
    }

    // 최종 정리: URL, JSON, 네이버 UI 텍스트 제거
    // ★ HTML 엔티티 디코딩 먼저 (&#034; → " 등)
    content = content
      .replace(/&#0*34;/g, '"')
      .replace(/&#x0*22;/gi, '"')
      .replace(/&#0*39;/g, "'")
      .replace(/&#x0*27;/gi, "'");

    content = content
      .replace(/https?:\/\/[^\s]+/g, '')                           // 모든 URL 제거
      .replace(/\{["\'][^}]*["\']:[^}]*\}/g, '')                   // JSON 오브젝트 제거
      .replace(/\{"[^"]*":[^}]*\}/g, '')                           // JSON 추가 패턴
      .replace(/닫기/g, '').replace(/카테고리/g, '')                 // 네이버 UI 텍스트
      .replace(/이웃추가/g, '').replace(/공감/g, '')
      .replace(/댓글\s*\d*/g, '').replace(/공유하기/g, '')
      .replace(/본문\s*기타\s*기능/g, '')
      .replace(/블로그\s*카페/g, '')
      .replace(/이전\s*글\s*보기/g, '').replace(/다음\s*글\s*보기/g, '')   // 네비게이션
      .replace(/<[^>]*$/gm, '')                                    // 잘린 HTML 태그 잔해
      .replace(/<div[^>]*>/gi, '')                                 // div 태그 잔해
      .replace(/<\/div>/gi, '')                                    // 닫는 div 잔해
      .replace(/<[a-z][^>]*>/gi, '')                               // 기타 열린 HTML 태그
      .replace(/<\/[a-z]+>/gi, '')                                 // 기타 닫힌 HTML 태그
      .replace(/^\s*\d+\.\s*$/gm, '')                             // 숫자만 있는 줄 제거
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // teaser: 첫 문장 (마침표 기준, 최대 100자)
    var teaser = '';
    var firstDot = content.indexOf('.');
    if (firstDot > 0 && firstDot < 100) {
      teaser = content.substring(0, firstDot + 1);
    } else if (content.length > 80) {
      teaser = content.substring(0, 80) + '…';
    } else {
      teaser = content;
    }

    // 본문을 단락별로 HTML 변환
    var paragraphs = content.split(/\n{2,}/);
    var htmlContent = '';
    for (var p = 0; p < paragraphs.length; p++) {
      var para = paragraphs[p].trim();
      if (para && para.length > 1) {
        htmlContent += '<p style="margin:0 0 10px 0;">' + escapeHtml_(para).replace(/\n/g, '<br>') + '</p>';
      }
    }

    return {
      title: title,
      link: link,
      content: htmlContent,
      teaser: teaser
    };
  } catch (e) {
    Logger.log('메르 블로그 오류: ' + e.message);
    return null;
  }
}

// ── 네이버 블로그 전용 HTML 정리 ──
function cleanBlogHtml_(html) {
  if (!html) return '';

  // 1: 불필요한 HTML 블록 제거
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<button[\s\S]*?<\/button>/gi, '')
    .replace(/<a[^>]*class="[^"]*se-oglink[^"]*"[\s\S]*?<\/a>/gi, '')  // OG 링크 카드 제거
    .replace(/<div[^>]*class="[^"]*se-section-oglink[^"]*"[\s\S]*?<\/div>/gi, '')
    .replace(/<div[^>]*class="[^"]*another_category[^"]*"[\s\S]*?<\/div>/gi, '');

  // 2: HTML → 텍스트 변환
  html = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#0*34;/g, '"')
    .replace(/&#x0*22;/gi, '"');

  // 3: 잔여 HTML 태그·네이버 네비게이션 제거
  html = html
    .replace(/<[^>]*$/gm, '')                          // 잘린 HTML 태그 (예: <div class="td)
    .replace(/<div[^>]*>/gi, '')                        // 닫히지 않은 div 잔해
    .replace(/이전\s*글\s*보기/g, '')
    .replace(/다음\s*글\s*보기/g, '');

  // 4: 공백 정리
  return html
    .replace(/[ \t]+/g, ' ')
    .replace(/^ +/gm, '')
    .replace(/ +$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}


// ============================================================
// 오늘의 교양 — 테마 감지 (공휴일/절기 → 관련 기사 검색용)
// ★ 정의·백과사전식 설명이 아닌 관련 사설·칼럼·기고를 찾기 위한 테마 힌트
// ============================================================
function detectDateTheme_() {
  try {
    var now = new Date();
    var koreaTime = getKoreaTime(now);
    var todayStr = formatDate(koreaTime);
    var month = koreaTime.getMonth() + 1;
    var day = koreaTime.getDate();

    // 1순위: 공휴일 체크 (당일만, 대체공휴일·연휴 2일차 이후 제외)
    if (typeof HOLIDAY_DATES !== 'undefined' && HOLIDAY_DATES[todayStr]) {
      var holidayName = HOLIDAY_DATES[todayStr];
      // 전날도 같은 공휴일이면 이미 지난 이슈 → 스킵
      var yesterday = new Date(koreaTime);
      yesterday.setDate(yesterday.getDate() - 1);
      var yesterdayStr = formatDate(yesterday);
      var isFirstDay = !HOLIDAY_DATES[yesterdayStr] || HOLIDAY_DATES[yesterdayStr] !== holidayName;

      if (isFirstDay) {
        Logger.log('공휴일 테마 감지: ' + holidayName);
        return { name: holidayName, type: '공휴일' };
      } else {
        Logger.log('대체공휴일/연휴 후반 스킵: ' + holidayName + ' (' + todayStr + ')');
      }
    }

    // 2순위: 24절기 체크 (당일 + 다가오는 절기만, D+0~D+2 / 지난 절기 제외)
    if (typeof JEOLGI_DATA !== 'undefined') {
      for (var i = 0; i < JEOLGI_DATA.length; i++) {
        var jeolgi = JEOLGI_DATA[i];
        if (jeolgi.month === month) {
          var daysUntil = jeolgi.day - day;
          if (daysUntil >= 0 && daysUntil <= 2) {
            Logger.log('절기 테마 감지: ' + jeolgi.name + ' (D-' + daysUntil + ')');
            return { name: jeolgi.name, type: '절기', daysUntil: daysUntil };
          }
        }
      }
    }

    return null;  // 테마 없음 → 일반 RSS
  } catch (e) {
    Logger.log('테마 감지 오류: ' + e.message);
    return null;
  }
}

// ── 테마 기반 관련 기사 검색 (사설·칼럼·기고·인터뷰) ──
// ★ 정의가 아닌 실제 언론 기사를 검색하여 전문 제공
function fetchThemedEditorial_(themeName, themeType) {
  var queries = [];
  // 매체명을 키워드로 사용 (site: 연산자 대신)
  if (themeType === '공휴일') {
    queries = [
      themeName + ' 칼럼 에세이 의미',
      themeName + ' 중앙일보 한겨레 칼럼',
      themeName + ' 오늘날 사회 의미 -나무위키 -위키백과'
    ];
  } else {
    queries = [
      themeName + ' 절기 칼럼 에세이',
      themeName + ' 절기 음식 문화',
      themeName + ' 이야기 전통 -나무위키 -위키백과'
    ];
  }

  var allArticles = [];
  var themeExclude = ' -정치 -선거';
  for (var q = 0; q < queries.length; q++) {
    var feedUrl = 'https://news.google.com/rss/search?q='
      + encodeURIComponent(queries[q] + themeExclude).replace(/%20/g, '+')
      + '&hl=ko&gl=KR&ceid=KR:ko';
    try {
      var items = fetchEditorialRSS_(feedUrl, themeName);
      for (var i = 0; i < Math.min(5, items.length); i++) {
        items[i].category = themeType;
        allArticles.push(items[i]);
      }
    } catch (e) {
      Logger.log('테마 RSS 오류 [' + queries[q] + ']: ' + e.message);
    }
  }

  if (allArticles.length === 0) return null;

  // 품질 필터 (제목 + URL)
  var filtered = [];
  for (var f = 0; f < allArticles.length; f++) {
    if (isEditorialQuality_(allArticles[f].title) && isValidEditorialUrl_(allArticles[f].link)) {
      filtered.push(allArticles[f]);
    }
  }
  allArticles = filtered.length > 0 ? filtered : allArticles;

  // 중복 제거 & 최신순 정렬
  allArticles = removeDuplicates_(allArticles);
  allArticles.sort(function(a, b) { return b.pubDate - a.pubDate; });

  // 상위 기사 중 가장 충실한 본문 선택
  var bestArticle = null;
  var bestContent = '';

  for (var i = 0; i < Math.min(10, allArticles.length); i++) {
    var article = allArticles[i];
    if (!isValidEditorialUrl_(article.link)) continue;
    var content = article.description || '';

    // RSS 본문이 부족하면 페이지 스크래핑
    if (content.length < 200 && article.link) {
      try {
        var scraped = fetchArticleContent_(article.link);
        if (scraped && scraped.length > content.length) {
          content = scraped;
        }
      } catch (e) {}
    }

    if (content && content.length >= 100 && content.length > bestContent.length) {
      bestArticle = article;
      bestContent = content;
    }
    if (bestContent.length >= 300) break;
  }

  if (bestArticle && bestContent) {
    // 티저: 첫 문장
    var teaser = '';
    var firstDot = bestContent.indexOf('.');
    if (firstDot > 0 && firstDot < 100) {
      teaser = bestContent.substring(0, firstDot + 1);
    } else if (bestContent.length > 80) {
      teaser = bestContent.substring(0, 80) + '…';
    } else {
      teaser = bestContent;
    }

    // 본문 → HTML 변환
    var paragraphs = bestContent.split(/\n{2,}/);
    var htmlParts = [];
    for (var k = 0; k < paragraphs.length; k++) {
      var para = paragraphs[k].trim();
      if (para) htmlParts.push('<p style="margin:0 0 10px 0;">' + escapeHtml_(para).replace(/\n/g, '<br>') + '</p>');
    }

    Logger.log('테마 기사 선택: ' + bestArticle.title + ' (' + bestContent.length + '자)');
    return {
      title: bestArticle.title,
      link: bestArticle.link,
      source: bestArticle.source,
      category: themeName + ' · ' + themeType,
      content: htmlParts.join(''),
      teaser: teaser
    };
  }

  Logger.log('테마 기사 미발견 (' + themeName + '), 일반 RSS 폴백');
  return null;
}

// ── 교양 기사 품질 필터 (광고성·공연·이벤트·인포그래픽·순위·서적광고 등 제외) ──
function isEditorialQuality_(title) {
  if (!title) return false;
  var excludePatterns = [
    // 공연·엔터테인먼트
    /뮤지컬/, /연극/, /콘서트/, /공연/, /전시회/,
    /티켓/, /예매/, /할인/, /이벤트/, /입장권/,
    /개봉/, /박스오피스/, /영화제/, /시사회/,
    /광고/, /협찬/, /제공/, /페스티벌/,
    /오디션/, /캐스팅/, /출연진/,
    // 인포그래픽·순위·리스트형 콘텐츠
    /인포그래픽/, /\[인포\]/, /순위/, /랭킹/, /베스트셀러/,
    /TOP\s*\d+/i, /카드뉴스/, /포토뉴스/, /포토\]/, /화보/,
    /몇\s*위/, /\d+위/, /1위/, /종합.*순위/, /주간.*순위/,
    // 짧은·저품질 포맷
    /한\s*줄/, /짤/, /움짤/, /밈/, /떡밥/, /요약$/,
    // 서적·쇼핑 광고
    /국내도서/, /해외도서/, /eBook/, /교보문고/, /알라딘/,
    /YES24/, /인터파크.*도서/, /리디북스/, /밀리의\s*서재/,
    // 정치·선거
    /여당/, /야당/, /국회의원/, /대선\s*후보/, /총선/, /지선/,
    /당\s*대표/, /원내\s*대표/, /정당/, /국정감사/,
    /탄핵/, /규탄/, /파면/, /대정부\s*질문/,
    // 갈등·분쟁·시위 (단독 '갈등'은 에세이 제목에도 나오므로 복합 패턴만)
    /정치.*갈등/, /사회.*갈등/, /노사.*갈등/, /지역.*갈등/,
    /무력\s*분쟁/, /규탄\s*대회/, /시위/, /집회/,
    /혐오/, /차별\s*논란/,
    // 종교 갈등
    /종교.*갈등/, /교단.*분쟁/, /이단/,
    // 백과사전·정의형 콘텐츠
    /나무위키/, /위키백과/, /위키피디아/,
    /\(뜻\)/, /\(정의\)/, /란\s*무엇/, /이란\?$/,
    // 만평·만화 (읽을거리 아님)
    /\[만평\]/, /\[만화\]/,
    // 공지·홍보·행사·모집 (읽을거리가 아닌 안내문)
    /\[게시판\]/, /\[공지\]/, /\[안내\]/, /\[모집\]/, /\[알림\]/,
    /수강\s*신청/, /참가\s*신청/, /접수/, /모집\s*안내/,
    /대상\s*(교육|체험|프로그램)/, /~\s*\d/, /학년\s*대상/,
    /워크숍/, /세미나\s*개최/, /설명회/, /박람회/,
    // 신간·출간 홍보 (서평은 OK, 단순 출간 공지는 제외)
    /\[신간\]/, /출간\s*안내/, /출간\s*예정/
  ];
  for (var i = 0; i < excludePatterns.length; i++) {
    if (excludePatterns[i].test(title)) return false;
  }
  return true;
}

// ── 교양 기사 우선순위 점수 (칼럼·에세이·수필·기고 유형 우선) ──
function getEditorialScore_(title) {
  var score = 0;
  // 글 유형 키워드 (높은 가산점)
  var essayWords = ['칼럼', '에세이', '수필', '기고', '서평', '논평', '시론', '기고문', '산문'];
  for (var i = 0; i < essayWords.length; i++) {
    if (title.indexOf(essayWords[i]) >= 0) { score += 15; break; }
  }
  // 선호 섹션/주제 키워드 (중간 가산점)
  var topicWords = ['인문', '철학', '문학', '교양', '삶', '생각', '사유', '독서', '책', '문화', '예술', '역사', '고전', '산책', '여행', '일상'];
  for (var i = 0; i < topicWords.length; i++) {
    if (title.indexOf(topicWords[i]) >= 0) { score += 5; break; }
  }
  // 정치·시사 성격 기사 감점 (오피니언 피드에서 정치 칼럼 걸러내기)
  var penaltyWords = ['사설', '대통령', '정부', '국회', '여야', '정치', '외교', '안보', '선거', '총리', '장관', '의원', '북한', '미사일', '핵'];
  for (var i = 0; i < penaltyWords.length; i++) {
    if (title.indexOf(penaltyWords[i]) >= 0) { score -= 10; break; }
  }
  return score;
}

// ── URL 품질 필터 (서점·쇼핑·메인페이지 제외) ──
function isValidEditorialUrl_(url) {
  if (!url) return true;  // URL 없으면 통과 (절기/공휴일 콘텐츠)
  var blockedDomains = [
    'product.kyobobook.co.kr', 'www.kyobobook.co.kr', 'kyobobook.co.kr',
    'aladin.co.kr', 'yes24.com', 'interpark.com',
    'ridibooks.com', 'book.naver.com', 'books.google.com',
    'shopping.naver.com', 'smartstore.naver.com',
    'coupang.com', 'gmarket.co.kr', '11st.co.kr',
    'namu.wiki', 'ko.wikipedia.org', 'ko.dict.naver.com',
    'terms.naver.com', 'encykorea.aks.ac.kr'
  ];
  for (var i = 0; i < blockedDomains.length; i++) {
    if (url.indexOf(blockedDomains[i]) >= 0) return false;
  }
  // 메인페이지(경로 없음) 필터: "https://www.xxx.co.kr/" 형태
  var mainPagePattern = /^https?:\/\/[^\/]+\/?$/;
  if (mainPagePattern.test(url)) return false;
  return true;
}


// ============================================================
// 오늘의 교양 콘텐츠 가져오기
// ============================================================
function fetchEditorialContent_() {
  // ★ 1순위: 공휴일/절기 테마 관련 기사 검색 (사설·칼럼·기고)
  var theme = detectDateTheme_();
  if (theme) {
    var themedArticle = fetchThemedEditorial_(theme.name, theme.type);
    if (themedArticle) return themedArticle;
  }

  // ★ 2순위: 일반 RSS 피드에서 인문/교양 기사
  var allArticles = [];
  var editorialFeeds = getEditorialFeeds_();

  for (var i = 0; i < editorialFeeds.length; i++) {
    try {
      var feed = editorialFeeds[i];
      var items = fetchEditorialRSS_(feed.url, feed.name);
      Logger.log('교양 피드 [' + feed.name + ']: ' + items.length + '건');
      for (var j = 0; j < Math.min(5, items.length); j++) {
        items[j].category = feed.name;
        allArticles.push(items[j]);
      }
    } catch (e) {
      Logger.log('오늘의 교양 RSS 오류 [' + editorialFeeds[i].name + ']: ' + e.message);
    }
  }
  Logger.log('교양 기사 총 수집: ' + allArticles.length + '건');

  if (allArticles.length === 0) return null;

  // 품질 필터: 제목 + URL 기반 (광고·서점·쇼핑·메인페이지 제거)
  var filtered = [];
  for (var f = 0; f < allArticles.length; f++) {
    if (isEditorialQuality_(allArticles[f].title) && isValidEditorialUrl_(allArticles[f].link)) {
      filtered.push(allArticles[f]);
    } else {
      Logger.log('오늘의 교양 제외: ' + allArticles[f].title + ' [' + allArticles[f].link + ']');
    }
  }
  allArticles = filtered.length > 0 ? filtered : allArticles;

  // 중복 제거
  allArticles = removeDuplicates_(allArticles);

  // ★ 에세이·칼럼 우선 정렬 (제목에 칼럼/에세이/수필 등 포함된 글 먼저)
  allArticles.sort(function(a, b) {
    var scoreA = getEditorialScore_(a.title);
    var scoreB = getEditorialScore_(b.title);
    if (scoreB !== scoreA) return scoreB - scoreA;  // 점수 높은 순
    return b.pubDate - a.pubDate;  // 같으면 최신순
  });

  Logger.log('교양 필터 통과: ' + allArticles.length + '건, 상위 5건:');
  for (var d = 0; d < Math.min(5, allArticles.length); d++) {
    Logger.log('  [' + getEditorialScore_(allArticles[d].title) + '점] ' + allArticles[d].title);
  }

  // 상위 기사 중 본문이 있는 글 선택
  var bestArticle = null;
  var bestContent = '';
  var bestScore = -1;

  for (var i = 0; i < Math.min(15, allArticles.length); i++) {
    var article = allArticles[i];

    // Google News 리다이렉트 URL이면 실제 URL로 변환
    var articleLink = article.link;
    if (articleLink && articleLink.indexOf('news.google.com') >= 0) {
      articleLink = resolveGoogleNewsUrl_(articleLink);
      article.link = articleLink;  // 이메일에 표시될 링크도 업데이트
    }

    if (!isValidEditorialUrl_(articleLink)) continue;

    var content = article.description || '';

    // RSS 본문이 부족하면 실제 기사 페이지 스크래핑
    if (content.length < 200 && articleLink) {
      try {
        var scraped = fetchArticleContent_(articleLink);
        if (scraped && scraped.length > content.length) {
          content = scraped;
        }
      } catch (e) {
        Logger.log('스크래핑 실패 [' + articleLink.substring(0, 60) + ']: ' + e.message);
      }
    }

    // 점수 + 본문 길이로 종합 판단
    var titleScore = getEditorialScore_(article.title);
    var lengthScore = Math.min(content.length, 500) / 50;  // 0~10
    var totalScore = titleScore + lengthScore;

    if (content && content.length >= 50 && totalScore > bestScore) {
      bestArticle = article;
      bestContent = content;
      bestScore = totalScore;
    }

    // 높은 점수(에세이·칼럼) + 충분한 본문이면 바로 선택
    if (titleScore >= 15 && bestContent.length >= 200) break;
  }

  if (bestArticle && bestContent) {
    // ★ 전문 표시 — 글자 수 제한 없음 (이메일에서 전부 보여줌)

    // teaser: 첫 문장 (마침표 기준, 최대 100자)
    var teaser = '';
    var firstDot = bestContent.indexOf('.');
    if (firstDot > 0 && firstDot < 100) {
      teaser = bestContent.substring(0, firstDot + 1);
    } else if (bestContent.length > 80) {
      teaser = bestContent.substring(0, 80) + '…';
    } else {
      teaser = bestContent;
    }

    // 본문을 단락별로 HTML 변환
    var paragraphs = bestContent.split(/\n{2,}/);
    var htmlParts = [];
    for (var k = 0; k < paragraphs.length; k++) {
      var para = paragraphs[k].trim();
      if (para) htmlParts.push('<p style="margin:0 0 10px 0;">' + escapeHtml_(para).replace(/\n/g, '<br>') + '</p>');
    }
    return {
      title: bestArticle.title,
      link: bestArticle.link,
      source: bestArticle.source,
      category: bestArticle.category,
      content: htmlParts.join(''),
      teaser: teaser
    };
  }

  // 전문 스크래핑 실패 시에도 헤드라인+링크는 표시 (읽을거리 섹션 유지)
  if (allArticles.length > 0) {
    // URL 유효한 첫 번째 기사 선택
    for (var x = 0; x < allArticles.length; x++) {
      if (isValidEditorialUrl_(allArticles[x].link)) {
        var fallback = allArticles[x];
        var fbContent = fallback.description || '';
        Logger.log('오늘의 교양: 전문 부족, 헤드라인 표시 → ' + fallback.title);
        return {
          title: fallback.title,
          link: fallback.link,
          source: fallback.source,
          category: fallback.category,
          content: fbContent.length > 50 ? '<p style="margin:0 0 10px 0;">' + escapeHtml_(fbContent) + '</p>' : '',
          teaser: fbContent.length > 20 ? (fbContent.length > 80 ? fbContent.substring(0, 80) + '…' : fbContent) : ''
        };
      }
    }
  }
  Logger.log('오늘의 교양: 유효한 기사를 찾지 못함');
  return null;
}

// ── Google News 리다이렉트 URL → 실제 기사 URL 추출 ──
// Google News URL 경로에 base64로 인코딩된 실제 URL이 포함됨
function resolveGoogleNewsUrl_(gnUrl) {
  if (!gnUrl || gnUrl.indexOf('news.google.com') < 0) return gnUrl;

  // 1차: URL 경로에서 base64 디코딩으로 실제 URL 추출
  try {
    var articlesIdx = gnUrl.indexOf('/articles/');
    if (articlesIdx >= 0) {
      var encoded = gnUrl.substring(articlesIdx + '/articles/'.length);
      // 쿼리스트링 제거
      var qIdx = encoded.indexOf('?');
      if (qIdx >= 0) encoded = encoded.substring(0, qIdx);

      // base64url → standard base64
      encoded = encoded.replace(/-/g, '+').replace(/_/g, '/');
      while (encoded.length % 4 !== 0) encoded += '=';

      var decoded = Utilities.base64Decode(encoded);
      var text = Utilities.newBlob(decoded).getDataAsString('ISO-8859-1');

      // 디코딩된 바이트에서 http로 시작하는 URL 찾기
      var urlMatch = text.match(/https?:\/\/[a-zA-Z0-9._\-]+\.[a-zA-Z]{2,}[^\s\x00-\x1f\x7f-\x9f]*/);
      if (urlMatch) {
        var realUrl = urlMatch[0];
        // 제어문자/바이너리 잔여물 제거
        realUrl = realUrl.replace(/[\x00-\x1f\x7f-\x9f].*/g, '');
        // 닫는 따옴표나 꺽쇠 이후 잘라내기
        realUrl = realUrl.split(/['"<>\s]/)[0];
        if (realUrl.length > 15) {
          Logger.log('Google News URL 디코딩 성공: ' + realUrl.substring(0, 100));
          return realUrl;
        }
      }
    }
  } catch (e) {
    Logger.log('Google News URL 디코딩 실패: ' + e.message);
  }

  // 2차: HTTP 리다이렉트 추적
  try {
    var response = UrlFetchApp.fetch(gnUrl, {
      muteHttpExceptions: true,
      followRedirects: false,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    var code = response.getResponseCode();
    if (code >= 300 && code < 400) {
      var headers = response.getAllHeaders();
      var location = headers['Location'] || headers['location'];
      if (location && location.indexOf('news.google.com') < 0) {
        Logger.log('Google News URL 리다이렉트: ' + location.substring(0, 100));
        return location;
      }
    }
  } catch (e) {
    Logger.log('Google News URL 리다이렉트 실패: ' + e.message);
  }

  Logger.log('Google News URL 해석 불가: ' + gnUrl.substring(0, 80));
  return gnUrl;
}

function fetchArticleContent_(url) {
  // Google News 리다이렉트 URL이면 실제 URL로 변환
  if (url && url.indexOf('news.google.com') >= 0) {
    url = resolveGoogleNewsUrl_(url);
  }

  try {
    var response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      followRedirects: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.getResponseCode() !== 200) return '';

    var html = response.getContentText();

    // 스크립트/스타일 태그 선제거
    html = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    html = html.replace(/<style[\s\S]*?<\/style>/gi, '');

    // 주요 언론사 본문 패턴 시도
    var patterns = [
      /<article[^>]*>([\s\S]*?)<\/article>/i,
      /id="dic_area"[^>]*>([\s\S]*?)<\/div>/i,
      /id="newsct_article"[^>]*>([\s\S]*?)<\/div>/i,
      /class="article[_-]?body[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /id="article[_-]?body[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="article-text[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /id="articletxt"[^>]*>([\s\S]*?)<\/div>/i,
      /class="news[_-]?body[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="story[_-]?body[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="article_txt[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="article_view[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="art_txt[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="view_txt[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="article_content[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      /class="content[_-]?body[^"]*"[^>]*>([\s\S]*?)<\/div>/i
    ];

    var content = '';
    for (var p = 0; p < patterns.length; p++) {
      var match = html.match(patterns[p]);
      if (match && match[1].length > content.length) {
        content = match[1];
      }
    }

    if (!content) return '';

    return cleanArticleHtml_(content);
  } catch (e) {
    Logger.log('기사 본문 가져오기 실패: ' + e.message);
    return '';
  }
}


// ── 오늘의 교양 전용 RSS 파서 (본문 + 실제 URL 추출) ──
function fetchEditorialRSS_(feedUrl, sourceName) {
  var items = [];
  try {
    var response = UrlFetchApp.fetch(feedUrl, {
      muteHttpExceptions: true,
      followRedirects: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GoogleAppsScript)' }
    });

    if (response.getResponseCode() !== 200) return items;

    var xmlText = response.getContentText();
    var xml = XmlService.parse(xmlText);
    var root = xml.getRootElement();
    var ns = root.getNamespace();

    if (root.getName() === 'feed') {
      // Atom 형식 (한겨레 등)
      var entries = root.getChildren('entry', ns);
      for (var i = 0; i < entries.length && i < 10; i++) {
        var entry = entries[i];
        var title = getChildText_(entry, 'title', ns);
        var link = '';
        var linkEl = entry.getChild('link', ns);
        if (linkEl && linkEl.getAttribute('href')) {
          link = linkEl.getAttribute('href').getValue();
        }
        var pubDateStr = getChildText_(entry, 'published', ns) || getChildText_(entry, 'updated', ns);
        var contentText = getChildText_(entry, 'content', ns) || getChildText_(entry, 'summary', ns);

        items.push({
          title: cleanText_(title),
          link: link,
          pubDate: parseDate_(pubDateStr),
          source: sourceName,
          description: cleanArticleHtml_(contentText)
        });
      }
    } else {
      // RSS 2.0 형식
      var channel = root.getChild('channel');
      if (!channel) return items;

      // content:encoded 네임스페이스
      var contentNs = null;
      try { contentNs = root.getNamespace('content'); } catch(e) {}

      var entries = channel.getChildren('item');
      for (var i = 0; i < entries.length && i < 10; i++) {
        var item = entries[i];
        var title = cleanText_(item.getChildText('title') || '');
        var link = item.getChildText('link') || '';
        var pubDateStr = item.getChildText('pubDate') || '';
        var description = item.getChildText('description') || '';

        // content:encoded (전체 본문 포함 피드)
        var encoded = '';
        if (contentNs) {
          try { encoded = item.getChildText('encoded', contentNs) || ''; } catch(e) {}
        }

        // <source>언론사명</source> (있으면 출처명 추출)
        var sourceEl = item.getChild('source');
        var sourceFromTag = '';
        if (sourceEl) {
          sourceFromTag = sourceEl.getText() || '';
        }

        // 더 긴 콘텐츠 사용 (encoded > description)
        var bestContent = encoded.length > description.length ? encoded : description;

        // 출처 추출 (Google News: "제목 - 언론사" 형식)
        var finalSource = sourceFromTag || sourceName;
        var dashIdx = title.lastIndexOf(' - ');
        if (dashIdx > 0) {
          if (sourceFromTag) {
            title = title.substring(0, dashIdx).trim();
          } else {
            finalSource = title.substring(dashIdx + 3).trim();
            title = title.substring(0, dashIdx).trim();
          }
        }

        items.push({
          title: title,
          link: link,
          pubDate: parseDate_(pubDateStr),
          source: finalSource,
          description: cleanArticleHtml_(bestContent)
        });
      }
    }
  } catch (e) {
    Logger.log('오늘의 교양 RSS 파싱 오류 [' + sourceName + ']: ' + e.message);
  }

  return items;
}

// ── HTML 본문 정리 유틸리티 ──
function cleanArticleHtml_(html) {
  if (!html) return '';

  // 1단계: 불필요한 HTML 블록 제거
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<aside[\s\S]*?<\/aside>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<button[\s\S]*?<\/button>/gi, '');

  // 2단계: HTML → 텍스트 변환
  html = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // 특수 따옴표·부호 HTML 엔티티
    .replace(/&lsquo;/g, '\u2018')   // '
    .replace(/&rsquo;/g, '\u2019')   // '
    .replace(/&ldquo;/g, '\u201C')   // "
    .replace(/&rdquo;/g, '\u201D')   // "
    .replace(/&mdash;/g, '\u2014')   // —
    .replace(/&ndash;/g, '\u2013')   // –
    .replace(/&hellip;/g, '\u2026')  // …
    .replace(/&middot;/g, '\u00B7')  // ·
    .replace(/&bull;/g, '\u2022')    // •
    .replace(/&shy;/g, '')           // 소프트 하이픈 제거
    .replace(/&thinsp;/g, ' ')
    .replace(/&ensp;/g, ' ')
    .replace(/&emsp;/g, ' ')
    // 숫자 엔티티 (&#8216; = ', &#8217; = ', &#8220; = ", &#8221; = " 등)
    .replace(/&#(\d+);/g, function(m, n) { try { return String.fromCharCode(parseInt(n)); } catch(e) { return ''; } })
    .replace(/&#x([0-9a-fA-F]+);/g, function(m, h) { try { return String.fromCharCode(parseInt(h, 16)); } catch(e) { return ''; } });

  // 3단계: 뉴스 사이트 메타데이터·UI 요소 제거
  html = html
    // 날짜·등록 메타
    .replace(/입력\s*\d{4}[\.\-\/]\d{2}[\.\-\/]\d{2}[^\n]*/g, '')
    .replace(/수정\s*\d{4}[\.\-\/]\d{2}[\.\-\/]\d{2}[^\n]*/g, '')
    .replace(/등록\s*\d{4}[\.\-\/]\d{2}[\.\-\/]\d{2}[^\n]*/g, '')
    .replace(/발행\s*\d{4}[\.\-\/]\d{2}[\.\-\/]\d{2}[^\n]*/g, '')
    .replace(/지면\s*[A-Z]?\d+/g, '')
    // 네비게이션·브레드크럼 (한겨레 등: "본문문화문화일반")
    .replace(/^본문[^\n]{0,30}$/gm, '')
    .replace(/^문화[가-힣]{0,10}$/gm, '')
    .replace(/^사회[가-힣]{0,10}$/gm, '')
    .replace(/^경제[가-힣]{0,10}$/gm, '')
    .replace(/^정치[가-힣]{0,10}$/gm, '')
    .replace(/^국제[가-힣]{0,10}$/gm, '')
    // 오디오 플레이어 / 멀티미디어 잔해
    .replace(/기사를\s*읽어드립니다[^\n]*/g, '')
    .replace(/Your browser does not support[^\n]*/gi, '')
    .replace(/^\d+:\d{2}$/gm, '')
    // UI 요소 (뉴스 사이트 버튼·메뉴)
    .replace(/^글자\s*크기\s*조절$/gm, '')
    .replace(/기사\s*스크랩/g, '')
    .replace(/클린\s*뷰/g, '')
    .replace(/^프린트$/gm, '')
    .replace(/^공유$/gm, '')
    .replace(/^댓글$/gm, '')
    .replace(/^좋아요$/gm, '')
    .replace(/^싫어요$/gm, '')
    .replace(/^0$/gm, '')
    .replace(/^광고$/gm, '')
    .replace(/ADVERTISEMENT/gi, '')
    .replace(/-->/g, '')
    .replace(/ⓒ[^\n]*/g, '')
    // 기자 구독·SNS·공유 UI
    .replace(/기자를\s*구독[^\n]*/g, '')
    .replace(/구독\s*해보세요[^\n]*/g, '')
    .replace(/^구독$/gm, '')
    .replace(/^좋아요\s*\d*/gm, '')
    .replace(/^북마크$/gm, '')
    .replace(/^글씨\s*크기[^\n]*/gm, '')
    .replace(/^카카오톡[^\n]*/gm, '')
    .replace(/^페이스북[^\n]*/gm, '')
    .replace(/^트위터[^\n]*/gm, '')
    .replace(/^네이버[^\n]*/gm, '')
    .replace(/^밴드[^\n]*/gm, '')
    .replace(/^URL\s*복사[^\n]*/gm, '')
    .replace(/^기사\s*원문[^\n]*/gm, '')
    .replace(/^본문\s*듣기[^\n]*/gm, '')
    .replace(/^뉴스\s*듣기[^\n]*/gm, '')
    // 기자·특파원 크레딧 (단독 줄, 다양한 형식)
    .replace(/^[가-힣]{2,4}\s*기자$/gm, '')
    .replace(/^[가-힣]{2,4}\s+[가-힣]*\s*기자$/gm, '')
    .replace(/^[가-힣]{2,4}\s+[가-힣]*\s*특파원$/gm, '')
    .replace(/^[가-힣]{2,4}\s*특파원$/gm, '')
    .replace(/^[가-힣]{2,4}\s+[가-힣]*\s*(편집|수습)\s*기자$/gm, '')
    .replace(/^[가-힣]{2,4}\s*논설\s*위원$/gm, '')
    .replace(/^[가-힣]{2,4}\s*칼럼니스트$/gm, '')
    .replace(/^[가-힣]{2,4}\s+[가-힣]*\s*통신원$/gm, '')
    .replace(/^연출[가-힣]{2,4}기자$/gm, '')
    // 기자 이메일 (단독 줄)
    .replace(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]+$/gm, '');

  // 4단계: "관련 뉴스/기사" 이후 내용 모두 제거
  html = html.replace(/관련\s*뉴스[\s\S]*/i, '');
  html = html.replace(/관련\s*기사[\s\S]*/i, '');
  html = html.replace(/후속기사\s*원해요[\s\S]*/i, '');
  html = html.replace(/저작권자[\s\S]*/i, '');

  // 5단계: 공백 정리
  return html
    .replace(/[ \t]+/g, ' ')
    .replace(/^ +/gm, '')
    .replace(/ +$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}


// ============================================================
// 뉴스 수집
// ============================================================
function collectAllNews_() {
  var news = { DOMESTIC: [], GLOBAL: [], STARTUP: [], HEALTH: [] };
  var categories = ['DOMESTIC', 'GLOBAL', 'STARTUP', 'HEALTH'];

  for (var c = 0; c < categories.length; c++) {
    var category = categories[c];
    var targetCount = CONFIG.TARGET_COUNTS[category] || 5;

    // ── 1차: GNews API (-24시간 최신 뉴스) ──
    var apiItems = fetchGNews_(category);
    if (apiItems.length > 0) {
      news[category] = news[category].concat(apiItems);
      Logger.log('[' + category + '] GNews API: ' + apiItems.length + '건 수집');
    }

    // ── 2차: RSS 폴백 (API 결과가 목표 건수의 2배 미만이면 보충) ──
    if (news[category].length < targetCount * 2) {
      Logger.log('[' + category + '] RSS 보충 수집 시작 (현재 ' + news[category].length + '건, 목표 ' + targetCount + '건)');
      var feeds = (category === 'HEALTH') ? getHealthFeeds_() : RSS_FEEDS[category];

      for (var f = 0; f < feeds.length; f++) {
        try {
          var items = fetchRSS_(feeds[f].url, feeds[f].name);
          news[category] = news[category].concat(items);
        } catch (e) {
          Logger.log('RSS 수집 오류 [' + feeds[f].name + ']: ' + e.message);
        }
      }
    } else {
      Logger.log('[' + category + '] GNews API만으로 충분 (' + news[category].length + '건)');
    }

    // 국내 경제: 순수 해외 뉴스 + 스포츠 기사 필터링
    if (category === 'DOMESTIC') {
      news[category] = filterDomesticRelevant_(news[category]);
      news[category] = filterSportsArticles_(news[category]);
    }

    // 운동·건강: 홍보·부고·대회 기사 필터링
    if (category === 'HEALTH') {
      news[category] = filterHealthArticles_(news[category]);
    }

    news[category] = removeDuplicates_(news[category]);
    news[category].sort(function(a, b) { return b.pubDate - a.pubDate; });

    Logger.log('[' + category + '] 최종: ' + news[category].length + '건');
  }

  return news;
}

// ── 국내 경제 관련성 필터: 순수 해외 뉴스 제거 ──
function filterDomesticRelevant_(items) {
  // 순수 해외 이벤트 키워드 (이 키워드만 있고 국내 연관 키워드가 없으면 제외)
  var foreignOnlyPatterns = [
    /미군\s*\d*\s*명?\s*(사망|부상|중상|전사)/,
    /^이란[^]*공습/,
    /^미국[^]*폭격/,
    /^러시아[^]*침공/,
    /^우크라이나[^]*전투/,
    /나토\s*(NATO)?[^]*작전/i,
    /^트럼프[^]*(발언|트윗|주장|비난)/,
    /^바이든[^]*(발언|성명|서명)/,
    /중동\s*전쟁\s*(속보|상황)/,
    /펜타곤\s*(발표|성명|확인)/,
    /^이스라엘[^]*공격/
  ];

  // 국내 연관 키워드 (이것 중 하나라도 있으면 국내 관련으로 판단)
  var domesticKeywords = [
    '코스피', '코스닥', '한국', '국내', '원화', '환율', '삼성', 'SK', 'LG',
    '현대', '수출', '수입', '한은', '한국은행', '기재부', '증시', '영향',
    '충격', '전망', '우려', '주가', '기업', '산업', '시장', '투자',
    '경제', '유가', '원유', '금리', '채권', '펀드', '부동산',
    '대응', '정부', '대책', '피해', '리스크', '변동성'
  ];

  var result = [];
  for (var i = 0; i < items.length; i++) {
    var title = items[i].title;
    var isForeignOnly = false;

    // 순수 해외 패턴 매칭
    for (var p = 0; p < foreignOnlyPatterns.length; p++) {
      if (foreignOnlyPatterns[p].test(title)) {
        isForeignOnly = true;
        break;
      }
    }

    // 순수 해외 패턴에 매칭되더라도 국내 연관 키워드가 있으면 포함
    if (isForeignOnly) {
      var hasDomestic = false;
      for (var d = 0; d < domesticKeywords.length; d++) {
        if (title.indexOf(domesticKeywords[d]) >= 0) {
          hasDomestic = true;
          break;
        }
      }
      if (!hasDomestic) {
        Logger.log('국내 경제에서 제외 (해외 전용): ' + title);
        continue; // 제외
      }
    }

    result.push(items[i]);
  }

  return result;
}

// ── 스포츠 기사 필터: 국내 경제 섹션에서 스포츠 뉴스 제거 ──
function filterSportsArticles_(items) {
  var sportsPatterns = [
    // 축구
    /결승골/, /역전승/, /완패/, /대패/, /맨유/, /맨시티/, /리버풀/,
    /첼시/, /아스널/, /바르셀로나/, /레알마드리드/, /유벤투스/, /바이에른/,
    /PSG/, /프리미어리그/, /EPL/, /챔피언스리그/, /유로파리그/,
    /라리가/, /세리에A/, /분데스리가/, /리그앙/, /K리그/,
    /월드컵/, /AFC/, /A매치/, /국가대표.*축구/,
    /해트트릭/, /페널티킥/, /자책골/, /오프사이드/,
    /이적료/, /이적.*계약/, /득점왕/, /어시스트왕/,
    /팰리스/, /토트넘/, /뉴캐슬/, /에버턴/, /웨스트햄/,
    /브라이턴/, /풀럼/, /울버햄/, /본머스/, /노팅엄/,
    /세슈코/, /손흥민.*골/, /호날두/, /메시/,
    // 야구
    /홈런/, /삼진/, /타율/, /방어율/, /MLB/, /KBO/,
    /다저스/, /양키스/, /메이저리그/, /안타/, /볼넷/, /사사구/,
    /류현진/, /김하성/, /오타니/, /불펜/, /선발.*등판/,
    // 농구
    /NBA/, /KBL/, /덩크/, /리바운드/, /3점슛/,
    /레이커스/, /셀틱스/, /워리어스/,
    // 격투기·레슬링
    /UFC/, /파이터/, /MMA/, /녹아웃/, /TKO/, /판정승/, /판정패/,
    /체급/, /챔피언벨트/, /대전료/, /옥타곤/,
    // 골프
    /PGA/, /LPGA/, /버디/, /이글/, /보기/, /언더파/,
    // 기타 스포츠
    /올림픽.*메달/, /아시안게임/, /리그.*3위/, /리그.*순위/,
    /시즌.*승/, /시즌.*패/, /시즌.*경기/, /올\s*시즌.*리그/,
    /감독.*경질/, /감독.*선임/, /감독.*사퇴/,
    /선수.*부상/, /선수.*복귀/, /선수.*은퇴/,
    /유럽파.*에이스/, /에이스들의.*눈물/
  ];

  var result = [];
  for (var i = 0; i < items.length; i++) {
    var title = items[i].title;
    var isSports = false;

    for (var p = 0; p < sportsPatterns.length; p++) {
      if (sportsPatterns[p].test(title)) {
        isSports = true;
        break;
      }
    }

    if (isSports) {
      Logger.log('국내 경제에서 제외 (스포츠): ' + title);
      continue;
    }

    result.push(items[i]);
  }

  return result;
}

function fetchRSS_(feedUrl, sourceName) {
  var items = [];

  try {
    var response = UrlFetchApp.fetch(feedUrl, {
      muteHttpExceptions: true,
      followRedirects: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GoogleAppsScript)' }
    });

    if (response.getResponseCode() !== 200) return items;

    var content = response.getContentText();
    var xml = XmlService.parse(content);
    var root = xml.getRootElement();
    var namespace = root.getNamespace();

    if (root.getName() === 'feed') {
      // Atom
      var entries = root.getChildren('entry', namespace);
      for (var i = 0; i < entries.length && i < 15; i++) {
        var entry = entries[i];
        var title = getChildText_(entry, 'title', namespace);
        var link = '';
        var linkEl = entry.getChild('link', namespace);
        if (linkEl && linkEl.getAttribute('href')) {
          link = linkEl.getAttribute('href').getValue();
        }
        var pubDateStr = getChildText_(entry, 'published', namespace) || getChildText_(entry, 'updated', namespace);

        items.push({
          title: cleanText_(title),
          link: link,
          pubDate: parseDate_(pubDateStr),
          source: sourceName
        });
      }
    } else {
      // RSS 2.0
      var channel = root.getChild('channel');
      if (channel) {
        var entries = channel.getChildren('item');
        for (var i = 0; i < entries.length && i < 15; i++) {
          var item = entries[i];
          items.push({
            title: cleanText_(item.getChildText('title') || ''),
            link: item.getChildText('link') || '',
            pubDate: parseDate_(item.getChildText('pubDate') || ''),
            source: sourceName
          });
        }
      }
    }
  } catch (e) {
    Logger.log('RSS 파싱 오류 [' + sourceName + ']: ' + e.message);
  }

  return items;
}

function getChildText_(element, childName, namespace) {
  var child = namespace ? element.getChild(childName, namespace) : element.getChild(childName);
  return child ? child.getText() : '';
}

function parseDate_(dateStr) {
  if (!dateStr) return new Date(0);
  try { return new Date(dateStr); }
  catch (e) { return new Date(0); }
}


// ============================================================
// 발송 이력 관리 (이전에 보낸 기사 재발송 방지)
// ============================================================
function getSentHistory_() {
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty('SENT_HISTORY');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch (e) { return []; }
}

function saveSentHistory_(newTitles) {
  var props = PropertiesService.getScriptProperties();
  var history = getSentHistory_();
  var today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  for (var i = 0; i < newTitles.length; i++) {
    history.push({ title: newTitles[i], date: today });
  }
  // 최근 7일치만 보관 (약 100~150건)
  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  var cutoffStr = Utilities.formatDate(cutoff, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  history = history.filter(function(h) { return h.date >= cutoffStr; });
  props.setProperty('SENT_HISTORY', JSON.stringify(history));
}

function isAlreadySent_(title) {
  var history = getSentHistory_();
  for (var i = 0; i < history.length; i++) {
    if (isSimilar_(title, history[i].title)) return true;
  }
  return false;
}


// ============================================================
// 중복 제거 & 유사도 판별
// ============================================================
function removeDuplicates_(items) {
  var result = [];
  for (var i = 0; i < items.length; i++) {
    if (items[i].title.length <= 5) continue;
    var isDuplicate = false;
    for (var j = 0; j < result.length; j++) {
      if (isSimilar_(items[i].title, result[j].title)) {
        isDuplicate = true;
        break;
      }
    }
    if (!isDuplicate) result.push(items[i]);
  }
  return result;
}

function isSimilar_(title1, title2) {
  var words1 = extractKeywords_(title1);
  var words2 = extractKeywords_(title2);
  if (words1.length === 0 || words2.length === 0) return false;

  var overlap = 0;
  for (var i = 0; i < words1.length; i++) {
    for (var j = 0; j < words2.length; j++) {
      if (words1[i] === words2[j]) { overlap++; break; }
    }
  }

  var shorter = Math.min(words1.length, words2.length);
  return (overlap / shorter) >= 0.5;
}

function extractKeywords_(title) {
  var cleaned = title.replace(/[-\u2013\u2014\u00B7|…\[\]()\u201C\u201D\u2018\u2019\u300C\u300D\u300E\u300F:,."]/g, ' ');
  var words = cleaned.split(/\s+/);
  var stopWords = ['에서','으로','에게','부터','까지','이다','하는','있는','없는',
                   '대한','통한','위한','대해','관련','하며','에도','지만','이번'];
  var keywords = [];
  for (var i = 0; i < words.length; i++) {
    var w = words[i].trim();
    if (w.length >= 2 && stopWords.indexOf(w) === -1) keywords.push(w);
  }
  return keywords;
}


// ============================================================
// 뉴스 선별 (소스별 균등 배분 + 유사 기사 제거)
// ============================================================
function selectTopNews_(allNews) {
  var selected = {};
  var categories = ['DOMESTIC', 'GLOBAL', 'STARTUP', 'HEALTH'];

  for (var i = 0; i < categories.length; i++) {
    var cat = categories[i];
    var target = CONFIG.TARGET_COUNTS[cat];
    var items = allNews[cat] || [];

    var bySource = {};
    for (var j = 0; j < items.length; j++) {
      var src = items[j].source;
      if (!bySource[src]) bySource[src] = [];
      bySource[src].push(items[j]);
    }

    var sourceKeys = Object.keys(bySource);
    var result = [];
    var sourceIndex = {};
    for (var s = 0; s < sourceKeys.length; s++) {
      sourceIndex[sourceKeys[s]] = 0;
    }

    var maxRounds = 20;
    var round = 0;
    while (result.length < target && round < maxRounds) {
      var addedThisRound = false;
      for (var s = 0; s < sourceKeys.length; s++) {
        if (result.length >= target) break;
        var srcName = sourceKeys[s];
        var srcItems = bySource[srcName];
        var idx = sourceIndex[srcName];

        while (idx < srcItems.length) {
          var candidate = srcItems[idx];
          idx++;
          var isSim = false;
          for (var r = 0; r < result.length; r++) {
            if (isSimilar_(candidate.title, result[r].title)) { isSim = true; break; }
          }
          if (!isSim && !isAlreadySent_(candidate.title)) {
            result.push(candidate);
            sourceIndex[srcName] = idx;
            addedThisRound = true;
            break;
          }
        }
        sourceIndex[srcName] = idx;
      }
      if (!addedThisRound) break;
      round++;
    }

    selected[cat] = result;
  }

  return selected;
}


// ============================================================
// 이메일 발송
// ============================================================
function sendNewsletter_(selectedNews, koreaTime, marketData, merBlog, editorialContent, fortuneData) {
  var dateStr = formatDateKorean_(koreaTime);
  var dayOfWeek = ['일', '월', '화', '수', '목', '금', '토'][koreaTime.getDay()];
  var subject = CONFIG.SUBJECT_PREFIX + ' | ' + dateStr + ' (' + dayOfWeek + ')';

  var htmlBody = buildEmailHTML_(selectedNews, dateStr, dayOfWeek, marketData, merBlog, editorialContent, fortuneData);

  GmailApp.sendEmail(
    CONFIG.RECIPIENT_EMAIL,
    subject,
    '이 이메일은 HTML 형식입니다.',
    { htmlBody: htmlBody, name: CONFIG.SENDER_NAME }
  );
}


// ============================================================
// HTML 이메일 템플릿
// ============================================================
function buildEmailHTML_(news, dateStr, dayOfWeek, marketData, merBlog, editorialContent, fortuneData) {
  var totalCount = 0;
  var categories = ['DOMESTIC', 'GLOBAL', 'STARTUP', 'HEALTH'];
  for (var i = 0; i < categories.length; i++) {
    totalCount += (news[categories[i]] || []).length;
  }

  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>'
    + '<body style="margin:0;padding:0;background-color:#F5F5F5;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,\'Helvetica Neue\',Arial,sans-serif;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F5F5F5;">'
    + '<tr><td align="center" style="padding:24px 16px;">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">'

    // ── 헤더 ──
    + '<tr><td style="background:linear-gradient(135deg,#1A1A2E 0%,#16213E 50%,#0F3460 100%);padding:32px 32px 28px;">'
    + '<h1 style="margin:0 0 4px;font-size:24px;font-weight:700;color:#FFFFFF;letter-spacing:-0.5px;">모닝 브리핑</h1>'
    + '<p style="margin:0;font-size:14px;color:#A0AEC0;">' + dateStr + ' (' + dayOfWeek + ')</p>'
    + '</td></tr>'

    // ── 본문 ──
    + '<tr><td style="padding:28px 32px 16px;">'

    // 국내 경제+증시 (시장 지수 포함)
    + buildSection_('국내 경제 · 증시', news.DOMESTIC, '#1565C0', '#E3F2FD', marketData.domestic)

    // 해외 경제+증시 (시장 지수 포함)
    + buildSection_('해외 경제 · 증시', news.GLOBAL, '#2E7D32', '#E8F5E9', marketData.global)

    // 스타트업
    + buildSection_('스타트업', news.STARTUP, '#6A1B9A', '#F3E5F5', null)

    // 운동·건강
    + buildSection_('운동 · 건강', news.HEALTH, '#E65100', '#FFF3E0', null)

    // 읽을거리 (메르 블로그 + 교양)
    + buildBonusSection_(merBlog, editorialContent)

    // 오늘의 운세
    + buildFortuneSection_(fortuneData)

    + '</td></tr>'

    // ── 푸터 ──
    + '<tr><td style="padding:20px 32px 28px;border-top:1px solid #EEEEEE;">'
    + '<p style="margin:0;font-size:11px;color:#9E9E9E;text-align:center;line-height:1.6;">'
    + '이 뉴스레터는 자동으로 생성 · 발송됩니다.<br>'
    + 'RSS 피드 기반 수집 | 전일 08시 ~ 금일 08시 뉴스'
    + '</p></td></tr>'

    + '</table></td></tr></table>'

    // ── 읽을거리 전문 부록 (메인 카드 바깥, 이메일 최하단) ──
    + buildBonusAppendix_(merBlog, editorialContent)

    + '</body></html>';

  return html;
}


// ── 뉴스 섹션 빌더 ──
function buildSection_(title, items, accentColor, bgColor, marketIndices) {
  if (!items || items.length === 0) return '';

  var html = '<div style="margin-bottom:28px;">'

    // 섹션 헤더
    + '<div style="margin-bottom:4px;padding-bottom:10px;border-bottom:2px solid ' + accentColor + ';">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + '<td><h2 style="margin:0;font-size:16px;font-weight:700;color:' + accentColor + ';">' + title + '</h2></td>'
    + '<td align="right"><span style="font-size:11px;color:#9E9E9E;background-color:' + bgColor + ';padding:2px 8px;border-radius:10px;">' + items.length + '건</span></td>'
    + '</tr></table></div>';

  // 시장 지수 바
  if (marketIndices && marketIndices.length > 0) {
    html += '<div style="background-color:#F8F9FA;border-radius:6px;padding:10px 14px;margin-bottom:14px;font-size:12px;line-height:1.8;">';
    for (var m = 0; m < marketIndices.length; m++) {
      if (m > 0) html += '<span style="margin:0 6px;color:#E0E0E0;">|</span>';
      html += buildMarketIndexHtml_(marketIndices[m]);
    }
    html += '</div>';
  }

  // 기사 목록
  html += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">';

  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var sourceTag = '<span style="display:inline-block;font-size:10px;color:#9E9E9E;background-color:#F5F5F5;padding:1px 6px;border-radius:3px;margin-right:6px;">' + escapeHtml_(item.source) + '</span>';

    html += '<tr><td style="padding:10px 0;border-bottom:1px solid #F5F5F5;">'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
      + '<td width="6" style="vertical-align:top;padding-top:8px;"><div style="width:6px;height:6px;border-radius:50%;background-color:' + accentColor + ';"></div></td>'
      + '<td style="padding-left:12px;">'
      + sourceTag
      + '<a href="' + escapeHtml_(item.link) + '" style="text-decoration:none;color:#212121;font-size:14px;line-height:1.5;font-weight:500;" target="_blank">'
      + escapeHtml_(item.title)
      + '</a></td></tr></table>'
      + '</td></tr>';
  }

  html += '</table></div>';
  return html;
}


// ── 읽을거리 섹션 (헤드라인만 — 전문은 이메일 하단 부록에) ──
function buildBonusSection_(merBlog, editorialContent) {
  var hasContent = merBlog || editorialContent;
  if (!hasContent) return '';

  var html = '<div style="margin-bottom:28px;">'
    + '<div style="margin-bottom:14px;padding-bottom:10px;border-bottom:2px solid #455A64;">'
    + '<h2 style="margin:0;font-size:16px;font-weight:700;color:#455A64;">&#128278; 읽을거리</h2>'
    + '<p style="margin:4px 0 0;font-size:11px;color:#9E9E9E;">&#9660; 아래로 스크롤하면 전문을 이 메일에서 바로 읽을 수 있습니다</p>'
    + '</div>';

  // 메르 블로그 — 제목 + 한줄 요약 + 원본 바로가기 링크
  if (merBlog) {
    var merTeaser = merBlog.teaser || '';
    html += '<div style="padding:10px 0;border-bottom:1px solid #F5F5F5;">'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
      + '<td width="6" style="vertical-align:top;padding-top:8px;"><div style="width:6px;height:6px;border-radius:50%;background-color:#455A64;"></div></td>'
      + '<td style="padding-left:12px;">'
      + '<span style="display:inline-block;font-size:10px;color:#9E9E9E;background-color:#F5F5F5;padding:1px 6px;border-radius:3px;margin-right:6px;">메르의 블로그</span>'
      + '<span style="font-size:14px;line-height:1.5;font-weight:500;color:#212121;">'
      + escapeHtml_(merBlog.title) + '</span>';
    if (merTeaser) {
      html += '<p style="margin:4px 0 0;font-size:12px;color:#757575;line-height:1.4;">' + escapeHtml_(merTeaser) + '</p>';
    }
    if (merBlog.link) {
      html += '<p style="margin:4px 0 0;"><a href="' + escapeHtml_(merBlog.link) + '" style="font-size:11px;color:#1565C0;text-decoration:none;" target="_blank">원본 바로가기 &#8594;</a></p>';
    }
    html += '</td></tr></table></div>';
  }

  // 오늘의 교양 — 제목 + 한줄 요약 + 원본 바로가기 링크 (있을 경우)
  if (editorialContent) {
    var edTeaser = editorialContent.teaser || '';
    var sourceLabel = editorialContent.source || '';
    html += '<div style="padding:10px 0;border-bottom:1px solid #F5F5F5;">'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
      + '<td width="6" style="vertical-align:top;padding-top:8px;"><div style="width:6px;height:6px;border-radius:50%;background-color:#455A64;"></div></td>'
      + '<td style="padding-left:12px;">'
      + '<span style="display:inline-block;font-size:10px;color:#9E9E9E;background-color:#F5F5F5;padding:1px 6px;border-radius:3px;margin-right:6px;">오늘의 교양</span>';
    if (sourceLabel) {
      html += '<span style="display:inline-block;font-size:10px;color:#9E9E9E;background-color:#F5F5F5;padding:1px 6px;border-radius:3px;margin-right:6px;">' + escapeHtml_(sourceLabel) + '</span>';
    }
    html += '<span style="font-size:14px;line-height:1.5;font-weight:500;color:#212121;">'
      + escapeHtml_(editorialContent.title) + '</span>';
    if (edTeaser) {
      html += '<p style="margin:4px 0 0;font-size:12px;color:#757575;line-height:1.4;">' + escapeHtml_(edTeaser) + '</p>';
    }
    if (editorialContent.link) {
      html += '<p style="margin:4px 0 0;"><a href="' + escapeHtml_(editorialContent.link) + '" style="font-size:11px;color:#1565C0;text-decoration:none;" target="_blank">원본 바로가기 &#8594;</a></p>';
    }
    html += '</td></tr></table></div>';
  }

  html += '</div>';
  return html;
}

// ── 읽을거리 전문 부록 (이메일 최하단, 푸터 아래) ──
// ★ 전문이 이메일 안에 전부 표시됨 — 외부 링크 이동 없음
function buildBonusAppendix_(merBlog, editorialContent) {
  var hasContent = (merBlog && merBlog.content) || (editorialContent && editorialContent.content);
  if (!hasContent) return '';

  var html = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F5F5F5;">'
    + '<tr><td align="center" style="padding:8px 16px 24px;">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">'
    + '<tr><td style="background-color:#455A64;padding:16px 32px;">'
    + '<h2 style="margin:0;font-size:16px;font-weight:700;color:#FFFFFF;">&#128214; 읽을거리 전문</h2>'
    + '</td></tr>'
    + '<tr><td style="padding:24px 32px;">';

  // 메르 블로그 전문 + 원본 바로가기 링크
  if (merBlog && merBlog.content) {
    html += '<div style="margin-bottom:28px;">'
      + '<h3 style="margin:0 0 4px;font-size:15px;font-weight:700;color:#1565C0;">[메르의 블로그]</h3>'
      + '<h3 style="margin:0 0 8px;font-size:15px;font-weight:700;color:#333;">' + escapeHtml_(merBlog.title) + '</h3>';
    if (merBlog.link) {
      html += '<p style="margin:0 0 16px;"><a href="' + escapeHtml_(merBlog.link) + '" style="font-size:12px;color:#1565C0;text-decoration:none;" target="_blank">&#128279; 원본 페이지 바로가기</a></p>';
    }
    html += '<div style="font-size:15px;line-height:1.85;color:#444;">'
      + merBlog.content
      + '</div>'
      + '</div>';
  }

  // 오늘의 교양 전문 + 원본 바로가기 링크 (있을 경우)
  if (editorialContent && editorialContent.content) {
    var sourceLabel = editorialContent.source || '';
    html += '<div style="' + (merBlog && merBlog.content ? 'border-top:2px solid #EEEEEE;padding-top:24px;' : '') + 'margin-bottom:8px;">'
      + '<h3 style="margin:0 0 4px;font-size:15px;font-weight:700;color:#1565C0;">[오늘의 교양]</h3>'
      + '<h3 style="margin:0 0 8px;font-size:15px;font-weight:700;color:#333;">' + escapeHtml_(editorialContent.title) + '</h3>';
    if (sourceLabel) {
      html += '<p style="margin:0 0 4px;"><span style="font-size:11px;color:#9E9E9E;background-color:#F5F5F5;padding:2px 8px;border-radius:3px;">' + escapeHtml_(sourceLabel) + '</span></p>';
    }
    if (editorialContent.link) {
      html += '<p style="margin:0 0 12px;"><a href="' + escapeHtml_(editorialContent.link) + '" style="font-size:12px;color:#1565C0;text-decoration:none;" target="_blank">&#128279; 원본 페이지 바로가기</a></p>';
    } else {
      html += '<div style="margin-bottom:12px;"></div>';
    }
    html += '<div style="font-size:15px;line-height:1.85;color:#444;">'
      + editorialContent.content
      + '</div>'
      + '</div>';
  }

  html += '</td></tr></table></td></tr></table>';
  return html;
}


// ============================================================
// 운세 HTML 섹션 빌더
// ============================================================

/**
 * 운세 섹션 전체 HTML 생성
 * 푸터 바로 위에 삽입되는 메인 카드 내부 섹션
 */
function buildFortuneSection_(fortune) {
  if (!fortune) return '';

  var accentColor = '#6B3FA0';
  var bgColor = '#F3E8FF';

  var html = '<div style="margin-bottom:28px;">'

    // 섹션 헤더
    + '<div style="margin-bottom:14px;padding-bottom:10px;border-bottom:2px solid ' + accentColor + ';">'
    + '<h2 style="margin:0;font-size:16px;font-weight:700;color:' + accentColor + ';">&#128302; 오늘의 운세</h2>'
    + '<p style="margin:4px 0 0;font-size:11px;color:#9E9E9E;">'
    + CONFIG.FORTUNE.ZODIAC_SIGN + ' | ' + CONFIG.FORTUNE.CHINESE_ZODIAC + ' (' + CONFIG.FORTUNE.CHINESE_ZODIAC_YEAR + '년) | '
    + CONFIG.FORTUNE.SIJU_CANDIDATES.join(' / ')
    + '</p></div>';

  // ── 사주 종합 운세 (5개 영역) ──
  if (fortune.saju) {
    var areas = [
      { key: 'total',    icon: '&#9733;',   label: '총운',     color: '#6B3FA0' },
      { key: 'work',     icon: '&#128188;',  label: '업무/사업', color: '#1565C0' },
      { key: 'money',    icon: '&#128176;',  label: '재물/금전', color: '#2E7D32' },
      { key: 'health',   icon: '&#127994;',  label: '건강',     color: '#E65100' },
      { key: 'relation', icon: '&#129309;',  label: '대인관계', color: '#C62828' }
    ];

    for (var i = 0; i < areas.length; i++) {
      var area = areas[i];
      var content = fortune.saju[area.key] || '';
      if (!content) continue;

      html += '<div style="margin-bottom:16px;padding:14px 16px;background-color:#FAFAFA;border-radius:8px;border-left:4px solid ' + area.color + ';">'
        + '<div style="margin-bottom:6px;font-size:13px;font-weight:700;color:' + area.color + ';">'
        + area.icon + ' ' + area.label + '</div>'
        + '<div style="font-size:13px;line-height:1.7;color:#424242;">'
        + escapeHtml_(content).replace(/\n/g, '<br>')
        + '</div></div>';
    }
  }

  // ── 별자리 운세 ──
  if (fortune.zodiac && fortune.zodiac.content) {
    html += buildFortuneSubSection_(
      '&#9802; 별자리 운세 (' + fortune.zodiac.sign + ')',
      fortune.zodiac.content,
      fortune.zodiac.source,
      '#1A73E8'
    );
  }

  // ── 띠별 운세 ──
  if (fortune.chinese && fortune.chinese.content) {
    html += buildFortuneSubSection_(
      '&#128003; 띠별 운세 (' + fortune.chinese.zodiac + ')',
      fortune.chinese.content,
      fortune.chinese.source,
      '#D93025'
    );
  }

  // ── 기간 운세 (주/월/연 — 해당 시에만) ──
  if (fortune.periodFortune) {
    var periodKeys = ['WEEK', 'MONTH', 'YEAR'];
    var periodIcons = { 'WEEK': '&#128197;', 'MONTH': '&#127769;', 'YEAR': '&#127775;' };
    var periodColors = { 'WEEK': '#0D652D', 'MONTH': '#1A237E', 'YEAR': '#B71C1C' };

    for (var p = 0; p < periodKeys.length; p++) {
      var pk = periodKeys[p];
      var period = fortune.periodFortune[pk];
      if (period) {
        html += '<div style="margin-top:20px;padding:16px;background:linear-gradient(135deg,' + periodColors[pk] + '10, ' + periodColors[pk] + '05);border-radius:8px;border:1px solid ' + periodColors[pk] + '22;">'
          + '<div style="margin-bottom:8px;font-size:14px;font-weight:700;color:' + periodColors[pk] + ';">'
          + periodIcons[pk] + ' ' + period.label + '</div>'
          + '<div style="font-size:13px;line-height:1.7;color:#424242;">'
          + escapeHtml_(period.content).replace(/\n/g, '<br>')
          + '</div></div>';
      }
    }
  }

  html += '</div>';
  return html;
}


// ── 운세 하위 섹션 (별자리/띠) ──
function buildFortuneSubSection_(title, content, source, color) {
  var sourceTag = source ? ' <span style="font-size:10px;color:#9E9E9E;background-color:#F5F5F5;padding:1px 6px;border-radius:3px;">' + source + '</span>' : '';

  return '<div style="margin-bottom:14px;padding:12px 16px;background-color:#FAFAFA;border-radius:8px;border-left:4px solid ' + color + ';">'
    + '<div style="margin-bottom:6px;font-size:13px;font-weight:700;color:' + color + ';">'
    + title + sourceTag + '</div>'
    + '<div style="font-size:13px;line-height:1.7;color:#424242;">'
    + escapeHtml_(content).replace(/\n/g, '<br>')
    + '</div></div>';
}


// ============================================================
// 운세 데이터 수집
// ============================================================

/**
 * 운세 데이터 통합 수집
 * - 별자리 운세: 네이버 운세 스크래핑
 * - 띠별 운세: 네이버 운세 스크래핑
 * - 사주 종합 운세: Gemini API
 * - 주/월/연 운세: 해당 기간 첫날에만 Gemini API
 */
function fetchFortuneData_(koreaTime) {
  var fortune = {
    zodiac: null,       // 별자리 운세
    chinese: null,      // 띠별 운세
    saju: null,         // 사주 종합 (Gemini)
    periodFortune: null // 주/월/연 운세 (해당 시에만)
  };

  // 1차: Gemini API로 사주 종합 운세
  try {
    fortune.saju = fetchSajuFortune_(koreaTime);
  } catch (e) {
    Logger.log('사주 운세 생성 실패: ' + e.message);
  }

  // 2차: 별자리/띠 스크래핑 → Gemini 폴백
  try {
    fortune.zodiac = fetchZodiacFortune_();
  } catch (e) {
    Logger.log('별자리 운세 수집 실패: ' + e.message);
  }

  try {
    fortune.chinese = fetchChineseZodiacFortune_();
  } catch (e) {
    Logger.log('띠별 운세 수집 실패: ' + e.message);
  }

  // 3차: 기간 운세
  try {
    fortune.periodFortune = fetchPeriodFortune_(koreaTime);
  } catch (e) {
    Logger.log('기간 운세 생성 실패: ' + e.message);
  }

  // 최종 폴백: API/스크래핑 모두 실패 시 오프라인 일진 운세 생성
  if (!fortune.saju || !fortune.saju.total) {
    Logger.log('Gemini/스크래핑 실패 → 오프라인 일진 운세로 폴백');
    fortune.saju = generateOfflineFortune_(koreaTime);
  }

  if (!fortune.zodiac || !fortune.zodiac.content) {
    fortune.zodiac = { sign: CONFIG.FORTUNE.ZODIAC_SIGN, content: generateOfflineZodiac_(koreaTime), source: '일진 계산' };
  }

  if (!fortune.chinese || !fortune.chinese.content) {
    fortune.chinese = { zodiac: CONFIG.FORTUNE.CHINESE_ZODIAC, content: generateOfflineChinese_(koreaTime), source: '일진 계산' };
  }

  return fortune;
}


// ── 별자리 운세 스크래핑 (네이버) ──
function fetchZodiacFortune_() {
  // 쌍둥이자리 = gemini, 네이버 운세 코드
  var zodiacCodes = {
    '양자리': 'aries', '황소자리': 'taurus', '쌍둥이자리': 'gemini',
    '게자리': 'cancer', '사자자리': 'leo', '처녀자리': 'virgo',
    '천칭자리': 'libra', '전갈자리': 'scorpio', '사수자리': 'sagittarius',
    '염소자리': 'capricorn', '물병자리': 'aquarius', '물고기자리': 'pisces'
  };

  var sign = CONFIG.FORTUNE.ZODIAC_SIGN;
  var code = zodiacCodes[sign] || 'gemini';

  var url = 'https://search.naver.com/search.naver?where=nexearch&query=' + encodeURIComponent(sign + ' 오늘의 운세');
  var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  var html = response.getContentText();

  // 네이버 검색 결과에서 운세 텍스트 추출
  var result = { sign: sign, content: '' };

  // 네이버 운세 결과 파싱
  var fortuneMatch = html.match(/<div[^>]*class="[^"]*fortune[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  if (fortuneMatch) {
    result.content = cleanText_(fortuneMatch[1]).trim();
  }

  // 파싱 실패 시 대체 패턴
  if (!result.content) {
    var altMatch = html.match(/오늘의\s*운세[\s\S]*?<(?:p|span|div)[^>]*>([\s\S]*?)<\/(?:p|span|div)>/i);
    if (altMatch) {
      result.content = cleanText_(altMatch[1]).trim();
    }
  }

  // 스크래핑 실패 시 Gemini로 폴백
  if (!result.content) {
    result.content = generateZodiacFortuneViaGemini_(sign);
    result.source = 'AI';
  } else {
    result.source = '네이버';
  }

  return result;
}


// ── 띠별 운세 스크래핑 (네이버) ──
function fetchChineseZodiacFortune_() {
  var zodiac = CONFIG.FORTUNE.CHINESE_ZODIAC; // 소띠

  var url = 'https://search.naver.com/search.naver?where=nexearch&query=' + encodeURIComponent(zodiac + ' 오늘의 운세');
  var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  var html = response.getContentText();

  var result = { zodiac: zodiac, content: '' };

  var fortuneMatch = html.match(/<div[^>]*class="[^"]*fortune[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  if (fortuneMatch) {
    result.content = cleanText_(fortuneMatch[1]).trim();
  }

  if (!result.content) {
    var altMatch = html.match(/오늘의\s*운세[\s\S]*?<(?:p|span|div)[^>]*>([\s\S]*?)<\/(?:p|span|div)>/i);
    if (altMatch) {
      result.content = cleanText_(altMatch[1]).trim();
    }
  }

  if (!result.content) {
    result.content = generateChineseZodiacFortuneViaGemini_(zodiac);
    result.source = 'AI';
  } else {
    result.source = '네이버';
  }

  return result;
}


// ── 별자리 운세 Gemini 폴백 ──
function generateZodiacFortuneViaGemini_(sign) {
  var today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  var prompt = '오늘(' + today + ') ' + sign + '의 운세를 3~4문장으로 알려줘. '
    + '담백한 정보형 톤으로, 오늘 주의할 점과 유리한 점을 포함해줘. '
    + '전통 점성술 용어를 쓸 경우 괄호 안에 쉬운 해석을 반드시 병기해.';
  return callGeminiAPI_(prompt);
}


// ── 띠별 운세 Gemini 폴백 ──
function generateChineseZodiacFortuneViaGemini_(zodiac) {
  var today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  var prompt = '오늘(' + today + ') ' + zodiac + '의 운세를 3~4문장으로 알려줘. '
    + '담백한 정보형 톤으로, 오늘 주의할 점과 유리한 점을 포함해줘.';
  return callGeminiAPI_(prompt);
}


// ── 사주 종합 운세 (Gemini API) ──
function fetchSajuFortune_(koreaTime) {
  var today = Utilities.formatDate(koreaTime, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  var dayOfWeek = ['일', '월', '화', '수', '목', '금', '토'][koreaTime.getDay()];

  var prompt = '당신은 사주명리학, 서양 점성술, 동양 운세에 정통한 운세 전문가입니다.\n\n'
    + '## 대상자 정보\n'
    + '- 생년월일: 1985년 6월 15일 (양력)\n'
    + '- 성별: 남\n'
    + '- 시주 후보: [YOUR_SIJU_CANDIDATES] — 정확하지 않으면 두 경우 모두 고려\n'
    + '- 별자리: [YOUR_ZODIAC]\n'
    + '- 띠: [YOUR_CHINESE_ZODIAC]\n\n'
    + '## 오늘 날짜\n'
    + today + ' (' + dayOfWeek + '요일)\n\n'
    + '## 작성 규칙\n'
    + '1. 담백한 정보형 톤 (감성적이지 않고 실용적)\n'
    + '2. 사주/명리학 전문 용어 사용 시 반드시 괄호 안에 쉬운 해석 병기\n'
    + '   예: "火(열정·추진의 기운)가 강한 날"\n'
    + '3. 시주 후보가 두 개일 경우 해석이 다른 부분만 "[시1]: ~ / [시2]: ~"로 병기\n'
    + '4. 각 영역은 3~5문장으로 구체적이고 실행 가능한 조언 포함\n\n'
    + '## 출력 형식 (반드시 아래 형식 준수, 마크다운 기호 없이 순수 텍스트)\n\n'
    + 'TOTAL:\n오늘 하루 전체 흐름 (핵심 키워드 1~2개 포함)\n\n'
    + 'WORK:\n업무/사업 관련 (의사결정, 회의, 계약, 리더십 등)\n\n'
    + 'MONEY:\n재물/금전 관련 (투자, 지출, 수입 등)\n\n'
    + 'HEALTH:\n건강 관련 (컨디션, 주의할 신체 부위, 생활 습관)\n\n'
    + 'RELATION:\n대인관계 관련 (소통, 갈등, 협력)\n';

  var content = callGeminiAPI_(prompt);
  return parseSajuResponse_(content);
}


// ── 사주 응답 파싱 ──
function parseSajuResponse_(text) {
  if (!text) return null;

  var sections = {
    total: '',
    work: '',
    money: '',
    health: '',
    relation: ''
  };

  var keys = ['TOTAL', 'WORK', 'MONEY', 'HEALTH', 'RELATION'];
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var nextKey = keys[i + 1] || '$';
    var pattern = new RegExp(key + ':\\s*\\n([\\s\\S]*?)(?=' + nextKey + ':|$)');
    var match = text.match(pattern);
    if (match) {
      sections[key.toLowerCase()] = match[1].trim();
    }
  }

  return sections;
}


// ── 기간 운세 (주/월/연 첫날에만) ──
function fetchPeriodFortune_(koreaTime) {
  var dayOfWeek = koreaTime.getDay();
  var dayOfMonth = koreaTime.getDate();
  var month = koreaTime.getMonth() + 1;
  var weekStart = CONFIG.FORTUNE.WEEK_START_DAY; // 1 = 월요일

  var periods = [];

  // 매주 월요일
  if (dayOfWeek === weekStart) {
    periods.push('WEEK');
  }

  // 매월 1일
  if (dayOfMonth === 1) {
    periods.push('MONTH');
  }

  // 매년 1월 1일
  if (month === 1 && dayOfMonth === 1) {
    periods.push('YEAR');
  }

  if (periods.length === 0) return null;

  var today = Utilities.formatDate(koreaTime, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  var year = koreaTime.getFullYear();

  var periodLabels = {
    'WEEK': '이번 주 (' + today + ' ~ 주말)',
    'MONTH': month + '월',
    'YEAR': year + '년'
  };

  var prompt = '당신은 사주명리학, 서양 점성술, 동양 운세에 정통한 운세 전문가입니다.\n\n'
    + '## 대상자 정보\n'
    + '- 생년월일: 1985년 6월 15일 (양력), 남\n'
    + '- 시주 후보: [YOUR_SIJU_CANDIDATES]\n'
    + '- 별자리: [YOUR_ZODIAC] / 띠: [YOUR_CHINESE_ZODIAC]\n\n'
    + '## 요청\n'
    + '아래 기간의 운세를 작성해주세요:\n';

  for (var i = 0; i < periods.length; i++) {
    prompt += '- ' + periodLabels[periods[i]] + '\n';
  }

  prompt += '\n## 작성 규칙\n'
    + '1. 담백한 정보형 톤\n'
    + '2. 사주 용어 사용 시 괄호 해석 병기\n'
    + '3. 시주 차이가 있는 부분만 "[시1]: ~ / [시2]: ~" 병기\n'
    + '4. 각 기간별로 전체 흐름 + 주의 시기 + 유리한 시기를 포함\n\n'
    + '## 출력 형식 (기간별로 구분, 마크다운 기호 없이 순수 텍스트)\n\n';

  for (var j = 0; j < periods.length; j++) {
    prompt += periods[j] + ':\n[' + periodLabels[periods[j]] + ' 운세 — 5~8문장]\n\n';
  }

  var content = callGeminiAPI_(prompt);
  return parsePeriodResponse_(content, periods);
}


// ── 기간 운세 응답 파싱 ──
function parsePeriodResponse_(text, periods) {
  if (!text) return null;

  var result = {};
  var labels = { 'WEEK': '이번 주 운세', 'MONTH': '이번 달 운세', 'YEAR': '올해 운세' };

  for (var i = 0; i < periods.length; i++) {
    var key = periods[i];
    var nextKey = periods[i + 1] || '$';
    var pattern = new RegExp(key + ':\\s*\\n([\\s\\S]*?)(?=' + nextKey + ':|$)');
    var match = text.match(pattern);
    if (match) {
      result[key] = { label: labels[key], content: match[1].trim() };
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}


// ============================================================
// 오프라인 폴백 운세 (API 불가 시 천간지지 일진 기반)
// ============================================================

// ── 천간지지 계산 ──
function getDayGanZhi_(date) {
  // 기준일: 1900년 1월 1일 = 庚子일 (천간 6번째, 지지 0번째)
  var baseDate = new Date(1900, 0, 1);
  var diffDays = Math.floor((date.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));

  var tianGan = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var diZhi   = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var tianGanKr = ['갑(甲·나무+)', '을(乙·나무-)', '병(丙·불+)', '정(丁·불-)', '무(戊·흙+)', '기(己·흙-)', '경(庚·쇠+)', '신(辛·쇠-)', '임(壬·물+)', '계(癸·물-)'];
  var diZhiKr  = ['자(子·쥐)', '축(丑·소)', '인(寅·호랑이)', '묘(卯·토끼)', '진(辰·용)', '사(巳·뱀)', '오(午·말)', '미(未·양)', '신(申·원숭이)', '유(酉·닭)', '술(戌·개)', '해(亥·돼지)'];

  var ganIdx = ((diffDays % 10) + 6) % 10;  // 庚 = 6
  var zhiIdx = ((diffDays % 12) + 0) % 12;  // 子 = 0

  return {
    gan: tianGan[ganIdx],
    zhi: diZhi[zhiIdx],
    ganKr: tianGanKr[ganIdx],
    zhiKr: diZhiKr[zhiIdx],
    ganIdx: ganIdx,
    zhiIdx: zhiIdx
  };
}

// ── 오행 속성 ──
function getWuXing_(ganIdx) {
  var wuxing = [
    { name: '木(나무)', nature: '성장·시작·창의', color: '초록', direction: '동쪽' },
    { name: '木(나무)', nature: '성장·시작·창의', color: '초록', direction: '동쪽' },
    { name: '火(불)',   nature: '열정·추진·표현', color: '빨강', direction: '남쪽' },
    { name: '火(불)',   nature: '열정·추진·표현', color: '빨강', direction: '남쪽' },
    { name: '土(흙)',   nature: '안정·중재·신뢰', color: '노랑', direction: '중앙' },
    { name: '土(흙)',   nature: '안정·중재·신뢰', color: '노랑', direction: '중앙' },
    { name: '金(쇠)',   nature: '결단·정리·완성', color: '흰색', direction: '서쪽' },
    { name: '金(쇠)',   nature: '결단·정리·완성', color: '흰색', direction: '서쪽' },
    { name: '水(물)',   nature: '지혜·유연·소통', color: '검정', direction: '북쪽' },
    { name: '水(물)',   nature: '지혜·유연·소통', color: '검정', direction: '북쪽' }
  ];
  return wuxing[ganIdx];
}

// ── 오프라인 사주 종합 운세 생성 ──
function generateOfflineFortune_(koreaTime) {
  var gz = getDayGanZhi_(koreaTime);
  var wx = getWuXing_(gz.ganIdx);
  var dayOfWeek = ['일', '월', '화', '수', '목', '금', '토'][koreaTime.getDay()];

  // [YOUR_CHINESE_ZODIAC] 사주와 오늘 일진의 상호작용 계산
  // 본인 천간: 乙(목-) → ganIdx 1
  var myGanIdx = 1; // 乙
  var relation = getGanRelation_(myGanIdx, gz.ganIdx);

  var totalMessages = [
    '오늘은 ' + gz.ganKr + ' ' + gz.zhiKr + '일로, ' + wx.name + '의 기운이 흐릅니다. ' + wx.nature + '의 에너지가 강한 날입니다. ' + relation.summary,
    '일간 乙木(유연한 나무)인 본인에게 오늘 ' + gz.gan + gz.zhi + '일의 기운은 ' + relation.type + '의 관계입니다. ' + relation.detail,
    '申시(원숭이 시)생의 경우 오전 업무에 집중하면 효율이 좋고, 酉시(닭 시)생의 경우 오후에 중요한 일을 배치하는 것이 유리합니다.'
  ];

  var workMessages = getWorkFortune_(gz, relation, dayOfWeek);
  var moneyMessages = getMoneyFortune_(gz, relation);
  var healthMessages = getHealthFortune_(gz, wx);
  var relationMessages = getRelationFortune_(gz, relation);

  return {
    total: totalMessages.join('\n'),
    work: workMessages.join('\n'),
    money: moneyMessages.join('\n'),
    health: healthMessages.join('\n'),
    relation: relationMessages.join('\n')
  };
}

// ── 천간 관계 판단 (본인 vs 오늘) ──
function getGanRelation_(myIdx, dayIdx) {
  var diff = (dayIdx - myIdx + 10) % 10;
  var relations = [
    { type: '비견(比肩·동료)', summary: '동료나 같은 입장의 사람과 시너지가 나는 날입니다.', detail: '자기 주장이 강해질 수 있으니 협력에 초점을 맞추세요.', work: '팀 프로젝트에 적합', money: '공동 투자 논의 가능', relation: '동등한 관계에서 좋은 결과' },
    { type: '겁재(劫財·경쟁)', summary: '경쟁 에너지가 강한 날입니다. 지출 주의가 필요합니다.', detail: '남의 의견에 휘둘리지 말고 소신을 지키세요.', work: '경쟁 PT나 입찰에 강한 날', money: '예상치 못한 지출 주의', relation: '사소한 갈등 가능성' },
    { type: '식신(食神·표현)', summary: '창의력과 표현력이 극대화되는 날입니다.', detail: '아이디어를 적극적으로 제안하세요. 인정받을 수 있습니다.', work: '기획, 브레인스토밍에 최적', money: '부수 수입의 기회', relation: '유쾌한 대화, 좋은 인상' },
    { type: '상관(傷官·혁신)', summary: '기존 틀을 깨는 새로운 시도에 유리한 날입니다.', detail: '다만 윗사람이나 권위에 대한 도전은 자제하세요.', work: '혁신적 제안은 좋지만 방식에 주의', money: '새로운 수익 모델 탐색', relation: '솔직함이 과할 수 있으니 표현 조절' },
    { type: '편재(偏財·기회)', summary: '예상치 못한 기회가 올 수 있는 날입니다.', detail: '빠른 판단이 필요하지만, 리스크도 함께 고려하세요.', work: '새로운 거래처, 제안이 들어올 수 있음', money: '투자 기회 포착 가능, 하지만 신중하게', relation: '새로운 만남에 열린 자세' },
    { type: '정재(正財·안정)', summary: '꾸준한 노력이 결실을 맺는 안정적인 날입니다.', detail: '계획대로 차근차근 진행하면 좋은 결과가 있습니다.', work: '루틴 업무 처리에 최적, 마감 작업 유리', money: '정기 수입, 저축에 좋은 날', relation: '신뢰 관계 강화' },
    { type: '편관(偏官·도전)', summary: '도전과 압박이 동시에 오는 날입니다.', detail: '스트레스를 잘 관리하면 성장의 기회로 전환됩니다.', work: '어려운 과제일수록 집중하면 돌파 가능', money: '공격적 투자보다 방어적 관리', relation: '상사나 클라이언트와의 긴장감 주의' },
    { type: '정관(正官·질서)', summary: '규칙과 원칙을 따르면 좋은 결과를 얻는 날입니다.', detail: '체계적인 접근이 빛을 발합니다. 즉흥은 자제하세요.', work: '보고서, 계약서 등 공식 업무에 적합', money: '안정적 재무 관리', relation: '예의와 격식을 갖추면 호감' },
    { type: '편인(偏印·직관)', summary: '직관과 영감이 강해지는 날입니다.', detail: '학습, 연구, 자기계발에 좋은 에너지가 흐릅니다.', work: '리서치, 기획, 전략 수립에 유리', money: '정보 기반 의사결정이 좋은 결과', relation: '깊은 대화, 멘토링에 적합' },
    { type: '정인(正印·학습)', summary: '배움과 성장의 기운이 강한 날입니다.', detail: '귀인의 도움이나 좋은 조언을 받을 수 있습니다.', work: '교육, 세미나, 새로운 기술 습득', money: '장기적 가치에 투자', relation: '어른이나 선배의 조언에 귀 기울이세요' }
  ];

  return relations[diff];
}

// ── 영역별 운세 메시지 생성 ──
function getWorkFortune_(gz, relation, dayOfWeek) {
  var msgs = [relation.work + '.'];
  var dayTips = {
    '월': '주간 계획 수립과 팀 미팅에 집중하세요. 이번 주의 방향을 잡는 것이 중요합니다.',
    '화': '실행력이 높아지는 날입니다. 어제 계획한 것을 행동으로 옮기기 좋습니다.',
    '수': '중간 점검의 날입니다. 진행 중인 업무의 품질을 확인하고 방향을 미세 조정하세요.',
    '목': '마감 업무를 처리하기 좋습니다. 주 후반부의 마무리를 의식하세요.',
    '금': '주간 성과를 정리하고, 다음 주를 미리 구상하세요. 중요한 의사결정은 오전에.',
    '토': '여유를 가지되, 밀린 정리 작업이 있다면 오전에 처리하세요.',
    '일': '충분한 휴식이 다음 주의 성과를 좌우합니다. 가볍게 다음 주를 구상하는 정도가 적당합니다.'
  };
  msgs.push(dayTips[dayOfWeek] || '오늘 하루도 균형 있게 보내세요.');

  if (gz.zhiIdx === 8 || gz.zhiIdx === 9) { // 申·酉 (본인 시주와 같은 금 계열)
    msgs.push('오늘은 특히 본인의 시주 기운과 공명하여, 오후 시간대에 집중력이 높아집니다.');
  }
  return msgs;
}

function getMoneyFortune_(gz, relation) {
  var msgs = [relation.money + '.'];
  if (gz.ganIdx >= 4 && gz.ganIdx <= 5) { // 戊·己 (토)
    msgs.push('土의 기운이 흐르는 날은 안정적 재무 관리에 유리합니다. 큰 변동보다 현 상태 유지에 초점을 두세요.');
  } else if (gz.ganIdx >= 6 && gz.ganIdx <= 7) { // 庚·辛 (금)
    msgs.push('金의 기운이 흐르는 날은 정리와 결단에 유리합니다. 불필요한 구독이나 비용을 점검해보세요.');
  } else if (gz.ganIdx >= 0 && gz.ganIdx <= 1) { // 甲·乙 (목)
    msgs.push('木의 기운이 흐르는 날은 성장 투자에 적합합니다. 자기계발이나 사업 확장 관련 지출은 괜찮습니다.');
  } else if (gz.ganIdx >= 2 && gz.ganIdx <= 3) { // 丙·丁 (화)
    msgs.push('火의 기운이 흐르는 날은 소비 욕구가 강해질 수 있습니다. 충동구매를 조심하세요.');
  } else {
    msgs.push('水의 기운이 흐르는 날은 유동성 확보가 중요합니다. 현금 흐름을 점검해보세요.');
  }
  return msgs;
}

function getHealthFortune_(gz, wx) {
  var organMap = {
    '木(나무)': '간·담, 눈, 근육 계통에 주의하세요. 스트레칭과 눈 휴식이 필요한 날입니다.',
    '火(불)':   '심장·소장, 혀, 혈액순환에 주의하세요. 과로를 피하고 수분 섭취를 늘리세요.',
    '土(흙)':   '위·비장, 소화기에 주의하세요. 과식을 삼가고 규칙적인 식사가 중요합니다.',
    '金(쇠)':   '폐·대장, 피부, 호흡기에 주의하세요. 깊은 호흡과 환기가 도움됩니다.',
    '水(물)':   '신장·방광, 허리, 관절에 주의하세요. 보온에 신경 쓰고 허리를 바르게 하세요.'
  };

  var msgs = [organMap[wx.name] || '전반적인 컨디션 관리에 주의하세요.'];

  if (gz.zhiIdx === 2 || gz.zhiIdx === 8) { // 寅·申 (충)
    msgs.push('寅申 에너지가 교차하는 날로, 몸에 긴장이 쌓이기 쉽습니다. 취침 전 가벼운 스트레칭을 추천합니다.');
  }

  var hour = new Date().getHours();
  if (hour < 12) {
    msgs.push('아침 공복에 따뜻한 물 한 잔이 오늘의 컨디션을 크게 좌우합니다.');
  }

  return msgs;
}

function getRelationFortune_(gz, relation) {
  var msgs = [relation.relation + '.'];

  var zhiRelation = {
    0: '子 에너지가 흐르는 날 — 은밀한 대화나 1:1 미팅이 효과적입니다.',
    1: '丑 에너지가 흐르는 날 — 소띠 본인의 기운과 공명하여, 자기 페이스를 유지하기 좋습니다.',
    2: '寅 에너지가 흐르는 날 — 적극적인 네트워킹에 유리합니다.',
    3: '卯 에너지가 흐르는 날 — 부드러운 소통이 관계를 깊게 합니다.',
    4: '辰 에너지가 흐르는 날 — 큰 그림을 공유하는 대화에 적합합니다.',
    5: '巳 에너지가 흐르는 날 — 디테일한 논의와 계약 관련 대화에 유리합니다.',
    6: '午 에너지가 흐르는 날 — 열정적인 토론은 좋지만, 감정적 대립은 피하세요.',
    7: '未 에너지가 흐르는 날 — 팀 화합과 식사 자리에 좋습니다.',
    8: '申 에너지가 흐르는 날 — 본인 시주(申시 가능성)와 공명하여 사교성이 높아집니다.',
    9: '酉 에너지가 흐르는 날 — 본인 시주(酉시 가능성)와 공명하여 설득력이 강해집니다.',
    10: '戌 에너지가 흐르는 날 — 오래된 관계를 다시 연결하기 좋습니다.',
    11: '亥 에너지가 흐르는 날 — 조용한 관계 정리와 내면 성찰에 적합합니다.'
  };

  msgs.push(zhiRelation[gz.zhiIdx] || '');
  return msgs;
}

// ── 오프라인 별자리 운세 ──
function generateOfflineZodiac_(koreaTime) {
  var gz = getDayGanZhi_(koreaTime);
  var dayOfYear = Math.floor((koreaTime - new Date(koreaTime.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
  var idx = (dayOfYear + gz.ganIdx) % 7;

  var messages = [
    '쌍둥이자리의 수호성 수성(Mercury·소통과 지성)이 활발한 날입니다. 정보 수집과 분석에 강점을 발휘할 수 있습니다. 다만 동시에 여러 일을 벌리기보다 하나에 집중하세요.',
    '쌍둥이자리 특유의 적응력이 빛나는 날입니다. 예상치 못한 변화에도 유연하게 대처할 수 있습니다. 새로운 사람과의 만남에서 좋은 인사이트를 얻을 수 있습니다.',
    '쌍둥이자리의 커뮤니케이션 능력이 극대화되는 날입니다. 프레젠테이션, 협상, 중요한 대화에 적합합니다. 글로 쓰는 것보다 말로 전달하는 것이 더 효과적입니다.',
    '지적 호기심이 강해지는 날입니다. 새로운 분야의 학습이나 트렌드 리서치에 좋은 날입니다. 단, 깊이 없이 겉핥기로 끝나지 않도록 주의하세요.',
    '쌍둥이자리의 이중성이 장점으로 작용하는 날입니다. 상대방의 입장에서 생각하는 능력이 탁월해져, 갈등 중재나 협상에서 좋은 결과를 낼 수 있습니다.',
    '에너지가 분산되기 쉬운 날입니다. 우선순위를 명확히 정하고, 상위 3개 과제에만 집중하세요. 오후에는 창의적 작업보다 루틴 업무에 적합합니다.',
    '쌍둥이자리의 사교성이 돋보이는 날입니다. 네트워킹 행사나 비공식 모임에서 좋은 기회를 포착할 수 있습니다. 가벼운 대화에서 중요한 정보가 나올 수 있으니 귀를 열어두세요.'
  ];

  return messages[idx];
}

// ── 오프라인 띠별 운세 ──
function generateOfflineChinese_(koreaTime) {
  var gz = getDayGanZhi_(koreaTime);
  var dayOfYear = Math.floor((koreaTime - new Date(koreaTime.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
  var idx = (dayOfYear + gz.zhiIdx) % 7;

  var messages = [
    '소띠의 근면함이 빛을 발하는 날입니다. 묵묵히 진행해온 일에서 성과가 보이기 시작합니다. 급하게 결과를 재촉하기보다 자연스러운 흐름을 믿으세요.',
    '소띠 특유의 신중함이 오늘 큰 자산이 됩니다. 주변에서 빠른 결정을 요구해도 충분히 검토한 후 답하세요. 당신의 신중한 판단이 옳을 가능성이 높습니다.',
    '소띠의 인내심이 시험받는 날일 수 있습니다. 기대보다 일이 느리게 진행되더라도, 오늘의 작은 진전이 큰 결과로 이어집니다. 포기하지 마세요.',
    '소띠와 상성이 좋은 기운이 흐르는 날입니다. 재물운이 안정적이고, 맡은 일에서 인정받을 수 있습니다. 자신감을 가지고 의견을 개진하세요.',
    '소띠의 책임감이 돋보이는 날입니다. 주변 사람들이 당신의 리더십을 인정하고 따를 수 있습니다. 다만 모든 것을 혼자 짊어지려 하지 마세요.',
    '변화의 기운이 있는 날입니다. 소띠는 변화를 선호하지 않지만, 오늘의 작은 변화는 긍정적 결과로 이어집니다. 새로운 방법을 한 가지 시도해보세요.',
    '소띠의 성실함과 오늘의 기운이 조화를 이루는 날입니다. 장기 계획 수립이나 저축, 미래 투자에 좋은 타이밍입니다. 눈앞의 이익보다 먼 미래를 보세요.'
  ];

  return messages[idx];
}


// ── Gemini API 호출 ──
function callGeminiAPI_(prompt) {
  var apiKey = CONFIG.GEMINI_API_KEY;
  if (!apiKey) {
    Logger.log('Gemini API 키가 설정되지 않았습니다. 스크립트 속성에 GEMINI_API_KEY를 추가하세요.');
    return '';
  }

  var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=' + apiKey;

  var payload = {
    contents: [{
      parts: [{ text: prompt }]
    }],
    generationConfig: {
      temperature: 0.8,
      maxOutputTokens: 2048
    }
  };

  var options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  var response = UrlFetchApp.fetch(url, options);
  var json = JSON.parse(response.getContentText());

  if (json.candidates && json.candidates[0] && json.candidates[0].content) {
    return json.candidates[0].content.parts[0].text;
  }

  Logger.log('Gemini API 응답 파싱 실패: ' + response.getContentText().substring(0, 500));
  return '';
}


// ============================================================
// 트리거 설정
// ============================================================
function setupTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'main') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger('main')
    .timeBased()
    .atHour(8)
    .nearMinute(15)
    .everyDays(1)
    .inTimezone('Asia/Seoul')
    .create();

  Logger.log('트리거 설정 완료: 매일 오전 8:15 전후(KST), 365일 (±15분 오차)');
}


// ============================================================
// 테스트 함수
// ============================================================
function testSend() {
  Logger.log('=== 테스트 발송 시작 ===');
  var now = new Date();
  var koreaTime = getKoreaTime(now);

  var todayNews = collectAllNews_();
  var selectedNews = selectTopNews_(todayNews);
  var marketData = fetchMarketData_();
  var merBlog = fetchMerBlog_();
  var editorialContent = fetchEditorialContent_();
  var fortuneData = fetchFortuneData_(koreaTime);

  var categories = ['DOMESTIC', 'GLOBAL', 'STARTUP', 'HEALTH'];
  for (var i = 0; i < categories.length; i++) {
    Logger.log(categories[i] + ': ' + (selectedNews[categories[i]] || []).length + '건');
  }
  Logger.log('시장지수 국내: ' + marketData.domestic.length + '개, 해외: ' + marketData.global.length + '개');
  Logger.log('메르 블로그: ' + (merBlog ? merBlog.title : '없음'));
  Logger.log('오늘의 교양: ' + (editorialContent ? editorialContent.title : '없음'));
  Logger.log('운세 - 사주: ' + (fortuneData.saju ? '생성됨' : '없음'));
  Logger.log('운세 - 별자리: ' + (fortuneData.zodiac && fortuneData.zodiac.content ? '수집됨' : '없음'));
  Logger.log('운세 - 띠: ' + (fortuneData.chinese && fortuneData.chinese.content ? '수집됨' : '없음'));
  Logger.log('운세 - 기간: ' + (fortuneData.periodFortune ? '생성됨' : '해당없음'));

  sendNewsletter_(selectedNews, koreaTime, marketData, merBlog, editorialContent, fortuneData);

  // 테스트 발송도 이력 저장 (다음 테스트에서 중복 방지 확인용)
  var sentTitles = [];
  for (var i = 0; i < categories.length; i++) {
    var items = selectedNews[categories[i]] || [];
    for (var j = 0; j < items.length; j++) {
      sentTitles.push(items[j].title);
    }
  }
  saveSentHistory_(sentTitles);
  Logger.log('발송 이력 저장: ' + sentTitles.length + '건');
  Logger.log('=== 테스트 발송 완료 ===');
}

// ── 발송 이력 초기화 (필요시 수동 실행) ──
function clearSentHistory() {
  PropertiesService.getScriptProperties().deleteProperty('SENT_HISTORY');
  Logger.log('발송 이력 초기화 완료');
}

function testCollect() {
  Logger.log('=== 뉴스 수집 테스트 ===');
  var news = collectAllNews_();
  var categories = ['DOMESTIC', 'GLOBAL', 'STARTUP', 'HEALTH'];
  for (var i = 0; i < categories.length; i++) {
    var cat = categories[i];
    Logger.log(cat + ': ' + news[cat].length + '건 수집');
    for (var j = 0; j < Math.min(3, news[cat].length); j++) {
      Logger.log('  - ' + news[cat][j].title);
    }
  }
}

function testMarket() {
  Logger.log('=== 시장 지수 테스트 ===');
  var data = fetchMarketData_();
  Logger.log('국내:');
  for (var i = 0; i < data.domestic.length; i++) {
    var d = data.domestic[i];
    Logger.log('  ' + d.name + ': ' + d.price + ' (' + d.change.toFixed(2) + ', ' + d.changePct.toFixed(2) + '%)');
  }
  Logger.log('해외:');
  for (var i = 0; i < data.global.length; i++) {
    var d = data.global[i];
    Logger.log('  ' + d.name + ': ' + d.price + ' (' + d.change.toFixed(2) + ', ' + d.changePct.toFixed(2) + '%)');
  }
}

function testEditorial() {
  Logger.log('=== 오늘의 교양 테스트 ===');
  var result = fetchEditorialContent_();
  if (result) {
    Logger.log('제목: ' + result.title);
    Logger.log('출처: ' + result.source);
    Logger.log('카테고리: ' + result.category);
    Logger.log('링크: ' + result.link);
    Logger.log('본문 길이: ' + (result.content ? result.content.length : 0) + '자');
    if (result.content) {
      Logger.log('본문 미리보기: ' + result.content.substring(0, 200).replace(/<br>/g, ' ') + '...');
    }
  } else {
    Logger.log('오늘의 교양을 가져올 수 없습니다.');
  }
}
