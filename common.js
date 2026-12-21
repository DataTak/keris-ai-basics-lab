// 연수 날짜(한국 시간 기준 오늘)를 데이터 구분 코드로 사용한다. ?date=YYYY-MM-DD 로 다른 날짜를 볼 수 있다.
function trainingDate() {
  const q = new URLSearchParams(location.search).get('date');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}

function apiReady() {
  return typeof API_URL === 'string' && API_URL.startsWith('https://');
}

async function apiGet(params) {
  const url = API_URL + '?' + new URLSearchParams(params).toString();
  const res = await fetch(url);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || '요청 실패');
  return data;
}

async function apiPost(body) {
  // text/plain 으로 보내야 Apps Script 웹앱에서 사전 요청(CORS preflight) 없이 처리된다.
  const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(body) });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || '요청 실패');
  return data;
}

function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function setupTabs(root) {
  const buttons = root.querySelectorAll('.tabs button');
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== b.dataset.tab));
    root.dispatchEvent(new CustomEvent('tabchange', { detail: b.dataset.tab }));
  }));
}

document.addEventListener('DOMContentLoaded', () => {
  const d = document.querySelector('[data-date]');
  if (d) d.textContent = '연수 날짜 ' + trainingDate();
});
