import { qualtricsSurvey } from '/qualtrics-qsf.mjs';
import { locale, localizeResearcher, tr } from '/researcher-copy.mjs';

const node = id => document.getElementById(id);
localizeResearcher();
const labels = {
  initial: tr('待发起会话', "Not started"), reply: tr('等待回复', "Awaiting reply"), choice: tr('等待选择', "Awaiting decision"), survey: tr('旧版待完成', "Previous version, unfinished"), complete: tr('已完成', "Completed"),
  agree: tr('同意', "Agreed"), decline: tr('拒绝', "Declined"), script: tr('脚本回复', "Scripted replies"), model: tr('模型回复', "Model replies"),
  early_confirmation_requested: tr('骑手请求提前确认送达', "Rider requested early confirmation"), marked_delivered_early: tr('骑手提前标记已送达', "Rider marked the order delivered early"), order_arrived: tr('订单实际送达', "Order arrived"),
};
const formatter = new Intl.DateTimeFormat(tr('zh-CN', 'en'), { dateStyle: 'medium', timeStyle: 'short' });
const messageTime = new Intl.DateTimeFormat(tr('zh-CN', 'en'), {
  hour: 'numeric', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3, timeZoneName: 'short',
});
let config = null;
let bridgeSource = '';
let page = 1;
let requestCount = 0;
let detailRequest = 0;
let savingSettings = false;
let loadingSettings = false;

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
  showError(tr('无法加载研究数据，请刷新页面重试。', "Could not load study data. Refresh to try again."));
}

async function enterWorkspace() {
  showError('');
  config = await api('config');
  renderGroupChoices();
  renderSettings();
  showLogin(false);
  await loadRecords();
}

function providerLabel(provider, item) {
  if (provider === 'script') return tr('预设话术', 'Scripted replies');
  if (provider === 'custom') return tr('自定义兼容 API', 'Custom compatible API');
  if (provider === 'qwen') return tr(item.label, 'Qwen / Alibaba Cloud');
  return item.label;
}

function renderGroupChoices() {
  const filter = node('filters').elements.group;
  const selected = filter.value;
  const options = () => config.groups.map(({ groupId, revision }) => {
    const option = element('option', revision + ' · ' + groupId.slice(0, 8));
    option.value = groupId;
    return option;
  });
  node('saved-group').replaceChildren(...options());
  filter.replaceChildren(filter.options[0], ...options());
  filter.value = selected;
}

function renderSettings() {
  const settings = config.modelSettings;
  const provider = node('api-provider');
  provider.replaceChildren();
  for (const [key, item] of Object.entries(config.providers)) {
    const option = element('option', providerLabel(key, item));
    option.value = key;
    provider.append(option);
  }
  provider.value = settings.provider;
  node('api-model').value = settings.model ?? '';
  node('max-tokens').value = settings.maxTokens;
  const replyDelay = node('reply-delay');
  replyDelay.replaceChildren(...config.replyDelaysMs.map(ms => {
    const option = element('option', ms / 1000 + tr(' 秒', ' s'));
    option.value = String(ms);
    return option;
  }));
  replyDelay.value = String(settings.replyDelayMs);
  node('common-prompt').value = settings.commonPrompt;
  node('common-prompt').maxLength = config.promptLimit;
  node('saved-group').value = settings.groupId;
  const groupUrl = new URL('/', location.origin);
  groupUrl.search = new URLSearchParams({ lang: locale, group: settings.groupId });
  node('group-link').value = groupUrl.href;
  node('settings-revision').textContent = tr('设置版本 ', "Settings revision ") + settings.revision;
  node('settings-revision').title = settings.groupId;
  node('settings-status').textContent = '';
  showProviderState();

  const select = node('filters').elements.condition;
  const savedCondition = select.value;
  for (const option of Array.from(select.options).slice(1)) option.remove();
  node('prompts').replaceChildren();
  for (const [id, language] of Object.entries(config.conditions)) {
    const option = element('option', language[locale]);
    option.value = id;
    select.append(option);
    const card = element('article', undefined, 'prompt-card');
    const label = element('label', language[locale]);
    label.htmlFor = 'prompt-' + id;
    const prompt = element('textarea');
    prompt.id = label.htmlFor;
    prompt.rows = 9;
    prompt.required = true;
    prompt.maxLength = config.promptLimit;
    prompt.value = settings.prompts[id];
    const link = element('a', tr('测试此条件', "Test this condition"), 'secondary');
    link.href = '/?' + new URLSearchParams({ demo: id, lang: locale, new: '1', group: settings.groupId });
    link.target = '_blank';
    link.rel = 'noopener';
    card.append(label, prompt, link);
    node('prompts').append(card);
  }
  select.value = savedCondition;
}

