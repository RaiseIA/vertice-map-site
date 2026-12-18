/* Vértice Institute · comportamento do site
   Tudo aqui é melhoria: sem JavaScript o texto continua no HTML. */
{
  const d = document, root = d.documentElement;
  const CFG = window.VERTICE || {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cabeçalho com linha ao rolar
  const hd = d.querySelector('.hd');
  const onScroll = () => hd && hd.classList.toggle('on', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Menu móvel
  const mb = d.querySelector('.menu-b'), nav = d.getElementById('nav');
  if (mb && nav) {
    mb.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', open);
      mb.textContent = open ? 'Fechar' : 'Menu';
    });
    nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', false); mb.textContent = 'Menu'; } });
  }

  // Revelação suave
  const rv = d.querySelectorAll('.rv');
  if (calm || !('IntersectionObserver' in window)) rv.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(el => io.observe(el));
  }

  // Curvas do V que se desenham com a rolagem
  const draws = [...d.querySelectorAll('.curve path.draw')];
  draws.forEach(p => { const L = Math.ceil(p.getTotalLength()); p.style.setProperty('--len', L); p.dataset.len = L; if (calm) p.style.strokeDashoffset = 0; });
  const pins = [...d.querySelectorAll('.curve [data-at]')];
  if (!calm && draws.length) {
    const tick = () => {
      const vh = innerHeight;
      draws.forEach(p => {
        const box = p.closest('svg').getBoundingClientRect();
        const start = vh * (p.dataset.start ? +p.dataset.start : 0.9), span = box.height + vh * 0.35;
        let k = (start - box.top) / span; k = Math.max(0, Math.min(1, k));
        if (p.dataset.auto) k = Math.max(k, +p.dataset.auto);
        p.style.strokeDashoffset = (p.dataset.len * (1 - k)).toFixed(1);
        p.__k = k;
      });
      pins.forEach(pin => { const p = d.getElementById(pin.dataset.of); if (p) pin.style.opacity = (p.__k || 0) >= +pin.dataset.at ? 1 : 0; });
    };
    addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
  } else pins.forEach(pin => pin.style.opacity = 1);

  // Linha do tempo horizontal
  d.querySelectorAll('.tl').forEach(tl => {
    const sc = tl.querySelector('.tl-scroll'), bar = tl.querySelector('.tl-bar i');
    const step = dir => sc.scrollBy({ left: dir * (sc.querySelector('.tl-card').offsetWidth + 16), behavior: calm ? 'auto' : 'smooth' });
    tl.querySelector('[data-prev]')?.addEventListener('click', () => step(-1));
    tl.querySelector('[data-next]')?.addEventListener('click', () => step(1));
    sc.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    const upd = () => { const max = sc.scrollWidth - sc.clientWidth; const k = max > 0 ? sc.scrollLeft / max : 1; bar.style.width = (Math.max(.08, (sc.clientWidth / sc.scrollWidth)) * 100 + k * (100 - sc.clientWidth / sc.scrollWidth * 100)) + '%'; };
    sc.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  });

  // Formulários
  const send = async (data) => {
    if (window.fbq) try { fbq('track', 'Lead', { content_name: data.programa || data.tipo }); } catch (e) {}
    if (!CFG.formEndpoint) return true;
    try {
      const body = new URLSearchParams(data);
      await fetch(CFG.formEndpoint, { method: 'POST', mode: 'no-cors', body });
      return true;
    } catch (e) { return false; }
  };
  const collect = f => {
    const o = { origem: location.pathname, enviado_em: new Date().toLocaleString('pt-BR'), pagina: d.title };
    new FormData(f).forEach((v, k) => o[k] = v);
    const q = new URLSearchParams(location.search); ['utm_source', 'utm_medium', 'utm_campaign', 'origem'].forEach(k => q.get(k) && (o[k === 'origem' ? 'origem_link' : k] = q.get(k)));
    return o;
  };
  const check = f => {
    let ok = true;
    f.querySelectorAll('[required]').forEach(el => {
      const wrap = el.closest('.f'); const bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
      wrap && wrap.classList.toggle('bad', bad); if (bad && ok) { el.focus(); ok = false; }
    });
    return ok;
  };

  const lead = d.getElementById('lead');
  if (lead) {
    const pre = new URLSearchParams(location.search).get('programa');
    if (pre) { const r = lead.querySelector(`input[name=programa][value="${pre}"]`); if (r) r.checked = true; }
    const corp = () => lead.classList.toggle('is-corp', lead.querySelector('input[name=programa]:checked')?.value === 'Corporate');
    lead.addEventListener('change', corp); corp();
    lead.addEventListener('submit', async e => {
      e.preventDefault(); if (!check(lead)) return;
      const btn = lead.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Enviando...';
      await send({ tipo: 'conversa', ...collect(lead) });
      d.querySelector('.form-zone').classList.add('sent'); lead.reset();
      d.querySelector('.done')?.focus();
      btn.disabled = false; btn.textContent = 'Enviar e agendar a conversa';
    });
  }
  const inv = d.getElementById('convite');
  if (inv) inv.addEventListener('submit', async e => {
    e.preventDefault(); if (!check(inv)) return;
    await send({ tipo: 'convite', ...collect(inv) });
    inv.closest('.form-zone').classList.add('sent'); inv.reset();
  });
}
