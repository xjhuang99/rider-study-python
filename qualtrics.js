(() => {
  let cleanUp = () => {};

  Qualtrics.SurveyEngine.addOnReady(function () {
    const question = this;
    const mount = question.getQuestionContainer().querySelector('[data-rider-chat]');
    if (!mount) return;

    const condition = mount.dataset.condition?.trim();
    const groupId = mount.dataset.group;
    const groupPattern = /^[a-f0-9]{32}$/;
    const language = mount.dataset.language === 'en' ? 'en' : 'zh';
    const simpleLayout = mount.dataset.layout === 'simple';
    const conditions = ['algorithm', 'human_no_play', 'play_bid'];
    let chatUrl;
    question.disableNextButton();
    try {
      chatUrl = new URL(mount.dataset.site);
      const local = ['localhost', '127.0.0.1'].includes(chatUrl.hostname);
      if (chatUrl.protocol !== 'https:' && !(local && chatUrl.protocol === 'http:')) throw new Error();
      if (condition && !conditions.includes(condition)) throw new Error();
      if (groupId !== undefined && !groupPattern.test(groupId)) throw new Error();
    } catch {
      mount.textContent = language === 'zh' ? '研究链接配置有误，请联系研究团队。' : 'The study link is invalid. Please contact the research team.';
      return;
    }

    chatUrl.search = '';
    chatUrl.searchParams.set('embed', '1');
    chatUrl.searchParams.set('lang', language);
    chatUrl.searchParams.set('parentOrigin', window.location.origin);
    chatUrl.searchParams.set('transcript', '1');
    chatUrl.searchParams.set('instance', Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'));
    if (condition) chatUrl.searchParams.set('condition', condition);
    if (groupId) chatUrl.searchParams.set('group', groupId);

    const frame = document.createElement('iframe');
    frame.title = language === 'zh' ? '迟到订单与骑手聊天' : 'Late order and rider chat';
    Object.assign(mount.style, { background: '#f2f0eb', borderRadius: '12px', overflow: 'hidden' });
    frame.style.cssText = 'display:block;width:100%;height:76vh;min-height:560px;border:0;background:#f2f0eb;';
    const status = document.createElement('p');
    status.hidden = true;
    status.setAttribute('role', 'alert');
    const nativeNext = document.getElementById('NextButton');
    const advance = typeof question.clickNextButton === 'function'
      ? () => question.clickNextButton()
      : nativeNext && (() => nativeNext.click());
    let savedSessionId;
    let advancing = false;

    const onMessage = event => {
      if (event.origin !== chatUrl.origin || event.source !== frame.contentWindow) return;
      const result = event.data;
      if (result?.version !== 1) return;
      if (result.type === 'rider-chat:continue') {
        if (advance && savedSessionId && result.sessionId === savedSessionId && !advancing) {
          advancing = true;
          advance();
        }
        return;
      }
      if (result.type !== 'rider-chat:complete' || savedSessionId) return;
      if (groupId && result.groupId !== groupId) return;
      if (!conditions.includes(result.condition) || (condition && result.condition !== condition)) return;
      if (result.language !== language || !['agree', 'decline'].includes(result.decision)) return;
      if (!['script', 'model'].includes(result.replyMode) || !/^[a-f0-9]{32}$/.test(result.sessionId)) return;
      if (!Number.isSafeInteger(result.elapsedMs) || result.elapsedMs < 0) return;
      const latency = result.decisionLatencyMs;
      if (latency !== undefined && (!Number.isSafeInteger(latency) || latency < 0 || latency > result.elapsedMs)) return;

      const fields = {
        rider_condition: result.condition,
        rider_language: result.language,
        rider_decision: result.decision,
        rider_reply_mode: result.replyMode,
        rider_session_id: result.sessionId,
        rider_elapsed_ms: String(result.elapsedMs),
      };
      if (latency !== undefined) fields.rider_decision_latency_ms = String(latency);
      if (typeof result.groupId === 'string' && groupPattern.test(result.groupId)) fields.rider_group_id = result.groupId;
      if ([1000, 2000, 3000, 5000].includes(result.replyDelayMs)) {
        fields.rider_reply_delay_ms = String(result.replyDelayMs);
      }
      if (Array.isArray(result.transcript) && result.transcript.length) {
        const transcript = JSON.stringify(result.transcript);
        // Qualtrics Embedded Data supports up to 20,000 bytes per value.
        if (new TextEncoder().encode(transcript).length <= 20_000) fields.rider_transcript_json = transcript;
      }
      const engine = Qualtrics.SurveyEngine;
      const save = simpleLayout ? engine.setJSEmbeddedData : engine.setEmbeddedData;
      try {
        if (typeof save !== 'function') throw new Error();
        for (const [key, value] of Object.entries(fields)) save.call(engine, key, value);
      } catch {
        status.textContent = language === 'zh' ? '暂时无法保存聊天结果，请联系研究团队。' : 'Could not save the chat result. Contact the research team.';
        status.hidden = false;
        return;
      }
      savedSessionId = result.sessionId;
      question.enableNextButton();
      if (advance) {
        frame.contentWindow.postMessage({
          type: 'rider-chat:feedback-ready', version: 1, sessionId: savedSessionId,
        }, chatUrl.origin);
      } else {
        cleanUp();
      }
    };

    window.addEventListener('message', onMessage);
    cleanUp = () => window.removeEventListener('message', onMessage);
    frame.src = chatUrl.href;
    mount.replaceChildren(frame, status);
  });

  Qualtrics.SurveyEngine.addOnUnload(() => cleanUp());
})();
