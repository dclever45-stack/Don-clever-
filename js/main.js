(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const header = $('.site-header');
  const toTop = $('#toTop');
  const onScroll = () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 10);
    if (toTop) toTop.classList.toggle('visible', window.scrollY > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' }));

  const toggle = $('#navToggle');
  const menu = $('#navMenu');
  const closeMenu = () => {
    if (!menu || !toggle) return;
    menu.classList.remove('open');
    toggle.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('.nav-menu a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('click', e => {
      if (menu.classList.contains('open') && !menu.contains(e.target) && !toggle.contains(e.target)) closeMenu();
    });
  }

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !prefersReduced) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    const groups = new Map();
    revealEls.forEach(el => {
      const p = el.parentElement;
      const idx = groups.get(p) || 0;
      groups.set(p, idx + 1);
      el.style.transitionDelay = `${Math.min(idx, 5) * 80}ms`;
      io.observe(el);
    });
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  const sections = $$('main section[id]');
  const navLinks = $$('.nav-link');
  const linkFor = id => navLinks.find(a => a.getAttribute('href') === `#${id}`);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) {
        navLinks.forEach(a => a.classList.remove('active'));
        const l = linkFor(en.target.id);
        if (l) l.classList.add('active');
      }
    }), { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(s => spy.observe(s));
  }

  const lightbox = $('#lightbox');
  const lbImg = $('#lightboxImg');
  const lbCap = $('#lightboxCaption');
  const items = $$('.gallery-item');
  let current = 0;
  let lastFocus = null;
  const openLightbox = i => {
    if (!items.length || !lightbox) return;
    current = (i + items.length) % items.length;
    const img = $('img', items[current]);
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = items[current].dataset.caption || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#lightboxClose').focus();
  };
  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  items.forEach((btn, i) => btn.addEventListener('click', () => { lastFocus = btn; openLightbox(i); }));
  const lbClose = $('#lightboxClose');
  const lbPrev = $('#lightboxPrev');
  const lbNext = $('#lightboxNext');
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => openLightbox(current - 1));
  if (lbNext) lbNext.addEventListener('click', () => openLightbox(current + 1));
  if (lightbox) lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeMenu(); closeLightbox(); }
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'ArrowLeft') openLightbox(current - 1);
    if (e.key === 'ArrowRight') openLightbox(current + 1);
  });

  const toast = $('#toast');
  let toastTimer;
  const showToast = msg => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4500);
  };

  const form = $('#enquiryForm');
  const status = $('#formStatus');
  const fallbackEmail = 'info@darulfaydoh.sch.ng';
  const setStatus = (msg, kind) => {
    if (!status) return;
    status.textContent = msg;
    status.className = 'form-status' + (kind ? ' ' + kind : '');
  };
  const openMailFallback = data => {
    const subject = encodeURIComponent(`Admission Enquiry — ${data.parentName}`);
    const body = encodeURIComponent(
      `Parent/guardian: ${data.parentName}\nEmail: ${data.email}\nPhone: ${data.phone || '—'}\nClass of interest: ${data.classLevel}\n\n${data.message}`
    );
    window.location.href = `mailto:${fallbackEmail}?subject=${subject}&body=${body}`;
    setStatus('Opening your email app to send the enquiry…', 'ok');
    showToast('If your email app did not open, write to ' + fallbackEmail);
  };
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const data = Object.fromEntries(new FormData(form).entries());
      const btn = $('button[type="submit"]', form);
      if (btn) { btn.disabled = true; btn.style.opacity = '.7'; }
      setStatus('Sending…');
      if (location.hostname.endsWith('github.io') || location.protocol === 'file:') {
        openMailFallback(data);
        if (btn) { btn.disabled = false; btn.style.opacity = ''; }
        return;
      }
      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('bad status');
        const out = await res.json();
        setStatus(`Thank you! Your enquiry has been received. Reference: ${out.reference || 'DF-' + Date.now()}`, 'ok');
        showToast('Enquiry received. We will respond within one school day.');
        form.reset();
      } catch (err) {
        openMailFallback(data);
      } finally {
        if (btn) { btn.disabled = false; btn.style.opacity = ''; }
      }
    });
  }
})();
