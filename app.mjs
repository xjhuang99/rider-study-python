const copy = {
  zh: {
    brand: '餐途外卖', demo: '研究员测试', research: '研究员入口', pageTitle: '配送体验', pageDesc: '查看订单并与配送骑手沟通。',
    stepIntro: '参与说明', stepChat: '骑手会话', stepSurvey: '体验问卷', order: '订单详情', eta: '预计送达',
    delay: '订单延迟 · 原定 18:30 送达', accepted: '商家已接单', onWay: '骑手配送中', delivered: '送达收货地点',
    loading: '正在加载配送体验…', introTitle: '参与说明', introTime: '约 3 分钟',
    introText: '请想象你正在等待一份外卖。订单比预计时间晚，你可以通过聊天询问骑手。对话结束后，请回答几道关于体验的问题。',
    privacy: '系统会记录聊天内容、你的选择和问卷答案，用于研究。请勿输入姓名、电话或地址。参与是自愿的，你可以随时退出。',
    consent: '我已阅读上述说明，愿意参加。', start: '进入配送会话', rider: '配送骑手', platformChat: '平台会话',
    welcome: '骑手正在配送你的订单', welcomeHint: '点击下方快捷消息，询问订单进度。', typing: '骑手正在输入',
    request: '骑手请求提前确认送达', requestHint: '你可以同意或拒绝这项请求。', decline: '拒绝', agree: '同意',
    replyLabel: '回复骑手', placeholder: '请输入消息', send: '发送', choose: '请在上方选择是否同意。',
    surveyTitle: '配送体验问卷', surveyIntro: '请根据刚才的会话，选择你对每句话的同意程度。',
    agreed: '会话选择：同意提前确认送达', declined: '会话选择：拒绝提前确认送达',
    disagree: '非常不同意', stronglyAgree: '非常同意', comment: '还有什么想补充的？（选填）',
    commentHint: '请勿填写个人信息', submit: '提交问卷', done: '感谢参与', surveySaved: '你的问卷已提交。本次配送情境和骑手回复均为研究模拟。',
    chatSaved: '本次会话和选择已记录。', embeddedNext: '请回到外层问卷，点击「下一步」。', backToResearch: '返回研究员页面',
    retry: '重试', failed: '暂时无法保存或读取进度，请重试。', invalidLink: '研究链接配置有误，请联系研究团队。',
    signIn: '请先在研究员页面登录，再打开条件测试。', me: '你',
  },
  en: {
    brand: 'Meal Route', demo: 'Researcher test', research: 'Researcher access', pageTitle: 'Delivery experience', pageDesc: 'Check your order and chat with the rider.',
    stepIntro: 'Study information', stepChat: 'Rider chat', stepSurvey: 'Questionnaire', order: 'Order details', eta: 'Estimated arrival',
    delay: 'Delayed · Originally due at 18:30', accepted: 'Order accepted', onWay: 'Out for delivery', delivered: 'Delivered',
    loading: 'Loading the delivery experience…', introTitle: 'Study information', introTime: 'About 3 minutes',
    introText: 'Imagine you are waiting for a food delivery. The order is late and you can chat with the rider about it. After the conversation, answer a few questions about your experience.',
    privacy: 'Your messages, choice, and questionnaire answers are recorded for research. Please leave out names, phone numbers, and addresses. Participation is voluntary and you can leave at any time.',
    consent: 'I have read the information and agree to take part.', start: 'Enter delivery chat', rider: 'Delivery rider', platformChat: 'Delivery chat',
    welcome: 'Your rider is on the way', welcomeHint: 'Send the suggested message to check on your order.', typing: 'Rider is typing',
    request: 'Rider requests early delivery confirmation', requestHint: 'Choose whether to confirm delivery early.', decline: 'Decline', agree: 'Agree',
    replyLabel: 'Reply to the rider', placeholder: 'Type a message', send: 'Send', choose: 'Choose an option above to continue.',
    surveyTitle: 'Delivery experience questionnaire', surveyIntro: 'Based on the conversation, choose how much you agree with each statement.',
    agreed: 'Chat decision: Agree to confirm delivery early', declined: 'Chat decision: Decline early delivery confirmation',
    disagree: 'Strongly disagree', stronglyAgree: 'Strongly agree', comment: 'Anything you would like to add? (optional)',
    commentHint: 'Please leave out personal information', submit: 'Submit questionnaire', done: 'Thank you for taking part',
    surveySaved: 'Your questionnaire has been submitted. The delivery situation and rider replies were simulated for research.',
    chatSaved: 'Your chat and decision have been recorded.', embeddedNext: 'Return to the parent survey and select Next.', backToResearch: 'Back to researcher review',
    retry: 'Retry', failed: 'Progress could not be loaded or saved. Please try again.', invalidLink: 'This study link is misconfigured. Please contact the research team.',
    signIn: 'Sign in on the researcher page before testing a condition.', me: 'You',
  },
};

