// assets/js/main.js
(() => {
  // --- Global guard: voorkom dubbele init, claim ook POLICY_WIRED om inline script te neutraliseren
  if (window.__APP_WIRED__) return;
  window.__APP_WIRED__ = true;
  window.__POLICY_WIRED__ = true;

  /* =========================================================
   * Helpers
   * =======================================================*/
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
   * Footer klik-veilig maken (niets eroverheen mag clicks kapen)
   * =======================================================*/
  const footerEl = $('footer');
  if (footerEl) {
    const cs = getComputedStyle(footerEl);
    if (cs.position === 'static') footerEl.style.position = 'relative';
    if (!footerEl.style.zIndex)   footerEl.style.zIndex   = '60';
    footerEl.style.pointerEvents = 'auto';
  }

  /* =========================================================
   * Mobile menu
   * =======================================================*/
  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  const toggleMenu = (open) => {
    if (!menuBtn || !mobileMenu) return;
    mobileMenu.classList.toggle('hidden', !open);
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('overflow-hidden', open);
  };
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => toggleMenu(mobileMenu.classList.contains('hidden')));
    $$('a', mobileMenu).forEach(a => a.addEventListener('click', () => toggleMenu(false)));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMenu(false); });
  }

  /* =========================================================
   * Jaar in footer
   * =======================================================*/
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* =========================================================
   * Smooth anchor scroll (NIET in modals)
   * =======================================================*/
  const HEADER_H = 64; // h-16
  function smoothScrollTo(hash) {
    const target = document.querySelector(hash);
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const top = window.pageYOffset + rect.top - (HEADER_H + 16);
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  }
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const hash = a.getAttribute('href');
      if (!hash || hash.length <= 1) return;
      if (a.closest('.modal')) return; // nooit smooth scrollen in modals
      e.preventDefault();
      smoothScrollTo(hash);
      history.pushState(null, '', hash);
    });
  });

  /* =========================================================
   * Scrollspy
   * =======================================================*/
  const sectionIds = ['#hero','#stats','#diensten','#over','#contact'];
  const sections = sectionIds.map(id => $(id)).filter(Boolean);
  const navLinks = $$('a[href^="#"]').filter(a => sectionIds.includes(a.getAttribute('href') || ''));
  if (sections.length && navLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const id = '#' + entry.target.id;
        if (entry.isIntersecting) {
          navLinks.forEach(a => a.classList.toggle('nav-active', a.getAttribute('href') === id));
        }
      });
    }, { rootMargin: `-${HEADER_H + 10}px 0px -65% 0px`, threshold: 0.01 });
    sections.forEach(sec => spy.observe(sec));
  }

  /* =========================================================
   * Counters
   * =======================================================*/
  function animateCounter(el, target, duration = 1200) {
    const start = 0, easeOut = t => 1 - Math.pow(1 - t, 3);
    const t0 = performance.now();
    function tick(t) {
      const p = Math.min(1, (t - t0) / duration);
      el.textContent = String(Math.floor(start + (target - start) * easeOut(p)));
      if (p < 1 && !prefersReduced) requestAnimationFrame(tick);
      else el.textContent = String(target);
    }
    requestAnimationFrame(tick);
  }
  const counters = $$('.counter[data-target]');
  if (counters.length) {
    const started = new WeakSet();
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !started.has(entry.target)) {
          started.add(entry.target);
          const target = parseInt(entry.target.getAttribute('data-target') || '0', 10);
          animateCounter(entry.target, target);
        }
      });
    }, { threshold: 0.45 });
    counters.forEach(el => io.observe(el));
  }

  /* =========================================================
   * Auto-reveal helper (alleen als je zelf geen reveal-klassen hebt)
   * =======================================================*/
  (function autoAddReveals(){
    if ($('.reveal, .reveal-up, .reveal-left, .reveal-right, .reveal-scale')) return;
    $$('#hero h1, #hero p, #hero a').forEach((el,i)=>{
      el.classList.add('reveal'); if (i===0) el.classList.add('reveal-up'); if (el.tagName==='H1') el.classList.add('reveal-scale');
    });
    $$('#stats .grid > *').forEach(el => el.classList.add('reveal','reveal-up'));
    $$('#diensten article').forEach(el => el.classList.add('reveal','reveal-up'));
    const overCols = $$('#over .grid > *');
    overCols[0]?.classList.add('reveal','reveal-left');
    overCols[1]?.classList.add('reveal','reveal-right');
    $$('#contact form, #contact > div div, #contact a').forEach(el => el.classList.add('reveal','reveal-up'));
  })();

  /* =========================================================
   * Reveal animaties (GSAP/ScrollTrigger -> fallback CSS)
   * =======================================================*/
  function hasRevealToken(el, token) {
    return el.classList.contains(token) ||
           el.classList.contains(`reveal-${token}`) ||
           el.classList.contains(`reveal-reveal-${token}`);
  }
  const revealEls = $$('.reveal, [class*="reveal-"]');
  function cssRevealFallback() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('is-visible'); });
    }, { threshold: 0.18 });
    revealEls.forEach(el => io.observe(el));
  }
  function gsapReveal() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || prefersReduced) { cssRevealFallback(); return; }
    gsap.registerPlugin(ScrollTrigger);
    revealEls.forEach((el, i) => {
      const from = { opacity: 0 };
      if (hasRevealToken(el,'up'))    from.y = 24;
      if (hasRevealToken(el,'left'))  from.x = -24;
      if (hasRevealToken(el,'right')) from.x = 24;
      if (hasRevealToken(el,'scale')) from.scale = 0.96;
      gsap.from(el, { ...from, duration: 0.6, ease: 'power2.out', delay: Math.min(i * 0.03, 0.3),
        scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' }
      });
    });
  }
  gsapReveal();

  /* =========================================================
   * POLICY MODAL (tabs + accordion) — volledig eigen wiring
   * =======================================================*/
  const policyModal = $('#policyModal');
  const btnPrivacy  = $('#btnPrivacy');
  const btnTerms    = $('#btnTerms');

  // iOS scroll lock
  let touchBlocker = null;
  const lockBodyScroll = () => {
    document.body.dataset.prevOverflow = getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    touchBlocker = (e) => { if (!e.target.closest('.modal-panel-enter')) e.preventDefault(); };
    document.addEventListener('touchmove', touchBlocker, { passive:false });
  };
  const unlockBodyScroll = () => {
    document.body.style.overflow = document.body.dataset.prevOverflow || '';
    document.removeEventListener('touchmove', touchBlocker || (()=>{}));
    touchBlocker = null;
  };

  // Z-index & pointer-events fix zodat panel ALTIJD boven backdrop klikt
  function applyModalZFix() {
    if (!policyModal) return;
    policyModal.style.zIndex = '9999';
    const backdrop = $('.modal-backdrop-enter', policyModal);
    const frame    = $('.modal-panel-enter', policyModal)?.parentElement; // wrapper div rond panel
    if (backdrop) backdrop.style.zIndex = '10';
    if (frame)    { frame.style.zIndex = '20'; frame.style.pointerEvents = 'none'; }
    const panel = $('.modal-panel-enter', policyModal);
    if (panel)    { panel.style.pointerEvents = 'auto'; }
  }

  function switchTab(name){
    $$('.policy-tab').forEach(btn => {
      const active = btn.dataset.tab === name;
      btn.classList.toggle('tab-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    $$('.policy-panel').forEach(p => {
      p.classList.toggle('hidden', p.id !== `policy-${name}`);
    });
  }

  function trapFocus(modal) {
    const focusables = $$('a,button,input,textarea,select,[tabindex]:not([tabindex="-1"])', modal);
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    modal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function openPolicyModal(tab='privacy'){
    if (!policyModal) return;
    switchTab(tab);
    applyModalZFix();
    policyModal.classList.remove('hidden');
    policyModal.classList.add('flex');
    policyModal.setAttribute('aria-hidden','false');
    lockBodyScroll();
    $('.modal-panel-enter', policyModal)?.classList.add('is-in');
    $('.modal-backdrop-enter', policyModal)?.classList.add('is-in');
    trapFocus(policyModal);
    ($('[data-close-modal]', policyModal) || policyModal).focus();
  }

  function closePolicyModal(){
    if (!policyModal) return;
    $('.modal-panel-enter', policyModal)?.classList.remove('is-in');
    $('.modal-backdrop-enter', policyModal)?.classList.remove('is-in');
    setTimeout(() => {
      policyModal.classList.add('hidden');
      policyModal.classList.remove('flex');
      policyModal.setAttribute('aria-hidden','true');
      unlockBodyScroll();
    }, 200);
  }

  // Bind openers
  btnPrivacy?.addEventListener('click', () => openPolicyModal('privacy'));
  btnTerms?.addEventListener('click',   () => openPolicyModal('terms'));

  // Close: X + ESC + BACKDROP ONLY
  if (policyModal) {
    const backdrop = $('.modal-backdrop-enter', policyModal);
    backdrop?.addEventListener('click', closePolicyModal);
    $$('[data-close-modal]', policyModal).forEach(btn => btn.addEventListener('click', closePolicyModal));
    window.addEventListener('keydown', (e)=>{ if (e.key === 'Escape' && !policyModal.classList.contains('hidden')) closePolicyModal(); });
  }

  // Tabs
  $$('.policy-tab').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

  // Accordion
  $$('.acc-btn').forEach(btn => {
    btn.setAttribute('type','button');
    btn.addEventListener('click', () => {
      const panel = btn.nextElementSibling;
      const open = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* =========================================================
   * Hero parallax (licht)
   * =======================================================*/
  const heroBg = $('#hero img');
  if (heroBg && !prefersReduced) {
    window.addEventListener('scroll', () => {
      const y = window.scrollY * 0.15;
      heroBg.style.transform = `translateY(${y}px) scale(1.03)`;
    }, { passive: true });
  }
})();

/* =========================================================
 * CONTACT SMART LINKS — WhatsApp + E-mail (gefixt mailto)
 * =======================================================*/
(function contactSmartLinks() {
  const waBtn    = document.getElementById('waBtn');
  const emailBtn = document.getElementById('emailBtn');
  const form     = document.querySelector('#contact form'); // pas dit aan als jouw selector anders is

  const val = (name) => form?.querySelector(`[name="${name}"]`)?.value?.trim() || '';
  const enc = encodeURIComponent;

  function buildWhatsAppHref() {
    if (!waBtn) return;
    const phone = waBtn.dataset.phone || '31614746769';
    const naam  = val('name');
    const mail  = val('email');
    const tel   = val('phone');
    const msg   = val('message');

    const tekst =
`Hallo Fin Experts, ik wil graag een kennismaking plannen.
Naam: ${naam || '-'}
E-mail: ${mail || '-'}
Telefoon: ${tel || '-'}
Bericht: ${msg || '-'}`;

    waBtn.href = `https://wa.me/${phone}?text=${enc(tekst)}`;
  }

  function buildMailtoHref() {
    if (!emailBtn) return;
    // ✨ NIET encoden in het 'to' gedeelte!
    const to = (emailBtn.dataset.to || 'info@finexperts.nl').trim();

    const naam = val('name');
    const mail = val('email');
    const tel  = val('phone');
    const msg  = val('message');

    const subject = `Kennismaking – ${naam || 'Nieuwe aanvraag'}`;
    const body =
`Hallo Fin Experts,

Ik wil graag een kennismaking plannen.

Naam: ${naam || '-'}
E-mail: ${mail || '-'}
Telefoon: ${tel || '-'}

Bericht:
${msg || '-'}

Met vriendelijke groet,
${naam || ''}`;

    // Alleen query parameters encoden:
    const params = new URLSearchParams({
      subject,
      body
      // Tip: wil je cc/bcc? Voeg ze hier toe (zonder encoden in de sleutel):
      // cc: 'cc@voorbeeld.nl',
      // bcc: 'bcc@voorbeeld.nl'
    });

    // Belangrijk: 'to' NIET encoden:
    emailBtn.href = `mailto:${to}?${params.toString()}`;
  }

  // Init + live updates
  buildWhatsAppHref();
  buildMailtoHref();
  if (form) form.addEventListener('input', () => {
    buildWhatsAppHref();
    buildMailtoHref();
  });

  // Extra zekerheid: forceer echte navigatie bij klik (sommige browsers met extensies blokkeren 'mailto:' tenzij via click)
  emailBtn?.addEventListener('click', function () {
    // geen preventDefault: we laten de browser z'n mailclient openen
    // eventueel: fallback naar Gmail webcompose (comment aan/uit):
    // setTimeout(() => {
    //   window.open(
    //     `https://mail.google.com/mail/?view=cm&fs=1&to=${enc((emailBtn.dataset.to || 'info@finexperts.nl').trim())}&su=${enc('Kennismaking')}`,
    //     '_blank'
    //   );
    // }, 800);
  });
})();
