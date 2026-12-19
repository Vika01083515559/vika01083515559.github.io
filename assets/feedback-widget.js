/* ==========================================================================
   CraftyNook Home — Общий виджет обратной связи (1-кликовая оценка + форма)
   Поддержка RU / EN, отправка в Web3Forms по ключу из константы
   Версия: v1.0.0
   ========================================================================== */

(() => {
  'use strict';

  const WIDGET_VERSION = '1.0.0';
  const YM_COUNTER_ID = 114926101;
  // Вставьте сюда ваш Access Key от https://web3forms.com/
  const WEB3FORMS_ACCESS_KEY = '';
  const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

  const I18N = {
    ru: {
      kicker: 'Обратная связь',
      title: 'Полезна ли эта выкройка?',
      subtitle: 'Оцените мастер-класс в один клик или напишите нам — мы читаем каждое сообщение.',
      rates: [
        { value: 'love', emoji: '😍', label: 'Супер!' },
        { value: 'helpful', emoji: '👍', label: 'Полезно' },
        { value: 'idea', emoji: '💡', label: 'Есть идея' },
        { value: 'issue', emoji: '🛠️', label: 'Нашли ошибку' },
      ],
      ratedThanks: 'Спасибо за оценку! При желании напишите пару слов ниже:',
      topicLabel: 'Тема сообщения',
      topics: [
        { value: 'pattern-question', label: 'Вопрос по выкройке или пошиву' },
        { value: 'bug-typo', label: 'Ошибка на странице или в PDF' },
        { value: 'new-pattern', label: 'Идея новой выкройки' },
        { value: 'review', label: 'Отзыв и благодарность' },
      ],
      messageLabel: 'Ваше сообщение',
      messagePlaceholder: 'Расскажите, что понравилось, какую ткань выбрали или что можно улучшить...',
      emailLabel: 'Email для ответа (необязательно)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Отправить отзыв',
      sendingBtn: 'Отправка...',
      toggleOpen: 'Написать комментарий или вопрос',
      toggleClose: 'Скрыть форму',
      errEmpty: 'Пожалуйста, напишите короткое сообщение перед отправкой.',
      errNoKey: 'Форма готова к работе, но ключ Web3Forms (WEB3FORMS_ACCESS_KEY) ещё не указан в assets/feedback-widget.js.',
      errNetwork: 'Не удалось отправить сообщение. Проверьте подключение и попробуйте ещё раз.',
      successMsg: 'Спасибо! Сообщение отправлено.',
    },
    en: {
      kicker: 'Feedback',
      title: 'Was this pattern helpful?',
      subtitle: 'Rate the tutorial in one click or send us a quick note — we read every message.',
      rates: [
        { value: 'love', emoji: '😍', label: 'Love it!' },
        { value: 'helpful', emoji: '👍', label: 'Helpful' },
        { value: 'idea', emoji: '💡', label: 'Have an idea' },
        { value: 'issue', emoji: '🛠️', label: 'Found an issue' },
      ],
      ratedThanks: 'Thanks for your rating! Feel free to add a short note below:',
      topicLabel: 'Topic',
      topics: [
        { value: 'pattern-question', label: 'Pattern or sewing question' },
        { value: 'bug-typo', label: 'Page or PDF issue' },
        { value: 'new-pattern', label: 'New pattern idea' },
        { value: 'review', label: 'Review & feedback' },
      ],
      messageLabel: 'Your message',
      messagePlaceholder: 'Tell us what you liked, which fabric you chose, or how we can improve...',
      emailLabel: 'Email for reply (optional)',
      emailPlaceholder: 'name@example.com',
      submitBtn: 'Send feedback',
      sendingBtn: 'Sending...',
      toggleOpen: 'Write a comment or question',
      toggleClose: 'Hide form',
      errEmpty: 'Please enter a short message before sending.',
      errNoKey: 'Form is ready, but WEB3FORMS_ACCESS_KEY is not configured yet in assets/feedback-widget.js.',
      errNetwork: 'Could not send your message. Please check your connection and try again.',
      successMsg: 'Thank you! Your message has been sent.',
    },
  };

  function getLang() {
    const docLang = (document.documentElement.lang || 'ru').toLowerCase().slice(0, 2);
    return docLang === 'ru' ? 'ru' : 'en';
  }

  function injectStyles() {
    if (document.getElementById('cn-feedback-styles')) return;
    const style = document.createElement('style');
    style.id = 'cn-feedback-styles';
    style.textContent = `
      .cn-feedback-wrap {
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
        align-items: flex-end;
        justify-content: space-between;
        gap: 10px 18px;
        margin-bottom: 16px;
      }
      .cn-feedback-kicker {
        margin: 0 0 4px;
        font-size: 11.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.09em;
        color: var(--accent-rose-hover, #8e3b50);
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
      .cn-feedback-rates {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 14px;
      }
      .cn-rate-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 999px;
        border: 1.5px solid var(--border-strong, #d9cbb9);
        background: var(--bg-tint, #faf6f0);
        color: var(--ink-primary, #3b2f2f);
        font-family: inherit;
        font-size: 14.5px;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.14s ease, box-shadow 0.16s ease;
      }
      .cn-rate-btn:hover {
        border-color: var(--accent-rose, #ae4f67);
        background: var(--bg-rose-soft, #f9edf0);
        transform: translateY(-1px);
      }
      .cn-rate-btn.is-active {
        border-color: var(--accent-rose, #ae4f67);
        background: var(--accent-rose, #ae4f67);
        color: #ffffff;
        box-shadow: 0 8px 18px -10px rgba(174, 79, 103, 0.65);
      }
      .cn-feedback-rate-note {
        margin: 0 0 12px;
        font-size: 14px;
        font-weight: 700;
        color: var(--accent-sage, #4d7c5f);
      }
      .cn-feedback-toggle {
        appearance: none;
        background: transparent;
        border: none;
        padding: 4px 0;
        font-family: inherit;
        font-size: 14px;
        font-weight: 700;
        color: var(--accent-rose-hover, #8e3b50);
        text-decoration: underline;
        text-underline-offset: 3px;
        cursor: pointer;
      }
      .cn-feedback-form {
        margin-top: 14px;
        padding-top: 14px;
        border-top: 1px solid var(--border-subtle, #e6dccf);
        display: grid;
        gap: 12px;
      }
      .cn-feedback-form[hidden] {
        display: none;
      }
      .cn-feedback-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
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
      .cn-feedback-field select,
      .cn-feedback-field input,
      .cn-feedback-field textarea {
        width: 100%;
        font-family: inherit;
        font-size: 15px;
        color: var(--ink-primary, #3b2f2f);
        background: #ffffff;
        border: 1px solid var(--border-strong, #d9cbb9);
        border-radius: 12px;
        padding: 10px 12px;
      }
      .cn-feedback-field textarea {
        min-height: 88px;
        resize: vertical;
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
        padding: 11px 22px;
        border-radius: 999px;
        border: none;
        background: var(--accent-rose, #ae4f67);
        color: #ffffff;
        font-family: inherit;
        font-size: 14.5px;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.16s ease, transform 0.14s ease;
      }
      .cn-feedback-submit:hover {
        background: var(--accent-rose-hover, #8e3b50);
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
        .cn-feedback-row {
          grid-template-columns: 1fr;
        }
        .cn-rate-btn {
          flex: 1 1 calc(50% - 6px);
          justify-content: center;
          padding: 10px 12px;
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
    const state = {
      rating: null,
      formOpen: false,
      topic: 'pattern-question',
      message: '',
      email: '',
      statusText: '',
      statusType: '',
      submitting: false,
    };

    function render() {
      const lang = getLang();
      const t = I18N[lang];

      root.innerHTML = `
        <section class="cn-feedback-wrap" aria-labelledby="cn-feedback-title" data-widget-version="${WIDGET_VERSION}">
          <div class="cn-feedback-head">
            <div>
              <p class="cn-feedback-kicker">${t.kicker}</p>
              <h2 class="cn-feedback-title" id="cn-feedback-title">${t.title}</h2>
              <p class="cn-feedback-sub">${t.subtitle}</p>
            </div>
          </div>

          <div class="cn-feedback-rates" role="group" aria-label="${t.title}">
            ${t.rates
              .map(
                (r) => `
              <button
                type="button"
                class="cn-rate-btn${state.rating === r.value ? ' is-active' : ''}"
                data-rate="${r.value}"
                aria-pressed="${state.rating === r.value}"
              >
                <span aria-hidden="true">${r.emoji}</span>
                <span>${r.label}</span>
              </button>
            `
              )
              .join('')}
          </div>

          ${state.rating ? `<p class="cn-feedback-rate-note">${t.ratedThanks}</p>` : ''}

          <button type="button" class="cn-feedback-toggle" id="cn-feedback-toggle" aria-expanded="${state.formOpen}">
            ${state.formOpen ? t.toggleClose : t.toggleOpen}
          </button>

          <form class="cn-feedback-form" id="cn-feedback-form" ${state.formOpen ? '' : 'hidden'} novalidate>
            <div class="cn-feedback-row">
              <div class="cn-feedback-field">
                <label for="cn-fb-topic">${t.topicLabel}</label>
                <select id="cn-fb-topic" name="topic">
                  ${t.topics
                    .map(
                      (tp) =>
                        `<option value="${tp.value}"${state.topic === tp.value ? ' selected' : ''}>${tp.label}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="cn-feedback-field">
                <label for="cn-fb-email">${t.emailLabel}</label>
                <input
                  id="cn-fb-email"
                  name="email"
                  type="email"
                  value="${state.email.replace(/"/g, '&quot;')}"
                  placeholder="${t.emailPlaceholder}"
                />
              </div>
            </div>

            <div class="cn-feedback-field">
              <label for="cn-fb-message">${t.messageLabel}</label>
              <textarea
                id="cn-fb-message"
                name="message"
                placeholder="${t.messagePlaceholder}"
                required
              >${state.message}</textarea>
            </div>

            <div class="cn-feedback-actions">
              <button type="submit" class="cn-feedback-submit" ${state.submitting ? 'disabled' : ''}>
                ${state.submitting ? t.sendingBtn : t.submitBtn}
              </button>
              ${
                state.statusText
                  ? `<p class="cn-feedback-status ${state.statusType === 'ok' ? 'is-ok' : 'is-error'}" role="status">${state.statusText}</p>`
                  : ''
              }
            </div>
          </form>
        </section>
      `;

      root.querySelectorAll('.cn-rate-btn[data-rate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.rating = btn.dataset.rate;
          state.formOpen = true;
          if (btn.dataset.rate === 'issue') state.topic = 'bug-typo';
          else if (btn.dataset.rate === 'idea') state.topic = 'new-pattern';
          else state.topic = 'review';

          if (typeof ym === 'function') {
            ym(YM_COUNTER_ID, 'reachGoal', 'feedback_rate', {
              page: pageId,
              rating: state.rating,
              lang,
            });
          }
          render();
        });
      });

      const toggleBtn = root.querySelector('#cn-feedback-toggle');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          state.formOpen = !state.formOpen;
          render();
        });
      }

      const topicEl = root.querySelector('#cn-fb-topic');
      const emailEl = root.querySelector('#cn-fb-email');
      const msgEl = root.querySelector('#cn-fb-message');
      if (topicEl) topicEl.addEventListener('change', () => { state.topic = topicEl.value; });
      if (emailEl) emailEl.addEventListener('input', () => { state.email = emailEl.value; });
      if (msgEl) msgEl.addEventListener('input', () => { state.message = msgEl.value; });

      const formEl = root.querySelector('#cn-feedback-form');
      if (formEl) {
        formEl.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const curLang = getLang();
          const curT = I18N[curLang];
          const trimmed = state.message.trim();

          if (!trimmed) {
            state.statusText = curT.errEmpty;
            state.statusType = 'error';
            render();
            return;
          }

          if (!WEB3FORMS_ACCESS_KEY) {
            state.statusText = curT.errNoKey;
            state.statusType = 'error';
            render();
            return;
          }

          state.submitting = true;
          state.statusText = '';
          render();

          try {
            const payload = {
              access_key: WEB3FORMS_ACCESS_KEY,
              subject: `CraftyNook Home [${pageId}] — ${state.topic}`,
              from_name: 'CraftyNook Home Visitor',
              page: pageId,
              lang: curLang,
              rating: state.rating || 'none',
              topic: state.topic,
              email: state.email.trim() || undefined,
              message: trimmed,
            };

            const res = await fetch(WEB3FORMS_ENDPOINT, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok && data.success) {
              state.message = '';
              state.statusText = curT.successMsg;
              state.statusType = 'ok';
              if (typeof ym === 'function') {
                ym(YM_COUNTER_ID, 'reachGoal', 'feedback_submit', {
                  page: pageId,
                  topic: state.topic,
                  rating: state.rating || 'none',
                  lang: curLang,
                });
              }
            } else {
              state.statusText = curT.errNetwork;
              state.statusType = 'error';
            }
          } catch (_) {
            state.statusText = curT.errNetwork;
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
