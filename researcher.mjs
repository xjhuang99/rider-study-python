const node = id => document.getElementById(id);
const labels = {
  initial: '待发起会话', reply: '等待回复', choice: '等待选择', survey: '填写问卷', complete: '已完成',
  agree: '同意', decline: '拒绝', script: '脚本回复', model: '模型回复',
  opaque: '简版', transparent: '透明版',
  early_confirmation_requested: '骑手请求提前确认送达', marked_delivered_early: '骑手提前标记已送达', order_arrived: '订单实际送达',
};
const formatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
let config = null;
let bridgeSource = '';
let page = 1;
let requestCount = 0;
let detailRequest = 0;

function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  if (className) result.className = className;
  return result;
}

async function api(route, data) {
  const options = data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {};
  const response = await fetch('/api/researcher/' + route, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'failed');
  return result;
}

function showLogin(show) {
  node('workspace').hidden = show;
  node('login').hidden = !show;
  node('logout').hidden = show;
  node('loading').hidden = true;
  if (show) node('password').focus();
}

function showError(message) {
  node('page-error').hidden = !message;
  node('page-error').textContent = message || '';
}

function handleError(error) {
  if (error.message === 'researcher_required') {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    showLogin(true);
    return;
  }
  showError('无法加载研究数据，请刷新页面重试。');
}

async function enterWorkspace() {
  showError('');
  config = await api('config');
  renderPrompts();
  showLogin(false);
  await loadRecords();
}

function renderPrompts() {
  const select = node('filters').elements.condition;
  const savedCondition = select.value;
  for (const option of Array.from(select.options).slice(1)) option.remove();
  node('prompts').replaceChildren();
  node('version').textContent = config.version;
  node('common-prompt').textContent = config.commonPrompt;
  for (const [id, language] of Object.entries(config.conditions)) {
    const option = element('option', language.zh);
    option.value = id;
    select.append(option);
    const card = element('article', undefined, 'prompt-card');
    const link = element('a', '测试此条件', 'secondary');
    link.href = '/?' + new URLSearchParams({ demo: id, info: node('test-info').value, new: '1' });
    link.target = '_blank';
    link.rel = 'noopener';
    card.append(element('h3', language.zh), element('code', id), element('p', config.prompts[id]), link);
    node('prompts').append(card);
  }
  select.value = savedCondition;
}

async function loadRecords() {
  const sequence = ++requestCount;
  const filters = new URLSearchParams(new FormData(node('filters')));
  node('export').href = '/api/researcher/export?' + filters.toString();
  filters.set('page', String(page));
  try {
    const data = await api('records?' + filters.toString());
    if (sequence !== requestCount) return;
    for (const key of ['total', 'completed', 'agreed', 'declined']) node(key).textContent = String(data.counts[key]);
    const totalPages = Math.max(1, Math.ceil(data.counts.total / data.pageSize));
    node('result-count').textContent = '共 ' + data.counts.total + ' 条';
    node('pagination').hidden = totalPages === 1;
    node('page-text').textContent = data.page + ' / ' + totalPages;
    node('previous').disabled = data.page === 1;
    node('next-page').disabled = data.page >= totalPages;
    renderRows(data.rows);
    showError('');
  } catch (error) {
    if (sequence === requestCount) handleError(error);
  }
}

function pill(text, completed = false) {
  return element('span', text, completed ? 'pill complete' : 'pill');
}

function renderRows(rows) {
  node('rows').replaceChildren();
  node('empty').hidden = rows.length > 0;
  for (const record of rows) {
    const row = element('tr');
    for (const text of [
      record.id.slice(0, 10),
      config.conditions[record.condition].zh,
      labels[record.info_condition],
      record.is_demo ? '研究员测试' : '参与者',
      labels[record.decision] || '—',
    ]) row.append(element('td', text));
    const status = element('td');
    status.append(pill(labels[record.stage], record.stage === 'complete'));
    const action = element('td');
    const open = element('button', '查看', 'text-button table-open');
    open.type = 'button';
    open.setAttribute('aria-label', '查看会话 ' + record.id.slice(0, 10));
    open.addEventListener('click', () => viewRecord(record.id));
    action.append(open);
    row.append(status, element('td', formatter.format(new Date(record.started_at))), action);
    node('rows').append(row);
  }
}

