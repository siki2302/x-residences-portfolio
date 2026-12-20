(() => {
  const D = window.SITE_DATA;
  let lang = 'sr', selected = '4.01';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const t = (key) => D.copy[lang][key];
  const fmt = (n) => new Intl.NumberFormat(lang === 'sr' ? 'sr-RS' : 'en-US').format(n);
  const price = (h) => h.status === 'sold' ? t('sold') : lang === 'sr' ? `${t('from')} ${fmt(h.price)} €` : `${t('from')} €${fmt(h.price)}`;
  const centerOf = (poly) => poly.reduce((c, [x, y]) => [c[0] + x / poly.length, c[1] + y / poly.length], [0, 0]);
  const svgNS = 'http://www.w3.org/2000/svg';

  if (!('IntersectionObserver' in window)) {
    window.IntersectionObserver = class {
      constructor(callback, options = {}) {
        this.callback = callback;
        this.targets = new Map();
        this.margin = (options.rootMargin || '0px').split(/\s+/);
        if (this.margin.length === 1) this.margin = Array(4).fill(this.margin[0]);
        else if (this.margin.length === 2) this.margin = [this.margin[0], this.margin[1], this.margin[0], this.margin[1]];
        else if (this.margin.length === 3) this.margin = [this.margin[0], this.margin[1], this.margin[2], this.margin[1]];
        this.thresholds = (Array.isArray(options.threshold) ? options.threshold : [options.threshold ?? 0]).slice().sort((a,b) => a-b);
        this.pending = false;
        this.check = this.check.bind(this);
        window.addEventListener('scroll', this.schedule, { passive: true });
        window.addEventListener('resize', this.schedule, { passive: true });
      }
      marginValue(value) {
        const amount = Number.parseFloat(value) || 0;
        return value.endsWith('%') ? amount * window.innerWidth / 100 : amount;
      }
      observe(target) { this.targets.set(target, undefined); this.schedule(); }
      unobserve(target) { this.targets.delete(target); }
      disconnect() {
        this.targets.clear();
        window.removeEventListener('scroll', this.schedule);
        window.removeEventListener('resize', this.schedule);
      }
      schedule = () => {
        if (this.pending) return;
        this.pending = true;
        requestAnimationFrame(this.check);
      };
      check() {
        this.pending = false;
        const values = this.margin.map((value) => this.marginValue(value));
        const root = { top: -values[0], right: innerWidth + values[1], bottom: innerHeight + values[2], left: -values[3] };
        const entries = [];
        this.targets.forEach((previous, target) => {
          const rect = target.getBoundingClientRect();
          const left = Math.max(rect.left, root.left), right = Math.min(rect.right, root.right);
          const top = Math.max(rect.top, root.top), bottom = Math.min(rect.bottom, root.bottom);
          const width = Math.max(0, right-left), height = Math.max(0, bottom-top);
          const ratio = rect.width && rect.height ? width*height/(rect.width*rect.height) : 0;
          const isIntersecting = width > 0 && height > 0;
          const crossed = previous && this.thresholds.some((threshold) => (previous.ratio >= threshold) !== (ratio >= threshold));
          const initialVisible = !previous && isIntersecting && this.thresholds.some((threshold) => ratio >= threshold);
          if (initialVisible || (previous && (previous.isIntersecting !== isIntersecting || crossed))) {
            entries.push({ target, isIntersecting, intersectionRatio: ratio, boundingClientRect: rect, intersectionRect: { x:left, y:top, top, right, bottom, left, width, height }, rootBounds: root });
          }
          this.targets.set(target, { isIntersecting, ratio });
        });
        if (entries.length) this.callback(entries, this);
      }
    };
  }

  function textAll() {
    document.documentElement.lang = lang;
    $$('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    $$('[data-t-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.tAria)));
    $$('.language [data-lang]').forEach((el) => {
      const active = el.dataset.lang === lang;
      el.setAttribute('aria-current', active ? 'true' : 'false');
    });
    $('.skip').textContent = t('skip');
    document.title = `${D.brand} — ${t('heroTitle')}`;
    const alts = lang === 'sr'
      ? ['Cela fotografija zgrade uz mediteransku obalu', 'Zgrada sa balkonima i krovnim pergolama uz more, marinu i obalska brda', 'Izaberite jedan od osam balkona u dve krilne celine']
      : ['Full image of the residence by the Mediterranean coast', 'A residence with balconies and rooftop pergolas beside the sea, marina and coastal hills', 'Select one of eight balconies across two wings'];
    $('.hero-final').alt = alts[0];
    $('.reveal-photo').alt = alts[1];
    $('.picker-stage>img').alt = alts[2];
    $('.menu-toggle').setAttribute('aria-label', $('.nav').classList.contains('open') ? t('close') : t('menu'));
    const hint = $('.reveal-hint');
    if (hint) hint.textContent = t(matchMedia('(pointer:coarse)').matches ? 'swipeRotate' : 'dragRotate');
    $$('[aria-invalid="true"]').forEach(validate);
    if ($('.form-error').textContent) $('.form-error').textContent = t('formFailure');
    if (!$('.form-success').hidden) $('.form-success').innerHTML = `<p>${t('demoSuccess')}</p><button type="button" class="text-link reset-form">${t('again')}</button>`;
    if (!$('.form-success').hidden) $('.reset-form').addEventListener('click', resetForm);
    renderPanel(); renderCards(); renderHotspots(); fillSelect(); renderContacts();
  }

  function homeCopy(h) { return { type: t('type'), status: t(h.status), orientation: t(h.orientation), view: t(h.view) }; }
  function icon(name) {
    const paths = {
      area: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h8v8H8z"/>',
      balcony: '<path d="M4 20V8h16v12M7 8V5m5 3V5m5 3V5M7 12v8m5-8v8m5-8v8M3 20h18"/>',
      bed: '<path d="M3 19v-9m0 5h18v4M3 12h6a3 3 0 0 1 3 3m0-3h6a3 3 0 0 1 3 3m0-6v9"/>',
      bath: '<path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Zm2 0V6a2 2 0 0 1 4 0v1m-4 13v2m12-2v2"/>',
      orientation: '<path d="m12 3 3 7-3-1-3 1 3-7Zm0 7v11m-5-3h10"/>',
      view: '<path d="M2.5 12s3.3-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.3 5.5-9.5 5.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/>'
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
  }
  function fact(name, label, value) { return `<div class="fact"><span class="fact-icon">${icon(name)}</span><span class="fact-copy"><small>${label}</small><b>${value}</b></span></div>`; }

  function renderPanel() {
    const h = D.homes.find((x) => x.id === selected); if (!h) return;
    const c = homeCopy(h), panel = $('.residence-panel');
    panel.innerHTML = `<div class="status ${h.status}"><i></i>${c.status}</div><p class="panel-floor">${t('floor')} ${h.floor}</p><h3>${t('home')} ${h.id}</h3><p class="panel-type">${c.type}</p><div class="facts">${fact('area',t('area'),`${h.interior} m²`)}${fact('balcony',t('balcony'),`${h.balcony} m²`)}${fact('bed',t('bedrooms'),h.bedrooms)}${fact('bath',t('bathrooms'),h.bathrooms)}${fact('orientation',t('orientation'),c.orientation)}${fact('view',t('view'),c.view)}</div><strong class="price">${price(h)}</strong><a class="button" href="residence.html?id=${h.id}">${t('viewHome')} <span>↗</span></a><a class="ask" href="#contact" data-ask="${h.id}">${t('ask')} →</a>`;
    requestAnimationFrame(updateLeader);
  }
  function convexHull(points) {
    const sorted = points.map((p) => [...p]).sort((a,b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o,a,b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
    const lower = [], upper = [];
    for (const p of sorted) { while (lower.length >= 2 && cross(lower.at(-2),lower.at(-1),p) <= 0) lower.pop(); lower.push(p); }
    for (const p of [...sorted].reverse()) { while (upper.length >= 2 && cross(upper.at(-2),upper.at(-1),p) <= 0) upper.pop(); upper.push(p); }
    return lower.slice(0,-1).concat(upper.slice(0,-1));
  }
  function renderHotspots() {
    const svg = $('.hotspots'); if (!svg) return;
    svg.setAttribute('preserveAspectRatio',matchMedia('(min-width:900px) and (min-aspect-ratio:5/4)').matches ? 'xMaxYMid slice' : 'xMidYMid slice');
    svg.innerHTML = D.homes.map((h) => {
      const pts = h.poly.map((p) => p.join(',')).join(' '), [cx,cy] = centerOf(h.poly);
      const expanded = convexHull([...h.poly, ...h.poly.map(([x,y]) => [x,y-60])]).map((p) => p.join(',')).join(' ');
      return `<a class="hotspot ${selected === h.id ? 'active' : ''}" href="residence.html?id=${h.id}" data-id="${h.id}" aria-label="${t('home')} ${h.id}, ${t(h.status)}"><polygon class="hit" points="${expanded}"></polygon><polygon class="outline" points="${pts}"></polygon><circle class="pulse" cx="${cx}" cy="${cy}" r="8"></circle><circle class="dot" cx="${cx}" cy="${cy}" r="3"></circle></a>`;
    }).join('');
    $$('.hotspot', svg).forEach((a) => {
      a.addEventListener('focus', () => choose(a.dataset.id));
      a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') choose(a.dataset.id); });
    });
    scaleHotspotMarkers();
    requestAnimationFrame(updateLeader);
  }
  function scaleHotspotMarkers() {
    const svg = $('.hotspots'), matrix = svg?.getScreenCTM();
    if (!matrix) return;
    const scale = Math.hypot(matrix.a, matrix.b);
    if (!Number.isFinite(scale) || scale <= 0) return;
    $$('.pulse', svg).forEach((circle) => circle.setAttribute('r', String(4 / scale)));
    $$('.dot', svg).forEach((circle) => circle.setAttribute('r', String(2 / scale)));
  }
  function choose(id) { selected = id; $$('.hotspot').forEach((a) => a.classList.toggle('active', a.dataset.id === id)); renderPanel(); }
  function renderCards() {
    const grid = $('.home-grid'); if (!grid) return;
    grid.innerHTML = D.homes.map((h) => {
      const c = homeCopy(h), [x,y] = centerOf(h.poly), imageSize = D.imageSize || 1254;
      const px = ((.5 - (x / imageSize) * 3.1) / (1 - 3.1) * 100).toFixed(2);
      const py = ((.375 - (y / imageSize) * 3.1) / (.75 - 3.1) * 100).toFixed(2);
      return `<a class="home-card" href="residence.html?id=${h.id}" aria-label="${t('viewHome')}: ${t('home')} ${h.id}"><div class="card-image" style="background-position:${px}% ${py}%"><span class="status ${h.status}"><i></i>${c.status}</span></div><div class="card-content"><small>${t('floor')} ${h.floor}</small><h3>${t('home')} ${h.id}</h3><p>${c.type}</p><div class="card-facts"><span>${h.interior} m² ${t('area').toLowerCase()}</span><span>${h.balcony} m² ${t('balcony').toLowerCase()}</span><span>${h.bedrooms} ${t('bedrooms').toLowerCase()}</span></div><b>${price(h)}</b><span class="card-arrow" aria-hidden="true">↗</span></div></a>`;
    }).join('');
  }
  function fillSelect() {
    const select = $('[name=residence]'); if (!select) return;
    const old = select.value;
    select.innerHTML = `<option value="">${t('select')}</option>` + D.homes.filter((h) => h.status !== 'sold').map((h) => `<option value="${h.id}">${t('home')} ${h.id}</option>`).join('');
    const requested = new URLSearchParams(location.search).get('residence');
    const preferred = D.homes.some((h) => h.id === requested && h.status !== 'sold') ? requested : old;
    if (D.homes.some((h) => h.id === preferred && h.status !== 'sold')) select.value = preferred;
  }
  function renderContacts() {
    $$('[data-contact]').forEach((el) => {
      const kind = el.dataset.contact, value = D.contact[kind];
      if (!value) return;
      el.replaceChildren();
      if (kind === 'phone' && !value.includes('*')) {
        const digits = value.replace(/[^\d+]/g, '');
        if (digits.replace(/\D/g, '').length >= 5) {
          const link = document.createElement('a'); link.href = `tel:${digits}`; link.textContent = value; el.append(link); return;
        }
      }
      if (kind === 'email' && /^[^\s@.]+(?:[._+-][^\s@.]+)*@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)) {
        const link = document.createElement('a'); link.href = `mailto:${value}`; link.textContent = value; el.append(link); return;
      }
      el.textContent = value;
    });
  }
  function updateLeader() {
    const svg = $('.leader-overlay'), hot = $('.hotspots'), panel = $('.residence-panel');
    if (!svg || !hot || !panel) return;
    svg.querySelectorAll('.leader-path,.leader-dot').forEach((el) => el.remove());
    if (!matchMedia('(min-width:900px) and (min-aspect-ratio:5/4)').matches) return;
    const outline = $(`.hotspot[data-id="${selected}"] .outline`), matrix = outline?.getScreenCTM();
    if (!outline || !matrix) return;
    const bounds = outline.getBBox(), start = new DOMPoint(bounds.x+bounds.width,bounds.y+bounds.height/2).matrixTransform(matrix);
    const wrap = $('.picker-stage-wrap').getBoundingClientRect(), panelRect = panel.getBoundingClientRect();
    const width = Math.max(1,wrap.width), height = Math.max(1,wrap.height);
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const x1 = start.x-wrap.left, y1 = start.y-wrap.top, x2 = panelRect.left-wrap.left, y2 = panelRect.top+panelRect.height/2-wrap.top;
    const elbowX = Math.max(x1+24,x2-42);
    const path = document.createElementNS(svgNS,'path');
    path.setAttribute('class','leader-path'); path.setAttribute('d',`M ${x1} ${y1} H ${elbowX} L ${x2} ${y2}`); svg.append(path);
    const dot = document.createElementNS(svgNS,'circle'); dot.setAttribute('class','leader-dot'); dot.setAttribute('cx',x1); dot.setAttribute('cy',y1); dot.setAttribute('r','3'); svg.append(dot);
  }

  $('.language').addEventListener('click', () => { lang = lang === 'sr' ? 'en' : 'sr'; textAll(); });
  const menu = $('.menu-toggle');
  function setMenuOpen(open) {
    $('.nav').classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', t(open ? 'close' : 'menu'));
  }
  menu.addEventListener('click', () => setMenuOpen(menu.getAttribute('aria-expanded') !== 'true'));
  $$('.nav a').forEach((a) => a.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('.nav').classList.contains('open')) { setMenuOpen(false); menu.focus(); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.header') && $('.nav').classList.contains('open')) setMenuOpen(false); });
  document.addEventListener('click', (e) => { const ask = e.target.closest('[data-ask]'); if (ask) $('[name=residence]').value = ask.dataset.ask; });
  window.addEventListener('resize', () => requestAnimationFrame(() => { scaleHotspotMarkers(); updateLeader(); }), { passive: true });

  const form = $('form'), fields = [...form.querySelectorAll('input[name],select[name]')];
  function validate(el) {
    let msg = '';
    if (el.name === 'consent' && !el.checked) msg = t('consentError');
    else if (el.required && (el.type === 'checkbox' ? !el.checked : !el.value.trim())) msg = t('required');
    else if (el.type === 'email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value)) msg = t('invalidEmail');
    el.parentElement.querySelector('.field-error')?.remove();
    if (msg) {
      el.setAttribute('aria-invalid','true'); const id = `err-${el.name}`; el.setAttribute('aria-describedby',id);
      const error = document.createElement('small'); error.className = 'field-error'; error.id = id; error.textContent = msg; el.parentElement.append(error);
    } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    return !msg;
  }
  function resetForm() {
    form.reset();
    form.querySelectorAll('label,button[type=submit]').forEach((el) => { el.hidden = false; });
    $('.form-success').hidden = true;
    form.querySelectorAll('[aria-invalid]').forEach((el) => validate(el));
  }
  fields.forEach((el) => el.addEventListener('blur',() => validate(el)));
  form.addEventListener('submit',(e) => {
    e.preventDefault(); const invalid = fields.filter((el) => !validate(el));
    if (invalid.length) { invalid[0].focus(); $('.form-error').textContent = t('formFailure'); return; }
    $('.form-error').textContent = ''; form.querySelectorAll('label,button[type=submit]').forEach((el) => { el.hidden = true; });
    $('.form-success').hidden = false; $('.form-success').innerHTML = `<p>${t('demoSuccess')}</p><button type="button" class="text-link reset-form">${t('again')}</button>`;
    $('.reset-form').addEventListener('click',resetForm);
  });
  if (!D.formEndpoint) console.warn('X Residences demo form has no endpoint; submissions are not transmitted.');

  const heroVideo = $('.hero-video'), heroMedia = $('.hero-media'), hero = $('.hero'), finalImage = $('.hero-final');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)'), saveData = navigator.connection?.saveData;
  const splash = $('.splash'), splashBar = $('.splash-bar'), splashPercent = $('.splash-percent');
  const splashStarted = performance.now();
  const splashMaxMs = 7000, splashExitMs = 660;
  let progress = 0, shown = 0, splashDone = false, heroShown = false;
  const ready = { fonts: false, video: false, image: false };
  function realProgress() { return (ready.fonts ? 15 : 0) + (ready.video ? 60 : 0) + (ready.image ? 25 : 0); }
  function paintProgress(now) {
    shown += (progress - shown) * Math.min(.22, (now % 16) / 16 * .22 + .04);
    splashBar.style.width = `${Math.min(100,shown).toFixed(1)}%`;
    splashPercent.textContent = `${Math.floor(shown)}%`;
    if (!splashDone) requestAnimationFrame(paintProgress);
  }
  requestAnimationFrame(paintProgress);
  function showHero() {
    if (heroShown) return; heroShown = true;
    document.documentElement.classList.add('js-enhanced');
    hero.classList.add('scrim-visible');
    setTimeout(() => $('.hero-content').classList.add('hero-visible'), reduceMotion.matches ? 0 : 1500);
  }
  function finishSplash(force = false) {
    if (splashDone) return;
    if (!force && performance.now() - splashStarted < 1600) { setTimeout(() => finishSplash(false), 180); return; }
    splashDone = true; progress = 100;
    splash.classList.add('is-leaving');
    const exitStarted = performance.now(), progressAtExit = shown;
    const completeProgress = (now) => {
      const p = Math.min(1, (now - exitStarted) / splashExitMs), eased = 1 - Math.pow(1 - p, 3);
      shown = progressAtExit + (100 - progressAtExit) * eased;
      splashBar.style.width = `${shown.toFixed(1)}%`;
      splashPercent.textContent = `${Math.floor(shown)}%`;
      if (p < 1) requestAnimationFrame(completeProgress);
    };
    requestAnimationFrame(completeProgress);
    setTimeout(() => { splash.remove(); document.documentElement.classList.remove('js-loading'); showHero(); }, splashExitMs);
  }
  const requiredReady = () => ready.fonts && ready.video && ready.image;
  document.fonts.ready.then(() => { ready.fonts = true; progress = realProgress(); if(requiredReady()) finishSplash(); });
  const markImageReady = () => { ready.image = true; progress = realProgress(); if(requiredReady()) finishSplash(); };
  if (finalImage.decode) finalImage.decode().then(markImageReady, markImageReady);
  else if (finalImage.complete) markImageReady();
  else { finalImage.addEventListener('load', markImageReady, { once: true }); finalImage.addEventListener('error', markImageReady, { once: true }); }
  if (!reduceMotion.matches && !saveData) {
    heroVideo.src = 'assets/video/hero_video_compressed.mp4'; heroVideo.preload = 'auto';
    const markVideoReady = () => { if (!ready.video) { ready.video = true; progress = realProgress(); if(requiredReady()) finishSplash(); } };
    heroVideo.addEventListener('canplay',markVideoReady,{once:true}); heroVideo.addEventListener('error',markVideoReady,{once:true});
    heroVideo.addEventListener('playing',() => { markVideoReady(); heroMedia.classList.add('is-playing'); showHero(); },{once:true});
    heroVideo.addEventListener('pause',() => heroMedia.classList.remove('is-playing'));
    heroVideo.addEventListener('ended',() => { heroMedia.classList.remove('is-playing'); heroMedia.classList.add('is-ended'); });
    const tryPlay = () => { if (!heroMedia.classList.contains('is-ended')) heroVideo.play().catch(() => {}); };
    tryPlay(); window.addEventListener('pointerdown',tryPlay,{once:true});
    new IntersectionObserver((entries) => entries.forEach((entry) => { if(entry.isIntersecting) tryPlay(); else heroVideo.pause(); }),{threshold:.05}).observe(hero);
    setTimeout(markVideoReady,4200);
  } else { ready.video = true; progress = realProgress(); }
  setTimeout(() => finishSplash(true),splashMaxMs - splashExitMs);
  setTimeout(() => { if (!heroShown) showHero(); },5000);

  const reveal = $('.building-reveal'), viewerHost = $('#building-viewer');
  let viewer = null, viewerLoading = null, viewerFailed = false;
  function staticReveal() { viewerFailed = true; reveal.classList.add('is-static'); }
  function loadViewerScript() {
    if (window.BuildingViewer?.mountViewer) return Promise.resolve();
    if (viewerLoading) return viewerLoading;
    viewerLoading = new Promise((resolve,reject) => { const script = document.createElement('script'); script.src = 'js/viewer.js?v=polish-6'; script.async = true; script.onload = resolve; script.onerror = reject; document.head.append(script); });
    return viewerLoading;
  }
  function ensureViewer() {
    if (viewer || viewerLoading || viewerFailed) return viewerLoading || Promise.resolve();
    const testCanvas = document.createElement('canvas');
    if (!window.WebGL2RenderingContext || !testCanvas.getContext('webgl2')) { staticReveal(); return Promise.resolve(); }
    viewerLoading = loadViewerScript().then(() => {
      viewer = window.BuildingViewer.mountViewer(viewerHost,{view:D.buildingView,fitMargin:D.buildingView.fitMargin,viewShift:D.buildingView.viewShift,interactive:true,wheelZoom:false,touchAction:'pan-y'});
      viewerHost.setAttribute('aria-hidden','false');
      viewer.canvas.removeAttribute('aria-hidden');
      viewer.canvas.setAttribute('role','img');
      viewer.canvas.setAttribute('aria-label',t('viewerAria'));
      reveal.classList.add('viewer-ready');
      if (!reduceMotion.matches) viewer.orbitBy(-14, 3200, 1.06);
    }).catch((error) => { console.error('Building viewer fallback:',error); staticReveal(); });
    return viewerLoading;
  }
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal.classList.add('is-visible');
      if (!reduceMotion.matches && !saveData) ensureViewer();
      revealObserver.disconnect();
    });
  },{threshold:.08});
  revealObserver.observe(reveal);
  if (reduceMotion.matches || saveData) staticReveal();

  const links = $$('.nav a');
  const sectionObserver = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => {
      const active = a.hash === `#${e.target.id}`;
      a.classList.toggle('current', active);
      if (active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }),{rootMargin:'-30% 0px -60% 0px'});
  ['building','residences','availability','contact'].forEach((id) => sectionObserver.observe(document.getElementById(id)));
  $('#year').textContent = new Date().getFullYear();
  textAll();
})();
