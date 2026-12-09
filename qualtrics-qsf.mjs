const languageCopy = {
  en: {
    code: 'EN',
    name: 'Delivery chat study — English',
    consent: {
      title: 'Delivery chat study',
      introduction: "In this study you will play a food-delivery customer. Your order may be late, and you will chat with the rider handling it in the platform's chat window.",
      details: [
        'The rider is played by another online participant; you will be matched in real time.',
        'Please reply naturally, as you would when ordering delivery.',
        'A few short questions follow the chat. About 5 minutes in total.',
        'Data are anonymous and used for research only. You may stop at any time.',
      ],
      agreement: 'I have read the information above and agree to take part.',
    },
    scenario: 'Imagine this is your own order. You were hungry at lunchtime and ordered delivery. It is now past the promised delivery time.',
    blocks: ['Study information and consent', 'Order scenario', 'Delivery chat', 'Questionnaire'],
    chat: 'Delivery chat',
    questionnaire: 'Please answer the following questions about your delivery experience.',
    complaint: 'Would you file a complaint about this rider?',
    complaintChoices: ['Yes', 'No'],
    rating: 'Rate this rider (1–5 stars).',
    responsibility: 'How much responsibility for the delay does each party bear?',
    responsibilityHelp: 'Enter whole percentages that add up to 100%.',
    parties: ['Rider', 'Restaurant', 'Platform algorithm'],
    allocated: 'Allocated',
    scale: 'How much do you agree with the following?',
    scaleLabels: [
      'Strongly disagree', 'Disagree', 'Somewhat disagree', 'Neither agree nor disagree',
      'Somewhat agree', 'Agree', 'Strongly agree',
    ],
    probe: 'What do you think the study was about? (optional)',
    next: 'Next',
  },
  zh: {
    code: 'ZH-S',
    name: '外卖配送聊天研究（简体中文）',
    consent: {
      title: '外卖配送聊天研究',
      introduction: '在这项研究中，你将扮演一位点外卖的顾客。你的订单可能会延迟送达，你将在平台的聊天窗口与负责这笔订单的骑手交流。',
      details: [
        '骑手由另一位在线参与者扮演。系统会实时匹配你们。',
        '请像平时点外卖时一样自然地回复。',
        '聊天结束后有几道简短的问题。整个过程约需 5 分钟。',
        '数据匿名，仅用于研究。你可以随时退出。',
      ],
      agreement: '我已阅读上述信息，并同意参加这项研究。',
    },
    scenario: '请想象这是你自己的订单。午饭时间你饿了，于是点了外卖。现在已经过了原本承诺的送达时间。',
    blocks: ['研究说明与参与同意', '订单情景', '配送聊天', '问卷'],
    chat: '配送聊天',
    questionnaire: '请根据刚才的配送体验回答以下问题。',
    complaint: '你会投诉这位骑手吗？',
    complaintChoices: ['会', '不会'],
    rating: '请给这位骑手打分（1–5 星）。',
    responsibility: '三方各应承担多少延期责任？',
    responsibilityHelp: '请填写整数百分比，三项合计为 100%。',
    parties: ['骑手', '商家', '平台算法'],
    allocated: '已分配',
    scale: '你在多大程度上同意以下说法？',
    scaleLabels: [
      '非常不同意', '不同意', '有点不同意', '既不赞成也不反对',
      '有点同意', '同意', '非常同意',
    ],
    probe: '你认为这项研究想了解什么？（选填）',
    next: '下一步',
  },
};

const zeroDate = '0000-00-00 00:00:00';
const idCharacters = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function newId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(15));
  return prefix + '_' + Array.from(bytes, byte => idCharacters[byte % idCharacters.length]).join('');
}

function textQuestion(index, label, html, options = {}) {
  const id = 'QID' + index;
  return {
    QuestionID: id,
    DataExportTag: 'Q' + index,
    QuestionText: html,
    QuestionDescription: label,
    QuestionType: 'DB',
    Selector: 'TB',
    DefaultChoices: false,
    ChoiceOrder: [],
    DataVisibility: { Private: false, Hidden: false },
    Configuration: { QuestionDescriptionOption: 'UseText' },
    Validation: { Settings: { Type: 'None' } },
    GradingData: [],
    Language: [],
    NextChoiceId: 4,
    NextAnswerId: 1,
    ...options,
  };
}

function formChoices(labels, props = {}) {
  const order = labels.map((_, index) => String(index + 1));
  return {
    Choices: Object.fromEntries(order.map((id, index) => [id, { Display: labels[index], ...props }])),
    ChoiceOrder: order,
    NextChoiceId: order.length + 1,
  };
}

