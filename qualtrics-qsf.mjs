const languageCopy = {
  en: {
    code: 'EN',
    name: 'Delivery chat study — English',
    scenario: 'Imagine this is your own order. You were hungry at lunchtime and ordered delivery. It is now past the promised delivery time.',
    blocks: ['Order scenario', 'Delivery chat', 'Questionnaire'],
    chat: 'Delivery chat',
    next: 'Next',
  },
  zh: {
    code: 'ZH-S',
    name: '外卖配送聊天研究（简体中文）',
    scenario: '请想象这是你自己的订单。午饭时间你饿了，于是点了外卖。现在已经过了原本承诺的送达时间。',
    blocks: ['订单情景', '配送聊天', '问卷'],
    chat: '配送聊天',
    next: '下一步',
  },
};

const zeroDate = '0000-00-00 00:00:00';
const surveyId = 'SV_RiderChatStudy1';
const responseSetId = 'RS_RiderChatStudy1';

function surveyElement(kind, attribute, payload, secondary = null, tertiary = null) {
  return {
    SurveyID: surveyId,
    Element: kind,
    PrimaryAttribute: attribute,
    SecondaryAttribute: secondary,
    TertiaryAttribute: tertiary,
    Payload: payload,
  };
}

function textQuestion(index, label, html, javascript) {
  const id = 'QID' + index;
  return surveyElement('SQ', id, {
    QuestionID: id,
    DataExportTag: 'Q' + index,
    QuestionText: html,
    QuestionDescription: label,
    QuestionType: 'DB',
    Selector: 'TB',
    DefaultChoices: false,
    ChoiceOrder: [],
    Configuration: { QuestionDescriptionOption: 'SpecifyLabel' },
    Validation: { Settings: { Type: 'None' } },
    GradingData: [],
    Language: [],
    NextChoiceId: 1,
    NextAnswerId: 1,
    ...(javascript ? { QuestionJS: javascript, QuestionText_Unsafe: html } : {}),
  }, label);
}

export function qualtricsSurvey(language, embedHtml, bridge, fields) {
  const copy = languageCopy[language];
  const blocks = copy.blocks.map((name, i) => ({
    ID: 'BL_RiderStudy0000' + (i + 1),
    Type: i === 0 ? 'Default' : 'Standard',
    Description: name,
    BlockElements: i < 2 ? [{ Type: 'Question', QuestionID: 'QID' + (i + 1) }] : [],
    Options: { BlockVisibility: 'Expanded' },
  }));
  const flow = {
    Type: 'Root',
    FlowID: 'FL_1',
    Properties: { Count: 5 },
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
    }))],
  };

  return {
    SurveyEntry: {
      SurveyID: surveyId,
      SurveyName: copy.name,
      SurveyDescription: null,
      SurveyOwnerID: 'UR_RiderStudyDemo1',
      CreatorID: 'UR_RiderStudyDemo1',
      SurveyBrandID: 'riderstudy',
      DivisionID: null,
      SurveyLanguage: copy.code,
      SurveyActiveResponseSet: responseSetId,
      SurveyStatus: 'Inactive',
      SurveyStartDate: zeroDate,
      SurveyExpirationDate: zeroDate,
      SurveyCreationDate: '2026-01-01 00:00:00',
      LastModified: '2026-01-01 00:00:00',
      LastAccessed: zeroDate,
      LastActivated: zeroDate,
      Deleted: null,
    },
    SurveyElements: [
      surveyElement('BL', 'Survey Blocks', blocks),
      surveyElement('FL', 'Survey Flow', flow),
      surveyElement('SO', 'Survey Options', {
        BackButton: 'false',
        NextButton: copy.next,
        ProgressBarDisplay: 'None',
        SurveyProtection: 'PublicSurvey',
        NoIndex: 'Yes',
        SecureResponseFiles: 'true',
        PartialData: '+1 week',
      }),
      surveyElement('PROJ', 'CORE', { ProjectCategory: 'CORE', SchemaVersion: '1.1.0' }, null, '1.1.0'),
      surveyElement('QC', 'Survey Question Count', null, '2'),
      surveyElement('RS', responseSetId, null, 'Default Response Set'),
      textQuestion(1, copy.blocks[0], '<p>' + copy.scenario + '</p>'),
      textQuestion(2, copy.chat, embedHtml, bridge),
    ],
  };
}
