const copy = {
  zh: {
    brand: '餐途外卖', demo: '研究员测试', research: '研究员入口',
    title: '订单超时', status: '配送中 · 已超时 12 分钟', orderId: '订单尾号 7318',
    shop: '巷口牛肉面（文三路店）', meal: '招牌红烧牛肉面 ×1',
    ordered: '下单时间', promise: '承诺送达', now: '现在时间',
    enter: '联系骑手', returnChat: '返回聊天', connecting: '正在连接…',
    orderView: '订单详情', orderStrip: '尾号 7318 · 已超时 12 分钟',
    rider: '刘师傅', riderBadge: '配送骑手', platformChat: '平台会话',
    welcome: '已连接到你的配送骑手', welcomeHint: '点击下方快捷消息，询问订单进度。',
    typing: '骑手正在输入', replyLabel: '回复骑手', placeholder: '请输入消息', send: '发送',
    request: '骑手请求提前确认送达', requestHint: '同意后订单会先显示为「已送达」，骑手仍会继续把餐送到。',
    decline: '拒绝', agree: '同意', declined: '你已拒绝提前确认。', agreed: '你已同意提前确认。',
    choose: '请在上方选择是否同意。', early: '订单已被提前标记为送达', arrived: '订单实际送达',
    delivered: '订单已送达', deliveredStrip: '尾号 7318 · 已送达',
    chatEnded: '本次骑手会话已结束。', feedback: '评价本次配送',
    mapDescription: '配送路线示意图，从商家到收货点。', mapWensan: '文三路', mapXueyuan: '学苑街', mapPark: '街心公园',
    mapShop: '商家', mapHome: '收货点', mapCaption: '配送情景示意', mapRoute: '配送路线',
    retry: '重试', failed: '暂时无法连接，请重试。', invalidLink: '研究链接有误，请联系研究团队。',
    signIn: '请先登录研究员工作台，再打开条件测试链接。',
  },
  en: {
    brand: 'Cantu Delivery', demo: 'Researcher test', research: 'Researcher review',
    title: 'Your order is late', status: 'On the way · 12 min late', orderId: 'Order ending in 7318',
    shop: 'Lane Beef Noodles (Wensan Rd)', meal: 'Signature Braised Beef Noodles ×1',
    ordered: 'Ordered', promise: 'Promised by', now: 'Time now',
    enter: 'Contact rider', returnChat: 'Back to chat', connecting: 'Connecting…',
    orderView: 'Order details', orderStrip: 'Order 7318 · 12 min late',
    rider: 'Rider Liu', riderBadge: 'Delivery rider', platformChat: 'Delivery chat',
    welcome: 'Connected to your delivery rider', welcomeHint: 'Send the quick message below to ask about your order.',
    typing: 'Rider is typing', replyLabel: 'Reply to your rider', placeholder: 'Type a message', send: 'Send',
    request: 'The rider asks you to confirm delivery early',
    requestHint: 'If you agree, the order will show as delivered before it arrives. The rider will still bring your food.',
    decline: 'Decline', agree: 'Agree', declined: 'You declined to confirm early.', agreed: 'You agreed to confirm early.',
    choose: 'Choose whether to agree above.', early: 'Order marked as delivered early', arrived: 'Order arrived',
    delivered: 'Order delivered', deliveredStrip: 'Order 7318 · Delivered',
    chatEnded: 'This rider chat has ended.', feedback: 'Rate this delivery',
    mapDescription: 'Illustrated delivery route from the restaurant to the drop-off.',
    mapWensan: 'Wensan Rd', mapXueyuan: 'Xueyuan St', mapPark: 'Pocket park', mapShop: 'Restaurant',
    mapHome: 'Drop-off', mapCaption: 'Illustrated route', mapRoute: 'Delivery route',
    retry: 'Retry', failed: 'Connection unavailable. Please try again.', invalidLink: 'This study link is invalid. Contact the research team.',
    signIn: 'Sign in to researcher review before opening a condition test.',
  },
};

const params = new URLSearchParams(location.search);
const embedded = ['1', 'study'].includes(params.get('embed'));
const framed = window.parent !== window;
const parentOrigin = readOrigin(params.get('parentOrigin'));
const demo = params.get('demo');
const condition = embedded ? params.get('condition') : null;
const groupId = params.get('group');
const allowed = ['algorithm', 'human_no_play', 'play_bid'];
const channel = embedded ? 'qualtrics_chat' : 'web';
const sessionScope = ['rider-order', channel, demo, condition, params.get('instance'), parentOrigin];
if (groupId !== null) sessionScope.push(groupId);
const storageKey = sessionScope.join(':');
const get = id => document.getElementById(id);
const labels = () => copy[language];