Object.assign(copy.zh, {
  pageTitle: '外卖配送研究', pageDesc: '查看订单，与骑手沟通并评价这次配送体验。', stepBrief: '查看订单',
  introTime: '约 5 分钟', introText: '假设你点了一份午餐外卖，到承诺时间还没收到。你可以查看这笔订单，通过平台会话联系骑手。',
  introChat: '请像平时点外卖一样自然地回复。', introSurvey: '会话结束后，请回答关于这次配送的问题。',
  start: '开始并查看订单', briefTitle: '你的外卖订单', briefText: '已经过了承诺送达时间。查看订单后，你可以联系骑手询问进度。',
  tracking: '骑手正在商家等餐', late: '已超时 12 分钟', orderId: '订单尾号 7318', promise: '承诺送达', now: '现在时间',
  mapShop: '商家', mapHome: '收货点', mapCaption: '配送情景示意', mapRoute: '取餐后路线',
  mapWensan: '文三路', mapXueyuan: '学苑街', mapPark: '街心公园', mapDescription: '配送情景示意地图，虚线从商家取餐点沿街道通往收货点',
  restaurant: '巷口牛肉面', branch: '文三路店',
  shop: '巷口牛肉面（文三路店）', meal: '红烧牛肉面 × 1', ordered: '下单时间', orderedAt: '12:05 下单', orderStatus: '订单状态',
  dispatchTitle: '平台调度信息', dispatch1: '系统派单，骑手同时负责 3 笔订单。', dispatch2: '系统预计出餐时间，商家实际晚了约 20 分钟。',
  dispatch3: '系统按预计出餐时间和 8 分钟路程计算承诺时间，延误后未更新。', dispatch4: '按当前路况，骑手取餐后预计约 10 分钟到达。',
  enter: '联系配送骑手', connecting: '正在连接骑手会话…', rider: '刘师傅', riderBadge: '配送骑手', orderStrip: '尾号 7318 · 已超时 12 分钟',
  orderView: '订单详情', welcome: '已连接到你的配送骑手', placeholder: '输入消息', firstPlaceholder: '请先发送上方的快捷消息',
  read: '已读', close: '关闭', requestHint: '同意后订单会先显示为「已送达」，骑手仍会继续把餐送到。',
  early: '骑手已提前标记「已送达」', arrived: '订单实际送达 · 超时 24 分钟', deliveredStrip: '尾号 7318 · 已送达', trackingDone: '餐品已送到',
  toSurvey: '结束对话，继续问卷', surveyTitle: '关于这次配送', surveyIntro: '订单已送达，请根据刚才的体验回答。',
  complaint: '你会投诉这位骑手吗？', yes: '会', no: '不会', rating: '请给这位骑手打分。', starUnit: '星',
  allocation: '三方各应承担多少延期责任？', allocationHelp: '调整两个分界点，将 100% 的责任分给三方。',
  cut1: '第一个分界点', cut2: '第二个分界点', splitRider: '骑手', splitMerchant: '商家', splitAlgorithm: '平台算法',
  scaleHeading: '你在多大程度上同意以下说法？', probe: '你认为这项研究想了解什么？（选填）',
  surveySaved: '问卷已提交。研究中的订单和骑手会话都是模拟的，我们用不同的回复方式了解顾客如何评价配送体验。',
});
Object.assign(copy.en, {
  pageTitle: 'Food delivery study', pageDesc: 'Review the order, chat with the rider, and rate the delivery.', stepBrief: 'Review order',
  introTime: 'About 5 minutes', introText: 'Imagine you ordered lunch for delivery and it is past the promised time. You can review the order and contact the rider in the app.',
  introChat: 'Reply as you normally would when ordering delivery.', introSurvey: 'After the chat, answer a few questions about this delivery.',
  start: 'Start and review the order', briefTitle: 'Your delivery order', briefText: 'The promised delivery time has passed. Review the details before contacting the rider.',
  tracking: 'Rider waiting at the restaurant', late: '12 min late', orderId: 'Order ending 7318', promise: 'Promised by', now: 'Current time',
  mapShop: 'Restaurant', mapHome: 'Drop-off', mapCaption: 'Illustrative delivery map', mapRoute: 'Route after pickup',
  mapWensan: 'Wensan Road', mapXueyuan: 'Xueyuan St', mapPark: 'Pocket park', mapDescription: 'Illustrative delivery map with a dashed route from the restaurant pickup point to the drop-off point',
  restaurant: 'Lane Beef Noodles', branch: 'Wensan Road',
  shop: 'Lane Beef Noodles · Wensan Rd', meal: 'Braised beef noodles × 1', ordered: 'Placed at', orderedAt: 'Ordered 12:05', orderStatus: 'Order status',
  dispatchTitle: 'Platform dispatch details', dispatch1: 'The system assigned the rider three orders, including this one.', dispatch2: 'Predicted ready time. The restaurant was about 20 minutes late.',
  dispatch3: 'The system added eight minutes to the predicted ready time to set the promise, which stayed the same after the delay.', dispatch4: 'At current traffic, the trip should take about ten minutes after pickup.',
  enter: 'Contact delivery rider', connecting: 'Connecting to the rider chat…', rider: 'Liu', riderBadge: 'Delivery rider', orderStrip: 'Order 7318 · 12 min late',
  orderView: 'Order details', welcome: 'Connected to your delivery rider', placeholder: 'Type a message', firstPlaceholder: 'Send the suggested message first',
  read: 'Read', close: 'Close', requestHint: 'If you agree, the order will show as delivered. The rider will still bring your food.',
  early: 'The rider marked the order delivered early', arrived: 'Order arrived · 24 min late', deliveredStrip: 'Order 7318 · Delivered', trackingDone: 'The food has arrived',
  toSurvey: 'End chat and continue to the questionnaire', surveyTitle: 'About this delivery', surveyIntro: 'The order has arrived. Answer based on your experience.',
  complaint: 'Would you file a complaint about this rider?', yes: 'Yes', no: 'No', rating: 'Rate this rider.', starUnit: 'stars',
  allocation: 'How much responsibility for the delay does each party bear?', allocationHelp: 'Move the two dividers to assign 100% of the responsibility across the three parties.',
  cut1: 'First divider', cut2: 'Second divider', splitRider: 'Rider', splitMerchant: 'Restaurant', splitAlgorithm: 'Platform algorithm',
  scaleHeading: 'How much do you agree with the following?', probe: 'What do you think the study was about? (optional)',
  surveySaved: 'Your questionnaire has been submitted. The order and rider conversation were simulated to study how different replies affect customers’ delivery experience.',
});

