/**
 * 사람일까, AI일까? (글을 한 편씩 보고 누가 썼는지 맞히는 활동)
 * - Code.gs 와 같은 Apps Script 프로젝트에 파일로 추가한다.
 * - AI 글은 공개 저장소에 두지 않는다. 비공개 파일(AiTexts.gs)의 HOA_AI_TEXTS 를 setupHoa() 가 시트로 옮긴다.
 * - 처음 한 번 setupHoa 를 실행하면 시트와 교수자 비밀번호가 만들어진다.
 */
const HOA_TOPICS = ['제일 좋아하는 음식', '스트레스받을 때 하는 일', '주말 아침에 하는 일'];
const HOA_MIN_LEN = 20;
const HOA_MAX_LEN = 80;
const HOA_QUESTIONS = 10;
const HOA_MIN_WRITERS = 4;
const HOA_HEAD = {
  hoa_texts: ['date', 'id', 'pid', 'name', 'topic', 'text', 'excluded', 'timestamp'],
  hoa_ai: ['id', 'topic', 'text', 'use'],
  hoa_quiz: ['date', 'pid', 'name', 'items', 'answers', 'score', 'timestamp']
};

function setupHoa() {
  const ss = ss_();
  Object.keys(HOA_HEAD).forEach(n => {
    if (!ss.getSheetByName(n)) hoaAppend_(ss.insertSheet(n), [HOA_HEAD[n]]);
  });
  const ai = ss.getSheetByName('hoa_ai');
  if (ai.getLastRow() < 2) {
    hoaAppend_(ai, HOA_AI_TEXTS.map((r, i) => ['a' + (i + 1), HOA_TOPICS[r[0]], r[1], 'Y']));
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('HOA_PASSWORD')) {
    props.setProperty('HOA_PASSWORD', Utilities.getUuid().replace(/-/g, '').slice(0, 8));
  }
  Logger.log('교수자 비밀번호: ' + props.getProperty('HOA_PASSWORD'));
  Logger.log('AI 글 ' + (ai.getLastRow() - 1) + '편, 시트: ' + ss.getUrl());
}

/**
 * AiTexts.gs 를 바꾼 뒤 한 번 실행한다. 새로 생긴 글만 추가하고, 목록에 없는 이전 글은 출제에서만 뺀다(use = N).
 * 이전 글을 지우지 않으므로 지난 연수의 결과 화면은 그대로 유지된다. 목록에 그대로 있는 글의 use 값은 바꾸지 않는다.
 */
function replaceAiTexts() {
  const sh = hoaSheet_('hoa_ai');
  const key = (topic, text) => topic + '\n' + text;
  const list = HOA_AI_TEXTS.map(r => [HOA_TOPICS[r[0]], r[1]]);
  const wanted = new Set(list.map(r => key(r[0], r[1])));
  const old = hoaRows_('hoa_ai');
  const have = new Set(old.map(r => key(r.topic, r.text)));
  if (old.length) {
    sh.getRange(2, HOA_HEAD.hoa_ai.indexOf('use') + 1, old.length, 1)
      .setValues(old.map(r => [wanted.has(key(r.topic, r.text)) ? r.use : 'N']));
  }
  hoaAppend_(sh, list.filter(r => !have.has(key(r[0], r[1]))).map((r, i) => ['a' + (old.length + i + 1), r[0], r[1], 'Y']));
  SpreadsheetApp.flush();
  const rows = hoaRows_('hoa_ai');
  Logger.log('출제할 글 ' + rows.filter(r => r.use === 'Y').length + '편, 제외한 이전 글 ' + rows.filter(r => r.use === 'N').length + '편');
}

/* ---------- 시트·상태 ---------- */

const hoaSheets_ = {}; // 한 번의 실행 안에서 시트를 다시 열지 않도록 보관
function hoaSheet_(name) {
  return hoaSheets_[name] || (hoaSheets_[name] = ss_().getSheetByName(name));
}