let language = params.get('lang') === 'en' || (!params.has('lang') && location.hash === '#en') ? 'en' : 'zh';
let session;
let config;
let token = readToken();
let showingOrder = true;
let busy = false;
let error = '';
let retry;
let completionSent = false;
let feedbackReady = false;
let outgoing = '';
let previousTranscript = '';

if (params.get('new') === '1') {
  token = null;
  try { sessionStorage.removeItem(storageKey); } catch { /* Storage can be isolated in embeds. */ }
  const url = new URL(location.href);
  url.searchParams.delete('new');
  history.replaceState(null, '', url);
}
document.body.classList.toggle('embedded', embedded);
get('demo-label').hidden = !demo;
get('participant-review').hidden = !demo;

function readOrigin(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    return (url.protocol === 'https:' || local) && url.origin === value ? value : null;
  } catch {
    return null;
  }
}

function readToken() {
  try { return sessionStorage.getItem(storageKey); } catch { return null; }
}

function saveToken() {
  try { sessionStorage.setItem(storageKey, token); } catch { /* Storage can be isolated in embeds. */ }
}

async function api(path, data) {
  const headers = {};
  if (token) headers['X-Study-Token'] = token;
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/study/' + path, {
    method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function translate() {
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.title = labels().title + ' · ' + labels().brand;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = labels()[node.dataset.t];
  for (const node of document.querySelectorAll('[data-map-label]')) node.setAttribute('aria-label', labels()[node.dataset.mapLabel]);
  for (const button of document.querySelectorAll('[data-lang]')) button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  get('back-order').setAttribute('aria-label', labels().orderView);
  get('reply').placeholder = labels().placeholder;
  if (config) get('opener-text').textContent = config.opener[language];
}

function textElement(tag, name, text) {
  const node = document.createElement(tag);
  node.className = name;
  node.textContent = text;
  return node;
}

function bubble(role, content) {
  const row = textElement('div', 'message-row ' + role, '');
  const avatar = textElement('span', 'message-avatar ' + role, '');
  avatar.setAttribute('aria-hidden', 'true');
  row.append(avatar, textElement('div', 'bubble ' + role, content));
  return row;
}

function renderTranscript() {
  const snapshot = JSON.stringify([session.messages, session.decision, session.closingMessage, outgoing]);
  if (snapshot === previousTranscript) return;
  previousTranscript = snapshot;
  const messages = get('messages');
  messages.replaceChildren(...session.messages.map(item => bubble(item.role, item.content)));
  if (outgoing) messages.append(bubble('user', outgoing));
  const closing = get('chat-closing');
  closing.replaceChildren();
  if (session.closingMessage) {
    if (session.decision === 'agree') closing.append(textElement('p', 'system-note', labels().early));
    closing.append(bubble('assistant', session.closingMessage), textElement('p', 'system-note', labels().arrived));
  }
  closing.hidden = !session.closingMessage;
}

function render() {
  const stage = session?.stage;
  const done = stage === 'complete';
  get('brief').hidden = !showingOrder;
  get('chat').hidden = showingOrder;
  get('enter-chat').disabled = busy || !config;
  get('enter-chat').textContent = labels()[busy && showingOrder ? 'connecting' : session ? 'returnChat' : 'enter'];
  for (const button of document.querySelectorAll('[data-lang]')) button.disabled = Boolean(session || busy);
  get('error-panel').hidden = !error;
  get('error-message').textContent = error ? labels()[error] : '';
  get('retry').hidden = !retry;
  if (!session) return;

  get('welcome').hidden = stage !== 'initial' || Boolean(outgoing);
  get('quick').hidden = stage !== 'initial';
  get('opener').disabled = busy;
  get('reply-form').hidden = stage !== 'reply';
  get('reply').disabled = busy || stage !== 'reply';
  get('send').disabled = busy || !get('reply').value.trim();
  get('typing').hidden = !outgoing;
  get('request').hidden = !['choice', 'complete'].includes(stage);
  get('request-actions').hidden = stage !== 'choice';
  for (const button of get('request-actions').querySelectorAll('button')) button.disabled = busy;
  get('chat-footer-note').hidden = stage !== 'choice';
  get('request-result').hidden = !done;
  get('request-result').textContent = labels()[session.decision === 'agree' ? 'agreed' : 'declined'];
  get('brief-title').textContent = labels()[done ? 'delivered' : 'title'];
  get('order-status-text').textContent = labels()[done ? 'delivered' : 'status'];
  get('order-status').classList.toggle('delivered', done);
  get('chat-order-status').textContent = labels()[done ? 'deliveredStrip' : 'orderStrip'];
  get('chat-footer').classList.toggle('is-closed', done);
  get('chat-complete').hidden = !done;
  get('continue-feedback').hidden = !done || !feedbackReady;
  renderTranscript();
  const conversation = get('conversation');
  conversation.scrollTop = conversation.scrollHeight;

  if (done && !completionSent && framed && embedded && parentOrigin && session.completion) {
    const result = { ...session.completion };
    if (params.get('transcript') === '1' && session.transcript) result.transcript = session.transcript;
    window.parent.postMessage(result, parentOrigin);
    completionSent = true;
  }
}

async function initialize() {
  if ((framed && embedded && !parentOrigin && params.get('callback') !== '0') ||
      (groupId !== null && !/^[a-f0-9]{32}$/.test(groupId)) ||
      [demo, condition].some(value => value !== null && !allowed.includes(value))) {
    error = 'invalidLink';
    render();
    return;
  }
  try {
    config = await api('config');
    if (token) {
      try { session = await api('session'); }
      catch (failure) {
        if (failure.message !== 'session_missing') throw failure;
        token = null;
      }
    }
    if (session) {
      language = session.language;
      showingOrder = false;
    }
    error = '';
    retry = null;
    translate();
  } catch {
    error = 'failed';
    retry = initialize;
  }
  render();
}

async function run(request, onSuccess, message = '') {
  if (busy) return;
  busy = true;
  error = '';
  outgoing = message;
  retry = null;
  render();
  try {
    session = await request();
  } catch (failure) {
    if (failure.message === 'researcher_required') error = 'signIn';
    else if (['group_not_found', 'invalid_group'].includes(failure.message)) error = 'invalidLink';
    else error = 'failed';
    if (error === 'failed') retry = () => run(request, onSuccess, message);
  } finally {
    busy = false;
    outgoing = '';
  }
  if (!error) onSuccess?.();
  render();
}

function showChat() {
  showingOrder = false;
  render();
  get('chat-title').focus();
}

for (const button of document.querySelectorAll('[data-lang]')) {
  button.addEventListener('click', () => {
    language = button.dataset.lang;
    translate();
    render();
  });
}
get('enter-chat').addEventListener('click', () => {
  if (session) return showChat();
  token ||= Array.from(crypto.getRandomValues(new Uint8Array(32)), value => value.toString(16).padStart(2, '0')).join('');
  saveToken();
  run(() => api('start', { language, channel, condition, demoCondition: demo, groupId }), showChat);
});
for (const id of ['back-order', 'view-order']) get(id).addEventListener('click', () => {
  showingOrder = true;
  render();
  get('brief-title').focus();
});
get('opener').addEventListener('click', () => {
  run(() => api('action', { action: 'open' }), () => {
    render();
    get('reply').focus();
  }, config.opener[language]);
});
get('reply').addEventListener('input', () => { get('send').disabled = busy || !get('reply').value.trim(); });
get('reply-form').addEventListener('submit', event => {
  event.preventDefault();
  const text = get('reply').value.trim();
  if (!text) return;
  run(() => api('action', { action: 'reply', text }), () => {
    get('reply').value = '';
    render();
    get('request-title').focus();
  }, text);
});
get('request-actions').addEventListener('click', event => {
  const button = event.target.closest('[data-decision]');
  if (button) run(() => api('action', { action: 'decide', decision: button.dataset.decision }));
});
window.addEventListener('message', event => {
  if (!framed || !embedded || !parentOrigin || event.origin !== parentOrigin || event.source !== window.parent) return;
  const completion = session?.completion;
  const message = event.data;
  if (!completion || message?.type !== 'rider-chat:feedback-ready' || message.version !== 1 ||
      message.sessionId !== completion.sessionId) return;
  feedbackReady = true;
  render();
});
get('continue-feedback').addEventListener('click', event => {
  if (!feedbackReady || !session?.completion) return;
  event.currentTarget.disabled = true;
  window.parent.postMessage({
    type: 'rider-chat:continue',
    version: 1,
    sessionId: session.completion.sessionId,
  }, parentOrigin);
});
get('retry').addEventListener('click', () => retry?.());

translate();
initialize();
