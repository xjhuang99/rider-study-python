export const locale = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
export const tr = (zh, en) => locale === 'en' ? en : zh;

const english = {
  '研究员工作台 · 餐途': 'Researcher workspace · Cantu',
  '研究员工作台': 'Researcher workspace',
  '参与者界面': 'Participant view',
  '退出': 'Sign out',
  '正在加载工作台…': 'Loading workspace…',
  '研究员登录': 'Researcher sign-in',
  '登录后可以设置模型和提示词、查看会话、导出数据和生成 Qualtrics 嵌入代码。': 'Sign in to configure models and prompts, review sessions, export data, and set up Qualtrics.',
  '研究员密码': 'Researcher password',
  '登录': 'Sign in',
  '配送研究': 'Delivery study',
  '查看会话和提前确认选择。': 'Review chat sessions and early-confirmation decisions.',
  '模型与提示词': 'Model and prompts',
  '嵌入 Qualtrics': 'Qualtrics setup',
  '下载 CSV': 'Download CSV',
  '当前筛选的数据统计': 'Summary for current filters',
  '会话': 'Sessions',
  '已完成': 'Completed',
  '会话记录': 'Session records',
  '样本': 'Sample',
  '全部': 'All',
  '参与者': 'Participant',
  '研究员测试': 'Researcher test',
  '实验条件': 'Condition',
  '全部条件': 'All conditions',
  '全部设置组': 'All settings groups',
  '流程': 'Study version',
  '迟到订单': 'Late order',
  '旧版（等餐）': 'Previous (at restaurant)',
  '旧版（初版）': 'Original',
  '状态': 'Status',
  '全部状态': 'Any status',
  '进行中': 'In progress',
  '会话记录表': 'Table of session records',
  '结果': 'Decision',
  '开始时间': 'Started',
  '详情': 'Details',
  '没有符合筛选条件的记录。': 'No sessions match these filters.',
  '上一页': 'Previous',
  '下一页': 'Next',
  '每次保存创建一个新组。测试链接和 Qualtrics 模板使用当前选中的组。': 'Each save creates a group. Test links and Qualtrics templates use the selected group.',
  '已保存的组': 'Saved group',
  '本组预览链接': 'Participant preview link',
  '复制链接': 'Copy link',
  '回复 API': 'Reply API',
  '模型': 'Model',
  '最大输出 Token': 'Max output tokens',
  '固定回复延迟': 'Fixed reply delay',
  '三组共用提示词': 'Shared prompt',
  '三组实验条件': 'Condition prompts',
  '保存为新组': 'Save as new group',
  '会话详情': 'Session details',
  '关闭': 'Close',
  '将订单和聊天嵌入一题，结束后继续 Qualtrics 问卷。': 'Put the order and chat in one Qualtrics question before your questionnaire.',
  '当前为个人预览地址。正式嵌入时请换成参与者可访问的 HTTPS 地址。': 'Replace this personal preview URL with an HTTPS address your participants can open.',
  '参与者页面地址': 'Participant page URL',
  '下载中文 QSF': 'Download Chinese QSF',
  '下载英文 QSF': 'Download English QSF',
  '模板内含参与说明和同意项、订单情景、聊天、问卷题目和回传字段。': 'Each template includes study information and consent, the order scenario, chat, questionnaire, and embedded data.',
  '模板使用标准布局，由网页随机分配实验条件。': 'The templates use the standard layout and assign conditions in the delivery app.',
  '嵌入已有问卷': 'Embed in an existing survey',
  '语言': 'Language',
  '简体中文': 'Simplified Chinese',
  'Qualtrics 布局': 'Qualtrics layout',
  '标准布局': 'Standard layout',
  '应用随机分配': 'Randomize in the app',
  '使用 Qualtrics 的 rider_condition 字段': 'Use the Qualtrics rider_condition field',
  '复制题目 HTML': 'Copy question HTML',
  '复制题目 JavaScript': 'Copy question JavaScript',
  '预览嵌入页面': 'Preview the embedded page',
  '把两段代码粘贴到同一题的 HTML 和 JavaScript 编辑器。在 Survey Flow 的 Embedded Data 添加下列字段。': 'Paste the two snippets into the HTML and JavaScript editors of the same question. Add these fields in Survey Flow under Embedded Data.',
  'Embedded Data 字段': 'Embedded Data fields',
  '查看代码': 'View code',
  '题目 HTML': 'Question HTML',
  '题目 JavaScript': 'Question JavaScript',
};

export function localizeResearcher() {
  if (locale !== 'en') return;
  document.documentElement.lang = 'en';
  document.title = english[document.title];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const label = node.nodeValue.trim();
    if (Object.hasOwn(english, label)) node.nodeValue = node.nodeValue.replace(label, english[label]);
  }
  for (const element of document.querySelectorAll('[aria-label]')) {
    const label = element.getAttribute('aria-label');
    if (Object.hasOwn(english, label)) element.setAttribute('aria-label', english[label]);
  }
  const toggle = document.getElementById('review-language');
  toggle.href = '/researcher';
  toggle.lang = 'zh-CN';
  toggle.textContent = '简体中文';
  document.getElementById('participant-link').href = '/?lang=en';
}
