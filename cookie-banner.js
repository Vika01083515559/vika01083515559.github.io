/* ==========================================================================
   CraftyNook Home — Компактный cookie-баннер (RU / EN / DE / ES)
   Хранит согласие в localStorage (cn_cookie_consent = '1').
   Автоматически подстраивается под текущий <html lang="..."> и не перекрывает
   кнопки скачивания на мобильных экранах (375px+).
   Версия: v1.1.14
   ========================================================================== */

(function () {
  'use strict';

  var CONSENT_KEY = 'cn_cookie_consent';

  try {
    if (window.localStorage.getItem(CONSENT_KEY) === '1') {
      return;
    }
  } catch (_) {
    // Если localStorage недоступен, показываем баннер в рамках сессии
  }

  var DICT = {
    ru: {
      before: 'Этот сайт использует файлы cookie и Яндекс.Метрику для анализа посещаемости. Продолжая пользоваться сайтом, вы соглашаетесь с ',
      link: 'Политикой конфиденциальности',
      after: '.',
      btn: 'Принять',
      aria: 'Уведомление о cookie'
    },
    en: {
      before: 'This site uses cookies and analytics to improve content. By continuing to browse, you agree to our ',
      link: 'Privacy Policy',
      after: '.',
      btn: 'Accept',
      aria: 'Cookie notice'
    },
    fr: {
      before: 'Ce site utilise des cookies et des outils d’analyse pour améliorer le contenu. En poursuivant votre navigation, vous acceptez notre ',
      link: 'Politique de confidentialité',
      after: '.',
      btn: 'Accepter',
      aria: 'Avis sur les cookies'
    },
    de: {
      before: 'Diese Website verwendet Cookies und Webanalyse zur Verbesserung der Inhalte. Durch die weitere Nutzung stimmen Sie unserer ',
      link: 'Datenschutzerklärung',
      after: ' zu.',
      btn: 'Akzeptieren',
      aria: 'Cookie-Hinweis'
    },
    es: {
      before: 'Este sitio utiliza cookies y análisis web para mejorar el contenido. Al continuar navegando, acepta nuestra ',
      link: 'Política de privacidad',
      after: '.',
      btn: 'Aceptar',
      aria: 'Aviso de cookies'
    }
  };

  function getPrivacyBaseHref() {
    var scripts = document.getElementsByTagName('script');
    for (var i = scripts.length - 1; i >= 0; i -= 1) {
      var attr = scripts[i].getAttribute('data-privacy-href');
      if (attr) return attr;
      var src = scripts[i].getAttribute('src') || '';
      if (src.indexOf('cookie-banner.js') !== -1) {
        return src.indexOf('../') === 0 ? '../privacy.html' : './privacy.html';
      }
    }
    return './privacy.html';
  }

  var privacyBaseHref = getPrivacyBaseHref();

  function detectLang() {
    var selectEl = document.getElementById('lang-select');
    if (selectEl && selectEl.value) {
      var selCode = String(selectEl.value).trim().toLowerCase().slice(0, 2);
      if (DICT[selCode]) return selCode;
    }

    var htmlLang = String(document.documentElement.lang || '').trim().toLowerCase().slice(0, 2);
    if (DICT[htmlLang]) return htmlLang;

    try {
      var q = new URLSearchParams(window.location.search).get('lang');
      if (q) {
        var code = q.trim().toLowerCase().slice(0, 2);
        if (DICT[code]) return code;
        return 'en';
      }
    } catch (_) {}

    var nav = String(navigator.language || '').toLowerCase().slice(0, 2);
    return DICT[nav] ? nav : 'en';
  }

  function injectStyles() {
    if (document.getElementById('cn-cookie-banner-style')) return;
    var style = document.createElement('style');
    style.id = 'cn-cookie-banner-style';
    style.textContent =
      'body.cn-cookie-open,body.has-cookie-banner{padding-bottom:108px;scroll-padding-bottom:124px;}' +
      '.cn-cookie-banner{position:fixed;left:16px;right:16px;bottom:14px;z-index:9999;max-width:860px;margin:0 auto;' +
      'padding:12px 16px;border-radius:16px;background:rgba(255,253,251,0.97);color:#3B2F2F;' +
      'border:1.5px solid rgba(139,98,59,0.28);box-shadow:0 14px 36px -12px rgba(59,47,47,0.26);' +
      'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
      'display:flex;align-items:center;justify-content:space-between;gap:14px;' +
      'font-family:"Nunito Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.45;}' +
      '.cn-cookie-text{margin:0;color:#3B2F2F;}' +
      '.cn-cookie-link{color:#8B623B;font-weight:700;text-decoration:underline;text-underline-offset:2px;}' +
      '.cn-cookie-link:hover{color:#704C2B;}' +
      '.cn-cookie-btn{flex-shrink:0;border:none;border-radius:999px;background:#8B623B;color:#FFFFFF;' +
      'font-family:inherit;font-size:14px;font-weight:800;padding:9px 20px;min-height:38px;cursor:pointer;' +
      'transition:background-color 0.16s ease,transform 0.15s ease;}' +
      '.cn-cookie-btn:hover{background:#704C2B;transform:translateY(-1px);}' +
      '.cn-cookie-btn:focus-visible,.cn-cookie-link:focus-visible{outline:2px solid #8B623B;outline-offset:2px;}' +
      '@media (max-width:600px){' +
      'body.cn-cookie-open,body.has-cookie-banner{padding-bottom:152px;scroll-padding-bottom:164px;}' +
      '.cn-cookie-banner{left:10px;right:10px;bottom:10px;padding:11px 13px;gap:10px;flex-direction:column;align-items:stretch;font-size:13px;line-height:1.4;}' +
      '.cn-cookie-btn{width:100%;min-height:36px;padding:8px 14px;}' +
      '}' +
      '@media print{.cn-cookie-banner{display:none !important;}body.cn-cookie-open,body.has-cookie-banner{padding-bottom:0 !important;}}';
    document.head.appendChild(style);
  }

  function initBanner() {
    if (document.getElementById('cn-cookie-banner')) return;
    try {
      if (window.localStorage.getItem(CONSENT_KEY) === '1') return;
    } catch (_) {}

    injectStyles();

    var banner = document.createElement('aside');
    banner.className = 'cn-cookie-banner';
    banner.id = 'cn-cookie-banner';
    banner.setAttribute('role', 'region');

    var textP = document.createElement('p');
    textP.className = 'cn-cookie-text';

    var beforeSpan = document.createElement('span');
    var linkEl = document.createElement('a');
    linkEl.className = 'cn-cookie-link';
    var afterSpan = document.createElement('span');

    textP.appendChild(beforeSpan);
    textP.appendChild(linkEl);
    textP.appendChild(afterSpan);

    var acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.className = 'cn-cookie-btn';
    acceptBtn.id = 'cn-cookie-accept';

    banner.appendChild(textP);
    banner.appendChild(acceptBtn);

    function renderLang() {
      var lang = detectLang();
      var t = DICT[lang] || DICT.en;
      var privacyLang = lang === 'ru' ? 'ru' : 'en';

      banner.setAttribute('aria-label', t.aria);
      beforeSpan.textContent = t.before;
      linkEl.textContent = t.link;
      linkEl.setAttribute('href', privacyBaseHref + '?lang=' + privacyLang);
      afterSpan.textContent = t.after;
      acceptBtn.textContent = t.btn;
    }

    renderLang();

    acceptBtn.addEventListener('click', function () {
      try {
        window.localStorage.setItem(CONSENT_KEY, '1');
      } catch (_) {}
      document.body.classList.remove('cn-cookie-open', 'has-cookie-banner');
      if (banner.parentNode) {
        banner.parentNode.removeChild(banner);
      }
      if (observer) observer.disconnect();
    });

    document.body.classList.add('cn-cookie-open', 'has-cookie-banner');
    document.body.appendChild(banner);

    var selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', function () {
        setTimeout(renderLang, 0);
      });
    }

    var observer = null;
    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i += 1) {
          if (mutations[i].attributeName === 'lang') {
            renderLang();
            break;
          }
        }
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBanner);
  } else {
    initBanner();
  }
})();