async function viewRecord(id) {
  const sequence = ++detailRequest;
  const dialog = node('detail-dialog');
  const content = node('detail-content');
  node('detail-id').textContent = id;
  content.replaceChildren(element('p', '加载中…'));
  dialog.showModal();
  try {
    const result = await api('records/' + id);
    if (sequence !== detailRequest || !dialog.open) return;
    renderDetail(result, content);
  } catch (error) {
    if (error.message === 'researcher_required') handleError(error);
    else if (sequence === detailRequest) content.replaceChildren(element('p', '无法读取这条记录。'));
  }
}

function section(title) {
  const result = element('section', undefined, 'record-section');
  result.append(element('h3', title));
  return result;
}

function renderDetail(record, content) {
  const meta = element('div', undefined, 'record-summary');
  meta.append(
    pill(config.conditions[record.condition].zh),
    pill(labels[record.info_condition]),
    pill(record.prompt_version),
    pill(record.is_demo ? '研究员测试' : '参与者'),
    pill(labels[record.stage], record.stage === 'complete'),
    pill(labels[record.decision] || '尚未选择'),
    pill(record.model_name || labels[record.reply_mode]),
  );
  const transcript = section('会话原文');
  if (record.messages.length) {
    const messages = element('div', undefined, 'messages');
    for (const message of record.messages) {
      const speaker = message.role === 'user' ? '参与者' : message.role === 'assistant' ? '骑手' : '系统';
      messages.append(element('div', speaker + '：' + (message.content || labels[message.event]), 'bubble ' + message.role));
    }
    transcript.append(messages);
  } else transcript.append(element('p', '尚未发出消息。'));

  const survey = section('问卷答案');
  if (record.order_questionnaire) {
    const outcomes = record.order_questionnaire;
    const answers = element('ul', undefined, 'answers');
    for (const [text, value] of [
      ['是否投诉', outcomes.complain ? '会' : '不会'],
      ['骑手评分', outcomes.rating + ' / 5'],
      ['延期责任 · 骑手', outcomes.resp_rider + '%'],
      ['延期责任 · 商家', outcomes.resp_merchant + '%'],
      ['延期责任 · 平台算法', outcomes.resp_algorithm + '%'],
      ['人性化均分（反向题已换算）', outcomes.humanness_mean.toFixed(2) + ' / 7'],
      ...config.orderQuestions.map(([key, zh, en]) => [record.language === 'zh' ? zh : en, outcomes[key] + ' / 7']),
    ]) {
      const item = element('li');
      item.append(element('span', text), element('strong', value));
      answers.append(item);
    }
    survey.append(answers);
    if (outcomes.probe) survey.append(element('p', outcomes.probe));
  } else if (record.questionnaire) {
    const answers = element('ul', undefined, 'answers');
    for (const [key, zh, en] of config.questions) {
      const item = element('li');
      item.append(element('span', record.language === 'zh' ? zh : en), element('strong', record.questionnaire[key] + ' / 7'));
      answers.append(item);
    }
    survey.append(answers);
    if (record.questionnaire.comment) survey.append(element('p', record.questionnaire.comment));
  } else {
    survey.append(element('p', record.channel === 'qualtrics_chat' ? '问卷由 Qualtrics 收集。' : '尚未提交问卷。'));
  }
  content.replaceChildren(meta, transcript, survey);
}

