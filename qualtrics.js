(() => {
  let cleanUp = () => {};

  Qualtrics.SurveyEngine.addOnReady(function () {
    const question = this;
    const mount = question.getQuestionContainer().querySelector('[data-rider-chat]');
    if (!mount) return;

    const condition = mount.dataset.condition?.trim();
    const language = mount.dataset.language === 'en' ? 'en' : 'zh';
    const mode = mount.dataset.mode === 'study' ? 'study' : '1';
    const conditions = ['algorithm', 'human_no_play', 'play_bid'];
    let chatUrl;
    question.disableNextButton();
    try {
      chatUrl = new URL(mount.dataset.site);
      const local = ['localhost', '127.0.0.1'].includes(chatUrl.hostname);
      if (chatUrl.protocol !== 'https:' && !(local && chatUrl.protocol === 'http:')) throw new Error();
      if (condition && !conditions.includes(condition)) throw new Error();
    } catch {
      mount.textContent = language === 'zh' ? '研究链接配置有误，请联系研究团队。' : 'The study link is invalid. Please contact the research team.';
      return;
    }

    chatUrl.search = '';
    chatUrl.searchParams.set('embed', mode);
    chatUrl.searchParams.set('lang', language);
    chatUrl.searchParams.set('parentOrigin', window.location.origin);
    chatUrl.searchParams.set('instance', Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'));
    if (condition) chatUrl.searchParams.set('condition', condition);

    const frame = document.createElement('iframe');
    frame.title = language === 'zh' ? '配送体验' : 'Delivery experience';
    frame.style.cssText = mode === 'study'
      ? 'display:block;width:100%;height:76vh;min-height:520px;border:0;'
      : 'display:block;width:100%;height:74vh;min-height:420px;border:0;';

    const onMessage = event => {
      if (event.origin !== chatUrl.origin || event.source !== frame.contentWindow) return;
      const result = event.data;
      if (result?.type !== 'rider-chat:complete' || result.version !== 1) return;
      if (!conditions.includes(result.condition) || (condition && result.condition !== condition)) return;
      if (result.language !== language || !['agree', 'decline'].includes(result.decision)) return;
      if (!['script', 'model'].includes(result.replyMode) || !/^[a-f0-9]{32}$/.test(result.sessionId)) return;
      if (!Number.isSafeInteger(result.elapsedMs) || result.elapsedMs < 0) return;

      const fields = {
        rider_condition: result.condition,
        rider_language: result.language,
        rider_decision: result.decision,
        rider_reply_mode: result.replyMode,
        rider_session_id: result.sessionId,
        rider_elapsed_ms: String(result.elapsedMs),
      };
      for (const [key, value] of Object.entries(fields)) Qualtrics.SurveyEngine.setEmbeddedData(key, value);
      question.enableNextButton();
      cleanUp();
    };

    window.addEventListener('message', onMessage);
    cleanUp = () => window.removeEventListener('message', onMessage);
    frame.src = chatUrl.href;
    mount.replaceChildren(frame);
  });

  Qualtrics.SurveyEngine.addOnUnload(() => cleanUp());
})();