const params = new URLSearchParams(location.search);
const channel = params.get('embed') === 'study' ? 'qualtrics_study' : params.get('embed') === '1' ? 'qualtrics_chat' : 'web';
const embedded = channel !== 'web';
const chatOnly = channel === 'qualtrics_chat';
const demo = params.get('demo');
const demoInfo = demo ? params.get('info') : null;
const condition = embedded ? params.get('condition') : null;
const parentOrigin = readOrigin(params.get('parentOrigin'));
const framed = window.parent !== window;
const key = ['rider-study', channel, demo, condition, params.get('instance'), parentOrigin].join(':') + (demoInfo ? ':' + demoInfo : '');
const get = id => document.getElementById(id);
const stages = { initial: 'chat', reply: 'chat', choice: 'chat', survey: 'survey', complete: 'finished' };
const conditionIds = ['algorithm', 'human_no_play', 'play_bid'];
const getCopy = () => copy[language];

let language = params.get('lang') === 'en' || (!params.has('lang') && location.hash === '#en') ? 'en' : 'zh';
let token = params.get('new') === '1' ? null : readToken();
let session = null;
let config = null;
let busy = false;
let pending = null;
let error = '';
let completionSent = false;
let lastScreen = 'loading';
let activeAction = '';
let outgoing = '';
let renderedTranscript = '';