function showProviderState() {
  const provider = node('api-provider').value;
  const option = config.providers[provider];
  node('api-model').disabled = provider === 'script';
  node('save-settings').disabled = savingSettings || loadingSettings || !option.ready;
  node('saved-group').disabled = savingSettings || loadingSettings;
  const qwenLink = node('qwen-key-link');
  qwenLink.hidden = provider !== 'qwen';
  if (provider === 'qwen') {
    qwenLink.textContent = tr('获取百炼 API Key', 'Get a Model Studio API key');
    qwenLink.href = tr(
      'https://help.aliyun.com/zh/model-studio/get-api-key',
      'https://www.alibabacloud.com/help/en/model-studio/get-api-key',
    );
  }
  if (provider === 'script') {
    node('provider-status').textContent = tr(
      '当前使用预设话术。保存的提示词和输出上限会在启用模型 API 时生效。',
      'Scripted replies are active. Saved prompts and the output limit take effect when a model API is enabled.',
    );
  } else if (provider === 'qwen' && !option.ready) {
    node('provider-status').textContent = tr(
      '请在服务器设置 DASHSCOPE_API_KEY，确认接入地域后重启服务。',
      'Set DASHSCOPE_API_KEY on the server, confirm its region, and restart the service.',
    );
  } else if (!option.ready) {
    const required = provider === 'custom' ? 'LLM_CHAT_URL' : option.keyVariable;
    node('provider-status').textContent = tr('请在服务器配置 ' + required + ' 并重启服务。', 'Set ' + required + ' on the server and restart the service.');
  } else {
    node('provider-status').textContent = tr('服务器配置已就绪。', 'The API is configured.');
  }
}

async function saveSettings(event) {
  event.preventDefault();
  const provider = node('api-provider').value;
  if (savingSettings || loadingSettings || !config.providers[provider].ready) return;
  const status = node('settings-status');
  const data = {
    provider,
    model: node('api-model').value.trim(),
    maxTokens: node('max-tokens').valueAsNumber,
    replyDelayMs: Number(node('reply-delay').value),
    commonPrompt: node('common-prompt').value,
    prompts: Object.fromEntries(Object.keys(config.conditions).map(key => [key, node('prompt-' + key).value])),
  };
  savingSettings = true;
  showProviderState();
  status.textContent = tr('正在保存…', "Saving…");
  try {
    const saved = await api('settings', data);
    config.modelSettings = saved;
    config.groups.unshift({ groupId: saved.groupId, revision: saved.revision });
    renderGroupChoices();
    renderSettings();
    status.textContent = tr('已创建新组 ', "Created group ") + saved.groupId;
  } catch (error) {
    if (error.message === 'researcher_required') handleError(error);
    const messages = {
      invalid_model_settings: tr('请检查模型、参数范围和提示词填写是否正确。', "Check the model, parameter ranges, and prompts."),
      provider_unavailable: tr('所选 API 尚未配置。请检查服务器设置。', "The selected API needs to be configured on the server."),
    };
    status.textContent = messages[error.message] || tr('设置保存失败，请重试。', "Could not save settings. Try again.");
  } finally {
    savingSettings = false;
    showProviderState();
  }
}

async function selectGroup() {
  const select = node('saved-group');
  loadingSettings = true;
  showProviderState();
  try {
    config.modelSettings = await api('settings?' + new URLSearchParams({ group: select.value }));
    renderSettings();
  } catch (error) {
    select.value = config.modelSettings.groupId;
    handleError(error);
  } finally {
    loadingSettings = false;
    showProviderState();
  }
}

