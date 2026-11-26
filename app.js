const chat = document.getElementById('chat');
const form = document.getElementById('composer');
const input = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const statusText = document.getElementById('statusText');
const notice = document.getElementById('notice');
const clearButton = document.getElementById('clearButton');

const history = [];
const API_PATH = '/api/chat'; // این مسیر بعداً به Worker امن متصل می‌شود.

function addMessage(text, who) {
  const article = document.createElement('article');
  article.className = `message ${who}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  const label = document.createElement('div');
  label.className = 'time';
  label.textContent = who === 'kyle' ? 'KYLE' : 'YOU';
  article.append(bubble, label);
  chat.appendChild(article);
  chat.scrollTop = chat.scrollHeight;
  return article;
}

function setBusy(busy) {
  sendButton.disabled = busy;
  input.disabled = busy;
  statusText.textContent = busy ? 'در حال نوشتن...' : 'آماده‌ی گفتگو';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message || sendButton.disabled) return;
  addMessage(message, 'user');
  history.push({ role: 'user', content: message });
  input.value = '';
  input.style.height = 'auto';
  setBusy(true);
  notice.textContent = 'کایل دارد جواب می‌دهد...';

  try {
    const response = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-16) })
    });
    if (!response.ok) throw new Error('اتصال هوش مصنوعی هنوز تنظیم نشده یا موقتاً در دسترس نیست.');
    const data = await response.json();
    const reply = (data.reply || '').trim();
    if (!reply) throw new Error('پاسخی دریافت نشد. دوباره امتحان کن.');
    addMessage(reply, 'kyle');
    history.push({ role: 'assistant', content: reply });
    notice.textContent = 'گفتگو بین تو و کایل';
  } catch (error) {
    addMessage('فعلاً نمی‌توانم جوابت را دریافت کنم. اتصال هوش مصنوعی هنوز راه‌اندازی نشده؛ بعد از تنظیم آن دوباره امتحان کن.', 'kyle');
    history.pop();
    notice.textContent = error.message;
  } finally {
    setBusy(false);
    input.focus();
  }
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 120) + 'px';
});
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
clearButton.addEventListener('click', () => {
  if (!confirm('گفتگوی فعلی پاک شود؟')) return;
  history.length = 0;
  chat.innerHTML = '<div class="date-label">HEIR OF SHADOWS</div>';
  addMessage('خب. از اول شروع کنیم. این بار می‌خواهی درباره‌ی چه چیزی حرف بزنیم؟', 'kyle');
  notice.textContent = 'گفتگوی تازه';
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