const requiredAnswer = { Settings: { ForceResponse: 'ON', ForceResponseType: 'ON', Type: 'None' } };

function consentQuestion(copy) {
  const { title, introduction, details, agreement } = copy.consent;
  const instructions = '<h1>' + title + '</h1><p>' + introduction + '</p><ul>'
    + details.map(detail => '<li>' + detail + '</li>').join('') + '</ul>';
  return textQuestion(9, copy.blocks[0], instructions, {
    DataExportTag: 'consent',
    QuestionType: 'MC',
    Selector: 'MAVR',
    SubSelector: 'TX',
    Validation: { Settings: { ...requiredAnswer.Settings, Type: 'MinChoices', MinChoices: '1' } },
    ...formChoices([agreement]),
  });
}

function choiceQuestion(index, tag, question, labels, recode) {
  return textQuestion(index, question, question, {
    DataExportTag: tag,
    QuestionType: 'MC',
    Selector: 'SAHR',
    SubSelector: 'TX',
    Validation: requiredAnswer,
    ...formChoices(labels),
    ...(recode ? { RecodeValues: recode } : {}),
  });
}

function agreementMatrix(index, language, surveyItems) {
  const copy = languageCopy[language];
  const rows = formChoices(surveyItems.map(([, zh, en]) => language === 'zh' ? zh : en));
  const { Choices: answers, ChoiceOrder: answerOrder, NextChoiceId: nextAnswerId } = formChoices(copy.scaleLabels);
  return textQuestion(index, copy.scale, copy.scale, {
    DataExportTag: 'agreement',
    QuestionType: 'Matrix',
    Selector: 'Likert',
    SubSelector: 'SingleAnswer',
    Configuration: {
      QuestionDescriptionOption: 'UseText',
      TextPosition: 'inline',
      ChoiceColumnWidth: 25,
      RepeatHeaders: 'none',
      WhiteSpace: 'OFF',
      MobileFirst: true,
    },
    Validation: requiredAnswer,
    ...rows,
    Answers: answers,
    AnswerOrder: answerOrder,
    NextAnswerId: nextAnswerId,
    ChoiceDataExportTags: false,
    RecodeValues: Object.fromEntries(answerOrder.map(id => [id, id])),
  });
}

function allocationValidation(label) {
  return `Qualtrics.SurveyEngine.addOnReady(function () {
  const container = this.getQuestionContainer();
  const inputs = Array.from(container.querySelectorAll('input[type="text"], input[type="number"]'))
    .filter(input => !input.disabled);
  if (inputs.length !== 3) return;
  const total = document.createElement('p');
  total.setAttribute('role', 'status');
  container.append(total);
  const validate = () => {
    const values = inputs.map(input => input.value.trim());
    const integers = values.every(value => /^\\d{1,3}$/.test(value) && Number(value) <= 100);
    const sum = values.reduce((subtotal, value) => subtotal + (Number(value) || 0), 0);
    total.textContent = ${JSON.stringify(label)} + ' ' + sum + ' / 100%';
    const valid = integers && sum === 100;
    if (valid) this.enableNextButton();
    else this.disableNextButton();
    return valid;
  };
  for (const input of inputs) {
    input.inputMode = 'numeric';
    input.addEventListener('input', validate);
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !validate()) event.preventDefault();
    });
  }
  validate();
});`;
}