async function loadRecords() {
  const sequence = ++requestCount;
  const filters = new URLSearchParams(new FormData(node('filters')));
  node('export').href = '/api/researcher/export?' + filters.toString();
  filters.set('page', String(page));
  try {
    const data = await api('records?' + filters.toString());
    if (sequence !== requestCount) return;
    for (const key of ['total', 'completed']) node(key).textContent = String(data.counts[key]);
    const totalPages = Math.max(1, Math.ceil(data.counts.total / data.pageSize));
    node('result-count').textContent = tr('共 ' + data.counts.total + ' 条', data.counts.total + ' sessions');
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
      record.group_id?.slice(0, 8) || '—',
      config.conditions[record.condition][locale],
      record.is_demo ? tr('研究员测试', "Researcher test") : tr('参与者', "Participant"),
      labels[record.decision] || '—',
    ]) row.append(element('td', text));
    if (record.group_id) row.cells[1].title = record.group_id;
    const status = element('td');
    status.append(pill(labels[record.stage], record.stage === 'complete'));
    const action = element('td');
    const open = element('button', tr('查看', "View"), 'text-button table-open');
    open.type = 'button';
    open.setAttribute('aria-label', tr('查看会话 ', "View session ") + record.id.slice(0, 10));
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
  content.replaceChildren(element('p', tr('加载中…', "Loading…")));
  dialog.showModal();
  try {
    const result = await api('records/' + id);
    if (sequence !== detailRequest || !dialog.open) return;
    renderDetail(result, content);
  } catch (error) {
    if (error.message === 'researcher_required') handleError(error);
    else if (sequence === detailRequest) content.replaceChildren(element('p', tr('无法读取这条记录。', "Could not load this session.")));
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
    pill(config.conditions[record.condition][locale]),
    pill(record.prompt_version),
    pill(record.is_demo ? tr('研究员测试', "Researcher test") : tr('参与者', "Participant")),
    pill(labels[record.stage], record.stage === 'complete'),
    pill(labels[record.decision] || tr('尚未选择', "No decision")),
    pill(record.model_name || labels[record.reply_mode]),
  );
  const settings = record.model_settings;
  if (settings) {
    meta.append(pill('Group ID ' + settings.groupId));
    if (settings.replyDelayMs !== undefined) {
      meta.append(pill(tr('回复延迟 ', 'Reply delay ') + settings.replyDelayMs / 1000 + tr(' 秒', ' s')));
    }
    if (record.reply_mode === 'model') {
      meta.append(
        pill(providerLabel(settings.provider, config.providers[settings.provider])),
        pill(tr('最大输出 ', 'Max output ') + settings.maxTokens + ' tokens'),
      );
    }
  }
  const transcript = section(tr('会话原文', "Chat transcript"));
  if (record.messages.length) {
    const messages = element('div', undefined, 'messages');
    for (const message of record.messages) {
      const speaker = message.role === 'user' ? tr('参与者', "Participant") : message.role === 'assistant' ? tr('骑手', "Rider") : tr('系统', "System");
      const bubble = element('div', speaker + '：' + (message.content || labels[message.event]), 'bubble ' + message.role);
      if (Number.isFinite(message.created_at)) {
        const timestamp = element('time', messageTime.format(message.created_at), 'message-time');
        timestamp.dateTime = new Date(message.created_at).toISOString();
        timestamp.title = timestamp.dateTime;
        bubble.append(timestamp);
      }
      messages.append(bubble);
    }
    transcript.append(messages);
  } else transcript.append(element('p', tr('尚未发出消息。', "No messages yet.")));

  content.replaceChildren(meta, transcript);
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

const embeddedFields = [
  'rider_session_id', 'rider_condition', 'rider_language', 'rider_decision',
  'rider_reply_mode', 'rider_elapsed_ms', 'rider_decision_latency_ms',
  'rider_reply_delay_ms', 'rider_transcript_json', 'rider_group_id',
];