function hoaAppend_(sh, rows) {
  if (!rows.length) return 0;
  const start = sh.getLastRow() + 1;
  if (start + rows.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 100);
  sh.getRange(start, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
  return start;
}

function hoaRows_(name, date) {
  const values = hoaSheet_(name).getDataRange().getValues();
  const head = values.shift();
  return values.map((r, i) => {
    const o = { row: i + 2 };
    head.forEach((h, c) => { o[h] = String(r[c]); });
    return o;
  }).filter(o => !date || o.date === date);
}

function hoaSet_(name, row, col, value) {
  hoaSheet_(name).getRange(row, HOA_HEAD[name].indexOf(col) + 1).setValue(value);
}

function hoaNow_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'); }

function hoaState_(date) {
  const key = 'HOA_STATE_' + date;
  const cache = CacheService.getScriptCache();
  let raw = cache.get(key);
  if (!raw) {
    raw = PropertiesService.getScriptProperties().getProperty(key) || '{"phase":"write","round":0}';
    cache.put(key, raw, 21600);
  }
  return JSON.parse(raw);
}

function hoaSetState_(date, state) {
  const raw = JSON.stringify(state);
  PropertiesService.getScriptProperties().setProperty('HOA_STATE_' + date, raw);
  CacheService.getScriptCache().put('HOA_STATE_' + date, raw, 21600);
}

function hoaCachePut_(key, obj, sec) {
  try { CacheService.getScriptCache().put(key, JSON.stringify(obj), sec); } catch (e) {} // 100KB 초과 시 캐시만 생략
}

/** 이모티콘·줄바꿈을 없애고, 시트에서 수식으로 해석되는 첫 글자를 뺀다. */
function hoaClean_(s, max) {
  const t = String(s == null ? '' : s)
    .replace(/[\p{Extended_Pictographic}\u200b-\u200f\ufe0f\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}]/gu, '')
    .replace(/[\s\u0000-\u001f]+/g, ' ').replace(/^[\s=+\-@']+/, '').trim();
  return Array.from(t).slice(0, max).join('');
}

/* ---------- 요청 처리 (Code.gs 의 doGet·doPost 에서 호출) ---------- */

function hoaGet_(p) {
  const state = hoaState_(p.date);
  if (p.action === 'hoaState') return { ok: true, phase: state.phase, round: state.round };
  if (p.action === 'hoaResults') {
    if (state.phase !== 'reveal') return { ok: false, error: '아직 결과를 공개하지 않았습니다' };
    return { ok: true, items: hoaStats_(p.date, state, true) };
  }
  return { ok: false, error: '알 수 없는 요청' };
}

function hoaPost_(b) {
  if (b.action === 'hoaAdmin') return hoaAdmin_(b);
  if (!/^[0-9a-f-]{36}$/.test(String(b.pid || ''))) return { ok: false, error: '참여자 정보 오류' };
  if (b.action === 'hoaMe') return hoaMe_(b);
  if (b.action === 'hoaWrite') return hoaLocked_(() => hoaWrite_(b));
  if (b.action === 'hoaQuiz') return hoaQuiz_(b);
  if (b.action === 'hoaAnswer') return hoaLocked_(() => hoaAnswer_(b));
  return { ok: false, error: '알 수 없는 요청' };
}

function hoaLocked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, retry: true, error: '접속이 몰리고 있습니다' };
  try {
    const out = fn();
    SpreadsheetApp.flush();
    return out;
  } finally { lock.releaseLock(); }
}

/* ---------- 참여자 ---------- */