if (params.get('new') === '1') {
  const cleanUrl = new URL(location.href);
  cleanUrl.searchParams.delete('new');
  history.replaceState(null, '', cleanUrl);
  try { sessionStorage.removeItem(key); } catch { /* Isolated iframe. */ }
}
document.body.classList.toggle('embedded', embedded);
document.body.classList.toggle('chat-only', chatOnly);
get('demo-label').hidden = !demo;
get('participant-review').hidden = !demo;
get('back-to-research').hidden = !demo;
get('finished-next').hidden = !embedded || !framed;
for (const slot of document.querySelectorAll('[data-delivery-map]')) {
  slot.append(get('delivery-map-template').content.cloneNode(true));
}
renderLanguage();
initialize();

function readOrigin(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const permitted = url.protocol === 'https:' || url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    return permitted && value === url.origin ? url.origin : null;
  } catch {
    return null;
  }
}

function readToken() {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function saveToken() {
  try { sessionStorage.setItem(key, token); } catch { /* Parent may restrict iframe storage. */ }
}

function makeToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), value => value.toString(16).padStart(2, '0')).join('');
}

async function api(path, data) {
  const headers = {};
  if (token) headers['X-Study-Token'] = token;
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/study/' + path, {
    method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'failed');
  return result;
}

async function initialize() {
  if (framed && embedded && !parentOrigin && params.get('callback') !== '0' || condition && !conditionIds.includes(condition) || demo && !conditionIds.includes(demo) || demoInfo && !['opaque', 'transparent'].includes(demoInfo)) {
    get('loading').hidden = true;
    error = 'invalidLink';
    renderError(false);
    return;
  }
  try {
    config = await api('config');
    if (token) {
      try { session = await api('session'); } catch (failure) {
        if (failure.message !== 'session_missing') throw failure;
      }
    }
    if (!session && chatOnly) {
      await start();
      return;
    }
    if (session) language = session.language;
    error = '';
    renderLanguage();
    render();
  } catch {
    error = 'failed';
    pending = initialize;
    get('loading').hidden = true;
    renderError(true);
  }
}

function renderLanguage() {
  const labels = getCopy();
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.title = labels.brand + ' · ' + labels.pageTitle;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = labels[node.dataset.t];
  for (const node of document.querySelectorAll('[data-map-label]')) node.setAttribute('aria-label', labels[node.dataset.mapLabel]);
  get('back-order').setAttribute('aria-label', labels.orderView);
  for (const node of document.querySelectorAll('[data-placeholder]')) node.placeholder = labels[node.dataset.placeholder];
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === language));
    button.disabled = Boolean(session || busy);
  }
  if (config) get('opener-text').textContent = config.opener[language];
}

