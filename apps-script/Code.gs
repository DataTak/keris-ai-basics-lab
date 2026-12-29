/**
 * KERIS 지식역량 기초 모듈1 웹 실습 저장용 API
 * - 5차시 다음 단어 고르기: 연수생의 단어 선택 저장/조회
 * - 4차시 고민 상담 챗봇: 챗봇 규칙 저장/갤러리 조회
 * - 사람일까, AI일까?: HumanOrAi.gs 에서 처리
 * 웹앱 배포: 실행 계정 = 나, 액세스 = 모든 사용자
 */

const SHEET_WORDS = 'nextword';
const SHEET_BOTS = 'chatbots';
const HEADERS = {
  nextword: ['timestamp', 'date', 'nickname', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
  chatbots: ['timestamp', 'date', 'id', 'name', 'nickname', 'rules']
};
const WORDS = ['교문', '현관문', '학교', '집', '숙제', '공책', '도시락', '준비물', '필통',
  '스마트폰', '축구공', '지우개', '간식', '자', '물감', '수학', '체육', '미술', '운동장', '의자', '일기장'];
const MAX_RULES_JSON = 20000;

/** 처음 한 번 실행: 데이터 저장용 스프레드시트를 만든다. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  if (id) return 'already: ' + SpreadsheetApp.openById(id).getUrl();
  const ss = SpreadsheetApp.create('KERIS 지식역량 기초 실습 데이터');
  const first = ss.getSheets()[0];
  first.setName(SHEET_WORDS);
  first.appendRow(HEADERS.nextword);
  const bots = ss.insertSheet(SHEET_BOTS);
  bots.appendRow(HEADERS.chatbots);
  props.setProperty('SHEET_ID', ss.getId());
  Logger.log(ss.getUrl());
  return ss.getUrl();
}

function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) { setup(); return ss_(); }
  return SpreadsheetApp.openById(id);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function clean_(s, max) {
  const t = String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t; // 시트에서 수식으로 해석되지 않도록
}

function validDate_(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
}

function rowsFor_(sheetName, date) {
  const sh = ss_().getSheetByName(sheetName);
  const values = sh.getDataRange().getValues();
  const head = values.shift();
  return values
    .map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])))
    .filter(o => {
      const d = o.date instanceof Date ? Utilities.formatDate(o.date, 'Asia/Seoul', 'yyyy-MM-dd') : String(o.date);
      return d === date;
    });
}

function doGet(e) {
  try {
    const p = e.parameter || {};
    if (p.action === 'ping') return json_({ ok: true });
    if (!validDate_(p.date)) return json_({ ok: false, error: '날짜 형식 오류' });
    if (/^hoa/.test(p.action || '')) return json_(hoaGet_(p)); // HumanOrAi.gs
    if (p.action === 'words') {
      const rows = rowsFor_(SHEET_WORDS, p.date).map(o => ({
        nickname: o.nickname, words: [o.w1, o.w2, o.w3, o.w4, o.w5, o.w6]
      }));
      return json_({ ok: true, rows: rows });
    }
    if (p.action === 'bots') {
      const bots = rowsFor_(SHEET_BOTS, p.date).map(o => ({
        id: o.id, name: o.name, nickname: o.nickname, rules: o.rules,
        time: o.timestamp instanceof Date ? o.timestamp.getTime() : 0
      }));
      return json_({ ok: true, bots: bots });
    }
    return json_({ ok: false, error: '알 수 없는 요청' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    if (!validDate_(body.date)) return json_({ ok: false, error: '날짜 형식 오류' });
    if (/^hoa/.test(body.action || '')) return json_(hoaPost_(body)); // HumanOrAi.gs (잠금은 안에서 처리)
    lock.waitLock(10000);

    if (body.action === 'submitWords') {
      const words = (body.words || []).map(w => String(w));
      if (words.length !== 6 || !words.every(w => WORDS.indexOf(w) >= 0)) {
        return json_({ ok: false, error: '단어 목록에 없는 단어가 있습니다' });
      }
      const nickname = clean_(body.nickname, 20) || '익명';
      ss_().getSheetByName(SHEET_WORDS).appendRow([new Date(), "'" + body.date, nickname].concat(words));
      return json_({ ok: true });
    }

    if (body.action === 'saveBot') {
      const rules = JSON.stringify(body.rules || {});
      if (rules.length > MAX_RULES_JSON) return json_({ ok: false, error: '규칙이 너무 깁니다' });
      const name = clean_(body.name, 30) || '이름 없는 챗봇';
      const nickname = clean_(body.nickname, 20) || '익명';
      const id = Utilities.getUuid().slice(0, 8);
      ss_().getSheetByName(SHEET_BOTS).appendRow([new Date(), "'" + body.date, id, name, nickname, rules]);
      return json_({ ok: true, id: id });
    }

    return json_({ ok: false, error: '알 수 없는 요청' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