function hoaWrite_(b) {
  if (hoaState_(b.date).phase !== 'write') return { ok: false, error: '글쓰기가 끝났습니다' };
  const name = hoaClean_(b.name, 20);
  const texts = HOA_TOPICS.map((t, i) => hoaClean_((b.texts || [])[i], HOA_MAX_LEN));
  if (!name) return { ok: false, error: '이름을 적어 주세요' };
  if (texts.some(t => Array.from(t).length < HOA_MIN_LEN)) return { ok: false, error: '세 질문에 모두 ' + HOA_MIN_LEN + '자 이상 적어 주세요' };
  const mine = hoaRows_('hoa_texts', b.date).filter(r => r.pid === b.pid);
  const add = [];
  texts.forEach((text, i) => {
    const old = mine.find(r => r.topic === HOA_TOPICS[i]);
    if (old) {
      hoaSheet_('hoa_texts').getRange(old.row, 1, 1, 8).setNumberFormat('@')
        .setValues([[b.date, old.id, b.pid, name, old.topic, text, old.excluded, hoaNow_()]]);
    } else {
      add.push([b.date, 'h' + Utilities.getUuid().slice(0, 8), b.pid, name, HOA_TOPICS[i], text, '', hoaNow_()]);
    }
  });
  hoaAppend_(hoaSheet_('hoa_texts'), add);
  return { ok: true, name: name, texts: texts };
}

function hoaFindQuiz_(date, round, pid) {
  const key = 'HOA_Q_' + date + '_' + round + '_' + pid;
  const hit = CacheService.getScriptCache().get(key);
  if (hit) return JSON.parse(hit);
  const q = hoaRows_('hoa_quiz', date).find(r => r.pid === pid);
  if (!q) return null;
  const rec = hoaRecord_(q, hoaTextMap_(date));
  hoaCachePut_(key, rec, 21600);
  return rec;
}

function hoaRecord_(q, map) {
  const ids = q.items.split(',');
  return {
    row: q.row, name: q.name, ids: ids, answers: q.answers, score: q.score,
    items: ids.map(id => ({ topic: map[id].topic, text: map[id].text }))
  };
}

function hoaTextMap_(date) {
  const map = {};
  hoaRows_('hoa_texts', date).forEach(r => { map[r.id] = r; });
  hoaRows_('hoa_ai').forEach(r => { map[r.id] = r; });
  return map;
}

function hoaMe_(b) {
  const state = hoaState_(b.date);
  const out = { ok: true, phase: state.phase, round: state.round };
  if (state.phase === 'write') {
    const mine = hoaRows_('hoa_texts', b.date).filter(r => r.pid === b.pid);
    if (mine.length) {
      out.name = mine[0].name;
      out.texts = HOA_TOPICS.map(t => (mine.find(r => r.topic === t) || { text: '' }).text);
    }
    return out;
  }
  const q = hoaFindQuiz_(b.date, state.round, b.pid);
  if (!q) return out;
  out.name = q.name;
  if (q.score !== '') out.score = Number(q.score);
  if (state.phase === 'reveal') {
    const stat = {};
    hoaStats_(b.date, state, true).forEach(s => { stat[s.id] = s; });
    out.detail = q.ids.map((id, i) => Object.assign({ mine: q.answers.charAt(i) }, stat[id]));
  }
  return out;
}

/** 이름만 적고 뒤늦게 들어온 참여자에게는 이때 문제를 만들어 준다. */
function hoaQuiz_(b) {
  const state = hoaState_(b.date);
  if (state.phase !== 'play') return { ok: false, error: '지금은 문제를 풀 수 없습니다' };
  let q = hoaFindQuiz_(b.date, state.round, b.pid);
  if (!q) {
    const name = hoaClean_(b.name, 20);
    if (!name) return { ok: true, needName: true };
    const made = hoaLocked_(() => {
      const quizzes = hoaRows_('hoa_quiz', b.date);
      if (quizzes.some(r => r.pid === b.pid)) return { ok: true };
      const used = {};
      quizzes.forEach(r => r.items.split(',').forEach(id => { used[id] = (used[id] || 0) + 1; }));
      const items = hoaPick_(state, hoaTextMap_(b.date), b.pid, used);
      hoaAppend_(hoaSheet_('hoa_quiz'), [[b.date, b.pid, name, items.join(','), '', '', '']]);
      return { ok: true };
    });
    if (!made.ok) return made;
    q = hoaFindQuiz_(b.date, state.round, b.pid);
  }
  return { ok: true, name: q.name, items: q.items, done: q.score !== '' };
}