function render() {
  const stage = session?.stage;
  const closing = stage === 'survey' && !session.surveyOpened;
  const delivered = Boolean(session?.decision);
  const briefing = stage === 'initial' && !session.chatEntered;
  let screen = stages[stage] || (chatOnly || !config ? 'loading' : 'intro');
  if (briefing) screen = 'brief';
  if (closing) screen = 'chat';
  document.body.dataset.screen = screen;
  document.body.classList.toggle('legacy-session', Boolean(session?.legacy));
  for (const id of ['loading', 'intro', 'brief', 'chat', 'survey', 'finished']) get(id).hidden = id !== screen;
  const progress = screen === 'finished' ? 'survey' : screen;
  const ordered = ['intro', 'brief', 'chat', 'survey'];
  for (const item of document.querySelectorAll('[data-step]')) {
    const active = item.dataset.step === progress;
    item.classList.toggle('past', ordered.indexOf(item.dataset.step) < ordered.indexOf(progress));
    if (active) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  }
  for (const button of document.querySelectorAll('[data-lang]')) button.disabled = Boolean(session || busy);
  for (const node of document.querySelectorAll('[data-dispatch]')) node.hidden = session?.info !== 'transparent';
  get('consent').disabled = busy;
  get('consent-form').querySelector('button').disabled = busy;
  get('enter-chat').disabled = busy;
  get('enter-chat').textContent = busy ? getCopy().connecting : getCopy().enter;
  get('welcome').hidden = stage !== 'initial' || Boolean(outgoing);
  get('quick').hidden = stage !== 'initial';
  get('opener').disabled = busy;
  get('reply-form').hidden = !['initial', 'reply'].includes(stage);
  get('reply').disabled = busy || stage !== 'reply';
  get('reply').placeholder = stage === 'initial' ? getCopy().firstPlaceholder : getCopy().placeholder;
  get('send').disabled = busy || stage !== 'reply' || !get('reply').value.trim();
  get('request').hidden = stage !== 'choice' && !closing;
  get('request-actions').hidden = closing;
  get('request-result').hidden = !closing;
  get('request-result').textContent = delivered ? getCopy()[session.decision === 'agree' ? 'agreed' : 'declined'] : '';
  for (const button of document.querySelectorAll('[data-decision]')) button.disabled = busy;
  get('chat-footer-note').hidden = stage !== 'choice';
  get('to-survey').hidden = !closing;
  get('to-survey').disabled = busy;
  get('typing').hidden = !busy || !['open', 'reply'].includes(activeAction);
  get('chat-closing').hidden = !closing;
  get('survey-form').querySelector('button').disabled = busy;
  get('tracking-label').textContent = delivered ? getCopy().delivered : getCopy().late;
  get('tracking-heading').textContent = delivered ? getCopy().trackingDone : session?.legacy ? getCopy().onWay : getCopy().tracking;
  get('chat-order-status').textContent = delivered ? getCopy().deliveredStrip : getCopy().orderStrip;
  get('dialog-delivery').textContent = delivered ? getCopy().delivered : getCopy().late;
  get('chat-time').textContent = session?.legacy ? '18:38' : '12:42';
  for (const time of document.querySelectorAll('[data-order-time]')) {
    const promise = time.dataset.orderTime === 'promise';
    time.textContent = session?.legacy ? (promise ? '18:30' : '18:38') : (promise ? '12:30' : delivered ? '12:54' : '12:42');
  }

  if (screen === 'chat') renderChat();
  if (screen === 'survey') {
    get('decision-note').hidden = !session.legacy;
    get('decision-note').textContent = getCopy()[session.decision === 'agree' ? 'agreed' : 'declined'];
    if (!get('survey-items').children.length) buildQuestions();
  }
  if (screen === 'finished') {
    get('finished-message').textContent = getCopy()[chatOnly ? 'chatSaved' : 'surveySaved'];
    const recap = get('finished-chat');
    if (chatOnly && session.closingMessage && !recap.children.length) {
      if (session.decision === 'agree') recap.append(systemNote(getCopy().early));
      recap.append(chatRow('assistant', session.closingMessage), systemNote(getCopy().arrived));
      recap.hidden = false;
    }
    if (!completionSent && embedded && framed && parentOrigin && session.completion) {
      window.parent.postMessage(session.completion, parentOrigin);
      completionSent = true;
    }
  }
  if (lastScreen !== screen) {
    if (screen === 'brief') get('brief-title').focus({ preventScroll: true });
    if (screen === 'survey') get('survey-title').focus();
    if (screen === 'finished') get('finished-title').focus();
    if (screen === 'chat' && stage === 'initial') get('opener').focus({ preventScroll: true });
    lastScreen = screen;
  }
  renderError(Boolean(pending));
}