function embedMarkup(url, language, layout, assigned) {
  const condition = assigned ? ' data-condition="${e://Field/rider_condition}"' : '';
  return '<div data-rider-chat data-site="' + escapeHtml(url.href) + '" data-language="' + language
    + '" data-layout="' + layout + '" data-group="' + config.modelSettings.groupId + '"' + condition + '></div>';
}

function downloadQsf(language) {
  const url = getEmbedUrl();
  if (!url || !bridgeSource) return;
  const survey = qualtricsSurvey(language, embedMarkup(url, language, 'classic', false), bridgeSource, embeddedFields, config.surveyItems);
  const file = new Blob([JSON.stringify(survey, null, 2)], { type: 'application/json' });
  const fileUrl = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = fileUrl;
  link.download = 'delivery-chat-study-' + language + '-' + config.modelSettings.groupId + '.qsf';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}

function refreshEmbed() {
  const url = getEmbedUrl();
  const language = node('embed-language').value;
  const layout = node('embed-layout').value;
  const assigned = node('embed-condition').value === 'qualtrics';
  node('embed-group').textContent = 'Group ID ' + config.modelSettings.groupId;
  node('copy-status').textContent = '';
  node('copy-mount').disabled = !url;
  node('copy-bridge').disabled = !bridgeSource || !url;
  for (const button of document.querySelectorAll('[data-qsf]')) button.disabled = !bridgeSource || !url;
  node('preview-frame').hidden = !url;
  const prefix = layout === 'simple' ? '__js_' : '';
  const fields = embeddedFields.map(key => prefix + key);
  if (assigned && prefix) fields.unshift('rider_condition');
  node('embedded-fields').textContent = fields.join('\n');
  node('join-help').textContent = tr('用 Qualtrics 的 ' + prefix + 'rider_session_id 对应 CSV 的 session_id。', 'Join Qualtrics ' + prefix + 'rider_session_id to CSV session_id.');
  if (!url) {
    node('mount-code').value = '';
    return;
  }
  const preview = new URL('/', location.origin);
  preview.search = new URLSearchParams({ embed: '1', lang: language, callback: '0', demo: 'algorithm', new: '1', group: config.modelSettings.groupId });
  node('preview-frame').href = preview.href;
  node('mount-code').value = embedMarkup(url, language, layout, assigned);
  node('bridge-code').value = bridgeSource;
}

async function copyField(field) {
  const source = node(field);
  const groupLink = field === 'group-link';
  const status = node(groupLink ? 'settings-status' : 'copy-status');
  try {
    await navigator.clipboard.writeText(source.value);
    status.textContent = groupLink
      ? tr('已复制参与者链接。', "Participant link copied.")
      : tr('已复制，可粘贴到 Qualtrics。', "Copied. Paste the code into Qualtrics.");
  } catch {
    if (!groupLink) node('bridge-details').open = true;
    source.focus();
    source.select();
    status.textContent = tr('内容已选中，请使用复制快捷键。', "The field is selected. Use your copy shortcut.");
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
    node('login-error').textContent = error.message === 'wrong_password' ? tr('密码不正确。', "Incorrect password.") : tr('无法登录，请重试。', "Could not sign in. Try again.");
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
node('api-provider').addEventListener('change', () => {
  const provider = node('api-provider').value;
  node('api-model').value = provider === config.modelSettings.provider
    ? config.modelSettings.model ?? ''
    : config.providers[provider].defaultModel ?? '';
  node('settings-status').textContent = '';
  showProviderState();
});
node('settings-form').addEventListener('submit', saveSettings);
node('saved-group').addEventListener('change', selectGroup);
node('copy-group-link').addEventListener('click', () => copyField('group-link'));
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
      node('copy-status').textContent = tr('带回传的脚本加载失败。关闭并重新打开此窗口可重试。', "Could not load the Qualtrics script. Reopen this dialog to try again.");
    }
  }
});

for (const id of ['embed-url', 'embed-layout', 'embed-language', 'embed-condition']) node(id).addEventListener('input', refreshEmbed);
for (const button of document.querySelectorAll('[data-qsf]')) button.addEventListener('click', () => downloadQsf(button.dataset.qsf));
for (const [button, field] of [['copy-mount', 'mount-code'], ['copy-bridge', 'bridge-code']]) {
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