function getEmbedUrl() {
  try {
    const url = new URL(node('embed-url').value.trim());
    if (url.username || url.password) return null;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    url.search = '';
    url.hash = '';
    return url;
  } catch {
    return null;
  }
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function refreshEmbed() {
  const url = getEmbedUrl();
  const mode = node('embed-mode').value;
  const language = node('embed-language').value;
  const assigned = node('embed-condition').value === 'qualtrics';
  const piped = '${e://Field/rider_condition}';
  node('copy-status').textContent = '';
  node('copy-frame').disabled = !url;
  node('copy-mount').disabled = !url;
  node('copy-bridge').disabled = !bridgeSource || !url;
  node('preview-frame').hidden = !url;
  if (!url) {
    node('frame-code').value = '';
    node('mount-code').value = '';
    return;
  }
  const preview = new URL('/', location.origin);
  preview.search = new URLSearchParams({ embed: mode, lang: language, callback: '0', demo: 'algorithm', new: '1' });
  node('preview-frame').href = preview.href;
  const frame = new URL(url);
  frame.search = new URLSearchParams({ embed: mode, lang: language, callback: '0' });
  const src = frame.href + (assigned ? '&condition=' + piped : '');
  const height = mode === 'study' ? '750' : '560';
  node('frame-code').value = '<iframe title="配送体验" src="' + escapeHtml(src) + '" width="100%" height="' + height + '" style="border:0"></iframe>';
  const condition = assigned ? ' data-condition="' + piped + '"' : '';
  node('mount-code').value = '<div data-rider-chat data-site="' + escapeHtml(url.href) + '" data-mode="' + mode + '" data-language="' + language + '"' + condition + '></div>';
  node('bridge-code').value = bridgeSource;
}

async function copyField(field) {
  const source = node(field);
  try {
    await navigator.clipboard.writeText(source.value);
    node('copy-status').textContent = '已复制，可粘贴到 Qualtrics。';
  } catch {
    source.focus();
    source.select();
    node('copy-status').textContent = '代码已选中，请使用复制快捷键。';
  }
}

node('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  node('login-error').hidden = true;
  try {
    await api('login', { password: node('password').value });
    await enterWorkspace();
    node('password').value = '';
  } catch (error) {
    node('login-error').textContent = error.message === 'wrong_password' ? '密码不正确。' : '无法登录，请重试。';
    node('login-error').hidden = false;
  } finally {
    button.disabled = false;
  }
});

node('logout').addEventListener('click', async () => {
  try {
    await api('logout', {});
    showLogin(true);
  } catch (error) {
    handleError(error);
  }
});

node('filters').addEventListener('change', () => { page = 1; loadRecords(); });
node('test-info').addEventListener('change', renderPrompts);
node('previous').addEventListener('click', () => { if (page > 1) { page -= 1; loadRecords(); } });
node('next-page').addEventListener('click', () => { page += 1; loadRecords(); });

node('embed').addEventListener('click', async () => {
  const origin = location.origin;
  if (!node('embed-url').value) node('embed-url').value = origin + '/';
  node('preview-notice').hidden = !location.hostname.endsWith('.preview.chatgpt.site');
  node('embed-dialog').showModal();
  refreshEmbed();
  if (!bridgeSource) {
    try {
      const response = await fetch('/qualtrics.js');
      if (!response.ok) throw new Error('bridge_unavailable');
      bridgeSource = await response.text();
      refreshEmbed();
    } catch {
      node('copy-status').textContent = '带回传的脚本加载失败。关闭并重新打开此窗口可重试。';
    }
  }
});

for (const id of ['embed-url', 'embed-mode', 'embed-language', 'embed-condition']) node(id).addEventListener('input', refreshEmbed);
for (const [button, field] of [['copy-frame', 'frame-code'], ['copy-mount', 'mount-code'], ['copy-bridge', 'bridge-code']]) {
  node(button).addEventListener('click', () => copyField(field));
}

try {
  const status = await api('session');
  if (status.authenticated) await enterWorkspace();
  else showLogin(true);
} catch (error) {
  node('loading').hidden = true;
  handleError(error);
}
