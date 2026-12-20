(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const press = (group, on) => group.forEach(b => b.setAttribute('aria-pressed', b === on));
  const PHONE = '919840343704', EMAIL = 'info@divinepackaging.in';

  // mobile menu
  const burger = $('.burger'), nav = $('#nav');
  const menu = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.textContent = open ? 'Close' : 'Menu';
  };
  burger.onclick = () => menu(!nav.classList.contains('open'));
  nav.onclick = e => e.target.closest('a') && menu(false);
  addEventListener('keydown', e => e.key === 'Escape' && menu(false));

  // highlight the section in view
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const a = $(`.nav a[href="#${e.target.id}"]`);
    if (a) a.classList.toggle('on', e.isIntersecting);
  }), { rootMargin: '-45% 0px -54% 0px' });
  $$('section[id]').forEach(s => spy.observe(s));

  // hero photo switcher
  const shots = $$('.hero-img'), views = $$('.views button');
  views.forEach((b, i) => b.onclick = () => {
    shots.forEach((s, n) => s.classList.toggle('on', n === i));
    press(views, b);
  });

  // count up once; the real number is already in the HTML
  const big = $('[data-count]');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const end = +big.dataset.count, t0 = performance.now();
      const tick = t => {
        const p = Math.min(1, Math.max(0, (t - t0) / 1400));
        big.textContent = Math.round(end * (1 - (1 - p) ** 4)).toLocaleString('en-IN');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: .4 }).observe(big);
  }

  // product filter and search
  const chips = $$('.chip'), search = $('.search'), prods = $$('.prod');
  let cat = 'all';
  const filter = () => {
    const q = search.value.trim().toLowerCase();
    let n = 0;
    prods.forEach(p => {
      const ok = (cat === 'all' || p.dataset.cat === cat) && $('h3', p).textContent.toLowerCase().includes(q);
      p.hidden = !ok;
      n += ok;
    });
    $('.none').hidden = n > 0;
  };
  chips.forEach(c => c.onclick = () => { cat = c.dataset.f; press(chips, c); filter(); });
  search.oninput = filter;
  // footer product links: clear any filter first so the card is there to jump to
  $$('.footer a[href^="#p-"]').forEach(l => l.addEventListener('click', () => {
    cat = 'all'; search.value = ''; press(chips, chips[0]); filter();
  }));

  // enquiry list, shared by the product cards and the form
  const picked = new Set(), tray = $('.tray'), box = $('.picked'), pick = $('#pick');
  $$('.add').forEach(b => pick.add(new Option(b.dataset.name, b.dataset.name)));
  pick.onchange = () => { if (pick.value) picked.add(pick.value); pick.value = ''; render(); };
  let quoteInView = false;
  const showTray = () => { tray.hidden = !picked.size || quoteInView; };
  const render = () => {
    $$('.add').forEach(b => {
      const on = picked.has(b.dataset.name);
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? 'Added' : 'Add to enquiry';
    });
    $('span', tray).textContent = picked.size === 1 ? '1 product added' : `${picked.size} products added`;
    box.replaceChildren(...[...picked].map(name => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${name} ×`;
      b.setAttribute('aria-label', `Remove ${name}`);
      b.onclick = () => { picked.delete(name); render(); };
      return b;
    }));
    [...pick.options].forEach(o => { o.hidden = o.disabled = picked.has(o.value); });
    showTray();
  };
  $$('.add').forEach(b => b.onclick = () => {
    const n = b.dataset.name;
    picked.has(n) ? picked.delete(n) : picked.add(n);
    render();
  });
  new IntersectionObserver(([e]) => { quoteInView = e.isIntersecting; showTray(); }).observe($('#contact'));
  render();

  // quote form: validates, then hands over to WhatsApp or email
  const form = $('#form'), done = $('.done');
  let mode = 'enquiry';
  const modes = $$('[data-mode]');
  const setMode = m => {
    mode = m;
    press(modes, modes.find(b => b.dataset.mode === m));
    $$('[data-only]').forEach(d => { d.hidden = d.dataset.only !== m; });
    $('#msg-l').textContent = m === 'enquiry' ? 'Size, weight or other details (optional)' : 'Your message';
    $('#send').textContent = m === 'enquiry' ? 'Review enquiry' : 'Review message';
    check('msg', true);
  };
  modes.forEach(b => b.onclick = () => setMode(b.dataset.mode));
  $$('.tray a, .top .btn, .hero .btn.green').forEach(a => a.addEventListener('click', () => setMode('enquiry')));
  const rules = {
    name: v => v ? '' : 'Enter your name.',
    phone: v => /^\+?\d{10,13}$/.test(v.replace(/[\s()-]/g, '')) ? '' : 'Enter a phone number with at least 10 digits.',
    email: v => !v || /^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter an email like name@company.com.',
    msg: v => v || mode === 'enquiry' ? '' : 'Enter your message.'
  };
  const check = (k, quiet) => {
    const f = form.elements[k], m = quiet ? '' : rules[k](f.value.trim());
    $(`#${k}-e`).textContent = m;
    f.setAttribute('aria-invalid', !!m);
    return !m;
  };
  Object.keys(rules).forEach(k => {
    form.elements[k].oninput = e => e.target.getAttribute('aria-invalid') === 'true' && check(k);
  });
  form.onsubmit = e => {
    e.preventDefault();
    const bad = Object.keys(rules).filter(k => !check(k));
    if (bad.length) return form.elements[bad[0]].focus();
    const enq = mode === 'enquiry', title = enq ? 'Product enquiry' : 'Message from website';
    const v = k => form.elements[k].value.trim();
    const text = [
      ['Name', v('name')], ['Company', v('company')], ['Phone', v('phone')], ['Email', v('email')],
      ['Products', enq && [...picked].join(', ')], ['Quantity', enq && v('qty')], ['Delivery city', enq && v('city')], [enq ? 'Details' : 'Message', v('msg')]
    ].filter(r => r[1]).map(r => r.join(': ')).join('\n');
    $('pre', done).textContent = text;
    $('#wa').href = `https://wa.me/${PHONE}?text=${encodeURIComponent(title + '\n' + text)}`;
    $('#mail').href = `mailto:${EMAIL}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  };
  $('#edit').onclick = () => { done.hidden = true; form.hidden = false; form.elements.name.focus(); };

  // map switcher
  const maps = $$('[data-map]');
  maps.forEach(b => b.onclick = () => {
    $('#map').src = b.dataset.map;
    $('#map').title = b.dataset.t;
    press(maps, b);
  });

  // photo viewer: steps through the visible photos of the same group
  const dlg = $('#zoom');
  let set = [], at = 0;
  const show = () => {
    const b = set[at], im = $('img', dlg);
    im.src = b.dataset.zoom;
    im.alt = b.dataset.cap;
    $('figcaption', dlg).textContent = b.dataset.cap;
    dlg.classList.toggle('small', !b.dataset.zoom.includes('plant-'));
  };
  const go = d => { at = (at + d + set.length) % set.length; show(); };
  $$('[data-zoom]').forEach(b => b.onclick = () => {
    set = $$('[data-zoom]', b.closest('section')).filter(x => x.offsetParent);
    at = set.indexOf(b);
    show();
    dlg.showModal();
  });
  dlg.onclick = e => {
    const b = e.target.closest('[data-go]');
    if (e.target === dlg || (b && b.dataset.go === '0')) return dlg.close();
    if (b) go(+b.dataset.go);
  };
  dlg.onkeydown = e => {
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  };
})();
