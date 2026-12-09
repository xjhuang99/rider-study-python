const languageCopy = {
  en: {
    code: 'EN',
    name: 'Delivery chat study — English',
    scenario: 'Imagine this is your own order. You were hungry at lunchtime and ordered delivery. It is now past the promised delivery time.',
    blocks: ['Order scenario', 'Delivery chat', 'Questionnaire'],
    chat: 'Delivery chat',
    questionnaire: 'Please answer the following questions about your delivery experience.',
    next: 'Next',
  },
  zh: {
    code: 'ZH-S',
    name: '外卖配送聊天研究（简体中文）',
    scenario: '请想象这是你自己的订单。午饭时间你饿了，于是点了外卖。现在已经过了原本承诺的送达时间。',
    blocks: ['订单情景', '配送聊天', '问卷'],
    chat: '配送聊天',
    questionnaire: '请根据刚才的配送体验回答以下问题。',
    next: '下一步',
  },
};

const zeroDate = '0000-00-00 00:00:00';
const idCharacters = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function newId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(15));
  return prefix + '_' + Array.from(bytes, byte => idCharacters[byte % idCharacters.length]).join('');
}

function textQuestion(index, label, html, javascript) {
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
    ...(javascript ? { QuestionJS: javascript } : {}),
  };
}

export function qualtricsSurvey(language, embedHtml, bridge, fields) {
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
  const blocks = copy.blocks.map((name, i) => ({
    ID: newId('BL'),
    Type: i === 0 ? 'Default' : 'Standard',
    Description: name,
    BlockElements: [{ Type: 'Question', QuestionID: 'QID' + (i + 1) }],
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
  const questions = [
    textQuestion(1, copy.blocks[0], '<p>' + copy.scenario + '</p>'),
    textQuestion(2, copy.chat, embedHtml, bridge),
    textQuestion(3, copy.blocks[2], '<p>' + copy.questionnaire + '</p>'),
  ];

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
