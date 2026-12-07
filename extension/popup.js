(function () {
  'use strict';

  var hasI18n =
    typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage;

  function t(key, fallback) {
    if (hasI18n) {
      var msg = chrome.i18n.getMessage(key);
      if (msg) return msg;
    }
    return fallback;
  }

  /* Translate static UI text. The English text in the HTML is the fallback. */
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    el.textContent = t(el.getAttribute('data-i18n'), el.textContent);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
    el.setAttribute(
      'placeholder',
      t(
        el.getAttribute('data-i18n-placeholder'),
        el.getAttribute('placeholder')
      )
    );
  });

  /* Pages that cadcraft.org serves in Italian, Portuguese and German use a URL prefix. */
  var ui = (
    hasI18n && chrome.i18n.getUILanguage
      ? chrome.i18n.getUILanguage()
      : navigator.language || 'en'
  ).toLowerCase();
  var prefix =
    ui.indexOf('it') === 0
      ? '/it'
      : ui.indexOf('pt') === 0
        ? '/pt'
        : ui.indexOf('de') === 0
          ? '/de'
          : '';
  document.documentElement.lang = ui;

  /* `localized` is true (every language) or a list of the prefixes that have
     the page; other languages get the English page instead of a 404. */
  function url(path, localized) {
    var ok =
      localized === true ||
      (Array.isArray(localized) && localized.indexOf(prefix) !== -1);
    var p = (ok && prefix ? prefix + (path === '/' ? '/' : path) : path) || '/';
    return CADCRAFT_SITE + p + '?utm_source=chrome-extension&utm_medium=popup';
  }

  var LINKS = {
    online: ['/online', true],
    download: ['/download', true],
    tutorials: ['/tutorials', ['/it']],
    dwgViewer: ['/dwg-viewer', true],
    dxfViewer: ['/dxf-viewer', true],
    dwgToPdf: ['/dwg-to-pdf', ['/it']],
    vsAutocad: ['/vs-autocad', false],
    blog: ['/blog', false],
    shortcutsPost: ['/blog/autocad-shortcuts', false],
  };
  document.querySelectorAll('[data-link]').forEach(function (a) {
    var l = LINKS[a.getAttribute('data-link')];
    if (l) a.href = url(l[0], l[1]);
  });

  /* Tabs */
  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (x) {
        x.classList.toggle('active', x === tab);
        x.setAttribute('aria-selected', x === tab ? 'true' : 'false');
      });
      document.querySelectorAll('.panel').forEach(function (p) {
        p.classList.toggle(
          'active',
          p.id === 'panel-' + tab.getAttribute('data-tab')
        );
      });
      var input = document.querySelector(
        '#panel-' + tab.getAttribute('data-tab') + ' .search'
      );
      if (input) input.focus();
    });
  });

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function norm(s) {
    return String(s).toLowerCase();
  }

  /* Shortcuts */
  var keyList = document.getElementById('key-list');
  function renderKeys(q) {
    q = norm(q.trim());
    keyList.textContent = '';
    var count = 0;
    CADCRAFT_SHORTCUTS.forEach(function (g) {
      var rows = g.items.filter(function (it) {
        return !q || norm(it.join(' ') + ' ' + g.group).indexOf(q) !== -1;
      });
      if (!rows.length) return;
      keyList.appendChild(el('div', 'group', g.group));
      rows.forEach(function (it) {
        var row = el('div', 'row');
        row.appendChild(el('code', null, it[0]));
        var right = el('div');
        right.appendChild(el('span', 'cmd', it[1]));
        right.appendChild(document.createTextNode(' '));
        right.appendChild(el('span', 'what', '— ' + it[2]));
        if (it[3]) right.appendChild(el('span', 'note', it[3]));
        row.appendChild(right);
        keyList.appendChild(row);
        count++;
      });
    });
    if (!count)
      keyList.appendChild(
        el('div', 'empty', t('noResults', 'No matches. Try another word.'))
      );
  }

  /* Guides */
  var guideList = document.getElementById('guide-list');
  function renderGuides(q) {
    q = norm(q.trim());
    var words = q.split(/\s+/).filter(Boolean);
    guideList.textContent = '';
    var rows = CADCRAFT_GUIDES.filter(function (g) {
      var hay = norm(g[0] + ' ' + g[1]);
      return words.every(function (w) {
        return hay.indexOf(w) !== -1;
      });
    });
    rows.forEach(function (g) {
      var a = el('a', 'guide');
      a.href = url(g[1], false);
      a.target = '_blank';
      a.rel = 'noopener';
      a.appendChild(el('div', 'g-title', g[0]));
      a.appendChild(
        el(
          'div',
          'g-kind',
          g[2] === 'tutorial'
            ? t('kindTutorial', 'Tutorial')
            : t('kindArticle', 'Article')
        )
      );
      guideList.appendChild(a);
    });
    if (!rows.length)
      guideList.appendChild(
        el('div', 'empty', t('noResults', 'No matches. Try another word.'))
      );
  }

  var keySearch = document.getElementById('key-search');
  var guideSearch = document.getElementById('guide-search');
  keySearch.addEventListener('input', function () {
    renderKeys(keySearch.value);
  });
  guideSearch.addEventListener('input', function () {
    renderGuides(guideSearch.value);
  });
  renderKeys('');
  renderGuides('');

  /* Allow deep-linking a tab for previews: popup.html#keys */
  var hash = location.hash.replace('#', '');
  if (['start', 'keys', 'guides'].indexOf(hash) !== -1) {
    var target = document.querySelector('.tab[data-tab="' + hash + '"]');
    if (target) target.click();
  }
})();
