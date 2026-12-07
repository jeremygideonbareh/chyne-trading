/* Chyne Trading Co. demo: shared behaviour for home, inventory and vehicle pages. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const page = document.body.dataset.page;
  const STOCK = window.STOCK, C = window.CHYNE;
  const reduced = root.classList.contains('reduced');
  const touch = root.classList.contains('touch');
  const hasGsap = !!window.gsap;
  const anim = hasGsap && !reduced;

  /* ---------- helpers ---------- */
  const inr = n => '₹' + n.toLocaleString('en-IN');
  const kms = n => n == null ? 'Kilometres on request' : n.toLocaleString('en-IN') + ' km';
  const nameOf = v => v.model.startsWith(v.brand) ? v.model : `${v.brand} ${v.model}`;
  const img = (id, i, card) => `assets/stock/${id}_${i}${card ? '_card' : ''}.webp`;
  const fmtDate = s => new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const wa = text => `https://wa.me/91${C.phone}?text=${encodeURIComponent(text)}`;
  const vurl = id => `vehicle.html?id=${encodeURIComponent(id)}`;
  const askText = v => v.status === 'sold'
    ? `Hi Chyne Trading, I saw the ${nameOf(v)} (${v.year}) on your website. It is marked sold. Could you look out for a similar one?`
    : `Hi Chyne Trading, I'm interested in the ${nameOf(v)} (${v.year}, ${inr(v.price)}). Is it still available? Could you send more details?`;
  const SCROLL_MAP = { heroParallax: 12, mottoScrubEnd: 'bottom 35%', collageDrift: [-8, 10, -4] };

  const fillWa = (scope = document) => $$('[data-wa]', scope).forEach(a => { a.href = wa(a.dataset.wa); });
  fillWa();

  /* ---------- morphing buttons (state feedback) ---------- */
  document.addEventListener('click', e => {
    const m = e.target.closest('.morph');
    if (!m || m.classList.contains('is-busy')) return;
    const label = $('.morph__label', m), icon = $('i', m);
    if (!label) return;
    const orig = label.textContent, origIcon = icon ? icon.className : '';
    let txt = 'Opening WhatsApp', ic = 'ph-light ph-arrow-up-right';
    if (m.dataset.copy != null) {
      const val = m.dataset.copy || location.href;
      try { navigator.clipboard.writeText(val); } catch (err) {}
      txt = m.dataset.copy ? 'Number copied' : 'Link copied'; ic = 'ph-light ph-check';
    }
    m.classList.add('is-busy');
    if (!m.querySelector('.morph__bar')) m.insertAdjacentHTML('beforeend', '<span class="morph__bar" aria-hidden="true"></span>');
    const swap = (t, c) => { label.textContent = t; if (icon) icon.className = c; };
    if (anim) {
      gsap.timeline()
        .to(label, { yPercent: -120, duration: .25, ease: 'power2.in', onComplete: () => swap(txt, ic) })
        .fromTo(label, { yPercent: 120 }, { yPercent: 0, duration: .45, ease: 'expo.out' })
        .fromTo($('.morph__bar', m), { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'none' }, '<')
        .to(label, { yPercent: -120, duration: .25, ease: 'power2.in', onComplete: () => swap(orig, origIcon) }, '+=.2')
        .fromTo(label, { yPercent: 120 }, { yPercent: 0, duration: .45, ease: 'expo.out' })
        .set($('.morph__bar', m), { scaleX: 0 })
        .call(() => m.classList.remove('is-busy'));
    } else {
      swap(txt, ic); setTimeout(() => { swap(orig, origIcon); m.classList.remove('is-busy'); }, 1800);
    }
  });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger); if (window.Flip) gsap.registerPlugin(Flip); ScrollTrigger.config({ ignoreMobileResize: true }); }
  if (!reduced && window.Lenis && hasGsap) {
    lenis = new Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4), syncTouch: false });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const lock = on => { if (lenis) on ? lenis.stop() : lenis.start(); document.body.style.overflow = on ? 'hidden' : ''; };
  const scrollToEl = (el, off = 0) => {
    const y = el.getBoundingClientRect().top + window.scrollY - off;
    lenis ? lenis.scrollTo(y, { duration: 1.3 }) : window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  };

  /* ---------- page transitions (curtain) ---------- */
  const curtain = $('.curtain');
  const leave = href => {
    if (!anim || !curtain) { location.href = href; return; }
    gsap.set(curtain, { display: 'block', clipPath: 'inset(100% 0 0 0)' });
    gsap.to(curtain, { clipPath: 'inset(0% 0 0 0)', duration: .7, ease: 'expo.inOut', onComplete: () => { location.href = href; } });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (href.startsWith('#')) {
      const el = href.length > 1 && $(href); if (!el) return;
      e.preventDefault(); scrollToEl(el, 60); return;
    }
    if (/^(index|inventory|vehicle)\.html/.test(href)) {
      const [path, hash] = href.split('#');
      const here = location.pathname.split('/').pop() || 'index.html';
      if (path === here && hash && $('#' + hash)) { e.preventDefault(); scrollToEl($('#' + hash), 60); return; }
      e.preventDefault(); leave(href);
    }
  });
  addEventListener('pageshow', e => { if (e.persisted && curtain) gsap.set(curtain, { display: 'none' }); });

  /* ---------- split text ---------- */
  $$('.split').forEach(el => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(' ').map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  });
  $$('.split-chars').forEach(el => {
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="c">${c}</span>`).join('');
  });

  /* ---------- nav ---------- */
  const nav = $('[data-nav]');
  let lastY = 0;
  const onScroll = y => {
    const hero = $('.hero');
    const edge = hero ? hero.offsetHeight - 80 : 10;
    if (hero) nav.classList.toggle('is-solid', y > edge);
    if (y > lastY + 4 && y > (hero ? hero.offsetHeight : 200)) nav.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 120) nav.classList.remove('is-hidden');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  /* ---------- shared card markup ---------- */
  const cardHTML = v => `
    <li class="card ${v.status === 'sold' ? 'is-sold' : ''}" data-id="${v.id}">
      <a class="card__link" href="${vurl(v.id)}">
        <div class="card__img">
          <img src="${img(v.id, 2, 1)}" alt="${nameOf(v)}, ${v.year}, ${v.colour.toLowerCase()}" loading="lazy" width="720" height="900">
          <img src="${img(v.id, 6, 1)}" alt="" aria-hidden="true" loading="lazy" width="720" height="900">
        </div>
        <div class="card__body">
          <span class="card__brand">${v.brand} &nbsp;/&nbsp; ${v.type}</span>
          <h3 class="card__name">${v.model}</h3>
          <span class="card__price">${inr(v.price)}</span>
          <span class="card__meta">${v.year} &nbsp;/&nbsp; ${kms(v.km)}</span>
          <span class="card__state">${v.status === 'sold' ? 'Sold' : 'Available' + (v.neg ? ', negotiable' : '')}</span>
        </div>
      </a>
      <div class="card__actions">
        <a class="btn btn--dark btn--sm morph" href="${wa(askText(v))}" target="_blank" rel="noopener"><i class="ph-light ph-whatsapp-logo" aria-hidden="true"></i><span class="morph__label">${v.status === 'sold' ? 'Find similar' : 'Enquire'}</span></a>
        <a class="btn btn--ghost btn--sm" href="${vurl(v.id)}" aria-label="Details for ${nameOf(v)} ${v.year}"><span>Details</span></a>
      </div>
    </li>`;

  /* ---------- motion toggle ---------- */
  $$('[data-motion-toggle]').forEach(mt => {
    mt.textContent = 'Motion: ' + (reduced ? 'Off' : 'On');
    mt.addEventListener('click', () => { try { localStorage.setItem('chyne-motion', reduced ? 'on' : 'off'); } catch (e) {} location.reload(); });
  });

  /* ======================================================================
     HOME
     ==================================================================== */
  if (page === 'home') {
    const avail = STOCK.filter(v => v.status === 'available');
    const sold = STOCK.filter(v => v.status === 'sold');
    $('[data-collage]').innerHTML = avail.map(v => `
      <a class="piece" href="${vurl(v.id)}">
        <div class="piece__img">
          <img src="${img(v.id, 2, 1)}" alt="${nameOf(v)}, ${v.year}, side view" loading="lazy" width="720" height="900">
          <img src="${img(v.id, 6, 1)}" alt="" aria-hidden="true" loading="lazy" width="720" height="900">
        </div>
        <div class="piece__cap">
          <span class="piece__name">${nameOf(v)}</span>
          <span class="piece__price">${inr(v.price)}</span>
          <span class="piece__meta">${v.year} model &nbsp;/&nbsp; ${kms(v.km)}${v.owner ? ' &nbsp;/&nbsp; ' + v.owner : ''}</span>
        </div>
      </a>`).join('');
    $('[data-stats]').innerHTML = [[avail.length, 'Available now'], [sold.length, 'Recently sold'], [new Set(STOCK.map(v => v.brand)).size, 'Brands handled']]
      .map(([n, l]) => `<div><dt>${l}</dt><dd data-count-to="${n}">${n}</dd></div>`).join('');
    const motto = $('[data-words]');
    motto.innerHTML = motto.textContent.split(' ').map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');

    // Fanned deck of recently sold bikes
    const deck = $('[data-deck]'), cap = $('[data-sold-caption]');
    deck.innerHTML = sold.map(v => `<a class="deck__card" href="${vurl(v.id)}" tabindex="-1" aria-hidden="true"><img src="${img(v.id, 6, 1)}" alt="" loading="lazy" width="720" height="900"></a>`).join('');
    const cards = $$('.deck__card', deck);
    let order = cards.map((_, i) => i), fanned = false;
    const layout = (instant) => {
      order.forEach((ci, p) => {
        const el = cards[ci];
        const spread = fanned ? 1 : 0;
        const props = {
          x: p * (14 + spread * 46), y: p * (-6 - spread * 4), rotate: p * (2.2 + spread * 2.4) - (fanned ? 3 : 0),
          scale: 1 - p * .035, zIndex: cards.length - p, autoAlpha: p > 5 ? 0 : 1,
          filter: p === 0 ? 'grayscale(0)' : 'grayscale(.5)'
        };
        el.setAttribute('aria-hidden', p !== 0); el.tabIndex = p === 0 ? 0 : -1;
        if (instant || !anim) gsap ? gsap.set(el, props) : Object.assign(el.style, { zIndex: props.zIndex });
        else gsap.to(el, { ...props, duration: .8, ease: 'expo.out', overwrite: 'auto' });
      });
      const v = sold[order[0]];
      cap.innerHTML = `<b>${nameOf(v)}</b> ${v.year}, ${inr(v.price)}. Listed ${fmtDate(v.posted)}.`;
    };
    const step = dir => {
      if (dir > 0) {
        const front = cards[order[0]];
        if (anim) gsap.to(front, { x: -260, rotate: -14, autoAlpha: 0, duration: .45, ease: 'power3.in', onComplete: () => { order.push(order.shift()); layout(); } });
        else { order.push(order.shift()); layout(); }
      } else { order.unshift(order.pop()); layout(); }
    };
    if (hasGsap) layout(true);
    deck.addEventListener('mouseenter', () => { if (touch) return; fanned = true; layout(); });
    deck.addEventListener('mouseleave', () => { fanned = false; layout(); });
    deck.addEventListener('click', e => { if (e.target.closest('.deck__card') !== cards[order[0]]) { e.preventDefault(); step(1); } else if (!fanned && touch) { e.preventDefault(); step(1); } });
    deck.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    let sx = null;
    deck.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    deck.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 30) step(dx < 0 ? 1 : -1); sx = null; });
  }

  /* ======================================================================
     INVENTORY
     ==================================================================== */
  if (page === 'inventory') {
    const TYPES = [['All', 'All'], ['Scooter', 'Scooters'], ['Motorcycle', 'Motorcycles'], ['Car', 'Cars']];
    const STATUS = [['All', 'All'], ['available', 'Available'], ['sold', 'Sold']];
    const COLOURS = { Red: '#a8322b', White: '#f4f2ec', Grey: '#77787a', Black: '#1c1c1c' };
    const brands = [...new Set(STOCK.map(v => v.brand))].sort();
    // slider tops out at ₹80k; the top stop means "₹80k and above" so one outlier doesn't squash the scale
    const prices = STOCK.map(v => v.price), PMIN = Math.floor(Math.min(...prices) / 5000) * 5000, PMAX = Math.min(80000, Math.ceil(Math.max(...prices) / 5000) * 5000);
    const fmtMax = n => n >= PMAX ? inr(PMAX) + '+' : inr(n);
    const years = [...new Set(STOCK.map(v => v.year))].sort();
    const qp = new URLSearchParams(location.search);
    const state = { q: '', type: TYPES.some(t => t[0] === qp.get('type')) ? qp.get('type') : 'All', status: 'All', brands: new Set(), colours: new Set(), pmin: PMIN, pmax: PMAX, year: '', km: '', sort: 'featured' };

    // type tabs with sliding indicator
    const tabs = $('[data-type]'), ind = $('.tabs__ind', tabs);
    tabs.insertAdjacentHTML('beforeend', TYPES.map(([val, label]) => `<button type="button" role="tab" data-val="${val}" aria-selected="${state.type === val}">${label}<small>${val === 'All' ? STOCK.length : STOCK.filter(v => v.type === val).length}</small></button>`).join(''));
    const moveInd = instant => {
      const b = $(`button[aria-selected="true"]`, tabs); if (!b) return;
      const props = { x: b.offsetLeft, width: b.offsetWidth };
      if (instant || !anim) { ind.style.transform = `translateX(${props.x}px)`; ind.style.width = props.width + 'px'; }
      else gsap.to(ind, { ...props, duration: .6, ease: 'expo.out' });
    };
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state.type = b.dataset.val;
      $$('button', tabs).forEach(x => x.setAttribute('aria-selected', x === b));
      moveInd(); apply();
    });
    tabs.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const bs = $$('button', tabs), i = bs.findIndex(b => b.getAttribute('aria-selected') === 'true');
      const n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.focus(); n.click();
    });
    requestAnimationFrame(() => moveInd(true));
    addEventListener('resize', () => moveInd(true));
    document.fonts && document.fonts.ready.then(() => moveInd(true));

    const statusCount = s => s === 'All' ? STOCK.length : STOCK.filter(v => v.status === s).length;
    const seg = (box, items, key, counts) => {
      box.innerHTML = items.map(([val, label]) => `<button type="button" role="radio" aria-checked="${state[key] === val}" data-val="${val}">${label}<small>${counts(val)}</small></button>`).join('');
      box.onclick = e => { const b = e.target.closest('button'); if (!b) return; state[key] = b.dataset.val; seg(box, items, key, counts); apply(); };
    };
    seg($('[data-status]'), STATUS, 'status', statusCount);

    const brandBox = $('[data-brands]');
    const renderBrands = () => { brandBox.innerHTML = brands.map(b => `<label class="check"><input type="checkbox" value="${b}" ${state.brands.has(b) ? 'checked' : ''}><span>${b}</span><small>${STOCK.filter(v => v.brand === b).length}</small></label>`).join(''); };
    renderBrands();
    brandBox.addEventListener('change', e => { const v = e.target.value; e.target.checked ? state.brands.add(v) : state.brands.delete(v); apply(); });

    const colBox = $('[data-colours]');
    const renderColours = () => { colBox.innerHTML = Object.entries(COLOURS).map(([n, hex]) => `<button type="button" class="sw" style="background:${hex}" aria-pressed="${state.colours.has(n)}" aria-label="${n}" title="${n}" data-col="${n}"></button>`).join(''); };
    renderColours();
    colBox.addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (!b) return; const n = b.dataset.col; state.colours.has(n) ? state.colours.delete(n) : state.colours.add(n); renderColours(); apply(); });

    const pmin = $('[data-pmin]'), pmax = $('[data-pmax]'), pOut = $('[data-price-out]'), fill = $('.range__fill');
    [pmin, pmax].forEach(r => { r.min = PMIN; r.max = PMAX; });
    const syncPrice = () => {
      let a = +pmin.value, b = +pmax.value;
      if (a > b - 5000) { if (document.activeElement === pmin) a = pmin.value = b - 5000; else b = pmax.value = a + 5000; }
      state.pmin = a; state.pmax = b;
      pOut.textContent = `${inr(a)} to ${fmtMax(b)}`;
      fill.style.left = ((a - PMIN) / (PMAX - PMIN) * 100) + '%';
      fill.style.right = (100 - (b - PMIN) / (PMAX - PMIN) * 100) + '%';
    };
    pmin.value = PMIN; pmax.value = PMAX; syncPrice();
    [pmin, pmax].forEach(r => r.addEventListener('input', () => { syncPrice(); apply(); }));

    const yearSel = $('[data-year]');
    yearSel.innerHTML = '<option value="">Any</option>' + years.map(y => `<option value="${y}">${y}+</option>`).join('');
    yearSel.addEventListener('change', () => { state.year = yearSel.value; apply(); });
    $('[data-km]').addEventListener('change', e => { state.km = e.target.value; apply(); });
    $('[data-sort]').addEventListener('change', e => { state.sort = e.target.value; apply(); });
    let qT; $('[data-q]').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); apply(); }, 160); });

    const grid = $('[data-grid]');
    grid.innerHTML = STOCK.map(cardHTML).join('');
    const cardEls = new Map($$('.card', grid).map(el => [el.dataset.id, el]));

    const matches = v => {
      if (state.type !== 'All' && v.type !== state.type) return false;
      if (state.status !== 'All' && v.status !== state.status) return false;
      if (state.brands.size && !state.brands.has(v.brand)) return false;
      if (state.colours.size && !state.colours.has(v.colour)) return false;
      if (v.price < state.pmin || (state.pmax < PMAX && v.price > state.pmax)) return false;
      if (state.year && v.year < +state.year) return false;
      if (state.km && (v.km == null || v.km > +state.km)) return false;
      if (state.q && !`${v.brand} ${v.model} ${v.colour} ${v.type} ${v.year}`.toLowerCase().includes(state.q)) return false;
      return true;
    };
    const sorters = {
      featured: (a, b) => (a.status === b.status ? 0 : a.status === 'available' ? -1 : 1) || b.posted.localeCompare(a.posted),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      'year-desc': (a, b) => b.year - a.year || a.price - b.price,
      'km-asc': (a, b) => (a.km ?? 1e9) - (b.km ?? 1e9),
      'posted-desc': (a, b) => b.posted.localeCompare(a.posted)
    };

    const chips = $('[data-chips]');
    function renderChips() {
      const list = [];
      if (state.status !== 'All') list.push(['status', state.status === 'sold' ? 'Sold' : 'Available']);
      state.brands.forEach(b => list.push(['brand:' + b, b]));
      state.colours.forEach(c => list.push(['colour:' + c, c]));
      if (state.pmin !== PMIN || state.pmax !== PMAX) list.push(['price', `${inr(state.pmin)} to ${fmtMax(state.pmax)}`]);
      if (state.year) list.push(['year', state.year + '+']);
      if (state.km) list.push(['km', 'Under ' + (+state.km).toLocaleString('en-IN') + ' km']);
      if (state.q) list.push(['q', `"${state.q}"`]);
      chips.innerHTML = list.map(([k, l]) => `<button class="chip" type="button" data-chip="${k}">${l}<i class="ph-light ph-x" aria-hidden="true"></i><span class="visually-hidden">Remove filter</span></button>`).join('');
      $$('[data-active-count]').forEach(el => { el.textContent = list.length || ''; });
    }
    chips.addEventListener('click', e => {
      const c = e.target.closest('[data-chip]'); if (!c) return;
      const k = c.dataset.chip;
      if (k === 'status') { state.status = 'All'; seg($('[data-status]'), STATUS, 'status', statusCount); }
      else if (k.startsWith('brand:')) { state.brands.delete(k.slice(6)); renderBrands(); }
      else if (k.startsWith('colour:')) { state.colours.delete(k.slice(7)); renderColours(); }
      else if (k === 'price') { pmin.value = PMIN; pmax.value = PMAX; syncPrice(); }
      else if (k === 'year') { state.year = ''; yearSel.value = ''; }
      else if (k === 'km') { state.km = ''; $('[data-km]').value = ''; }
      else if (k === 'q') { state.q = ''; $('[data-q]').value = ''; }
      apply();
    });

    function reset() {
      Object.assign(state, { q: '', type: 'All', status: 'All', pmin: PMIN, pmax: PMAX, year: '', km: '' });
      state.brands.clear(); state.colours.clear();
      $('[data-q]').value = ''; yearSel.value = ''; $('[data-km]').value = ''; pmin.value = PMIN; pmax.value = PMAX; syncPrice();
      $$('button', tabs).forEach(x => x.setAttribute('aria-selected', x.dataset.val === 'All')); moveInd();
      seg($('[data-status]'), STATUS, 'status', statusCount);
      renderBrands(); renderColours(); apply();
    }
    $$('[data-reset]').forEach(b => b.addEventListener('click', reset));

    let first = true;
    function apply() {
      const list = STOCK.filter(matches).sort(sorters[state.sort]);
      const fs = (anim && !first && window.Flip) ? Flip.getState($$('.card', grid)) : null;
      const show = new Set(list.map(v => v.id));
      cardEls.forEach((el, id) => { el.hidden = !show.has(id); });
      list.forEach(v => grid.appendChild(cardEls.get(v.id)));
      if (fs) Flip.from(fs, {
        duration: .75, ease: 'expo.out', absolute: true, nested: true, prune: true,
        onEnter: els => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'expo.out', stagger: .04 }),
        onLeave: els => gsap.to(els, { autoAlpha: 0, duration: .25 }),
        onComplete: () => ScrollTrigger.refresh()
      });
      first = false;
      $('[data-count]').textContent = list.length;
      $('[data-count-label]').textContent = list.length === 1 ? 'vehicle' : 'vehicles';
      $('[data-count-btn]').parentElement.innerHTML = `Show <b data-count-btn>${list.length}</b> ${list.length === 1 ? 'result' : 'results'}`;
      const nAvail = list.filter(v => v.status === 'available').length;
      const ic = $('[data-island-count]');
      if (ic.textContent !== String(nAvail)) {
        ic.textContent = nAvail;
        if (anim) gsap.fromTo(ic, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .5, ease: 'expo.out' });
      }
      const empty = $('[data-empty]');
      empty.hidden = list.length > 0;
      if (!list.length) {
        const cars = state.type === 'Car';
        $('[data-empty-title]').textContent = cars ? 'No cars in the yard yet' : 'Nothing matches yet';
        $('[data-empty-text]').textContent = cars
          ? 'Chyne mostly deals in two-wheelers today. Tell us the car you are after and Emerald will keep an eye out.'
          : 'Try widening the price range or clearing a filter. Looking for something specific? Ask and Chyne will look out for it.';
        $('[data-wa-empty]').href = wa(cars ? 'Hi Chyne Trading, I am looking for a pre-owned car. Could you keep an eye out?' : 'Hi Chyne Trading, I am looking for a specific two-wheeler. Model: , Budget: ');
      }
      renderChips();
    }
    apply();

    $$('[data-view]').forEach(b => b.addEventListener('click', () => {
      const list = b.dataset.view === 'list';
      $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const st = anim && window.Flip ? Flip.getState($$('.card:not([hidden])', grid)) : null;
      grid.classList.toggle('is-list', list);
      if (st) Flip.from(st, { duration: .7, ease: 'expo.inOut', absolute: true, nested: true, onComplete: () => ScrollTrigger.refresh() });
    }));

    const filters = $('[data-filters]');
    $$('[data-filters-open]').forEach(b => b.addEventListener('click', () => { filters.classList.add('is-open'); lock(true); }));
    $$('[data-filters-close]').forEach(b => b.addEventListener('click', () => { filters.classList.remove('is-open'); lock(false); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && filters.classList.contains('is-open')) { filters.classList.remove('is-open'); lock(false); } });
    $('[data-to-top]').addEventListener('click', () => lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' }));

    // floating island appears once the head has scrolled past
    const island = $('[data-island]');
    const setIsland = on => {
      island.classList.toggle('is-on', on); island.setAttribute('aria-hidden', !on);
      $$('button', island).forEach(b => { b.tabIndex = on ? 0 : -1; });
    };
    if (hasGsap) ScrollTrigger.create({ trigger: '.shop__body', start: 'top 40%', end: 'bottom 70%', onToggle: s => setIsland(s.isActive) });
  }

  /* ======================================================================
     VEHICLE
     ==================================================================== */
  if (page === 'vehicle') {
    const id = new URLSearchParams(location.search).get('id');
    const v = STOCK.find(x => x.id === id);
    if (!v) {
      $$('.veh__top, .veh__grid, .veh__specs, .veh__photos, .veh__more, [data-island]').forEach(el => { el.hidden = true; });
      $('[data-missing]').hidden = false;
    } else {
      const N = 8, START = 2;
      document.title = `${nameOf(v)} ${v.year} | Chyne Trading Co.`;
      $('[data-v-crumb]').textContent = `${nameOf(v)} ${v.year}`;
      $('[data-v-brand]').textContent = `${v.brand} / ${v.type}`;
      $('[data-v-title]').textContent = v.model;
      $('[data-v-price]').innerHTML = v.status === 'sold'
        ? `<s>${inr(v.price)}</s><small>Sold</small>`
        : `${inr(v.price)}<small>${v.neg ? 'Negotiable' : 'Fixed price'}</small>`;
      const st = $('[data-v-status]'); st.textContent = v.status === 'sold' ? 'Sold' : 'Available'; st.classList.toggle('is-sold', v.status === 'sold');
      const bits = [`${v.year} ${nameOf(v)} in ${v.colour.toLowerCase()}`];
      if (v.owner) bits.push(v.owner.toLowerCase());
      if (v.km != null) bits.push(`${v.km.toLocaleString('en-IN')} km on the clock`);
      let summary = bits.join(', ') + '.';
      if (v.papers) summary += ` Papers ${v.papers.toLowerCase()}.`;
      if (v.condition) summary += ` Condition described as ${v.condition.toLowerCase()}.`;
      summary += v.status === 'sold' ? ' This one has sold, but Chyne can look out for a similar bike.' : ` Asking ${inr(v.price)}${v.neg ? ', open to offers' : ''}.`;
      $('[data-v-summary]').textContent = summary;

      const req = wa(askText(v));
      $$('[data-wa-vehicle]').forEach(a => { a.href = req; });
      $('[data-v-cta]').innerHTML = `
        <a class="btn btn--dark morph" href="${req}" target="_blank" rel="noopener"><i class="ph-light ph-whatsapp-logo" aria-hidden="true"></i><span class="morph__label">${v.status === 'sold' ? 'Ask for a similar one' : 'Request more info'}</span></a>
        <div class="veh__cta2">
          <a class="btn btn--ghost" href="tel:${C.phoneIntl}"><i class="ph-light ph-phone" aria-hidden="true"></i><span>Call ${C.phonePretty}</span></a>
          <button class="btn btn--ghost morph" type="button" data-copy=""><i class="ph-light ph-link" aria-hidden="true"></i><span class="morph__label">Copy link</span></button>
        </div>`;

      const specs = [
        ['Brand', v.brand], ['Model', v.model], ['Type', v.type], ['Model year', v.year],
        ['Kilometres', v.km != null ? v.km.toLocaleString('en-IN') + ' km' : null], ['Ownership', v.owner],
        ['Papers', v.papers], ['Condition', v.condition], ['Colour', v.colour],
        ['Price', inr(v.price) + (v.status === 'sold' ? ' (sold)' : v.neg ? ' (negotiable)' : '')], ['Listed', fmtDate(v.posted)], ['Location', 'Laimer, Upper Shillong']
      ];
      $('[data-v-specs]').innerHTML = specs.map(([k, val]) => `<div><dt>${k}</dt><dd${val == null ? ' class="is-na"' : ''}>${val == null ? 'On request' : val}</dd></div>`).join('');
      $('[data-v-src]').innerHTML = `Details as stated in the original <a class="link" href="https://www.instagram.com/p/${v.id}/" target="_blank" rel="noopener">Instagram listing</a>. Anything marked "On request" was not stated there. Tap Request more info and Emerald will confirm.`;

      // gallery
      const stage = $('[data-stage]'), thumbs = $('[data-thumbs]');
      let idx = START;
      thumbs.innerHTML = Array.from({ length: N }, (_, j) => `<button type="button" aria-label="Photo ${j + 1}"><img src="assets/stock/${v.id}_${j}_thumb.webp" alt="" loading="lazy" width="160" height="200"></button>`).join('');
      const show = (i, dir = 1, instant) => {
        idx = (i + N) % N;
        const im = new Image();
        im.src = img(v.id, idx); im.alt = `${nameOf(v)} ${v.year}, photo ${idx + 1} of ${N}`; im.width = 900; im.height = 1200;
        stage.appendChild(im);
        const old = $$('img', stage).slice(0, -1);
        if (anim && !instant) {
          gsap.fromTo(im, { clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0%)', duration: .8, ease: 'expo.inOut', onComplete: () => old.forEach(o => o.remove()) });
          gsap.fromTo(im, { scale: 1.08 }, { scale: 1, duration: 1.2, ease: 'expo.out' });
        } else old.forEach(o => o.remove());
        $('[data-pos]').textContent = `${idx + 1} / ${N}`;
        $$('button', thumbs).forEach((b, j) => b.setAttribute('aria-current', j === idx));
      };
      show(START, 1, true);
      thumbs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const j = $$('button', thumbs).indexOf(b); if (j !== idx) show(j, j > idx ? 1 : -1); });
      $('[data-prev]').addEventListener('click', () => show(idx - 1, -1));
      $('[data-next]').addEventListener('click', () => show(idx + 1, 1));
      stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(idx + 1, 1); if (e.key === 'ArrowLeft') show(idx - 1, -1); });
      let sx = null;
      stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); sx = null; });

      // photo set + lightbox
      const set = $('[data-photoset]');
      set.innerHTML = Array.from({ length: N }, (_, j) => `<button type="button" class="photoset__item" data-lb="${j}" aria-label="Open photo ${j + 1} of ${N}"><img src="${img(v.id, j)}" alt="${nameOf(v)} ${v.year}, photo ${j + 1}" loading="lazy" width="900" height="1200"></button>`).join('');
      const lb = $('[data-lightbox]'), fig = $('[data-lb-fig]');
      let li = 0, lbFocus = null;
      const lbShow = j => { li = (j + N) % N; fig.innerHTML = `<img src="${img(v.id, li)}" alt="${nameOf(v)} ${v.year}, photo ${li + 1} of ${N}">`; $('[data-lb-pos]').textContent = `${li + 1} / ${N}`; if (anim) gsap.fromTo($('img', fig), { autoAlpha: 0, scale: .97 }, { autoAlpha: 1, scale: 1, duration: .5, ease: 'expo.out' }); };
      const lbOpen = j => { lbFocus = document.activeElement; lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); lock(true); lbShow(j); $('[data-lb-close]').focus(); };
      const lbClose = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); lock(false); if (lbFocus) lbFocus.focus({ preventScroll: true }); };
      set.addEventListener('click', e => { const b = e.target.closest('[data-lb]'); if (b) lbOpen(+b.dataset.lb); });
      stage.addEventListener('click', () => lbOpen(idx));
      $('[data-lb-close]').addEventListener('click', lbClose);
      $('[data-lb-prev]').addEventListener('click', () => lbShow(li - 1));
      $('[data-lb-next]').addEventListener('click', () => lbShow(li + 1));
      lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
      document.addEventListener('keydown', e => {
        if (!lb.classList.contains('is-open')) return;
        if (e.key === 'Escape') lbClose();
        if (e.key === 'ArrowRight') lbShow(li + 1);
        if (e.key === 'ArrowLeft') lbShow(li - 1);
        if (e.key === 'Tab') { e.preventDefault(); const f = $$('button', lb); const k = f.indexOf(document.activeElement); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      });
      let lx = null;
      lb.addEventListener('touchstart', e => { lx = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener('touchend', e => { if (lx == null) return; const dx = e.changedTouches[0].clientX - lx; if (Math.abs(dx) > 40) lbShow(li + (dx < 0 ? 1 : -1)); lx = null; });

      // more from the yard
      const more = STOCK.filter(x => x.id !== v.id).sort((a, b) => (a.status === b.status ? 0 : a.status === 'available' ? -1 : 1) || (a.brand === v.brand ? -1 : 0) || b.posted.localeCompare(a.posted)).slice(0, 3);
      $('[data-more]').innerHTML = more.map(cardHTML).join('');

      // sticky enquiry island
      const island = $('[data-island]');
      $('[data-island-img]').src = img(v.id, 2, 1);
      $('[data-island-name]').textContent = `${nameOf(v)} ${v.year}`;
      $('[data-island-price]').textContent = v.status === 'sold' ? 'Sold' : inr(v.price);
      const iwa = $('[data-island-wa]'); iwa.href = req;
      if (v.status === 'sold') $('span', iwa).textContent = 'Find similar';
      const setIsland = on => { island.classList.toggle('is-on', on); island.setAttribute('aria-hidden', !on); iwa.tabIndex = on ? 0 : -1; };
      if (hasGsap) ScrollTrigger.create({ trigger: '.veh__cta', start: 'bottom top+=60', endTrigger: '.veh__more', end: 'top 60%', onToggle: s => setIsland(s.isActive) });
    }
  }

  /* ======================================================================
     MOTION
     ==================================================================== */
  const loader = $('.loader');
  const killLoader = () => { if (loader) loader.remove(); };
  setTimeout(killLoader, 7000);
  const firstVisit = page === 'home' && !root.classList.contains('seen');
  try { sessionStorage.setItem('chyne-seen', '1'); } catch (e) {}

  if (!anim) { killLoader(); if (curtain) curtain.style.display = 'none'; return; }

  // Intro: logo loader on the first home visit, curtain lift everywhere else
  const intro = gsap.timeline({ paused: true });
  if (page === 'home') {
    gsap.set('.hero__title .line > span', { yPercent: 110 });
    gsap.set(['.hero__eyebrow', '.hero__sub', '.hero .btn'], { autoAlpha: 0, y: 20 });
    gsap.set('.hero__media img', { scale: 1.18 });
    intro.to('.hero__media img', { scale: 1, duration: 2.2, ease: 'expo.out' })
      .to('.hero__eyebrow', { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out' }, '<.25')
      .to('.hero__title .line > span', { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .1 }, '<.05')
      .to(['.hero__sub', '.hero .btn'], { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .1 }, '<.35');
  } else {
    const head = page === 'inventory' ? ['.crumbs', '.lede', '.tabs'] : ['.crumbs', '.veh__info > *'];
    gsap.set(head, { autoAlpha: 0, y: 24 });
    intro.to(head, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .06 }, .1);
    if (page === 'vehicle') { gsap.set('.veh__stage', { clipPath: 'inset(0 0 100% 0)' }); intro.to('.veh__stage', { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'expo.inOut' }, 0); }
  }
  const liftCurtain = () => {
    if (!curtain) { intro.play(); return; }
    gsap.set(curtain, { display: 'block', clipPath: 'inset(0 0 0% 0)' });
    gsap.to(curtain, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut', delay: .05, onComplete: () => gsap.set(curtain, { display: 'none' }) });
    intro.play(.0);
  };

  if (firstVisit && loader) {
    if (curtain) gsap.set(curtain, { display: 'none' });
    // Name only: letters rise out of a soft blur while the tracking settles, then lift away
    const letters = $$('.loader__name span', loader);
    gsap.set(letters, { yPercent: 60, autoAlpha: 0, filter: 'blur(10px)' });
    gsap.set('.loader__name', { letterSpacing: '.62em', marginRight: '-.62em' });
    const pageReady = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
    const tl = gsap.timeline();
    tl.to(letters, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', stagger: .08 }, .15)
      .to('.loader__name', { letterSpacing: '.32em', marginRight: '-.32em', duration: 2, ease: 'power3.out' }, .15);
    Promise.all([pageReady, new Promise(r => tl.eventCallback('onComplete', r))]).then(() => {
      gsap.timeline()
        .to(letters, { yPercent: -40, autoAlpha: 0, filter: 'blur(6px)', duration: .7, ease: 'power3.in', stagger: .05 }, '+=.15')
        .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut', onComplete: killLoader }, '-=.35')
        .call(() => intro.play(), null, '<.2');
    });
  } else { killLoader(); liftCurtain(); }

  // shared scroll motion
  $$('.split').forEach(h => { if (h.closest('.inv__head')) return; gsap.from($$('.w > span', h), { yPercent: 110, rotate: 3, duration: 1.1, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: h, start: 'top 88%' } }); });
  $$('.reveal-img').forEach(el => gsap.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } }));

  if (page === 'home') {
    gsap.to('.hero__media', { yPercent: SCROLL_MAP.heroParallax, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__inner', { y: -40, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '55% top', scrub: true } });
    gsap.from('.about__copy > p, .about__actions', { y: 24, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.about__copy', start: 'top 80%' } });
    $$('[data-count-to]').forEach(dd => {
      const o = { n: 0 }, to = +dd.dataset.countTo;
      gsap.to(o, { n: to, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: dd, start: 'top 90%' }, onUpdate: () => { dd.textContent = Math.round(o.n); } });
    });
    $$('.piece').forEach((p, i) => {
      const box = $('.piece__img', p);
      gsap.fromTo(box, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: p, start: 'top 85%' } });
      gsap.from($$('img', box), { scale: 1.25, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 85%' } });
      gsap.from($('.piece__cap', p), { y: 20, autoAlpha: 0, duration: 1, delay: .5, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 85%' } });
      if (!touch && innerWidth > 860) gsap.to(p, { yPercent: SCROLL_MAP.collageDrift[i] || 0, ease: 'none', scrollTrigger: { trigger: '.collage', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.fromTo('.motto__media img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.motto', start: 'top bottom', end: 'bottom top', scrub: true } });
    if (!touch) {
      // desktop: the band holds still while each word lights up
      gsap.timeline({ scrollTrigger: { trigger: '.motto', start: 'top top', end: '+=110%', pin: true, scrub: true } })
        .fromTo($$('.motto__text .w'), { opacity: .16, y: 18 }, { opacity: 1, y: 0, stagger: .3, ease: 'none' })
        .to({}, { duration: .6 });
    } else {
      gsap.fromTo($$('.motto__text .w'), { opacity: .16, y: 18 }, { opacity: 1, y: 0, stagger: .3, ease: 'none', scrollTrigger: { trigger: '.motto', start: 'top 70%', end: SCROLL_MAP.mottoScrubEnd, scrub: true } });
    }
    gsap.from('.deck', { x: 80, rotate: 6, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.sold', start: 'top 75%' } });
    gsap.from('.visit__phone .c', { yPercent: 100, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .035, scrollTrigger: { trigger: '.visit__phone', start: 'top 88%' } });
    gsap.from('.visit__btns > *, .visit__cols > div', { y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.visit__cols', start: 'top 95%' } });
    gsap.from('.foot__word span', { yPercent: 70, rotate: i => (i % 2 ? 4 : -4), ease: 'none', stagger: .05, scrollTrigger: { trigger: '.foot__word', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  if (page === 'inventory' || page === 'vehicle') {
    const cs = $$('.grid .card');
    gsap.set(cs, { autoAlpha: 0, y: 50 });
    ScrollTrigger.batch(cs, { start: 'top 95%', once: true, onEnter: b => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .08 }) });
  }
  if (page === 'inventory') gsap.from('.filters > *', { y: 20, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .04, delay: .4 });
  if (page === 'vehicle') {
    gsap.from('.specgrid > div', { y: 30, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .04, scrollTrigger: { trigger: '.specgrid', start: 'top 85%' } });
    $$('.photoset__item').forEach((el, i) => gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.inOut', delay: (i % 4) * .08, scrollTrigger: { trigger: el, start: 'top 92%' } }));
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
