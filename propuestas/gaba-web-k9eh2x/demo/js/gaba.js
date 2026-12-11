/* GABA — interacciones del rediseño. Sin dependencias. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.addEventListener('load', function () { doc.classList.add('is-loaded'); });
  requestAnimationFrame(function () { setTimeout(function () { doc.classList.add('is-loaded'); }, 60); });

  /* ---- Header: sólido al scrollear, se esconde al bajar y vuelve al subir ---- */
  var header = document.querySelector('.site-header');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (!header) return;
    header.classList.toggle('is-solid', y > 24);
    var hide = y > 400 && y > lastY && !document.body.classList.contains('nav-open');
    header.classList.toggle('is-hidden', hide);
    lastY = y;
    var wa = document.querySelector('.wa-float');
    if (wa) wa.classList.toggle('is-visible', y > window.innerHeight * 0.5);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Menú móvil con foco atrapado y Escape ---- */
  var toggle = document.querySelector('.nav-toggle');
  var mobile = document.getElementById('mobile-nav');
  function setMenu(open) {
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    mobile.setAttribute('aria-hidden', String(!open));
    if ('inert' in mobile) mobile.inert = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { var first = mobile.querySelector('a'); if (first) setTimeout(function () { first.focus(); }, 300); }
  }
  if (toggle && mobile) {
    if ('inert' in mobile) mobile.inert = true;
    toggle.addEventListener('click', function () { setMenu(!document.body.classList.contains('nav-open')); });
    mobile.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (!document.body.classList.contains('nav-open')) return;
      if (e.key === 'Escape') { setMenu(false); toggle.focus(); }
      if (e.key === 'Tab') {
        var f = [toggle].concat([].slice.call(mobile.querySelectorAll('a, button')));
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---- Titulares por líneas ---- */
  function splitLines(el) {
    if (el.dataset.splitDone) return;
    var words = [];
    // Conserva <em>/<br> envolviendo cada palabra en un span medible
    (function walk(node, wrapperTag) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { words.push({ space: true }); return; }
            words.push({ text: part, tag: wrapperTag });
          });
        } else if (n.nodeName === 'BR') {
          words.push({ br: true });
        } else if (n.nodeType === 1) {
          walk(n, n.cloneNode(false));
        }
      });
    })(el, null);
    el.innerHTML = '';
    var spans = [];
    words.forEach(function (w) {
      if (w.space) { el.appendChild(document.createTextNode(' ')); return; }
      if (w.br) { var b = document.createElement('br'); el.appendChild(b); spans.push(b); return; }
      var s = document.createElement('span');
      s.style.display = 'inline-block';
      if (w.tag) { var t = w.tag.cloneNode(false); t.textContent = w.text; s.appendChild(t); } else { s.textContent = w.text; }
      el.appendChild(s); spans.push(s);
    });
    var lines = [], top = null, cur;
    spans.forEach(function (s) {
      if (s.nodeName === 'BR') { top = null; return; }
      var t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 4) { cur = []; lines.push(cur); top = t; }
      cur.push(s);
    });
    el.innerHTML = '';
    lines.forEach(function (ln, i) {
      var line = document.createElement('span'); line.className = 'line';
      var inner = document.createElement('span'); inner.style.setProperty('--i', i);
      ln.forEach(function (s, j) { inner.appendChild(s.firstChild && s.firstChild.nodeType === 1 ? s.firstChild : document.createTextNode(s.textContent)); if (j < ln.length - 1) inner.appendChild(document.createTextNode(' ')); });
      line.appendChild(inner); el.appendChild(line);
    });
    el.dataset.splitDone = '1';
  }
  var splitEls = [].slice.call(document.querySelectorAll('[data-split]'));
  if (!reduce) {
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function () { splitEls.forEach(splitLines); observeAll(); });
  }

  /* ---- Stagger: índice para cada hijo ---- */
  document.querySelectorAll('[data-stagger]').forEach(function (p) {
    [].slice.call(p.children).forEach(function (c, i) { c.style.setProperty('--i', i); });
  });

  /* ---- Reveal on scroll ---- */
  var io;
  function observeAll() {
    var targets = document.querySelectorAll('[data-reveal], [data-split], [data-stagger], .step, [data-count]');
    if (reduce || !('IntersectionObserver' in window)) {
      targets.forEach(function (t) { t.classList.add('is-in'); if (t.hasAttribute('data-count')) count(t, true); });
      return;
    }
    if (!io) io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        if (e.target.hasAttribute('data-count')) count(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { if (!t.classList.contains('is-in')) io.observe(t); });
  }
  if (reduce) observeAll(); else if (!splitEls.length) observeAll();
  // Seguridad: si algo falla con las fuentes, igual se revela
  setTimeout(observeAll, 1500);

  /* ---- Contadores ---- */
  function count(el, instant) {
    if (el.dataset.counted) return; el.dataset.counted = '1';
    var end = parseFloat(el.getAttribute('data-count'));
    var fmt = function (n) { return Math.round(n).toLocaleString('es-AR'); };
    var out = el.querySelector('[data-count-value]') || el;
    if (instant) { out.textContent = fmt(end); return; }
    var start = performance.now(), dur = 1800;
    (function tick(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      out.textContent = fmt(end * eased);
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  /* ---- Parallax suave ---- */
  var par = [].slice.call(document.querySelectorAll('[data-parallax]'));
  if (par.length && !reduce) {
    var ticking = false;
    function para() {
      par.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
        var off = (r.top + r.height / 2 - window.innerHeight / 2) * -speed;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { requestAnimationFrame(para); ticking = true; } }, { passive: true });
    para();
  }

  /* ---- Marquee: duplica el contenido para el loop ---- */
  document.querySelectorAll('.marquee-track').forEach(function (t) {
    var clone = [].slice.call(t.children).map(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); if (k.tagName === 'IMG') k.alt = ''; return k; });
    clone.forEach(function (k) { t.appendChild(k); });
  });

  /* ---- Formularios: validación accesible (demo: no envía) ---- */
  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    var status = form.querySelector('.form-status');
    function check(field) {
      var input = field.querySelector('input, select, textarea');
      if (!input) return true;
      var ok = input.checkValidity();
      field.classList.toggle('has-error', !ok);
      input.setAttribute('aria-invalid', String(!ok));
      return ok;
    }
    form.querySelectorAll('.field').forEach(function (f) {
      var input = f.querySelector('input, select, textarea');
      if (input) input.addEventListener('blur', function () { if (input.value) check(f); });
      if (input) input.addEventListener('input', function () { if (f.classList.contains('has-error')) check(f); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fields = [].slice.call(form.querySelectorAll('.field'));
      var bad = fields.filter(function (f) { return !check(f); });
      if (bad.length) {
        status.className = 'form-status is-error';
        status.textContent = 'Revisá ' + (bad.length === 1 ? 'el campo marcado' : 'los ' + bad.length + ' campos marcados') + ' para poder enviar la consulta.';
        var first = bad[0].querySelector('input, select, textarea'); if (first) first.focus();
        return;
      }
      status.className = 'form-status is-success';
      status.textContent = '¡Gracias! Recibimos tu consulta y te respondemos a la brevedad. (Demo: este formulario no envía datos.)';
      form.reset();
      status.focus();
    });
  });

  /* ---- Barra de demo ---- */
  var bar = document.querySelector('.demo-bar');
  if (bar) {
    var close = bar.querySelector('button');
    if (sessionStorage.getItem('gabaDemoBar') === 'off') bar.remove();
    else if (close) close.addEventListener('click', function () { sessionStorage.setItem('gabaDemoBar', 'off'); bar.remove(); });
  }

  /* ---- Legales: índice abierto en desktop / plegable en móvil, y sección actual marcada ---- */
  (function () {
    var details = document.querySelector('.toc details');
    if (!details) return;
    var mq = window.matchMedia('(max-width: 960px)');
    function sync() {
      if (mq.matches) { details.setAttribute('data-mobile', ''); details.open = false; }
      else { details.removeAttribute('data-mobile'); details.open = true; }
    }
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync);
    details.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { if (mq.matches) details.open = false; });
    });

    var links = {};
    details.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var sections = [].slice.call(document.querySelectorAll('.legal-body section[id]'));
    if (!('IntersectionObserver' in window) || !sections.length) return;
    var current = null;
    function mark(id) {
      if (id === current || !links[id]) return;
      if (current && links[current]) links[current].removeAttribute('aria-current');
      links[id].setAttribute('aria-current', 'true');
      current = id;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: '-20% 0px -70% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  })();

  /* ---- Año ---- */
  document.querySelectorAll('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
