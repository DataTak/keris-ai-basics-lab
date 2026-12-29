// 「사람일까, AI일까?」 참여자·교수자 화면에서 함께 쓰는 함수
const HOA_TOPICS = ['제일 좋아하는 음식', '스트레스받을 때 하는 일', '주말 아침에 하는 일'];
const HOA_ASK = ['제일 좋아하는 음식은 무엇이고, 왜 좋아하나요?', '스트레스받을 때 주로 무엇을 하나요? 하고 나면 어떤가요?', '주말 아침에 주로 무엇을 하나요? 그렇게 하는 이유나 떠오르는 장면은 무엇인가요?'];
const HOA_MIN = 20, HOA_MAX = 80;
const askOf = topic => HOA_ASK[HOA_TOPICS.indexOf(topic)] || topic;
// 서버와 같은 기준으로 글자 수를 센다 (그림 이모티콘과 겹친 공백은 빼고 계산)
const hoaLen = s => Array.from(s.replace(/[\p{Extended_Pictographic}\u200b-\u200f\ufe0f\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}]/gu, '').replace(/\s+/g, ' ').replace(/^[\s=+\-@']+/, '').trim()).length;
const WHO = { H: '사람', A: 'AI' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 접속이 몰려 실패하면 간격을 늘려 가며 다시 시도한다. 서버가 알려 준 오류는 다시 시도하지 않는다.
async function hoaCall(body, tries = 5) {
  for (let i = 0; ; i++) {
    let data = null;
    try {
      const get = body.action === 'hoaState' || body.action === 'hoaResults';
      const payload = { date: trainingDate(), ...body };
      const res = get
        ? await fetch(API_URL + '?' + new URLSearchParams({ ...payload, t: Date.now() }))
        : await fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) });
      data = await res.json();
    } catch (e) { /* 연결 실패 또는 JSON이 아닌 오류 화면 */ }
    if (data && data.ok) return data;
    if (data && !data.retry) throw Object.assign(new Error(data.error || '요청 실패'), { auth: data.auth });
    if (i + 1 >= tries) throw new Error('연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.');
    await sleep(700 * (i + 1) + Math.random() * 1200);
  }
}

const rate = s => s.n ? Math.round(s.wrong / s.n * 100) : 0;

// 많이 착각한 글 순서. 답한 사람이 너무 적은 글은 우연일 수 있어 뒤로 미룬다.
function hoaFooled(items, truth, max) {
  const list = items.filter(s => s.truth === truth && s.wrong > 0);
  const min = Math.min(3, Math.max(0, ...list.map(s => s.n)));
  return list.filter(s => s.n >= min).sort((a, b) => rate(b) - rate(a) || b.n - a.n).slice(0, max);
}

function hoaItem(s, extra = '') {
  const other = s.truth === 'H' ? 'A' : 'H';
  return `<div class="item ${s.truth}">
    <span class="tag ${s.truth}">${s.truth === 'H' ? '사람 · ' + esc(s.name || '익명') : 'AI'}</span> ${extra}
    <div>${esc(s.text)}</div>
    <div class="meta">${s.n ? `${s.n}명 중 ${s.wrong}명이 ${WHO[other]}${other === 'H' ? '이' : ''}라고 답했습니다` : '문제로 나오지 않은 글입니다'}</div>
  </div>`;
}

function hoaFooledHtml(items, max) {
  const sec = (title, truth) => {
    const l = hoaFooled(items, truth, max);
    return `<div><h3>${title}</h3>${l.map(s => hoaItem(s)).join('') || '<p class="muted">착각한 사람이 없습니다.</p>'}</div>`;
  };
  return `<div class="grid2">${sec('AI로 가장 많이 오해받은 사람 글', 'H')}${sec('사람으로 가장 많이 오해받은 AI 글', 'A')}</div>`;
}

function hoaGalleryHtml(items) {
  return HOA_TOPICS.map(t => {
    const col = (truth, label) => `<div><h3>${label}</h3>${items.filter(s => s.topic === t && s.truth === truth)
      .sort((a, b) => rate(b) - rate(a)).map(s => hoaItem(s)).join('') || '<p class="muted">글이 없습니다.</p>'}</div>`;
    return `<h2 class="sec">${esc(t)}</h2><div class="grid2">${col('H', '사람이 쓴 글')}${col('A', 'AI가 쓴 글')}</div>`;
  }).join('');
}
