/* ==========================================================================
   CraftyNook Home — Общий виджет обратной связи (2 кнопки + форма с чипсами)
   Поддержка RU / EN / FR / DE / ES, реальная отправка в Web3Forms + Яндекс.Метрика
   Версия: v1.1.1
   ========================================================================== */

(() => {
  'use strict';

  const WIDGET_VERSION = '1.1.1';
  const YM_COUNTER_ID = 114926101;
  const WEB3FORMS_ACCESS_KEY = 'f6a4b49f-2e80-4435-8d64-a833e1471eb7';
  const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
  const WEB3FORMS_SUBJECT = 'CraftyNook Home — Обратная связь';

  const I18N = {
    ru: {
      kicker: 'Обратная связь',
      titlePattern: 'Всё понятно по выкройке?',
      titleHome: 'Есть вопрос или идея новой выкройки?',
      subtitle: 'Ответьте в один клик или напишите нам — мы читаем каждое сообщение.',
      btnYes: '👍 Да, всё понятно',
      btnAsk: '💬 Есть вопрос или идея',
      yesNote: 'Спасибо за отклик! Рады, что всё понятно. Если появится вопрос или идея — нажмите кнопку рядом.',
      topicsLabel: 'Тема обращения',
      topics: [
        { value: 'pattern-question', label: 'Вопрос по выкройке' },
        { value: 'new-idea', label: 'Идея новой выкройки' },
        { value: 'page-issue', label: 'Ошибка на странице / в PDF' },
      ],
      messageLabel: 'Ваше сообщение',
      messagePlaceholder: 'Опишите вопрос, пожелание или идею новой выкройки...',
      emailLabel: 'Email для ответа (необязательно)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Отправить',
      sendingBtn: 'Отправка...',
      errEmpty: 'Пожалуйста, напишите короткое сообщение перед отправкой.',
      errNetwork: 'Не удалось отправить сообщение. Проверьте подключение и попробуйте ещё раз — ваш текст сохранён.',
      successMsg: 'Спасибо! Ваше пожелание отправлено',
    },
    en: {
      kicker: 'Feedback',
      titlePattern: 'Is everything clear with the pattern?',
      titleHome: 'Have a question or a new pattern idea?',
      subtitle: 'Reply in one click or send us a note — we read every message.',
      btnYes: '👍 Yes, everything is clear',
      btnAsk: '💬 I have a question or idea',
      yesNote: 'Thanks for letting us know! Glad everything is clear. If you have a question or idea, click the button next to it.',
      topicsLabel: 'Topic',
      topics: [
        { value: 'pattern-question', label: 'Pattern question' },
        { value: 'new-idea', label: 'New pattern idea' },
        { value: 'page-issue', label: 'Page or PDF issue' },
      ],
      messageLabel: 'Your message',
      messagePlaceholder: 'Share your question, suggestion, or idea for a new pattern...',
      emailLabel: 'Email for reply (optional)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Send feedback',
      sendingBtn: 'Sending...',
      errEmpty: 'Please enter a short message before sending.',
      errNetwork: 'Could not send your message. Please check your connection and try again — your text was preserved.',
      successMsg: 'Thank you! Your message has been sent',
    },
    fr: {
      kicker: 'Votre avis',
      titlePattern: 'Tout est clair dans ce patron ?',
      titleHome: 'Une question ou une idée de patron ?',
      subtitle: 'Répondez en un clic ou écrivez-nous — nous lisons chaque message.',
      btnYes: '👍 Oui, tout est clair',
      btnAsk: '💬 J’ai une question ou une idée',
      yesNote: 'Merci pour votre retour ! Si une question ou une idée vous vient, cliquez sur le bouton à côté.',
      topicsLabel: 'Sujet',
      topics: [
        { value: 'pattern-question', label: 'Question sur le patron' },
        { value: 'new-idea', label: 'Idée de nouveau patron' },
        { value: 'page-issue', label: 'Erreur sur la page / le PDF' },
      ],
      messageLabel: 'Votre message',
      messagePlaceholder: 'Écrivez votre question, remarque ou idée de patron...',
      emailLabel: 'E-mail pour la réponse (facultatif)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Envoyer',
      sendingBtn: 'Envoi...',
      errEmpty: 'Veuillez écrire un court message avant d’envoyer.',
      errNetwork: 'Impossible d’envoyer le message. Vérifiez votre connexion et réessayez — votre texte est conservé.',
      successMsg: 'Merci ! Votre message a bien été envoyé',
    },
    de: {
      kicker: 'Feedback',
      titlePattern: 'Ist in dieser Anleitung alles klar?',
      titleHome: 'Eine Frage oder eine neue Idee?',
      subtitle: 'Antworte mit einem Klick oder schreib uns — wir lesen jede Nachricht.',
      btnYes: '👍 Ja, alles ist klar',
      btnAsk: '💬 Ich habe eine Frage oder Idee',
      yesNote: 'Danke für deine Rückmeldung! Falls noch Fragen auftauchen, klicke einfach auf den Button daneben.',
      topicsLabel: 'Thema',
      topics: [
        { value: 'pattern-question', label: 'Frage zur Anleitung' },
        { value: 'new-idea', label: 'Neue Schnittmuster-Idee' },
        { value: 'page-issue', label: 'Fehler auf der Seite / im PDF' },
      ],
      messageLabel: 'Deine Nachricht',
      messagePlaceholder: 'Teile deine Frage, Anregung oder neue Idee...',
      emailLabel: 'E-Mail für die Antwort (optional)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Absenden',
      sendingBtn: 'Wird gesendet...',
      errEmpty: 'Bitte gib vor dem Absenden eine kurze Nachricht ein.',
      errNetwork: 'Nachricht konnte nicht gesendet werden. Bitte prüfe deine Verbindung und versuche es erneut.',
      successMsg: 'Vielen Dank! Deine Nachricht wurde gesendet',
    },
    es: {
      kicker: 'Opinión',
      titlePattern: '¿Está todo claro en este patrón?',
      titleHome: '¿Tienes una duda o idea de patrón?',
      subtitle: 'Responde en un clic o escríbenos — leemos cada mensaje.',
      btnYes: '👍 Sí, todo está claro',
      btnAsk: '💬 Tengo una duda o idea',
      yesNote: '¡Gracias por avisarnos! Si surge cualquier pregunta o idea, pulsa el botón de al lado.',
      topicsLabel: 'Tema',
      topics: [
        { value: 'pattern-question', label: 'Pregunta sobre el patrón' },
        { value: 'new-idea', label: 'Idea de nuevo patrón' },
        { value: 'page-issue', label: 'Error en la página / PDF' },
      ],
      messageLabel: 'Tu mensaje',
      messagePlaceholder: 'Cuéntanos tu pregunta, sugerencia o idea de nuevo patrón...',
      emailLabel: 'Correo para responder (opcional)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Enviar',
      sendingBtn: 'Enviando...',
      errEmpty: 'Por favor, escribe un breve mensaje antes de enviar.',
      errNetwork: 'No se pudo enviar el mensaje. Revisa tu conexión e inténtalo de nuevo — tu texto se ha conservado.',
      successMsg: '¡Gracias! Tu mensaje ha sido enviado',
    },
  };

  function getLang() {
    const docLang = (document.documentElement.lang || 'ru').toLowerCase().slice(0, 2);
    return I18N[docLang] ? docLang : 'en';
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('cn-feedback-styles')) return;
    const style = document.createElement('style');
    style.id = 'cn-feedback-styles';
    style.textContent = `
      .cn-feedback-wrap {
        position: relative;
        margin: 0 auto 32px;
        background: var(--bg-surface, #fffdf9);
        border: 1px solid var(--border-subtle, #e6dccf);
        border-radius: var(--radius-lg, 20px);
        padding: 24px 26px;
        box-shadow: var(--shadow-card, 0 12px 30px -18px rgba(59, 47, 47, 0.25));
      }
      .cn-feedback-head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px 18px;
        margin-bottom: 16px;
      }
      .cn-feedback-kicker {
        margin: 0 0 4px;
        font-size: 11.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.09em;
        color: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
      }
      .cn-feedback-ver {
        font-size: 11.5px;
        font-weight: 700;
        color: var(--ink-muted, #8a7b6e);
        background: var(--bg-tint, #faf6f0);
        border: 1px solid var(--border-subtle, #e6dccf);
        border-radius: 999px;
        padding: 2px 9px;
        line-height: 1.5;
        white-space: nowrap;
      }
      .cn-feedback-title {
        margin: 0 0 4px;
        font-family: var(--font-display, 'Cormorant Garamond', Georgia, serif);
        font-size: clamp(24px, 3vw, 30px);
        font-weight: 700;
        line-height: 1.15;
        color: var(--ink-primary, #3b2f2f);
      }
      .cn-feedback-sub {
        margin: 0;
        font-size: 14.5px;
        color: var(--ink-secondary, #625650);
      }
      .cn-feedback-choices {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .cn-choice-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 18px;
        border-radius: 999px;
        border: 1.5px solid var(--border-strong, #d9cbb9);
        background: var(--bg-tint, #faf6f0);
        color: var(--ink-primary, #3b2f2f);
        font-family: inherit;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease, transform 0.14s ease, box-shadow 0.16s ease;
      }
      .cn-choice-btn:hover {
        border-color: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        background: var(--bg-accent-soft, var(--bg-rose-soft, #f5ece1));
        transform: translateY(-1px);
      }
      .cn-choice-btn.is-active {
        border-color: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        background: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        color: #ffffff;
        box-shadow: 0 8px 18px -10px rgba(59, 47, 47, 0.45);
      }
      .cn-feedback-yes-note {
        margin: 14px 0 0;
        font-size: 14.5px;
        font-weight: 700;
        color: var(--accent-sage, #4d7c5f);
      }
      .cn-feedback-form {
        margin-top: 16px;
        padding-top: 16px;
        border-top: 1px solid var(--border-subtle, #e6dccf);
        display: grid;
        gap: 14px;
      }
      .cn-feedback-form[hidden] {
        display: none;
      }
      .cn-feedback-topics-label {
        margin: 0 0 8px;
        font-size: 13px;
        font-weight: 700;
        color: var(--ink-primary, #3b2f2f);
      }
      .cn-feedback-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .cn-topic-chip {
        appearance: none;
        padding: 8px 14px;
        border-radius: 999px;
        border: 1px solid var(--border-strong, #d9cbb9);
        background: #ffffff;
        color: var(--ink-primary, #3b2f2f);
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
      }
      .cn-topic-chip:hover {
        border-color: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        background: var(--bg-tint, #faf6f0);
      }
      .cn-topic-chip.is-active {
        border-color: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        background: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        color: #ffffff;
      }
      .cn-feedback-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .cn-feedback-field label {
        font-size: 13px;
        font-weight: 700;
        color: var(--ink-primary, #3b2f2f);
      }
      .cn-feedback-field input,
      .cn-feedback-field textarea {
        width: 100%;
        box-sizing: border-box;
        font-family: inherit;
        font-size: 15px;
        color: var(--ink-primary, #3b2f2f);
        background: #ffffff;
        border: 1px solid var(--border-strong, #d9cbb9);
        border-radius: 12px;
        padding: 10px 12px;
      }
      .cn-feedback-field input:focus,
      .cn-feedback-field textarea:focus {
        outline: 2px solid var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        outline-offset: 1px;
        border-color: transparent;
      }
      .cn-feedback-field textarea {
        min-height: 92px;
        resize: vertical;
      }
      .cn-fb-botcheck {
        position: absolute;
        left: -9999px;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
      }
      .cn-feedback-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .cn-feedback-submit {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 11px 24px;
        border-radius: 999px;
        border: none;
        background: var(--accent-primary, var(--accent-corduroy, var(--accent, var(--accent-rose, #8b623b))));
        color: #ffffff;
        font-family: inherit;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.16s ease, transform 0.14s ease;
      }
      .cn-feedback-submit:hover {
        background: var(--accent-primary-hover, var(--accent-corduroy-hover, var(--accent-hover, var(--accent-rose-hover, #704c2b))));
        transform: translateY(-1px);
      }
      .cn-feedback-submit:disabled {
        opacity: 0.65;
        cursor: wait;
      }
      .cn-feedback-status {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
      }
      .cn-feedback-status.is-error {
        color: #b43c3c;
      }
      .cn-feedback-status.is-ok {
        color: var(--accent-sage, #4d7c5f);
      }
      @media (max-width: 640px) {
        .cn-feedback-wrap {
          padding: 18px 16px;
        }
        .cn-choice-btn {
          flex: 1 1 100%;
          padding: 11px 14px;
        }
      }
      @media print {
        .cn-feedback-wrap {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function mountWidget(root) {
    injectStyles();

    const pageId = root.dataset.page || window.location.pathname;
    const isHome = pageId === 'home';
    const state = {
      mode: null, // 'yes' | 'ask' | null
      topic: 'pattern-question',
      message: '',
      email: '',
      botcheck: false,
      statusTextKey: '', // '' | 'errEmpty' | 'errNetwork' | 'successMsg'
      statusType: '',
      submitting: false,
    };

    function render() {
      const lang = getLang();
      const t = I18N[lang];
      const titleText = isHome ? t.titleHome : t.titlePattern;
      const statusText = state.statusTextKey ? t[state.statusTextKey] : '';
      const pageUrl = window.location.href;

      root.innerHTML = `
        <section class="cn-feedback-wrap" aria-labelledby="cn-feedback-title" data-widget-version="${WIDGET_VERSION}">
          <div class="cn-feedback-head">
            <div>
              <p class="cn-feedback-kicker">${escapeHtml(t.kicker)}</p>
              <h2 class="cn-feedback-title" id="cn-feedback-title">${escapeHtml(titleText)}</h2>
              <p class="cn-feedback-sub">${escapeHtml(t.subtitle)}</p>
            </div>
            <span class="cn-feedback-ver" title="Версия виджета">v${WIDGET_VERSION}</span>
          </div>

          <div class="cn-feedback-choices" role="group" aria-label="${escapeHtml(titleText)}">
            <button
              type="button"
              class="cn-choice-btn${state.mode === 'yes' ? ' is-active' : ''}"
              data-choice="yes"
              aria-pressed="${state.mode === 'yes'}"
            >${escapeHtml(t.btnYes)}</button>
            <button
              type="button"
              class="cn-choice-btn${state.mode === 'ask' ? ' is-active' : ''}"
              data-choice="ask"
              aria-pressed="${state.mode === 'ask'}"
            >${escapeHtml(t.btnAsk)}</button>
          </div>

          ${state.mode === 'yes' ? `<p class="cn-feedback-yes-note" role="status">${escapeHtml(t.yesNote)}</p>` : ''}

          <form class="cn-feedback-form" id="cn-feedback-form" ${state.mode === 'ask' ? '' : 'hidden'} novalidate>
            <input type="hidden" name="page_url" value="${escapeHtml(pageUrl)}" />
            <input type="hidden" name="lang" value="${escapeHtml(lang)}" />
            <input
              type="checkbox"
              name="botcheck"
              id="cn-fb-botcheck"
              class="cn-fb-botcheck"
              tabindex="-1"
              autocomplete="off"
              aria-hidden="true"
              ${state.botcheck ? 'checked' : ''}
            />

            <div>
              <p class="cn-feedback-topics-label" id="cn-fb-topics-label">${escapeHtml(t.topicsLabel)}</p>
              <div class="cn-feedback-chips" role="group" aria-labelledby="cn-fb-topics-label">
                ${t.topics
                  .map(
                    (tp) => `
                  <button
                    type="button"
                    class="cn-topic-chip${state.topic === tp.value ? ' is-active' : ''}"
                    data-topic="${escapeHtml(tp.value)}"
                    aria-pressed="${state.topic === tp.value}"
                  >${escapeHtml(tp.label)}</button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="cn-feedback-field">
              <label for="cn-fb-message">${escapeHtml(t.messageLabel)}</label>
              <textarea
                id="cn-fb-message"
                name="message"
                placeholder="${escapeHtml(t.messagePlaceholder)}"
                required
              >${escapeHtml(state.message)}</textarea>
            </div>

            <div class="cn-feedback-field">
              <label for="cn-fb-email">${escapeHtml(t.emailLabel)}</label>
              <input
                id="cn-fb-email"
                name="email"
                type="email"
                value="${escapeHtml(state.email)}"
                placeholder="${escapeHtml(t.emailPlaceholder)}"
              />
            </div>

            <div class="cn-feedback-actions">
              <button type="submit" class="cn-feedback-submit" ${state.submitting ? 'disabled' : ''}>
                ${escapeHtml(state.submitting ? t.sendingBtn : t.submitBtn)}
              </button>
              ${
                statusText
                  ? `<p class="cn-feedback-status ${state.statusType === 'ok' ? 'is-ok' : 'is-error'}" role="status">${escapeHtml(statusText)}</p>`
                  : ''
              }
            </div>
          </form>
        </section>
      `;

      root.querySelectorAll('.cn-choice-btn[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.choice;
          if (choice === 'yes') {
            state.mode = 'yes';
            state.statusTextKey = '';
            state.statusType = '';
            if (typeof ym === 'function') {
              ym(YM_COUNTER_ID, 'reachGoal', 'feedback_helpful', {
                page: pageId,
                lang: getLang(),
              });
            }
          } else {
            state.mode = 'ask';
          }
          render();
        });
      });

      root.querySelectorAll('.cn-topic-chip[data-topic]').forEach((chip) => {
        chip.addEventListener('click', () => {
          state.topic = chip.dataset.topic;
          render();
        });
      });

      const msgEl = root.querySelector('#cn-fb-message');
      const emailEl = root.querySelector('#cn-fb-email');
      const botcheckEl = root.querySelector('#cn-fb-botcheck');
      if (msgEl) msgEl.addEventListener('input', () => { state.message = msgEl.value; });
      if (emailEl) emailEl.addEventListener('input', () => { state.email = emailEl.value; });
      if (botcheckEl) botcheckEl.addEventListener('change', () => { state.botcheck = botcheckEl.checked; });

      const formEl = root.querySelector('#cn-feedback-form');
      if (formEl) {
        formEl.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const curLang = getLang();
          const currentUrl = window.location.href;
          const trimmed = state.message.trim();

          if (!trimmed) {
            state.statusTextKey = 'errEmpty';
            state.statusType = 'error';
            render();
            return;
          }

          state.submitting = true;
          state.statusTextKey = '';
          state.statusType = '';
          render();

          try {
            const payload = {
              access_key: WEB3FORMS_ACCESS_KEY,
              subject: WEB3FORMS_SUBJECT,
              page_url: currentUrl,
              lang: curLang,
              topic: state.topic,
              message: trimmed,
              email: state.email.trim(),
              botcheck: Boolean(state.botcheck || (botcheckEl && botcheckEl.checked)),
            };

            const res = await fetch(WEB3FORMS_ENDPOINT, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify(payload),
            });

            const data = await res.json();
            if (res.ok && data && data.success === true) {
              state.message = '';
              state.email = '';
              state.botcheck = false;
              state.statusTextKey = 'successMsg';
              state.statusType = 'ok';
              if (typeof ym === 'function') {
                ym(YM_COUNTER_ID, 'reachGoal', 'feedback_sent', {
                  page: pageId,
                  page_url: currentUrl,
                  topic: state.topic,
                  lang: curLang,
                });
              }
            } else {
              state.statusTextKey = 'errNetwork';
              state.statusType = 'error';
            }
          } catch (_) {
            state.statusTextKey = 'errNetwork';
            state.statusType = 'error';
          } finally {
            state.submitting = false;
            render();
          }
        });
      }
    }

    render();

    const observer = new MutationObserver(() => render());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.addEventListener('craftynook:langchange', render);
  }

  function init() {
    const root = document.getElementById('feedback-widget-root');
    if (root) mountWidget(root);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
