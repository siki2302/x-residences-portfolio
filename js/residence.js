(() => {
  const D = window.SITE_DATA;
  const params = new URLSearchParams(window.location.search);
  const home = D.homes.find((item) => item.id === params.get('id')) || D.homes[0];
  const languageButton = document.querySelector('.language');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#residence-nav');
  const tourModal = document.getElementById('tour-modal');
  const tourDialog = tourModal.querySelector('.tour-dialog');
  const tourVideo = document.getElementById('tour-video');
  const tourProgress = document.getElementById('tour-progress');
  const tourMessage = document.getElementById('tour-video-message');
  let lang = 'sr';
  let viewer = null;
  let returnFocus = null;

  const copy = {
    status: { available: ['Dostupan', 'Available'], reserved: ['Rezervisan', 'Reserved'], sold: ['Prodato', 'Sold'] },
    orientation: { coastal: ['Ka obali', 'Coastal'], garden: ['Ka zelenilu', 'Garden-facing'] },
    view: { sea: ['More i marina', 'Sea and marina'], hills: ['Brda i zelenilo', 'Hills and greenery'] },
    type: ['Jednosoban stan', 'One-bedroom residence'],
    viewerLabel: ['Interaktivni 3D model tlocrta stana', 'Interactive 3D apartment floor plan'],
    reset: ['Resetuj pogled', 'Reset view'],
    languageAria: ['Promeni jezik na engleski', 'Switch to Serbian'],
    title: ['Stan', 'Residence'],
    floor: ['SPRAT', 'FLOOR'],
    from: ['Od', 'From'],
    tourError: ['Snimak nije mogao da se učita. Proveri internet vezu ili pokušaj ponovo.', 'The tour video could not be loaded. Check your connection or try again.'],
    tourLoading: ['Učitavanje obilaska…', 'Loading the tour…'],
  };
  const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value; };
  const translated = (pair) => pair[lang === 'sr' ? 0 : 1];
  const number = (value) => new Intl.NumberFormat(lang === 'sr' ? 'sr-RS' : 'en-US').format(value);

  function renderHome() {
    const sold = home.status === 'sold';
    setText('residence-title', `${translated(copy.title)} ${home.id}`);
    setText('residence-floor', `${translated(copy.floor)} ${home.floor}`);
    setText('residence-type', translated(copy.type));
    setText('fact-interior', `${home.interior} m²`);
    setText('fact-balcony', `${home.balcony} m²`);
    setText('fact-bedrooms', home.bedrooms);
    setText('fact-bathrooms', home.bathrooms);
    setText('fact-orientation', translated(copy.orientation[home.orientation] || copy.orientation.coastal));
    setText('fact-view', translated(copy.view[home.view] || copy.view.sea));
    setText('residence-price', sold ? translated(copy.status.sold) : `${translated(copy.from)} ${lang === 'sr' ? `${number(home.price)} €` : `€${number(home.price)}`}`);
    document.getElementById('residence-cta').href = sold
      ? 'index.html#contact'
      : `index.html?residence=${encodeURIComponent(home.id)}#contact`;
    const status = document.querySelector('#residence-status');
    status.classList.toggle('reserved', home.status === 'reserved');
    status.classList.toggle('sold', sold);
    status.querySelector('span').textContent = translated(copy.status[home.status] || copy.status.available);
    document.title = `${translated(copy.title)} ${home.id} — ${D.brand}`;
    document.documentElement.lang = lang;
  }

  function setLanguage(next) {
    lang = next;
    document.querySelectorAll('[data-sr][data-en]').forEach((element) => {
      element.textContent = element.dataset[lang];
    });
    document.querySelectorAll('[data-lang]').forEach((element) => {
      const active = element.dataset.lang === lang;
      element.setAttribute('aria-current', active ? 'true' : 'false');
    });
    document.querySelectorAll('[data-sr-aria][data-en-aria]').forEach((element) => {
      element.setAttribute('aria-label', element.getAttribute(`data-${lang}-aria`));
    });
    languageButton.setAttribute('aria-label', translated(copy.languageAria));
    tourProgress.setAttribute('aria-label', lang === 'sr' ? 'Pozicija obilaska' : 'Tour position');
    renderHome();
    if (viewer?.canvas) viewer.canvas.setAttribute('aria-label', translated(copy.viewerLabel));
    viewer?.setLanguage?.(lang);
    tourVideo.setAttribute('aria-label', lang === 'sr' ? 'Video obilazak stana' : 'Apartment tour video');
  }

  function showFallback(error) {
    if (error) console.warn('Apartment viewer unavailable; showing the floor plan image.', error);
    document.getElementById('apartment-fallback').hidden = false;
    document.getElementById('viewer-loading').hidden = true;
    document.getElementById('reset-view').hidden = true;
    document.querySelector('.viewer-help').hidden = true;
  }

  function mountViewer() {
    const host = document.getElementById('apartment-viewer');
    if (!window.BuildingViewer?.mountApartmentViewer) {
      showFallback(new Error('The 3D viewer bundle did not load.'));
      return;
    }
    try {
      viewer = window.BuildingViewer.mountApartmentViewer(host, { interactive: true, language: lang });
      viewer.canvas.setAttribute('role', 'img');
      viewer.canvas.setAttribute('aria-label', translated(copy.viewerLabel));
      viewer.canvas.removeAttribute('aria-hidden');
      document.getElementById('viewer-loading').hidden = true;
      document.getElementById('reset-view').addEventListener('click', viewer.reset);
    } catch (error) {
      showFallback(error);
    }
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const rest = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${rest}`;
  }

  function updateTourProgress() {
    const duration = tourVideo.duration;
    const current = Number.isFinite(tourVideo.currentTime) ? tourVideo.currentTime : 0;
    document.getElementById('tour-current-time').textContent = formatTime(current);
    document.getElementById('tour-duration').textContent = formatTime(duration);
    if (Number.isFinite(duration) && duration > 0 && document.activeElement !== tourProgress) {
      tourProgress.value = String(Math.round(current / duration * Number(tourProgress.max)));
    }
  }

  function openTour() {
    returnFocus = document.activeElement;
    tourModal.hidden = false;
    tourModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tour-opened');
    if (Number.isFinite(tourVideo.duration)) tourVideo.currentTime = 0;
    tourMessage.hidden = false;
    tourMessage.textContent = translated(copy.tourLoading);
    tourDialog.focus();
    const playRequest = tourVideo.play();
    if (playRequest?.catch) playRequest.catch(() => {
      tourMessage.hidden = false;
      tourMessage.textContent = lang === 'sr'
        ? 'Ako se obilazak ne pokrene, pritisni Play na kontrolama snimka.'
        : 'If the tour does not start, press Play in the video controls.';
    });
  }

  function closeTour() {
    if (tourModal.hidden) return;
    tourVideo.pause();
    try { tourVideo.currentTime = 0; } catch {}
    tourModal.hidden = true;
    tourModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tour-opened');
    updateTourProgress();
    returnFocus?.focus?.();
  }

  function scrubTour(event) {
    if (event.ctrlKey) return;
    if (tourModal.hidden || !Number.isFinite(tourVideo.duration) || tourVideo.duration <= 0) return;
    event.preventDefault();
    const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? event.currentTarget.clientHeight : 1;
    const delta = event.deltaY * multiplier;
    const shiftSeconds = Math.max(-2.5, Math.min(2.5, -delta * 0.01));
    if (!shiftSeconds) return;
    tourVideo.pause();
    tourVideo.currentTime = Math.max(0, Math.min(tourVideo.duration, tourVideo.currentTime + shiftSeconds));
    updateTourProgress();
  }

  function trapTourFocus(event) {
    if (tourModal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeTour();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...tourDialog.querySelectorAll('button:not([hidden]), input:not([hidden]), video[controls]')]
      .filter((element) => !element.disabled && element.getAttribute('aria-hidden') !== 'true');
    if (!focusable.length) { event.preventDefault(); tourDialog.focus(); return; }
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === tourDialog)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }

  languageButton.addEventListener('click', () => setLanguage(lang === 'sr' ? 'en' : 'sr'));
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? (lang === 'sr' ? 'Zatvori meni' : 'Close menu') : (lang === 'sr' ? 'Otvori meni' : 'Open menu'));
    nav.classList.toggle('open', open);
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    nav.classList.remove('open');
  }));
  document.getElementById('tour-open').addEventListener('click', openTour);
  document.getElementById('tour-close').addEventListener('click', closeTour);
  tourModal.querySelector('.tour-backdrop').addEventListener('click', closeTour);
  tourModal.querySelector('.tour-video-stage').addEventListener('wheel', scrubTour, { passive: false });
  tourVideo.addEventListener('timeupdate', updateTourProgress);
  tourVideo.addEventListener('loadedmetadata', updateTourProgress);
  tourVideo.addEventListener('canplay', () => { tourMessage.hidden = true; });
  tourVideo.addEventListener('playing', () => { tourMessage.hidden = true; });
  tourVideo.addEventListener('error', () => {
    tourMessage.hidden = false;
    tourMessage.textContent = translated(copy.tourError);
  });
  tourProgress.addEventListener('input', () => {
    if (!Number.isFinite(tourVideo.duration) || tourVideo.duration <= 0) return;
    tourVideo.pause();
    tourVideo.currentTime = Number(tourProgress.value) / Number(tourProgress.max) * tourVideo.duration;
  });
  document.addEventListener('keydown', trapTourFocus);
  renderHome();
  setLanguage(lang);
  mountViewer();
  window.addEventListener('pagehide', () => viewer?.dispose(), { once: true });
})();