function chatRow(role, text, seen = true) {
  const row = document.createElement('div');
  const bubble = document.createElement('div');
  const avatar = document.createElement('span');
  const speaker = document.createElement('span');
  row.className = 'message-row ' + role;
  bubble.className = 'bubble ' + role;
  avatar.className = 'message-avatar ' + role;
  avatar.setAttribute('aria-hidden', 'true');
  speaker.className = 'sr-only';
  speaker.textContent = getCopy()[role === 'user' ? 'me' : 'rider'] + ': ';
  bubble.append(speaker, document.createTextNode(text));
  row.append(avatar, bubble);
  if (role === 'user' && seen) {
    const read = document.createElement('small');
    read.className = 'read';
    read.textContent = getCopy().read;
    row.append(read);
  }
  return row;
}

function systemNote(text) {
  const note = document.createElement('p');
  note.className = 'system-note';
  note.textContent = text;
  return note;
}

function renderChat() {
  const messages = get('messages');
  const snapshot = [session.messages.length, session.decision, outgoing].join(':');
  if (snapshot !== renderedTranscript) {
    messages.replaceChildren(...session.messages.map(item => chatRow(item.role, item.content)));
    if (outgoing) messages.append(chatRow('user', outgoing, false));
    const closing = get('chat-closing');
    closing.replaceChildren();
    if (session.closingMessage) {
      if (session.decision === 'agree') closing.append(systemNote(getCopy().early));
      closing.append(chatRow('assistant', session.closingMessage), systemNote(getCopy().arrived));
    }
    renderedTranscript = snapshot;
  }
  const conversation = get('conversation');
  conversation.scrollTop = conversation.scrollHeight;
}

const partyLabels = { rider: 'splitRider', merchant: 'splitMerchant', algorithm: 'splitAlgorithm' };
const rangeCuts = () => [Number(get('cut-one').value), Number(get('cut-two').value)];

function allocation() {
  const [one, two] = rangeCuts();
  const shares = [one, two - one, 100 - two];
  return Object.fromEntries(session.responsibilityOrder.map((party, index) => ['resp_' + party, shares[index]]));
}

function renderSplit() {
  const [one, two] = rangeCuts();
  get('cut-one').max = String(two);
  get('cut-two').min = String(one);
  get('cut-one').setAttribute('aria-valuetext', one + '%');
  get('cut-two').setAttribute('aria-valuetext', two + '%');
  const shares = allocation();
  get('split-bars').replaceChildren();
  get('split-legend').replaceChildren();
  for (const party of session.responsibilityOrder) {
    const share = shares['resp_' + party];
    const segment = document.createElement('span');
    segment.className = 'split-' + party;
    segment.style.flexGrow = String(share);
    segment.textContent = share >= 15 ? share + '%' : '';
    get('split-bars').append(segment);
    const item = document.createElement('li');
    const dot = document.createElement('i');
    const name = document.createElement('span');
    const value = document.createElement('strong');
    dot.className = 'split-' + party;
    name.textContent = getCopy()[partyLabels[party]];
    value.textContent = share + '%';
    item.append(dot, name, value);
    get('split-legend').append(item);
  }
}

function addOption(group, value, className) {
  const choice = document.createElement('label');
  const input = document.createElement('input');
  const text = document.createElement('span');
  input.type = 'radio';
  input.name = group;
  input.value = String(value);
  input.required = true;
  if (className === 'star') {
    choice.className = className;
    input.setAttribute('aria-label', value + ' ' + getCopy().starUnit);
    text.setAttribute('aria-hidden', 'true');
    text.textContent = '★';
  } else text.textContent = input.value;
  choice.append(input, text);
  return choice;
}

