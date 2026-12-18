/* ==========================================================
   Tutoriel Network Simulator — interactions
   ========================================================== */
(function () {
  'use strict';
  var isEnglish = document.documentElement.lang.toLowerCase().indexOf('en') === 0;

  /* 1. Numéro d'étape affiché dans le titre de chaque section */
  document.querySelectorAll('.step').forEach(function (sec) {
    var h2 = sec.querySelector('h2');
    if (h2) h2.setAttribute('data-n', sec.getAttribute('data-step'));
  });

  /* 2. Légendes des captures (depuis data-caption) */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  shots.forEach(function (fig, i) {
    var cap = fig.getAttribute('data-caption');
    if (cap && !fig.querySelector('figcaption')) {
      var fc = document.createElement('figcaption');
      fc.textContent = (isEnglish ? 'Figure ' : 'Figure ') + (i + 1) + ' — ' + cap;
      fig.appendChild(fc);
    }
    fig.setAttribute('tabindex', '0');
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', (isEnglish ? 'Expand: ' : 'Agrandir : ') + (cap || (isEnglish ? 'screenshot' : 'capture')));
  });

  /* 3. Visionneuse (clic pour agrandir, flèches, Échap) */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-caption');
  var current = 0;
  var lastFocus = null;

  function show(i) {
    current = (i + shots.length) % shots.length;
    var img = shots[current].querySelector('img');
    lbImg.src = img.getAttribute('src');
    lbImg.alt = img.alt;
    var fc = shots[current].querySelector('figcaption');
    lbCap.textContent = (fc ? fc.textContent : '') + '  (' + (current + 1) + ' / ' + shots.length + ')';
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('lb-close').focus();
  }
  function close() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  shots.forEach(function (fig, i) {
    fig.addEventListener('click', function () { open(i); });
    fig.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
    });
  });
  document.getElementById('lb-close').addEventListener('click', close);
  document.getElementById('lb-prev').addEventListener('click', function () { show(current - 1); });
  document.getElementById('lb-next').addEventListener('click', function () { show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
    else if (e.key === 'Tab') { // garder le focus dans la visionneuse
      var f = lb.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* 4. Sommaire : section active + menu mobile */
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc__list a'));
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });

  if ('IntersectionObserver' in window) {
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
      var best = null, bestTop = Infinity;
      Object.keys(visible).forEach(function (id) {
        if (!visible[id]) return;
        var top = Math.abs(document.getElementById(id).getBoundingClientRect().top);
        if (top < bestTop) { bestTop = top; best = id; }
      });
      if (best) {
        links.forEach(function (a) { a.classList.remove('is-active'); });
        if (byId[best]) byId[best].classList.add('is-active');
      }
    }, { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.01, 0.25] });
    Object.keys(byId).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) io.observe(s);
    });
  }

  var tocBtn = document.getElementById('toc-toggle');
  var tocList = document.getElementById('toc-list');
  tocBtn.addEventListener('click', function () {
    var open = tocList.classList.toggle('is-open');
    tocBtn.setAttribute('aria-expanded', String(open));
  });
  links.forEach(function (a) {
    a.addEventListener('click', function () {
      tocList.classList.remove('is-open');
      tocBtn.setAttribute('aria-expanded', 'false');
    });
  });

  /* 5. Barre de progression + bouton « haut de page » */
  var bar = document.getElementById('progress-bar');
  var toTop = document.getElementById('to-top');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    toTop.classList.toggle('is-visible', h.scrollTop > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 6. Copier une commande d'un clic */
  var toast = document.getElementById('toast');
  var toastTimer;
  function notify(msg) {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 1600);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* rien */ }
    document.body.removeChild(ta);
  }
  document.querySelectorAll('code.copy').forEach(function (c) {
    c.setAttribute('title', isEnglish ? 'Click to copy' : 'Cliquer pour copier');
    c.setAttribute('tabindex', '0');
    function copy() {
      var text = c.textContent.trim();
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { notify((isEnglish ? 'Copied: ' : 'Copié : ') + text); },
          function () { fallbackCopy(text); notify((isEnglish ? 'Copied: ' : 'Copié : ') + text); });
      } else { fallbackCopy(text); notify((isEnglish ? 'Copied: ' : 'Copié : ') + text); }
    }
    c.addEventListener('click', copy);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter') copy(); });
  });
})();