export function qualtricsSurvey(language, embedHtml, bridge, fields, surveyItems) {
  const copy = languageCopy[language];
  const surveyId = newId('SV');
  const responseSetId = newId('RS');
  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const surveyElement = (kind, attribute, payload, secondary = null, tertiary = null) => ({
    SurveyID: surveyId,
    Element: kind,
    PrimaryAttribute: attribute,
    SecondaryAttribute: secondary,
    TertiaryAttribute: tertiary,
    Payload: payload,
  });
  const scenario = textQuestion(1, copy.blocks[1], '<p>' + copy.scenario + '</p>');
  const chat = textQuestion(2, copy.chat, embedHtml, { QuestionJS: bridge });
  const questionnaire = [
    textQuestion(3, copy.blocks[3], '<p>' + copy.questionnaire + '</p>'),
    choiceQuestion(4, 'complain', copy.complaint, copy.complaintChoices, { 1: '1', 2: '0' }),
    choiceQuestion(5, 'rating', copy.rating, ['1', '2', '3', '4', '5']),
    textQuestion(6, copy.responsibility, '<p>' + copy.responsibility + '</p><p>' + copy.responsibilityHelp + '</p>', {
      DataExportTag: 'responsibility',
      QuestionType: 'TE',
      Selector: 'FORM',
      Validation: requiredAnswer,
      ...formChoices(copy.parties, { TextEntry: 'on', InputWidth: 110 }),
      QuestionJS: allocationValidation(copy.allocated),
    }),
    agreementMatrix(7, language, surveyItems),
    textQuestion(8, copy.probe, copy.probe, {
      DataExportTag: 'probe',
      QuestionType: 'TE',
      Selector: 'ML',
    }),
  ];
  const groups = [[consentQuestion(copy)], [scenario], [chat], questionnaire];
  const questions = groups.flat();
  const blocks = copy.blocks.map((name, i) => ({
    ID: newId('BL'),
    Type: i === 0 ? 'Default' : 'Standard',
    Description: name,
    BlockElements: groups[i].flatMap(question => [
      ...(question.DataExportTag === 'agreement' ? [{ Type: 'Page Break' }] : []),
      { Type: 'Question', QuestionID: question.QuestionID },
    ]),
    Options: { BlockLocking: 'false', RandomizeQuestions: 'false', BlockVisibility: 'Expanded' },
  }));
  const trash = { ID: newId('BL'), Type: 'Trash', Description: 'Trash / Unused Questions', BlockElements: [] };
  const surveyBlocks = Object.fromEntries([trash, ...blocks].map((block, index) => [index + 1, block]));
  const flow = {
    Type: 'Root',
    FlowID: 'FL_1',
    Properties: { Count: blocks.length + 3 },
    Flow: [{
      Type: 'EmbeddedData',
      FlowID: 'FL_2',
      EmbeddedData: fields.map(field => ({
        Type: 'Custom', Description: field, Field: field, VariableType: 'String', DataVisibility: [], AnalyzeText: false,
      })),
    }, ...blocks.map((block, index) => ({
      Type: index === 0 ? 'Block' : 'Standard',
      ID: block.ID,
      FlowID: 'FL_' + (index + 3),
      Autofill: [],
    }))],
  };
  return {
    SurveyEntry: {
      SurveyID: surveyId,
      SurveyName: copy.name,
      SurveyDescription: null,
      SurveyOwnerID: 'UR_TemplateOwner01',
      CreatorID: 'UR_TemplateOwner01',
      SurveyBrandID: 'qsftemplate',
      DivisionID: null,
      SurveyLanguage: copy.code,
      SurveyActiveResponseSet: responseSetId,
      SurveyStatus: 'Inactive',
      SurveyStartDate: zeroDate,
      SurveyExpirationDate: zeroDate,
      SurveyCreationDate: timestamp,
      LastModified: timestamp,
      LastAccessed: zeroDate,
      LastActivated: zeroDate,
      Deleted: null,
    },
    SurveyElements: [
      surveyElement('BL', 'Survey Blocks', surveyBlocks),
      surveyElement('FL', 'Survey Flow', flow),
      surveyElement('SO', 'Survey Options', {
        BackButton: 'false',
        SaveAndContinue: 'false',
        BallotBoxStuffingPrevention: 'false',
        SurveyExpiration: 'None',
        SurveyTermination: 'DefaultMessage',
        Header: '',
        Footer: '',
        PreviousButton: '',
        NextButton: copy.next,
        ProgressBarDisplay: 'None',
        SurveyProtection: 'PublicSurvey',
        NoIndex: 'Yes',
        SecureResponseFiles: 'true',
        PartialData: '+1 week',
        ValidationMessage: '',
        SurveyName: copy.name,
        SurveyTitle: copy.name,
        AvailableLanguages: { [copy.code]: [] },
        SkinLibrary: '',
        SkinType: 'templated',
        Skin: { brandingId: null, templateId: '*base', overrides: null },
        NewScoring: 1,
      }),
      surveyElement('SCO', 'Scoring', {
        ScoringCategories: [],
        ScoringCategoryGroups: [],
        ScoringSummaryCategory: null,
        ScoringSummaryAfterQuestions: 0,
        ScoringSummaryAfterSurvey: 0,
        DefaultScoringCategory: null,
        AutoScoringCategory: null,
      }),
      surveyElement('STAT', 'Survey Statistics', { ID: 'Survey Statistics', MobileCompatible: true }),
      surveyElement('PROJ', 'CORE', { ProjectCategory: 'CORE', SchemaVersion: '1.1.0' }, null, '1.1.0'),
      surveyElement('QC', 'Survey Question Count', null, String(questions.length)),
      surveyElement('RS', responseSetId, null, 'Default Response Set'),
      ...questions.map(question => surveyElement('SQ', question.QuestionID, question, question.QuestionDescription)),
    ],
  };
}