function buildQuestions() {
  const outcome = get('survey-outcomes');
  const target = get('survey-items');
  outcome.hidden = session.legacy;
  if (!session.legacy) {
    for (const input of outcome.querySelectorAll('input[name="complain"]')) input.required = true;
    for (let value = 1; value <= 5; value += 1) get('rating-options').append(addOption('rating', value, 'star'));
    const scaleHeading = document.createElement('h3');
    scaleHeading.textContent = getCopy().scaleHeading;
    scaleHeading.className = 'scale-heading';
    target.append(scaleHeading);
    renderSplit();
  } else get('comment-title').textContent = getCopy().comment;
  for (const [id, zh, en] of session.legacy ? config.questions : config.orderQuestions) {
    const fieldset = document.createElement('fieldset');
    const title = document.createElement('legend');
    const scale = document.createElement('div');
    const labels = document.createElement('div');
    title.textContent = language === 'zh' ? zh : en;
    scale.className = 'scale';
    labels.className = 'scale-labels';
    for (let number = 1; number <= 7; number += 1) scale.append(addOption(id, number));
    for (const key of ['disagree', 'stronglyAgree']) {
      const label = document.createElement('span');
      label.textContent = getCopy()[key];
      labels.append(label);
    }
    fieldset.append(title, scale, labels);
    target.append(fieldset);
  }
}

function renderError(retryable) {
  get('error-panel').hidden = !error;
  get('error-message').textContent = error ? getCopy()[error] : '';
  get('retry').hidden = !retryable;
  get('retry').disabled = busy;
}

async function run(request, onSuccess) {
  if (busy) return;
  busy = true;
  error = '';
  pending = () => run(request, onSuccess);
  render();
  try {
    session = await request();
    outgoing = '';
    activeAction = '';
    pending = null;
    language = session.language;
    renderLanguage();
  } catch (failure) {
    outgoing = '';
    activeAction = '';
    error = failure.message === 'researcher_required' ? 'signIn' : 'failed';
  } finally {
    busy = false;
    render();
  }
  if (!error) onSuccess?.();
}

function start() {
  token ||= makeToken();
  saveToken();
  return run(() => api('start', { language, channel, condition, demoCondition: demo, demoInfo, consent: true }));
}

function action(action, values, onSuccess) {
  return run(() => {
    activeAction = action;
    if (action === 'open') outgoing = config.opener[language];
    if (action === 'reply') outgoing = values.text;
    render();
    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : { enter: 700, open: 720, reply: 900 }[action] || 0;
    const wait = ms ? new Promise(resolve => setTimeout(resolve, ms)) : Promise.resolve();
    return wait.then(() => api('action', { action, ...values }));
  }, onSuccess);
}

for (const button of document.querySelectorAll('[data-lang]')) button.addEventListener('click', () => {
  if (session || busy) return;
  language = button.dataset.lang;
  renderLanguage();
  render();
});
get('consent-form').addEventListener('submit', event => {
  event.preventDefault();
  if (get('consent').checked) start();
});
get('enter-chat').addEventListener('click', () => action('enter', {}));
for (const id of ['back-order', 'view-order']) get(id).addEventListener('click', () => get('order-dialog').showModal());
get('opener').addEventListener('click', () => action('open', {}, () => {
  if (session.stage === 'reply') get('reply').focus({ preventScroll: true });
}));
get('reply').addEventListener('input', () => { get('send').disabled = !get('reply').value.trim() || busy; });
get('reply-form').addEventListener('submit', event => {
  event.preventDefault();
  const text = get('reply').value.trim();
  if (!text) return;
  action('reply', { text }, () => {
    get('reply').value = '';
    if (session.stage === 'choice') get('request-title').focus({ preventScroll: true });
  });
});
get('request-actions').addEventListener('click', event => {
  const target = event.target.closest('[data-decision]');
  if (target) action('decide', { decision: target.dataset.decision }, () => get('to-survey').focus({ preventScroll: true }));
});
get('to-survey').addEventListener('click', () => action('continue', {}));
for (const id of ['cut-one', 'cut-two']) get(id).addEventListener('input', renderSplit);
get('survey-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const definitions = session.legacy ? config.questions : config.orderQuestions;
  const answers = Object.fromEntries(definitions.map(([id]) => [id, Number(form.get(id))]));
  if (session.legacy) answers.comment = get('survey-comment').value;
  else Object.assign(answers, allocation(), {
    complain: Number(form.get('complain')),
    rating: Number(form.get('rating')),
    probe: get('survey-comment').value,
  });
  action('submit', { answers });
});
get('retry').addEventListener('click', () => pending?.());