function hoaAnswer_(b) {
  const state = hoaState_(b.date);
  const q = hoaFindQuiz_(b.date, state.round, b.pid);
  if (!q) return { ok: false, error: '문제를 찾을 수 없습니다' };
  if (q.score !== '') return { ok: true, score: Number(q.score) }; // 다시 보내도 처음 점수를 유지
  if (state.phase !== 'play') return { ok: false, error: '문제 풀이가 끝났습니다' };
  const ans = String(b.answers || '');
  if (ans.length !== q.ids.length || !/^[HA]+$/.test(ans)) return { ok: false, error: '답이 모두 채워지지 않았습니다' };
  const score = q.ids.filter((id, i) => ans.charAt(i) === (id.charAt(0) === 'h' ? 'H' : 'A')).length;
  hoaSheet_('hoa_quiz').getRange(q.row, 5, 1, 3).setNumberFormat('@').setValues([[ans, String(score), hoaNow_()]]);
  q.answers = ans;
  q.score = String(score);
  hoaCachePut_('HOA_Q_' + b.date + '_' + state.round + '_' + b.pid, q, 21600);
  return { ok: true, score: score };
}

/* ---------- 출제 ---------- */

function hoaShuffle_(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hoaTone_(text) {
  const t = text.replace(/[\s.!?~…,ㅎㅋㅠㅜ^]+$/, '');
  if (/(요|니다|니까|죠)$/.test(t)) return 'polite';
  if (/다$/.test(t)) return 'plain';
  const c = t.charCodeAt(t.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 === 16 ? 'eum' : 'noun';
}

/** 두 글의 겉모양이 얼마나 다른지 나타내는 값. 작을수록 구별하기 어렵다. */
function hoaDist_(a, b) {
  return Math.abs(a.length - b.length) + (hoaTone_(a) === hoaTone_(b) ? 0 : 12) + (/[.]$/.test(a) === /[.]$/.test(b) ? 0 : 3);
}

/** 출제할 사람 글과, 겉모양이 비슷한 AI 글을 고른다. */
function hoaPool_(texts, ai) {
  const byPid = {};
  hoaShuffle_(texts).forEach(t => { (byPid[t.pid] = byPid[t.pid] || []).push(t); });
  const writers = hoaShuffle_(Object.keys(byPid));
  const target = Math.min(texts.length, Math.max(writers.length, 15));
  const topicN = {};
  const human = [];
  while (human.length < target) {
    writers.forEach(pid => {
      if (human.length >= target || !byPid[pid].length) return;
      byPid[pid].sort((x, y) => (topicN[x.topic] || 0) - (topicN[y.topic] || 0)); // 주제를 고르게
      const t = byPid[pid].shift();
      topicN[t.topic] = (topicN[t.topic] || 0) + 1;
      human.push(t);
    });
  }
  const nAi = Math.max(10, Math.ceil(human.length / 2));
  const left = ai.slice();
  const pairs = [];
  const order = hoaShuffle_(human);
  for (let i = 0; pairs.length < nAi && left.length; i++) {
    const h = order[i % order.length];
    let best = -1, bestD = Infinity;
    left.forEach((a, k) => {
      const d = hoaDist_(h.text, a.text) + (a.topic === h.topic ? 0 : 100) + Math.random() * 3;
      if (d < bestD) { bestD = d; best = k; }
    });
    pairs.push({ h: h, a: left.splice(best, 1)[0], d: bestD });
  }
  // 공통 문항: 겉모양이 가장 비슷한 두 쌍 (글쓴이는 서로 다르게)
  pairs.sort((x, y) => x.d - y.d);
  const p1 = pairs[0];
  const p2 = pairs.find(p => p.h.pid !== p1.h.pid) || pairs[1];
  return { human: human.map(t => t.id), ai: pairs.map(p => p.a.id), common: [p1.h.id, p2.h.id, p1.a.id, p2.a.id] };
}

/** 한 사람의 10문항: 공통 4문항 + 적게 나온 글 우선. 본인 글은 빠진다. */
function hoaPick_(pool, map, pid, used) {
  const picked = [];
  const topicN = {};
  const take = id => {
    picked.push(id);
    used[id] = (used[id] || 0) + 1;
    topicN[map[id].topic] = (topicN[map[id].topic] || 0) + 1;
  };
  const ok = id => picked.indexOf(id) < 0 && map[id].pid !== pid;
  const fill = (ids, n) => {
    while (n-- > 0) {
      const c = ids.filter(ok);
      if (!c.length) return;
      const cost = id => (used[id] || 0) * 10 + (topicN[map[id].topic] || 0) * 3 + Math.random();
      take(c.map(id => [cost(id), id]).sort((x, y) => x[0] - y[0])[0][1]);
    }
  };
  pool.common.filter(ok).forEach(take);
  const nHuman = 4 + Math.floor(Math.random() * 3);
  fill(pool.human, nHuman - picked.filter(id => id.charAt(0) === 'h').length);
  fill(pool.ai, HOA_QUESTIONS - picked.length);
  return hoaShuffle_(picked);
}

/* ---------- 집계 ---------- */

/** 글마다 답한 사람 수(n)와 틀린 사람 수(wrong). 사람 글은 모두, AI 글은 출제된 것만 돌려준다. */
function hoaStats_(date, state, useCache) {
  const key = 'HOA_S_' + date + '_' + state.round;
  const hit = useCache && CacheService.getScriptCache().get(key);
  if (hit) return JSON.parse(hit);
  const n = {}, wrong = {}, seen = {};
  hoaRows_('hoa_quiz', date).forEach(q => q.items.split(',').forEach((id, i) => {
    seen[id] = true;
    if (q.score === '') return;
    n[id] = (n[id] || 0) + 1;
    if (q.answers.charAt(i) !== (id.charAt(0) === 'h' ? 'H' : 'A')) wrong[id] = (wrong[id] || 0) + 1;
  }));
  const map = hoaTextMap_(date);
  const out = Object.keys(map)
    .filter(id => (id.charAt(0) === 'h' ? map[id].excluded !== 'Y' || seen[id] : seen[id]))
    .map(id => ({
      id: id, truth: id.charAt(0) === 'h' ? 'H' : 'A', topic: map[id].topic, text: map[id].text,
      name: map[id].name || '', n: n[id] || 0, wrong: wrong[id] || 0
    }));
  if (useCache) hoaCachePut_(key, out, 21600);
  return out;
}

/* ---------- 교수자 ---------- */

function hoaAdmin_(b) {
  const pw = PropertiesService.getScriptProperties().getProperty('HOA_PASSWORD');
  if (!pw || String(b.pw || '') !== pw) {
    Utilities.sleep(1000);
    return { ok: false, auth: true, error: '비밀번호가 맞지 않습니다' };
  }
  if (b.op === 'status') return hoaStatus_(b.date);
  return hoaLocked_(() => {
    const err = hoaAdminOp_(b);
    if (err) return { ok: false, error: err };
    SpreadsheetApp.flush();
    return hoaStatus_(b.date);
  });
}

function hoaAdminOp_(b) {
  const date = b.date;
  const state = hoaState_(date);
  if (b.op === 'exclude') {
    if (state.phase !== 'write') return '게임을 시작한 뒤에는 바꿀 수 없습니다';
    const t = hoaRows_('hoa_texts', date).find(r => r.id === b.id);
    if (!t) return '글을 찾을 수 없습니다';
    hoaSet_('hoa_texts', t.row, 'excluded', b.on ? 'Y' : '');
    return '';
  }
  if (b.op === 'start') {
    if (state.phase !== 'write') return '';
    const all = hoaRows_('hoa_texts', date).filter(t => HOA_TOPICS.includes(t.topic)); // 주제를 바꾸기 전의 글은 뺀다
    const texts = all.filter(t => t.excluded !== 'Y');
    if (new Set(texts.map(t => t.pid)).size < HOA_MIN_WRITERS) return HOA_MIN_WRITERS + '명 이상이 글을 제출해야 시작할 수 있습니다';
    const pool = hoaPool_(texts, hoaRows_('hoa_ai').filter(a => a.use === 'Y'));
    const map = hoaTextMap_(date);
    const names = {};
    all.forEach(t => { names[t.pid] = t.name; });
    const used = {};
    const rows = hoaShuffle_(Object.keys(names)).map(pid => [date, pid, names[pid], hoaPick_(pool, map, pid, used).join(','), '', '', '']);
    const start = hoaAppend_(hoaSheet_('hoa_quiz'), rows);
    const round = Date.now();
    const cache = {};
    rows.forEach((r, i) => {
      cache['HOA_Q_' + date + '_' + round + '_' + r[1]] =
        JSON.stringify(hoaRecord_({ row: start + i, name: r[2], items: r[3], answers: '', score: '' }, map));
    });
    SpreadsheetApp.flush();
    try { CacheService.getScriptCache().putAll(cache, 21600); } catch (e) {}
    hoaSetState_(date, Object.assign({ phase: 'play', round: round }, pool));
    return '';
  }
  if (b.op === 'reveal') {
    if (state.phase === 'write') return '먼저 게임을 시작해 주세요';
    state.phase = 'reveal';
    hoaStats_(date, state, false);
    hoaSetState_(date, state);
    return '';
  }
  if (b.op === 'reset' || b.op === 'wipe') {
    // 행을 지우지 않고 날짜에 표시만 붙여, 실수로 눌러도 시트에서 되살릴 수 있게 한다.
    const mark = date + ' 이전 ' + hoaNow_().slice(11);
    hoaRows_('hoa_quiz', date).forEach(r => hoaSet_('hoa_quiz', r.row, 'date', mark));
    if (b.op === 'wipe') hoaRows_('hoa_texts', date).forEach(r => hoaSet_('hoa_texts', r.row, 'date', mark));
    hoaSetState_(date, { phase: 'write', round: Date.now() });
    return '';
  }
  if (b.op === 'clearNames') {
    // 초기화로 표시만 붙은 이전 기록까지 함께 지운다.
    ['hoa_texts', 'hoa_quiz'].forEach(s => hoaRows_(s).filter(r => r.date.slice(0, 10) === date)
      .forEach(r => hoaSet_(s, r.row, 'name', '익명')));
    if (state.round) {
      const c = CacheService.getScriptCache();
      c.remove('HOA_S_' + date + '_' + state.round);
      hoaRows_('hoa_quiz', date).forEach(r => c.remove('HOA_Q_' + date + '_' + state.round + '_' + r.pid));
    }
    return '';
  }
  return '알 수 없는 요청';
}

function hoaStatus_(date) {
  const state = hoaState_(date);
  const texts = hoaRows_('hoa_texts', date).filter(t => HOA_TOPICS.includes(t.topic));
  const out = { ok: true, phase: state.phase, round: state.round, writers: new Set(texts.map(t => t.pid)).size };
  if (state.phase === 'write') {
    out.texts = texts.map(t => ({ id: t.id, topic: t.topic, text: t.text, excluded: t.excluded === 'Y' })); // 이름은 보내지 않는다
    return out;
  }
  const quizzes = hoaRows_('hoa_quiz', date);
  out.total = quizzes.length;
  out.scores = quizzes.filter(q => q.score !== '').map(q => Number(q.score));
  out.common = state.common;
  out.items = hoaStats_(date, state, false);
  return out;
}
