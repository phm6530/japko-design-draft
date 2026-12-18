/* 시안 A — 미터기. 서버 없이 동작한다. 공용 로직은 ../shared/core.js (window.J) */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== 'undefined';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin);
  if (hasGsap) document.documentElement.style.scrollBehavior = 'auto'; // GSAP 이 스크롤을 맡는다

  // ---------------- 상태 ----------------
  let season = J.seasonOf(J.addDays(0)) === 'summer' ? 'summer' : 'winter';
  const st = J.defaultState();
  st.stops = [];
  st.courseId = null;
  let user = null;
  const SUMMER_DATE = (() => { const d = new Date(); const y = d.getMonth() >= 7 ? d.getFullYear() + 1 : d.getFullYear(); return `${y}-07-18`; })();
  // 겨울 사진이 있는 명소. 나머지는 여름에 찍은 사진이라 겨울에는 캡션으로 알린다.
  const WINTER_PHOTO = ['xmas', 'mild', 'pond', 'zoo', 'ningle'];

  const seasonSpots = () => J.SPOTS.filter((s) => s.season.includes(season));
  const imgOf = (s) => (season === 'winter' && s.imgWinter ? s.imgWinter : s.img);
  const capOf = (s) => `${s.name} · ${s.area}${season === 'winter' && !WINTER_PHOTO.includes(s.id) ? ' (사진은 여름 모습)' : ''}`;
const STAR = (on) => `<svg viewBox="0 0 24 24" class="${on ? '' : 'off'}" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>`;
  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------------- 숫자 굴리기 ----------------
  const shown = new Map();
  function rollTo(el, value) {
    const from = shown.has(el) ? shown.get(el) : value;
    shown.set(el, value);
    if (!hasGsap || reduce || from === value) { el.textContent = fmt(value); return; }
    const o = { v: from };
    gsap.to(o, { v: value, duration: .9, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } });
  }

  // ---------------- 첫 화면 배경 ----------------
  let onLayer = $('#layerA'), offLayer = $('#layerB'), drift;
  function startDrift(el) {
    if (!hasGsap || reduce) return;
    if (drift) drift.kill();
    // fromTo로 시작값을 다시 정하면 전환이 끝나는 순간 크기가 튄다. 지금 크기에서 그대로 이어 간다.
    drift = gsap.to(el, { scale: 1.14, xPercent: -2, duration: 20, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  let bgToken = 0, bgTl = null;
  // 배경 교체: 새 사진이 흐린 상태로 겹쳐 들어오며 또렷해지고, 이전 사진은 흐려지며 물러난다.
  // deep(계절 전환)이면 더 길고 깊게.
  function setBg(src, caption, deep) {
    const cap = $('#photoCap');
    const token = ++bgToken;
    if (onLayer.getAttribute('src') === src) { cap.textContent = caption; return; }
    offLayer.onload = null;
    offLayer.src = src;
    const show = () => {
      if (token !== bgToken) return; // 그 사이 다른 사진을 골랐으면 버린다
      const nextL = offLayer, prevL = onLayer;
      if (hasGsap && !reduce) {
        const d = deep ? 1.8 : 1.1;
        gsap.killTweensOf(nextL); if (drift) drift.kill();
        gsap.to(cap, { opacity: 0, y: -6, duration: .3, ease: 'power2.in', onComplete: () => { cap.textContent = caption; gsap.fromTo(cap, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .6, delay: d * .4, ease: 'power3.out' }); } });
        const cur = gsap.getProperty(prevL, 'scale') || 1.04;
        if (bgTl) { bgTl.kill(); bgTl = null; }
        gsap.set(prevL, { zIndex: 1, opacity: 1, filter: 'none' });
        gsap.set(nextL, { zIndex: 2, opacity: 0, scale: cur + (deep ? .1 : .05), xPercent: 0, filter: `blur(${deep ? 24 : 12}px)` });
        bgTl = gsap.timeline({ onComplete: () => { bgTl = null; gsap.set(prevL, { opacity: 0, filter: 'none', clearProps: 'zIndex' }); gsap.set(nextL, { clearProps: 'filter,zIndex' }); startDrift(nextL); } })
          .to(nextL, { opacity: 1, duration: d * .7, ease: 'power2.inOut' }, 0)
          .to(nextL, { filter: 'blur(0px)', scale: 1.04, duration: d, ease: 'power3.out' }, 0)
          .to(prevL, { filter: `blur(${deep ? 16 : 8}px)`, scale: cur + .04, duration: d * .7, ease: 'power2.in' }, 0);
      } else { cap.textContent = caption; nextL.style.opacity = 1; prevL.style.opacity = 0; }
      nextL.classList.add('is-on'); prevL.classList.remove('is-on');
      [onLayer, offLayer] = [offLayer, onLayer];
      if (!hasGsap || reduce) startDrift(onLayer);
    };
    offLayer.decode().then(show, show);
  }
  // 다른 계절 배경은 미리 받아 둬서 누르는 즉시 바뀌게
  [J.spot('tomita').img, '../images/tree-dusk-hero.jpg'].forEach((u) => { const i = new Image(); i.src = u; });

  // ---------------- 눈 / 꽃잎 ----------------
  const fx = (() => {
    const cv = $('#fx'), ctx = cv.getContext('2d');
    let w, h, parts = [], running = true, raf;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function seed() {
      const n = reduce ? 0 : Math.round(Math.min(160, w / 9));
      parts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: season === 'winter' ? 1 + Math.random() * 2.6 : 3 + Math.random() * 3, vy: .4 + Math.random() * 1.1, vx: -.3 + Math.random() * .6, a: Math.random() * 6.28, s: .01 + Math.random() * .02 }));
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.a += p.s; p.y += p.vy; p.x += p.vx + Math.sin(p.a) * .4;
        if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
        if (season === 'winter') { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }
        else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = 'rgba(176,140,230,.85)'; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .45, 0, 0, 6.28); ctx.fill(); ctx.restore(); }
      }
      if (running) raf = requestAnimationFrame(tick);
    }
    size(); seed(); if (parts.length) tick();
    window.addEventListener('resize', () => { size(); seed(); });
    new IntersectionObserver(([e]) => { running = e.isIntersecting && parts.length > 0; cancelAnimationFrame(raf); if (running) tick(); }).observe(cv);
    return { reseed: seed };
  })();

  // ---------------- 미터기 ----------------
  function renderMeter() {
    const q = J.quote(st);
    const on = st.stops.length > 0;
    rollTo($('#fareDigits'), q.fare);
    rollTo($('#dockFare'), q.fare);
    for (const el of [$('#sign'), $('#dockSign')]) { el.textContent = on ? '예약' : '빈차'; el.classList.toggle('on', on); }
    $('#mHours').textContent = q.hours + '시간';
    $('#carNormal').textContent = J.yen(J.RATE.normal * q.hours);
    $('#carJumbo').textContent = J.yen(J.RATE.jumbo * q.hours);
    $$('#rideCars button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.car === q.vehicleKey)));
    $('#dockMeta').textContent = `${q.hours}시간 · ${st.stops.length}곳`;
    $('#meterDep').textContent = `예약금 ${J.won(q.deposit)}`;
    $('#meterWhen').textContent = `${J.dateShort(st.date)} ${st.time} · ${st.pax}명`;
    const stops = on
      ? st.stops.map((id, i) => { const s = J.spot(id); return `<li class="via"><b>${i + 1}</b><span>${esc(s.name)}</span><small>${s.stay}분</small><button type="button" data-remove="${id}" aria-label="${esc(s.name)} 빼기">×</button></li>`; }).join('')
      : '<li class="empty">들를 곳을 담아 보세요</li>';
    $('#meterRoute').innerHTML = `<li>${esc(J.place(st.from).name)}</li>${stops}<li class="end">${esc(J.place(st.to).name)}</li>`;
  }
  function pulseMeter() {
    if (!hasGsap || reduce) return;
    gsap.fromTo('#meter', { scale: 1 }, { scale: 1.025, duration: .14, yoyo: true, repeat: 1, ease: 'power1.out' });
    gsap.fromTo('#meter .ride-fare', { color: getComputedStyle(document.body).getPropertyValue('--amber') }, { color: '#ffffff', duration: .9 });
  }

  function toggleStop(id, opts = {}) {
    const i = st.stops.indexOf(id);
    if (i >= 0) st.stops.splice(i, 1); else st.stops.push(id);
    st.hours = null; st.courseId = null;
    const s = J.spot(id);
    if (i < 0 && opts.bg !== false) setBg(imgOf(s), capOf(s));
    renderAll();
    if (i < 0) pulseMeter();
  }

  // ---------------- 첫 화면 명소 칩 ----------------
  // 계절마다 명소 수가 달라 칩 줄 수가 바뀐다. 첫 화면 글이 아래 기준이라 줄이 늘면 제목까지 밀려 올라가므로
  // 두 계절 중 더 많은 줄만큼 자리를 미리 잡아 둔다.
  function reserveChips() {
    const box = $('#heroChips'), probe = box.cloneNode(false);
    probe.removeAttribute('id'); probe.style.cssText = 'position:absolute;visibility:hidden;left:0;right:0;min-height:0';
    box.parentNode.appendChild(probe);
    probe.style.width = box.getBoundingClientRect().width + 'px';
    let h = 0;
    for (const se of ['winter', 'summer']) {
      probe.innerHTML = J.SPOTS.filter((x) => x.season.includes(se)).map((x) => `<button type="button" class="chip"><span class="thumb"><img alt=""></span>${esc(x.name)}</button>`).join('');
      h = Math.max(h, probe.getBoundingClientRect().height);
    }
    probe.remove();
    box.style.minHeight = h + 'px';
  }
  addEventListener('resize', () => reserveChips());
  function renderChips() {
    $('#heroChips').innerHTML = seasonSpots().map((s) => {
      const n = st.stops.indexOf(s.id);
      return `<button type="button" class="chip" data-spot="${s.id}" aria-haspopup="dialog" data-on="${n >= 0}"><span class="thumb"><img src="${imgOf(s)}" alt="" loading="lazy"><span class="n" aria-hidden="true">${n >= 0 ? n + 1 : ''}</span></span>${esc(s.name)}</button>`;
    }).join('');
  }

  // ---------------- 명소 가로 스크롤 ----------------
  let stopsCtx;
  function renderStops() {
    $('#stopsTrack').innerHTML = seasonSpots().map((s) => {
      const on = st.stops.includes(s.id);
      const photoNote = season === 'winter' && !WINTER_PHOTO.includes(s.id) ? ' · 사진은 여름 모습' : '';
      return `<article class="stop" aria-labelledby="st-${s.id}">
        <img src="${imgOf(s)}" alt="${esc(s.alt)}" loading="lazy">
        <div class="stop-body">
          <h3 id="st-${s.id}">${esc(s.name)}</h3>
          <p class="stop-meta">${esc(s.area)} · 머무는 시간 ${s.stay}분${photoNote}</p>
          <p class="stop-tip">${esc(s.tip)}</p>
          <button type="button" class="btn-amber add" data-stop="${s.id}" aria-pressed="${on}">${on ? '코스에 담았어요' : '코스에 담기'}</button>
        </div>
      </article>`;
    }).join('');
  }
  function buildStopsScroll() {
    if (!hasGsap) return;
    if (stopsCtx) stopsCtx.revert();
    stopsCtx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 721px) and (prefers-reduced-motion: no-preference)', () => {
        const track = $('#stopsTrack');
        const dist = () => track.scrollWidth - window.innerWidth;
        const tween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#stopsPin', pin: true, scrub: .8, start: 'top top', end: () => '+=' + dist() * .6, invalidateOnRefresh: true } });
        $$('.stop', track).forEach((card, i) => {
          gsap.fromTo($('img', card), { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
          if (i > 0) gsap.from($('h3', card), { yPercent: 40, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 70%' } });
          // 오른쪽에서 들어오는 카드의 글은 자리를 잡은 뒤에 나타난다
          if (i > 0) gsap.fromTo($$('.stop-meta, .stop-tip, .add', card), { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 88%', end: 'left 45%', scrub: true } });
          // 화면 왼쪽으로 빠져나가는 카드의 글은 먼저 사라진다
          gsap.to($('.stop-body', card), { opacity: 0, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 2%', end: 'left -1%', scrub: true } });
        });
      });
      mm.add('(max-width: 720px) and (prefers-reduced-motion: no-preference)', () => {
        $$('.stop').forEach((card) => {
          gsap.fromTo($('img', card), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: card, scrub: true } });
        });
      });
    });
    ScrollTrigger.refresh();
  }

  // ---------------- 추천 코스 ----------------
  function renderCourses() {
    const list = J.COURSES.filter((c) => c.season.includes(season));
    const used = new Set();
    $('#courseList').innerHTML = list.map((c, i) => {
      const first = J.spot(c.stops.find((id) => !used.has(imgOf(J.spot(id)))) || c.stops[0]); used.add(imgOf(first));
      const names = c.stops.map((id) => esc(J.spot(id).name));
      return `<li class="cc${i === 0 ? ' on' : ''}" data-i="${i}">
        <img src="${imgOf(first)}" alt="${esc(first.alt)}" loading="lazy">
        <div class="cc-top"><span class="cc-tag">${c.hours}시간 · ${c.stops.length}곳</span><span class="cc-fare">${J.yen(J.RATE.normal * c.hours)}</span></div>
        <p class="cc-vt" aria-hidden="true">${esc(c.name)}</p>
        <div class="cc-body"><h3>${esc(c.name)}</h3>
          <div class="cc-more"><p class="cc-meta">${c.hours}시간 · ${c.stops.length}곳 · 일반 택시 ${J.yen(J.RATE.normal * c.hours)}</p><p>${esc(c.line)}</p><p class="cc-path">${esc(J.place(c.from).name)} → ${names.join(' → ')} → ${esc(J.place(c.to).name)}</p>
          <button type="button" class="btn-amber" data-course-view="${c.id}">코스 자세히 보기</button></div></div>
      </li>`;
    }).join('');
    courseCur = 0;
  }
  // 코스 카드: 올리거나 누르면 펼쳐지고, 화면에 있는 동안 천천히 돌아간다
  let courseCur = 0, courseHold = false, courseSeen = false;
  const setCourse = (i) => { courseCur = i; $$('#courseList .cc').forEach((li, k) => li.classList.toggle('on', k === i)); };
  (function courseCards() {
    const list = $('#courseList');
    list.addEventListener('mouseover', (e) => { const li = e.target.closest('.cc'); if (li && matchMedia('(hover: hover) and (min-width: 1025px)').matches) setCourse(+li.dataset.i); });
    list.addEventListener('click', (e) => { const li = e.target.closest('.cc'); if (li && !e.target.closest('button')) { setCourse(+li.dataset.i); const b = li.querySelector('[data-course-view]'); if (b) openCourse(b.dataset.courseView, b); } });
    list.addEventListener('focusin', (e) => { const li = e.target.closest('.cc'); courseHold = true; if (li) setCourse(+li.dataset.i); });
    list.addEventListener('focusout', () => { courseHold = false; });
    list.addEventListener('mouseenter', () => { courseHold = true; }); list.addEventListener('mouseleave', () => { courseHold = false; });
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { courseSeen = e.isIntersecting; }, { threshold: .5 }).observe(list);
      setInterval(() => { const n = $$('#courseList .cc').length; if (courseSeen && !courseHold && innerWidth > 1024 && n) setCourse((courseCur + 1) % n); }, 3600);
    }
  })();
  function loadCourse(id) {
    const c = J.course(id);
    st.stops = c.stops.slice(); st.from = c.from; st.to = c.to; st.hours = c.hours; st.courseId = c.id;
    const s = J.spot(c.stops[0]); setBg(imgOf(s), capOf(s));
    renderAll(); pulseMeter(); openBooking(0);
  }

  // ---------------- 요금 계산기 ----------------
  const calc = { v: 'normal', h: 3 };
  function renderCalc() {
    const rate = J.RATE[calc.v];
    $('#rLine').textContent = `${J.yen(rate)} × ${calc.h}시간`;
    rollTo($('#calcTotal'), rate * calc.h);
    $$('#calcVehicle button').forEach((b) => { const on = b.dataset.v === calc.v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    $('#calcHours b').textContent = calc.h;
    const r = $('#calcRange'); r.value = calc.h;
    r.style.setProperty('--p', ((calc.h - 2) / 8 * 100) + '%');
    r.setAttribute('aria-valuetext', `${calc.h}시간`);
  }
  $('#calcVehicle').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { calc.v = b.dataset.v; renderCalc(); } });
  $('#calcVehicle').addEventListener('keydown', (e) => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }; if (!(e.key in keys)) return;
    e.preventDefault(); const vs = ['normal', 'jumbo', 'fourwd'];
    calc.v = vs[(vs.indexOf(calc.v) + keys[e.key] + 3) % 3]; renderCalc(); $(`#calcVehicle [data-v="${calc.v}"]`).focus();
  });
  $('#calcRange').addEventListener('input', (e) => {
    const h = +e.target.value; if (h === calc.h) return; const d = h > calc.h ? 1 : -1; calc.h = h; renderCalc();
    if (hasGsap && !reduce) gsap.fromTo('#calcHours b', { yPercent: d * 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .25, ease: 'power3.out' });
  });
  // 예약은 첫 화면 한 곳에서만 시작한다. 요금 영역은 그리로 안내만 한다.
  $('[data-to-hero]').addEventListener('click', () => {
    const go = () => { const c = $('#heroChips .chip'); if (c) c.focus(); };
    if (hasGsap && !reduce) gsap.to(window, { scrollTo: { y: 0 }, duration: 1, ease: 'power3.inOut', onComplete: go });
    else { window.scrollTo(0, 0); go(); }
  });

  // ---------------- 후기, FAQ ----------------
  // 후기 흐름: 마우스를 올려도 멈추지 않고 천천히 흐른다
  (function slowOnHover() {
    const wall = $('.rv-wall'); if (!wall) return;
    const rate = { v: 1 };
    const apply = () => wall.querySelectorAll('.rv-track').forEach((t) => t.getAnimations().forEach((a) => { a.playbackRate = rate.v; }));
    const to = (v) => { if (hasGsap) gsap.to(rate, { v, duration: .8, ease: 'power2.out', onUpdate: apply, overwrite: true }); else { rate.v = v; apply(); } };
    wall.addEventListener('mouseenter', () => to(.3));
    wall.addEventListener('mouseleave', () => to(1));
  })();
  (function reviewWall() {
    const card = (r) => {
      const c = J.COURSES.find((x) => x.name === r.course); const sp = c ? J.spot(c.stops[0]) : null;
      return `<figure class="rv">${sp ? `<img src="${sp.img}" alt="" loading="lazy">` : ''}<div>
        <blockquote>${esc(r.text)}</blockquote>
        <figcaption><strong>${esc(r.who)}</strong> · ${esc(r.course)} · ${esc(r.when)} <span class="rv-star" role="img" aria-label="별점 5점 만점에 ${r.stars}점">${STAR(true)}${r.stars}.0</span></figcaption></div></figure>`;
    };
    const all = J.SAMPLE_REVIEWS, half = Math.ceil(all.length / 2);
    const rows = [all.slice(0, half), all.slice(half)];
    // 끊김 없이 흐르도록 같은 줄을 두 번 이어 붙이고, 복제본은 읽기 도구에서 숨긴다
    $('#reviewList').innerHTML = rows.map((r, i) => `<div class="rv-lane${i % 2 ? ' rev' : ''}"><div class="rv-track">
      <div class="rv-set">${r.concat(r).map(card).join('')}</div><div class="rv-set" aria-hidden="true">${r.concat(r).map(card).join('')}</div></div></div>`).join('');
  })();
  // 자주 묻는 질문: 왼쪽 분류 목록, 오른쪽 그 분류의 문답 (분류는 실제 사이트의 네 가지)
  const FAQ_DESC = { pricing: '시간당 요금, 예약금, 결제 방법', booking: '예약 방법, 날짜 변경, 환불', conditions: '출발·도착지, 늦을 때', vehicle: '인원, 캐리어, 겨울 차량, 언어' };
  const faqTabs = J.FAQ_GROUPS;
  let faqCur = faqTabs[0].id;
  function renderFaq(animate) {
    $('#faqTabs').innerHTML = faqTabs.map((g) => `<button type="button" role="tab" id="faqTab-${g.id}" data-faq="${g.id}" aria-selected="${g.id === faqCur}" aria-controls="faqPanel" tabindex="${g.id === faqCur ? 0 : -1}"><span class="qc-t">${g.title}</span><span class="qc-d">${FAQ_DESC[g.id] || ''}</span><svg class="qc-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`).join('');
    const g = faqTabs.find((x) => x.id === faqCur);
    $('#faqPanel').setAttribute('aria-labelledby', `faqTab-${g.id}`);
    $('#faqList').innerHTML = g.items.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
    if (animate && hasGsap && !reduce) gsap.fromTo('#faqList details', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .4, stagger: .05, ease: 'power2.out' });
  }
  $('#faqTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-faq]'); if (!b || b.dataset.faq === faqCur) return; faqCur = b.dataset.faq; renderFaq(true); });
  $('#faqTabs').addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
    const i = (faqTabs.findIndex((x) => x.id === faqCur) + d + faqTabs.length) % faqTabs.length; faqCur = faqTabs[i].id; renderFaq(true); $(`[data-faq="${faqCur}"]`).focus();
  });
  renderFaq();


  // ---------------- 계절 ----------------
  function setSeason(next, origin) {
    if (next === season) return;
    season = next;
    st.date = season === 'summer' ? SUMMER_DATE : J.addDays(7);
    st.stops = st.stops.filter((id) => J.spot(id).season.includes(season));
    $$('.season button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.season === season)));
    $('.season').dataset.on = season;
    document.body.dataset.season = season;
    if (season === 'summer') { const hero = J.spot('tomita'); setBg(imgOf(hero), capOf(hero), true); }
    else setBg('../images/tree-dusk-hero.jpg', '해 질 녘 크리스마스 나무 · 비에이 언덕', true);
    if (hasGsap && !reduce) gsap.timeline().to('#fx', { opacity: 0, duration: .5, ease: 'power2.in', onComplete: fx.reseed }).to('#fx', { opacity: 1, duration: 1.2, ease: 'power2.out' }, '+=.5'); else fx.reseed();
    // 아래 구간을 다시 그리면 고정 스크롤 구간이 다시 계산되며 문서 높이가 잠깐 바뀐다. 보던 위치를 지킨다.
    const y = window.scrollY;
    const html = document.documentElement, prev = html.style.scrollBehavior; html.style.scrollBehavior = 'auto';
    renderStops(); renderCourses(); renderAll(); buildStopsScroll();
    if (hasGsap) ScrollTrigger.refresh();
    if (hasGsap && !reduce) gsap.fromTo('#heroChips .chip', { opacity: 0, y: 10, filter: 'blur(4px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, stagger: .035, delay: .35, ease: 'power3.out', clearProps: 'filter' });
    window.scrollTo(0, y); requestAnimationFrame(() => { window.scrollTo(0, y); html.style.scrollBehavior = prev; });
  }
  $$('.season button').forEach((b) => b.addEventListener('click', (e) => { const r = b.getBoundingClientRect(); setSeason(b.dataset.season, e.detail ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }));

  function renderAll() {
    renderMeter(); renderChips();
    $$('.stop .add').forEach((b) => { const on = st.stops.includes(b.dataset.stop); b.setAttribute('aria-pressed', on); b.textContent = on ? '코스에 담았어요' : '코스에 담기'; });
    if ($('#booking').open) renderBooking();
  }

  // 클릭 위임
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-spot],[data-car],[data-stop],[data-remove],[data-course-view],[data-course],[data-open],[data-close],[data-close-chat]');
    if (!t) return;
    if (t.dataset.spot) { openSpot(t.dataset.spot, t); return; }
    if (t.dataset.car) { st.wantJumbo = t.dataset.car === 'jumbo'; if (!st.wantJumbo) { st.luggage = false; st.pax = Math.min(st.pax, 4); } renderAll(); return; }
    if (t.dataset.stop) toggleStop(t.dataset.stop, { bg: !!t.closest('.hero') });
    else if (t.dataset.remove) toggleStop(t.dataset.remove);
    else if (t.dataset.courseView) { if (t.closest('#spot')) setTimeout(() => openCourse(t.dataset.courseView), 340); else openCourse(t.dataset.courseView, t); }
    else if (t.dataset.course) loadCourse(t.dataset.course);
    else if (t.dataset.open) { ask0 = t.dataset.ask || null; open(t.dataset.open); ask0 = null; }
    else if (t.hasAttribute('data-close')) close(t.closest('dialog'));
    else if (t.hasAttribute('data-close-chat')) closeChat();
  });

  // ---------------- 시트 열고 닫기 ----------------
  let ask0 = null;
  function open(name) {
    if (name === 'chat') return openChat(ask0);
    if (name === 'booking') return openBooking();
    if (name === 'lookup') { lk.view = 'form'; renderLookup(); }
    showDialog($('#' + name));
  }
  function showDialog(d) {
    if (d.open) return;
    d.showModal();
    if (hasGsap && !reduce) {
      if (d.classList.contains('sheet')) gsap.fromTo(d, { xPercent: 100 }, { xPercent: 0, duration: .5, ease: 'power3.out' });
      else gsap.fromTo(d, { scale: .92, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, ease: 'power2.out' });
    }
  }
  function close(d) {
    if (!d) return;
    if (hasGsap && !reduce && d.classList.contains('sheet')) gsap.to(d, { xPercent: 100, duration: .35, ease: 'power2.in', onComplete: () => { d.close(); gsap.set(d, { xPercent: 0 }); } });
    else d.close();
  }
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) close(d); }));

  // ---------------- 명소 정보 창 ----------------
  const spotDlg = $('#spot');
  let spotId = null, spotFrom = null;
  function renderSpot() {
    const sp = J.spot(spotId), on = st.stops.includes(spotId);
    const ss = sp.season.filter((x) => x !== 'all');
    $('#spotImg').src = imgOf(sp); $('#spotImg').alt = sp.alt;
    $('#spotSeason').textContent = ss.length > 1 ? '겨울 · 여름' : ss[0] === 'winter' ? '겨울에 좋아요' : '여름에 좋아요';
    $('#spotTitle').textContent = sp.name;
    $('#spotArea').textContent = sp.area;
    $('#spotAbout').textContent = sp.about || sp.alt;
    $('#spotStay').textContent = `약 ${sp.stay}분 머물러요`;
    $('#spotTip').textContent = sp.tip;
    const courses = J.COURSES.filter((c) => (c.stops || []).includes(spotId));
    $('#spotCoursesWrap').hidden = !courses.length;
    $('#spotCourses').innerHTML = courses.map((c) => `<button type="button" data-course-view="${c.id}" data-close-spot>${esc(c.name)}<small>${c.hours}시간</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`).join('');
    const add = $('#spotAdd');
    add.textContent = on ? `코스에서 빼기 · 지금 ${st.stops.indexOf(spotId) + 1}번째` : '코스에 담기';
    add.classList.toggle('is-on', on);
  }
  function openSpot(id, from) {
    spotId = id; spotFrom = from || null;
    const sp = J.spot(id);
    setBg(imgOf(sp), capOf(sp));
    renderSpot();
    spotDlg.showModal();
    if (hasGsap && !reduce) {
      gsap.fromTo(spotDlg, { y: 40, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .55, ease: 'power3.out' });
      gsap.fromTo('#spot .sp-body > *, #spot .sp-foot', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .045, delay: .12, ease: 'power3.out' });
      gsap.fromTo('#spotImg', { scale: 1.12 }, { scale: 1, duration: 1.1, ease: 'power3.out' });
    }
  }
  function closeSpot() {
    if (!spotDlg.open) return;
    const done = () => { spotDlg.close(); gsap.set && hasGsap && gsap.set(spotDlg, { clearProps: 'all' }); if (spotFrom && document.contains(spotFrom)) spotFrom.focus(); };
    if (hasGsap && !reduce) { spotDlg.classList.add('closing'); gsap.to(spotDlg, { y: 24, scale: .97, opacity: 0, duration: .3, ease: 'power2.in', onComplete: () => { spotDlg.classList.remove('closing'); done(); } }); }
    else done();
  }
  $('#spotAdd').addEventListener('click', () => {
    const wasOn = st.stops.includes(spotId);
    toggleStop(spotId, { bg: false });
    renderSpot();
    if (!wasOn) setTimeout(closeSpot, 450);
  });
  spotDlg.addEventListener('click', (e) => {
    if (e.target === spotDlg || e.target.closest('[data-spot-close]')) { closeSpot(); return; }
    if (e.target.closest('[data-close-spot]')) closeSpot();
  });
  spotDlg.addEventListener('cancel', (e) => { e.preventDefault(); closeSpot(); });

  // ---------------- 코스 상세 창 ----------------
  const cdDlg = $('#courseDlg');
  let cdId = null, cdFrom = null;
  const PIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.5s5-4.6 5-8.5a5 5 0 0 0-10 0c0 3.9 5 8.5 5 8.5z"/><circle cx="8" cy="6" r="1.8"/></svg>';
  const CLOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.6V8l2.4 1.6"/></svg>';
  const FLAG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 14.5V2.5M3.5 3h8l-1.6 3 1.6 3h-8"/></svg>';
  let cdSel = 0;
  function showCdSpot(sp, anim) {
    const img = $('#cdImg'), cap = $('.cd-cap');
    const set = () => { img.src = imgOf(sp); img.alt = sp.alt; $('#cdCapName').textContent = sp.name; $('#cdCapMeta').textContent = `${sp.area} · 약 ${sp.stay}분`; $('#cdCapText').textContent = sp.about || sp.alt; };
    if (!anim || !hasGsap || reduce) { set(); return; }
    gsap.killTweensOf([img, cap]);
    gsap.to([img, cap], { opacity: 0, duration: .2, ease: 'power1.in', onComplete: () => {
      set();
      gsap.fromTo(img, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: .6, ease: 'power3.out' });
      gsap.fromTo(cap, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, delay: .1, ease: 'power3.out' });
    } });
  }
  function renderCourse() {
    const c = J.course(cdId), stops = c.stops.map(J.spot), from = J.place(c.from), to = J.place(c.to);
    cdSel = 0; showCdSpot(stops[0], false);
    $('#cdTag').textContent = c.season.length > 1 ? '겨울 · 여름' : c.season[0] === 'winter' ? '겨울 코스' : '여름 코스';
    $('#cdTitle').textContent = c.name;
    $('#cdLine').textContent = c.line;
    $('#cdFareBig').textContent = J.yen(J.RATE.normal * c.hours).replace('엔', '');
    $('#cdFareSub').textContent = `일반 택시 ${c.hours}시간 기준 · ${J.place(c.from).name} 출발`;
    $('#cdCount').textContent = `${stops.length}곳`;
    $('#cdPlan').innerHTML = stops.map((sp, i) => `<li><button type="button" data-cd-spot="${sp.id}" aria-pressed="${i === 0}"><img src="${imgOf(sp)}" alt="" loading="lazy"><span><b>${esc(sp.name)}</b><small>${esc(sp.area)} · 약 ${sp.stay}분</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>`).join('');
    $('#cdFare').textContent = J.yen(J.RATE.normal * c.hours);
    $('#cdFootSub').textContent = `${c.hours}시간 · 일반 택시`;
  }
  function openCourse(id, from) {
    cdId = id; cdFrom = from || null;
    renderCourse();
    cdDlg.showModal(); cdDlg.focus();
    cdDlg.querySelector('.sp-scroll').scrollTop = 0;
    if (hasGsap && !reduce) {
      gsap.fromTo(cdDlg, { y: 40, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .55, ease: 'power3.out' });
      gsap.fromTo('#cdImg', { scale: 1.12 }, { scale: 1, duration: 1.1, ease: 'power3.out', stagger: .06 });
      gsap.fromTo('#courseDlg .sp-body > *:not(.cd-plan), #courseDlg .cd-plan > li, #courseDlg .sp-foot', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .04, delay: .12, ease: 'power3.out' });
    }
  }
  function closeCourse(after) {
    if (!cdDlg.open) return;
    const done = () => { cdDlg.close(); if (hasGsap) gsap.set(cdDlg, { clearProps: 'all' }); if (after) after(); else if (cdFrom && document.contains(cdFrom)) cdFrom.focus(); };
    if (hasGsap && !reduce) { cdDlg.classList.add('closing'); gsap.to(cdDlg, { y: 24, scale: .97, opacity: 0, duration: .3, ease: 'power2.in', onComplete: () => { cdDlg.classList.remove('closing'); done(); } }); }
    else done();
  }
  $('#cdStart').addEventListener('click', () => { const id = cdId; closeCourse(() => loadCourse(id)); });
  cdDlg.addEventListener('click', (e) => {
    if (e.target === cdDlg || e.target.closest('[data-cd-close]')) { closeCourse(); return; }
    const sp = e.target.closest('[data-cd-spot]');
    if (sp && sp.getAttribute('aria-pressed') !== 'true') { $$('#cdPlan [data-cd-spot]').forEach((b) => b.setAttribute('aria-pressed', b === sp)); showCdSpot(J.spot(sp.dataset.cdSpot), true); }
  });
  cdDlg.addEventListener('cancel', (e) => { e.preventDefault(); closeCourse(); });

  // ---------------- 예약 ----------------
  const bk = { step: 0, pay: 'bank', orderNo: '', agree: false, done: null, pick: null };
  function openBooking(step) {
    bk.step = typeof step === 'number' ? step : 0; bk.done = null;
    if (user && !st.name) { st.name = user.name; st.phone = user.phone; }
    renderBooking(); showDialog($('#booking'));
  }
  const TIMES = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00'];
  const hard = () => J.problems(st).filter((p) => !p.soft);

  function stepRoute() {
    const rest = J.SPOTS.filter((s) => !st.stops.includes(s.id) && s.season.includes(season));
    const ps = J.problems(st);
    const pick = (key) => bk.pick !== key ? '' : `<li class="rt-pick"><div class="opts" role="radiogroup" aria-label="${key === 'from' ? '출발' : '도착'} 장소">${J.PLACES.map((p) => `<button type="button" class="opt" role="radio" data-set="${key}" data-val="${p.id}" aria-checked="${st[key] === p.id}">${esc(p.name)}</button>`).join('')}</div></li>`;
    const endRow = (key, label) => `<li class="rt-row rt-end"><span class="pin end" aria-hidden="true"></span>
      <button type="button" class="rt-place" data-pick="${key}" aria-expanded="${bk.pick === key}"><small>${label}</small><strong>${esc(J.place(st[key]).name)}</strong><span class="rt-change">변경</span></button></li>`;
    return `
      <div class="rt-map">${J.routeSVG(st, { w: 480, h: 190, accent: '#ffb020', labels: false })}</div>
      <ol class="rt" aria-label="경로">
        ${endRow('from', '출발')}${pick('from')}
        ${st.stops.map((id, i) => { const s = J.spot(id); return `<li class="rt-row rt-stop" data-i="${i}"><span class="pin" aria-hidden="true">${i + 1}</span>
          <img src="${imgOf(s)}" alt="" loading="lazy"><span class="rt-name"><strong>${esc(s.name)}</strong><small>${esc(s.area)} · ${s.stay}분</small></span>
          <button type="button" class="rt-x" data-remove-b="${id}" aria-label="${esc(s.name)} 빼기">×</button>
          <button type="button" class="rt-handle" data-handle="${i}" aria-label="${esc(s.name)} 순서 바꾸기. 위아래 화살표로 옮겨요"><span></span></button></li>`; }).join('')}
        <li class="rt-row rt-add"><span class="pin add" aria-hidden="true">+</span><button type="button" class="rt-place" data-jump="sug"><strong>${st.stops.length ? '들를 곳 더하기' : '들를 곳 담기'}</strong>${st.stops.length ? '' : '<small>비워 두고 현지에서 기사님께 말해도 돼요</small>'}</button></li>
        ${endRow('to', '도착')}${pick('to')}
      </ol>
      ${ps.map((p) => `<p class="warn" role="alert">${esc(p.msg)}</p>`).join('')}
      <h3 class="f-label" id="sugTitle">이 계절에 들르기 좋은 곳</h3>
      <ul class="sug" id="sug" aria-labelledby="sugTitle">${rest.map((s) => `<li><button type="button" class="sug-card" data-add="${s.id}" aria-label="${esc(s.name)} 담기">
        <img src="${imgOf(s)}" alt="" loading="lazy"><span class="sug-plus" aria-hidden="true">+</span><strong>${esc(s.name)}</strong><small>${esc(s.area)} · ${s.stay}분</small></button></li>`).join('') || '<li class="f-hint">이 계절 명소를 모두 담았어요.</li>'}</ul>`;
  }
  function stepSchedule() {
    const q = J.quote(st);
    const est = J.estimateHours(st);
    const chipsD = [['내일', 1], ['모레', 2], ['다음 주', 7], ['2주 뒤', 14]];
    return `
      <label class="f-label" for="bkDate">날짜</label>
      <input class="input" type="date" id="bkDate" value="${st.date}" min="${J.addDays(0)}">
      <p class="f-hint">${J.dateLabel(st.date)} · ${J.relLabel(st.date)}${q.lastMinute ? ' · 임박 예약이라 예약금이 20,000원이에요' : ''}</p>
      <div class="opts" style="margin-top:10px">${chipsD.map(([l, n]) => `<button type="button" class="opt" data-date="${J.addDays(n)}" aria-pressed="${st.date === J.addDays(n)}">${l}</button>`).join('')}</div>
      <span class="f-label">시작 시간</span>
      <div class="opts">${TIMES.map((t) => `<button type="button" class="opt" data-time="${t}" aria-pressed="${st.time === t}">${t}</button>`).join('')}</div>
      <span class="f-label">인원</span>
      <div class="stepper"><button type="button" data-pax="-1" aria-label="한 명 줄이기">−</button><output>${st.pax}명</output><button type="button" data-pax="1" aria-label="한 명 늘리기">+</button></div>
      <span class="f-label">캐리어</span>
      <div class="opts"><button type="button" class="opt" data-lug="0" aria-pressed="${!st.luggage}">없어요</button><button type="button" class="opt" data-lug="1" aria-pressed="${st.luggage}">있어요</button></div>
      <span class="f-label">이용 시간</span>
      <div class="stepper"><button type="button" data-hours="-1" aria-label="한 시간 줄이기">−</button><output>${q.hours}시간</output><button type="button" data-hours="1" aria-label="한 시간 늘리기">+</button></div>
      <p class="f-hint">고른 명소로 계산하면 약 ${est}시간이에요${st.hours && st.hours !== est ? ` · <button type="button" class="link-btn" data-hours="reset">${est}시간으로 되돌리기</button>` : ''}. 현지에서 1시간씩 더 쓸 수 있어요.</p>
      <div class="quote"><div class="big"><span class="digits">${fmt(q.fare)}</span><strong>엔</strong></div>
        <p>${q.vehicle.name} 시간당 ${J.yen(q.rate)} × ${q.hours}시간 · 당일 기사님께 현금</p>
        <p>예약할 때 내는 돈: 예약금 ${J.won(q.deposit)}</p></div>
      ${q.jumboNote ? `<p class="warn">${esc(q.jumboNote)}</p>` : ''}`;
  }
  function stepContact() {
    return `
      ${user ? `<p class="ok">${esc(user.name)}님 카카오 계정 정보로 채웠어요.</p>` : `<button type="button" class="btn-kakao" data-open="login">카카오로 로그인하고 자동 입력</button>`}
      <label class="f-label" for="bkName">예약자 이름</label>
      <input class="input" id="bkName" value="${esc(st.name)}" autocomplete="name" placeholder="여권 영문 이름도 괜찮아요">
      <label class="f-label" for="bkPhone">연락처</label>
      <input class="input" id="bkPhone" value="${esc(st.phone)}" type="tel" autocomplete="tel" placeholder="010-0000-0000" aria-describedby="phoneHint">
      <p class="f-hint" id="phoneHint">확정 안내와 예약 조회에 써요.</p>
      <label class="f-label" for="bkReq">기사님께 전할 말 (선택)</label>
      <textarea class="input" id="bkReq" placeholder="숙소 주소, 유아 동반, 꼭 들르고 싶은 곳 등">${esc(st.request)}</textarea>`;
  }
  function stepPay() {
    const q = J.quote(st);
    const rows = [
      ['날짜', `${J.dateLabel(st.date)} ${st.time}`], ['경로', `${J.place(st.from).name} → ${st.stops.map((id) => J.spot(id).name).join(' → ') || '현지에서 정하기'} → ${J.place(st.to).name}`],
      ['인원', `${st.pax}명${st.luggage ? ' · 캐리어' : ''}`], ['차량', q.vehicle.name], ['예상 택시 요금', `${J.yen(q.fare)} (당일 현금)`], ['예약자', `${st.name} · ${st.phone}`],
    ];
    return `
      <dl class="summary">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <span class="f-label">예약금 ${J.won(q.deposit)} 결제 방법</span>
      <div class="pay" role="radiogroup" aria-label="결제 방법">
        <button type="button" role="radio" data-pay="bank" aria-checked="${bk.pay === 'bank'}"><strong>계좌이체</strong><span>예약 후 안내하는 계좌로 입금. 입금을 확인하면 배차를 시작해요.</span></button>
        <button type="button" role="radio" data-pay="naver" aria-checked="${bk.pay === 'naver'}"><strong>네이버 스마트스토어</strong><span>스토어에서 결제하고 주문번호를 적으면 자동으로 대조해요.</span></button>
      </div>
      ${bk.pay === 'naver' ? `<label class="f-label" for="bkOrder">스마트스토어 주문번호 (선택)</label><input class="input" id="bkOrder" value="${esc(bk.orderNo)}" inputmode="numeric" placeholder="2026121812345678">` : `<p class="ok">시안: 실제 계좌 정보(은행·계좌번호·예금주)가 여기에 들어가요.</p>`}
      <label class="f-label" style="display:flex;gap:10px;align-items:flex-start;font-weight:600"><input type="checkbox" id="bkAgree" ${bk.agree ? 'checked' : ''} style="width:22px;height:22px;margin-top:2px"> 투어 5일 전까지 취소하면 예약금 전액 환불, 그 이후에는 환불되지 않는다는 데 동의해요.</label>`;
  }
  function stepDone() {
    const r = bk.done; const idx = J.stageIndex(r.stage);
    return `
      <p class="ok">예약 요청을 받았어요. 확인되는 대로 ${esc(r.phone)}로 알려 드릴게요.</p>
      <p class="f-label">예약 번호</p><p class="done-code">${r.code}</p>
      <ol class="timeline">${J.STAGES.slice(0, 4).map((s, i) => `<li class="${i < idx ? 'past' : i === idx ? 'now' : ''}"><strong>${s.label}</strong><span>${s.detail}</span></li>`).join('')}</ol>`;
  }

  function renderBooking() {
    const steps = [stepRoute, stepSchedule, stepContact, stepPay];
    const body = $('#bkBody'), foot = $('#bkFoot');
    const keepScroll = body.scrollTop;
    $$('#bkSteps li').forEach((li, i) => { li.className = bk.done ? 'done' : i < bk.step ? 'done' : i === bk.step ? 'on' : ''; });
    if (bk.done) {
      body.innerHTML = stepDone();
      foot.innerHTML = `<button type="button" class="btn-plain" data-close>닫기</button><span class="sum"></span><button type="button" class="btn-amber" id="bkLookup">예약 조회에서 보기</button>`;
      $('#bkLookup').onclick = () => { close($('#booking')); setTimeout(() => { lk.view = 'detail'; lk.res = bk.done; renderLookup(); showDialog($('#lookup')); }, 380); };
      return;
    }
    body.innerHTML = steps[bk.step]();
    body.scrollTop = keepScroll;
    const q = J.quote(st);
    const canNext = bk.step === 0 ? hard().length === 0 : bk.step === 2 ? st.name.trim() && st.phone.replace(/\D/g, '').length >= 9 : bk.step === 3 ? bk.agree : true;
    foot.innerHTML = `${bk.step > 0 ? '<button type="button" class="btn-plain" id="bkPrev">이전</button>' : ''}
      <p class="sum">예상 ${q.hours}시간 · ${q.vehicle.name}<strong>${J.yen(q.fare)}</strong></p>
      <button type="button" class="btn-amber" id="bkNext" ${canNext ? '' : 'disabled'}>${bk.step === 3 ? `예약금 ${J.won(q.deposit)} 요청` : '다음'}</button>`;
    const prev = $('#bkPrev'); if (prev) prev.onclick = () => { bk.step--; body.scrollTop = 0; renderBooking(); };
    $('#bkNext').onclick = () => {
      if (bk.step < 3) { bk.step++; body.scrollTop = 0; renderBooking(); return; }
      bk.done = J.createReservation(st, bk.pay === 'naver' && bk.orderNo ? 'naver' : 'bank');
      renderBooking();
      if (hasGsap && !reduce) gsap.from('.done-code', { y: 20, opacity: 0, duration: .6, ease: 'power3.out' });
    };
  }

  // 예약 시트 안의 입력
  $('#booking').addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.pick) { bk.pick = bk.pick === d.pick ? null : d.pick; }
    else if (d.jump) { const el = $('#sug'); el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); const f = el.querySelector('button'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 350); return; }
    else if (d.set) { st[d.set] = d.val; bk.pick = null; }
    else if (d.add) { st.stops.push(d.add); st.hours = null; }
    else if (d.removeB) { st.stops = st.stops.filter((x) => x !== d.removeB); st.hours = null; }
    else if (d.date) { st.date = d.date; }
    else if (d.time) { st.time = d.time; }
    else if (d.pax) { st.pax = Math.min(J.MAX_PAX, Math.max(1, st.pax + +d.pax)); }
    else if (d.lug) { st.luggage = d.lug === '1'; }
    else if (d.hours) { const q = J.quote(st); st.hours = d.hours === 'reset' ? null : Math.min(12, Math.max(J.MIN_HOURS, q.hours + +d.hours)); }
    else if (d.pay) { bk.pay = d.pay; }
    else return;
    renderMeter(); renderChips(); renderBooking();
  });
  // 들를 곳 순서: 손잡이를 끌거나, 손잡이에서 위아래 화살표
  function moveStop(i, j) {
    if (j < 0 || j >= st.stops.length || i === j) return false;
    const [x] = st.stops.splice(i, 1); st.stops.splice(j, 0, x); renderMeter(); renderChips(); renderBooking(); return true;
  }
  $('#booking').addEventListener('keydown', (e) => {
    const h = e.target.closest('.rt-handle'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault(); const i = +h.dataset.handle, j = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (moveStop(i, j)) $(`.rt-handle[data-handle="${j}"]`).focus();
  });
  $('#booking').addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.rt-handle'); if (!h) return;
    e.preventDefault();
    const rows = $$('.rt-stop'), from = +h.dataset.handle, li = rows[from];
    const pitch = rows.length > 1 ? rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top : li.offsetHeight;
    const y0 = e.clientY; let to = from;
    li.classList.add('drag'); h.setPointerCapture(e.pointerId);
    const onMove = (ev) => {
      const dy = Math.max(-from * pitch, Math.min((rows.length - 1 - from) * pitch, ev.clientY - y0));
      to = from + Math.round(dy / pitch);
      li.style.transform = `translateY(${dy}px)`;
      rows.forEach((r, k) => { if (k === from) return; const sh = from < to && k > from && k <= to ? -pitch : from > to && k < from && k >= to ? pitch : 0; r.style.transform = sh ? `translateY(${sh}px)` : ''; });
    };
    const onUp = () => { h.removeEventListener('pointermove', onMove); h.removeEventListener('pointerup', onUp); h.removeEventListener('pointercancel', onUp); if (!moveStop(from, to)) renderBooking(); };
    h.addEventListener('pointermove', onMove); h.addEventListener('pointerup', onUp); h.addEventListener('pointercancel', onUp);
  });
  $('#booking').addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'bkName') st.name = e.target.value;
    else if (id === 'bkPhone') st.phone = e.target.value;
    else if (id === 'bkReq') st.request = e.target.value;
    else if (id === 'bkOrder') bk.orderNo = e.target.value;
    else return;
    const next = $('#bkNext');
    if (next && bk.step === 2) next.disabled = !(st.name.trim() && st.phone.replace(/\D/g, '').length >= 9);
  });
  $('#booking').addEventListener('change', (e) => {
    if (e.target.id === 'bkDate' && e.target.value) { st.date = e.target.value; renderBooking(); }
    if (e.target.id === 'bkAgree') { bk.agree = e.target.checked; renderBooking(); }
  });

  // ---------------- 예약 조회 ----------------
  const lk = { view: 'form', res: null, msg: '', review: 0 };
  function renderLookup() {
    const body = $('#lkBody');
    if (lk.view === 'form') {
      const mine = J.loadReservations();
      body.innerHTML = `
        <p class="f-hint" style="margin-top:4px">예약 번호와 연락처 뒤 4자리로 찾을 수 있어요.</p>
        <label class="f-label" for="lkCode">예약 번호</label><input class="input" id="lkCode" placeholder="JK123456" autocapitalize="characters">
        <label class="f-label" for="lkPhone">연락처 뒤 4자리</label><input class="input" id="lkPhone" inputmode="numeric" maxlength="4" placeholder="5678">
        ${lk.msg ? `<p class="warn" role="alert">${esc(lk.msg)}</p>` : ''}
        <button type="button" class="btn-amber" id="lkFind" style="width:100%;margin-top:20px">조회하기</button>
        ${mine.length ? `<span class="f-label">이 기기에서 만든 예약</span><div class="mini-res">${mine.slice(0, 5).map((r) => `<button type="button" data-res="${r.code}"><span><strong>${r.code}</strong><br>${J.dateShort(r.date)} · ${r.stops.length}곳</span><span>${J.STAGES[J.stageIndex(r.stage)].label}</span></button>`).join('')}</div>` : '<p class="f-hint" style="margin-top:20px">시안 팁: 예약을 하나 만들어 보면 여기서 바로 볼 수 있어요.</p>'}`;
      $('#lkFind').onclick = () => {
        const r = J.findReservation($('#lkCode').value, $('#lkPhone').value);
        if (!r) { lk.msg = '맞는 예약을 찾지 못했어요. 번호를 다시 확인해 주세요.'; renderLookup(); return; }
        lk.msg = ''; lk.res = r; lk.view = 'detail'; renderLookup();
      };
      return;
    }
    const r = lk.res; const idx = J.stageIndex(r.stage);
    const left = J.daysUntil(r.date);
    body.innerHTML = `
      <p class="done-code" style="font-size:32px">${r.code}</p>
      <p class="f-hint">${J.dateLabel(r.date)} ${r.time} · ${r.pax}명 · ${J.VEHICLE[r.vehicleKey].name}</p>
      <ol class="timeline">${J.STAGES.map((s, i) => `<li class="${i < idx ? 'past' : i === idx ? 'now' : ''}"><strong>${s.label}</strong><span>${s.detail}</span></li>`).join('')}</ol>
      <dl class="summary"><div><dt>경로</dt><dd>${esc(J.place(r.from).name)} → ${r.stops.map((id) => esc(J.spot(id).name)).join(' → ') || '현지에서'} → ${esc(J.place(r.to).name)}</dd></div>
        <div><dt>예약금</dt><dd>${J.won(r.deposit)} · ${r.pay === 'naver' ? '스마트스토어' : '계좌이체'}</dd></div>
        <div><dt>예상 택시 요금</dt><dd>${J.yen(r.fare)} (당일 현금)</dd></div></dl>
      ${r.stage === 'done' ? `
        <span class="f-label">후기 남기기</span>
        <div class="stars-in" role="group" aria-label="별점">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-pressed="${n <= lk.review}" aria-label="${n}점">${STAR(true)}</button>`).join('')}</div>
        <textarea class="input" style="margin-top:10px" placeholder="어디가 좋았는지 들려주세요"></textarea>
        <button type="button" class="btn-amber" id="lkReview" style="margin-top:10px">후기 등록</button>`
      : `<div class="opts" style="margin-top:20px">
        <button type="button" class="opt" id="lkChange">날짜·시간 변경 요청</button>
        <button type="button" class="opt" id="lkCancel">예약 취소</button>
        <button type="button" class="opt" id="lkNext">다음 단계 보기 (시안)</button></div>`}
      ${lk.msg ? `<p class="ok" role="status">${esc(lk.msg)}</p>` : ''}
      <button type="button" class="link-btn" id="lkBack" style="margin-top:16px">다른 예약 찾기</button>`;
    $('#lkBack').onclick = () => { lk.view = 'form'; lk.msg = ''; renderLookup(); };
    const nx = $('#lkNext'); if (nx) nx.onclick = () => { const order = ['waiting', 'checking', 'progress', 'confirmed', 'done']; r.stage = order[Math.min(order.length - 1, order.indexOf(r.stage) + 1)]; lk.msg = ''; save(r); renderLookup(); };
    const ch = $('#lkChange'); if (ch) ch.onclick = () => { lk.msg = left >= J.REFUND_DAYS ? '변경 요청을 보냈어요. 운영자가 확인 후 연락드려요.' : `투어 ${J.REFUND_DAYS}일 전이 지나 날짜 변경은 어려워요. 시작 시간은 하루 전까지 바꿀 수 있어요.`; renderLookup(); };
    const cc = $('#lkCancel'); if (cc) cc.onclick = () => { lk.msg = left >= J.REFUND_DAYS ? `취소 요청을 받았어요. 투어 ${left}일 전이라 예약금 ${J.won(r.deposit)}을 전액 환불해요.` : `투어 ${left}일 전이라 예약금은 환불되지 않아요. 그래도 취소하려면 상담으로 말씀해 주세요.`; renderLookup(); };
    const rv = $('#lkReview'); if (rv) rv.onclick = () => { lk.msg = '후기를 등록했어요. 고마워요.'; renderLookup(); };
  }
  function save(r) { const all = J.loadReservations().map((x) => (x.code === r.code ? r : x)); try { localStorage.setItem('japko-mock-reservations', JSON.stringify(all)); } catch {} }
  $('#lookup').addEventListener('click', (e) => {
    const b = e.target.closest('[data-res],[data-star]'); if (!b) return;
    if (b.dataset.res) { lk.res = J.findReservation(b.dataset.res); lk.view = 'detail'; lk.msg = ''; }
    else lk.review = +b.dataset.star;
    renderLookup();
  });

  // ---------------- 로그인 ----------------
  $('#kakaoBtn').addEventListener('click', () => {
    user = { name: '김잽코', phone: '010-1234-5678' };
    if (!st.name) { st.name = user.name; st.phone = user.phone; }
    $('#loginBtn').textContent = '김잽코님';
    $('#loginBtn').dataset.open = 'lookup';
    close($('#login'));
    if ($('#booking').open) renderBooking();
  });

  // ---------------- 이용 순서: 단계를 고르면 그때 받는 알림이 보인다 ----------------
  (() => {
    const IMGS = ['patchwork', 'white-world', 'kenmary', 'station'];
    const map = $('#howMap'); if (map) map.innerHTML = J.routeSVG({ from: 'asahikawa', stops: ['xmas', 'kenmary', 'pond'], to: 'biei' }, { w: 360, h: 150, labels: false });
    let cur = 0;
    function show(i) {
      if (i === cur) return;
      const prev = $(`.note[data-note="${cur}"]`), next = $(`.note[data-note="${i}"]`), dir = i > cur ? 1 : -1;
      $$('.how-tab').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.how === i)));
      prev.classList.remove('on'); prev.setAttribute('aria-hidden', 'true');
      next.classList.add('on'); next.removeAttribute('aria-hidden');
      $('#howImg').src = `../images/${IMGS[i]}.jpg`;
      if (hasGsap && !reduce) {
        gsap.fromTo(next, { y: 40 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'power3.out' });
        gsap.fromTo('#howImg', { scale: 1.06, opacity: .6 }, { scale: 1, opacity: 1, duration: .8, ease: 'power2.out' });
      }
      cur = i;
    }
    $('#howSteps').addEventListener('click', (e) => { const b = e.target.closest('[data-how]'); if (b) show(+b.dataset.how); });
    $('#howSteps').addEventListener('pointerover', (e) => { const b = e.target.closest('[data-how]'); if (b && matchMedia('(hover: hover) and (min-width: 1025px)').matches) show(+b.dataset.how); });
  })();

  // ---------------- 상담 ----------------
  // 구조는 사내 LINDA 대화 화면(답변은 말풍선 없이, 내 질문만 말풍선, 처리 단계 표시)을 따르고
  // 처리 단계 접기(Retool), 지난 대화(GitHub Copilot·Dovetail), 답변 속 카드(Jasper)를 참고했다.
  const chat = $('#chat'), log = $('#chatLog'), scroller = $('#chatScroll');
  const SV = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    copy: SV('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    up: SV('<path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 3 2l-1 4h6a2 2 0 0 1 2 2l-2 6a2 2 0 0 1-2 2H7"/>'),
    down: SV('<path d="M17 13V4h3v9zM17 13l-4 7a2 2 0 0 1-3-2l1-4H5a2 2 0 0 1-2-2l2-6a2 2 0 0 1 2-2h10"/>'),
    retry: SV('<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>'),
    check: SV('<path d="M5 12l5 5 9-10"/>'),
    yen: SV('<path d="M7 4l5 7 5-7M12 11v9M8 13h8M8 16h8"/>'), route: SV('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>'),
    bag: SV('<rect x="6" y="7" width="12" height="13" rx="2"/><path d="M9 7V4h6v3M10 20v1M14 20v1"/>'), cal: SV('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  };
  const STARTERS = [
    { icon: 'yen', t: '요금 알아보기', d: '차량별 시간당 요금과 예상 금액', q: '요금이 얼마예요?' },
    { icon: 'route', t: '코스 추천받기', d: '지금 계절에 맞는 코스', q: '코스 추천해 주세요' },
    { icon: 'bag', t: '캐리어가 있어요', d: '어떤 차가 필요한지', q: '캐리어가 있어요' },
    { icon: 'cal', t: '취소·환불 규정', d: '며칠 전까지 환불되는지', q: '취소하면 환불돼요?' },
  ];
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
  const sessions = [{ id: 's0', title: '공항 송영도 되나요?', t: Date.now() - 2 * 86400000, msgs: [
    { who: 'me', text: '공항 송영도 되나요?' },
    { who: 'bot', q: '공항 송영도 되나요?', text: '아사히카와 공항 송영도 돼요. 투어와 묶으면 공항에서 바로 출발할 수 있어요. 비행기 편명을 알려 주시면 도착 시간에 맞춰 배차해요.', steps: ['질문 이해', '송영 규정 확인'], ms: 1100, acts: [['경로 정하기', 'booking']] }] }];
  let cur = null, busy = null;

  // 질문 → 처리 단계, 답, 답 속 카드
  function reply(q) {
    if (/상담원|사람/.test(q)) return { handoff: true, steps: ['질문 이해', '상담원 연결'], text: '상담원에게 이 대화를 넘겼어요. 지금까지 나눈 내용을 같이 보내 드렸으니 처음부터 다시 설명하지 않으셔도 돼요.' };
    if (/코스|추천|어디/.test(q)) return { steps: ['질문 이해', `${J.SEASON_NAME[season]} 코스 확인`, '추천 코스 고르기'], text: `지금 계절에 많이 고르시는 코스 두 개예요. 불러오면 경로가 채워지고, 명소는 빼거나 더할 수 있어요.`, card: 'courses' };
    if (/요금|얼마|가격|비용/.test(q)) return { steps: ['질문 이해', '차량별 요금표 확인', '3시간 기준 계산'], text: J.answer(q), card: 'fare' };
    if (/취소|환불/.test(q)) return { steps: ['질문 이해', '취소 규정 확인'], text: J.answer(q), card: 'refund', acts: [['예약 조회', 'lookup']] };
    if (/캐리어|짐|점보|명/.test(q)) return { steps: ['질문 이해', '차량 기준 확인'], text: J.answer(q), acts: [['점보 택시 요금 보기', 'jumbo']] };
    const text = J.answer(q); const unknown = text.includes('상담원이 확인');
    return { steps: unknown ? ['질문 이해', '답을 찾지 못함'] : ['질문 이해', '안내 내용 확인'], text, acts: unknown ? [['상담원 연결', 'handoff']] : [] };
  }
  function cardHTML(m) {
    if (m.card === 'fare') return `<div class="m-card fare-card">${[['normal', '일반 택시', '4인까지'], ['jumbo', '점보 택시', '5~8인 · 캐리어'], ['fourwd', '사륜구동', '1~3월 시로가네']].map(([k, n, d]) => `<div><span><strong>${n}</strong><small>${d}</small></span><b>${J.yen(J.RATE[k] * 3)}</b></div>`).join('')}<p>3시간 기준 · 당일 기사님께 현금</p><button type="button" data-act="fare">계산기에서 바꿔 보기</button></div>`;
    if (m.card === 'refund') return `<ol class="m-card refund-card"><li class="ok"><strong>투어 5일 전까지</strong><span>예약금 전액 환불</span></li><li><strong>4일 전부터</strong><span>예약금 환불 안 됨</span></li><li class="bad"><strong>당일 취소 · 노쇼</strong><span>${J.yen(J.NO_SHOW_JPY)} 청구</span></li></ol>`;
    if (m.card === 'courses') return `<div class="m-card course-card2">${J.COURSES.filter((c) => c.season.includes(season)).slice(0, 2).map((c) => { const sp = J.spot(c.stops[0]); return `<button type="button" data-chat-course="${c.id}"><img src="${imgOf(sp)}" alt=""><span><strong>${esc(c.name)}</strong><small>${c.hours}시간 · ${c.stops.length}곳 · ${J.yen(J.RATE.normal * c.hours)}</small></span><em>불러오기</em></button>`; }).join('')}</div>`;
    return '';
  }
  function botHTML(m, i, isLast) {
    if (m.pending) return `<article class="m bot pending"><span class="ch-mark sm" aria-hidden="true">J</span><div class="m-body"><p class="m-stage"><span class="spin" aria-hidden="true"></span><span class="shimmer">${esc(m.steps[m.stage] || '')} 중…</span></p></div></article>`;
    const sec = (m.ms / 1000).toFixed(1);
    return `<article class="m bot${m.stopped ? ' stopped' : ''}" data-i="${i}"><span class="ch-mark sm" aria-hidden="true">J</span><div class="m-body">
      <details class="m-steps"><summary>${esc(m.steps[m.steps.length - 1])}까지 확인했어요 · ${sec}초</summary><ol>${m.steps.map((x) => `<li>${IC.check}${esc(x)}</li>`).join('')}</ol></details>
      <p class="m-text">${esc(m.shown != null ? m.text.slice(0, m.shown) : m.text)}${m.stopped ? '<span class="m-cut"> (답변을 멈췄어요)</span>' : ''}</p>
      ${m.shown == null && !m.stopped ? `${cardHTML(m)}
      ${m.acts && m.acts.length ? `<div class="m-btns">${m.acts.map(([l, a]) => `<button type="button" data-act="${a}">${l}</button>`).join('')}</div>` : ''}
      <div class="m-acts"><button type="button" data-copy="${i}" aria-label="답변 복사">${IC.copy}</button><button type="button" data-fb="${i}:1" aria-pressed="${m.fb === 1}" aria-label="도움이 됐어요">${IC.up}</button><button type="button" data-fb="${i}:0" aria-pressed="${m.fb === 0}" aria-label="도움이 안 됐어요">${IC.down}</button>${isLast ? `<button type="button" data-retry="${i}" aria-label="다시 답하기">${IC.retry}</button>` : ''}</div>` : ''}
    </div></article>${m.handoff && m.shown == null ? '<p class="m-sys"><span class="live" aria-hidden="true"></span>상담원 연결됨 · 보통 5분 안에 답해요</p>' : ''}`;
  }
  function followHTML() {
    if (!cur || busy || !cur.msgs.length) return '';
    const asked = new Set(cur.msgs.filter((m) => m.who === 'me').map((m) => m.text));
    const pool = STARTERS.map((x) => x.q).concat(['공항 송영도 되나요?', '한국어로 소통되나요?']).filter((q) => !asked.has(q)).slice(0, 3);
    return pool.length ? `<div class="m-follow">${pool.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}<span aria-hidden="true">→</span></button>`).join('')}</div>` : '';
  }
  function renderLog() {
    const msgs = cur ? cur.msgs : [];
    $('#chatEmpty').hidden = msgs.length > 0;
    const lastBot = msgs.map((m) => m.who).lastIndexOf('bot');
    log.innerHTML = msgs.map((m, i) => (m.who === 'me' ? `<article class="m me"><p>${esc(m.text)}</p></article>` : botHTML(m, i, i === lastBot))).join('') + followHTML();
    scroller.scrollTop = scroller.scrollHeight;
    $('#convoTitle').textContent = cur && cur.msgs.length ? cur.title : '잽코 상담';
    syncSend();
  }
  function renderHistory() {
    const list = sessions.filter((x) => x.msgs.length).sort((a, b) => b.t - a.t);
    const today = list.filter((x) => Date.now() - x.t < 86400000), older = list.filter((x) => Date.now() - x.t >= 86400000);
    const group = (label, xs) => xs.length ? `<p class="ch-group">${label}</p>${xs.map((x) => `<button type="button" class="ch-sess${cur === x ? ' on' : ''}" data-session="${x.id}"><strong>${esc(x.title)}</strong><small>${ago(x.t)}</small></button>`).join('')}` : '';
    $('#chatSessions').innerHTML = group('오늘', today) + group('이전', older) || '<p class="ch-group">아직 상담이 없어요</p>';
  }
  function toggleHistory(force) {
    const h = $('#chatHistory'), show = typeof force === 'boolean' ? force : h.hidden;
    if (show) renderHistory();
    h.hidden = !show; $('#chatHistoryBtn').setAttribute('aria-expanded', String(show));
    if (show && hasGsap && !reduce) gsap.fromTo(h, { xPercent: -100 }, { xPercent: 0, duration: .3, ease: 'power3.out' });
  }
  function syncSend() {
    const b = $('#chatSend'), stop = !!busy;
    b.classList.toggle('stop', stop); b.setAttribute('aria-label', stop ? '답변 멈추기' : '보내기');
    b.innerHTML = stop ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
    b.disabled = !stop && !$('#chatInput').value.trim();
  }
  function newSession() { cur = { id: 's' + Date.now(), title: '새 상담', t: Date.now(), msgs: [] }; sessions.push(cur); toggleHistory(false); renderLog(); $('#chatInput').focus(); }
  function ask(text, replaceAt) {
    if (busy) return;
    if (!cur) newSession();
    if (cur.title === '새 상담') cur.title = text.length > 20 ? text.slice(0, 20) + '…' : text;
    const r = reply(text);
    const m = { who: 'bot', q: text, pending: true, stage: 0, steps: r.steps, text: r.text, card: r.card, acts: r.acts, handoff: r.handoff };
    if (replaceAt != null) cur.msgs.splice(replaceAt, 1, m); else cur.msgs.push({ who: 'me', text }, m);
    busy = { stop: false };
    cur.t = Date.now(); renderLog();
    if (hasGsap && !reduce) gsap.from(log.querySelectorAll('.m:nth-last-child(-n+2)'), { y: 12, opacity: 0, duration: .3, stagger: .06, ease: 'power2.out' });
    const t0 = performance.now(), s = cur, step = reduce ? 60 : 520;
    const job = busy;
    let k = 0;
    const tick = () => {
      if (job.stop) return finish(true);
      k++;
      if (k < m.steps.length) { m.stage = k; if (cur === s) { const el = log.querySelector('.pending .shimmer'); if (el) el.textContent = m.steps[k] + ' 중…'; } setTimeout(tick, step); return; }
      // 단계가 끝나면 글자를 흘려 보낸다
      m.pending = false; m.shown = 0; m.ms = Math.round(performance.now() - t0); if (cur === s) renderLog();
      const stream = setInterval(() => {
        if (job.stop) { clearInterval(stream); return finish(true); }
        m.shown = Math.min(m.text.length, m.shown + (reduce ? m.text.length : 3));
        const el = cur === s && log.querySelector(`.m[data-i="${s.msgs.indexOf(m)}"] .m-text`); if (el) el.textContent = m.text.slice(0, m.shown);
        scroller.scrollTop = scroller.scrollHeight;
        if (m.shown >= m.text.length) { clearInterval(stream); finish(false); }
      }, 16);
    };
    function finish(stopped) {
      if (m.pending) { m.pending = false; m.ms = Math.round(performance.now() - t0); m.shown = 0; }
      if (stopped) { m.stopped = true; m.text = m.text.slice(0, m.shown || 0) || ''; }
      delete m.shown; busy = null; s.t = Date.now();
      if (cur === s) { renderLog(); if (hasGsap && !reduce) gsap.from(log.querySelectorAll('.m:last-of-type .m-card, .m:last-of-type .m-btns, .m:last-of-type .m-acts, .m-follow, .m-sys'), { y: 10, opacity: 0, duration: .35, stagger: .06, ease: 'power2.out' }); }
    }
    setTimeout(tick, step);
  }
  function openChat(q) {
    chat.hidden = false; toggleHistory(false);
    if (q) { newSession(); ask(q); } else renderLog();
    $('#chatSuggest').innerHTML = STARTERS.map((x) => `<button type="button" data-q="${esc(x.q)}"><span class="st-ico">${IC[x.icon]}</span><span class="st-txt"><strong>${x.t}</strong><small>${x.d}</small></span><svg class="st-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L16 8M9 8h7v7"/></svg></button>`).join('');
    if (hasGsap && !reduce) gsap.fromTo(chat, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .4, ease: 'power3.out' });
    setTimeout(() => $('#chatInput').focus(), 80);
  }
  function closeChat() { if (busy) busy.stop = true; chat.hidden = true; }
  $('#chatNew').addEventListener('click', () => { if (!busy) newSession(); });
  $('#chatHistoryBtn').addEventListener('click', () => toggleHistory());
  chat.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.newchat != null) { if (!busy) newSession(); }
    else if (d.session) { if (busy) return; cur = sessions.find((x) => x.id === d.session); toggleHistory(false); renderLog(); }
    else if (d.q) ask(d.q);
    else if (d.copy) { const m = cur.msgs[+d.copy]; navigator.clipboard?.writeText(m.text).catch(() => {}); b.classList.add('done'); b.setAttribute('aria-label', '복사했어요'); setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', '답변 복사'); }, 1400); }
    else if (d.fb) { const [i, v] = d.fb.split(':').map(Number); const m = cur.msgs[i]; m.fb = m.fb === v ? null : v; renderLog(); }
    else if (d.retry) { const i = +d.retry; ask(cur.msgs[i].q, i); }
    else if (d.chatCourse) { closeChat(); loadCourse(d.chatCourse); }
    else if (d.act) {
      const a = d.act;
      if (a === 'handoff') ask('상담원과 이야기하고 싶어요');
      else if (a === 'booking') { closeChat(); openBooking(); }
      else if (a === 'lookup') { closeChat(); open('lookup'); }
      else { if (a === 'jumbo') { calc.v = 'jumbo'; renderCalc(); } closeChat(); const y = $('#fare').getBoundingClientRect().top + scrollY - 70; if (hasGsap) gsap.to(window, { scrollTo: { y }, duration: 1, ease: 'power3.inOut' }); else scrollTo(0, y); }
    }
  });
  const input = $('#chatInput');
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; };
  input.addEventListener('input', () => { grow(); syncSend(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#chatForm').requestSubmit(); } });
  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) { busy.stop = true; return; }
    const v = input.value.trim(); if (!v) return; input.value = ''; grow(); ask(v);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chat.hidden) closeChat(); });

  // ---------------- 메뉴 → 부드럽게 이동 ----------------
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    let target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    if (target.id === 'stops' && window.innerWidth > 720) target = $('#stopsPin'); // 제목과 카드가 함께 고정되는 지점
    e.preventDefault();
    const offset = target.id === 'top' || target.id === 'stopsPin' ? 0 : $('#bar').offsetHeight + 8;
    // 고정(pin)된 구간이 있어 위치는 ScrollTrigger 가 계산한 값으로 잡는다
    const y = target.id === 'top' ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    if (hasGsap && !reduce) gsap.to(window, { scrollTo: { y, autoKill: true }, duration: 1.1, ease: 'power3.inOut' });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
    target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true });
  });

  // ---------------- 처음 그리기 ----------------
  document.body.dataset.season = season;
  if (season === 'summer') { $('.season').dataset.on = 'summer'; $$('.season button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.season === 'summer'))); const s = J.spot('tomita'); onLayer.src = imgOf(s); st.date = SUMMER_DATE; }
  renderStops(); renderCourses(); renderCalc(); renderAll(); reserveChips(); document.fonts?.ready.then(reserveChips);
  startDrift(onLayer);

  // ---------------- 움직임 ----------------
  if (!hasGsap) return;
  // 상단 바
  ScrollTrigger.create({ start: 80, onUpdate: (s) => $('#bar').classList.toggle('solid', s.scroll() > 80) });
  // 첫 화면의 미터기가 안 보이면 상단 바에 작은 미터기가 붙는다 (폰은 하단 바로 늘 보인다)
  // 작은 미터기는 내려갈 때 비켜 주고, 올라가면 돌아온다 (상단 바는 늘 보인다)
  let dockReady = window.matchMedia('(max-width: 720px)').matches;
  ScrollTrigger.create({ start: 'top top', end: 'max', onUpdate: (s) => {
    const hide = s.direction === 1 && s.scroll() > window.innerHeight * .6;
    if (dockReady) gsap.to('#dock', { yPercent: hide ? 160 : 0, duration: .35, ease: 'power2.out', overwrite: 'auto' });
  } });
  gsap.matchMedia().add('(min-width: 721px)', () => {
    ScrollTrigger.create({ trigger: '#meter', start: 'bottom top', onLeaveBack: () => { dockReady = false; gsap.to('#dock', { autoAlpha: 0, y: 24, duration: .25 }); }, onEnter: () => { dockReady = true; gsap.set('#dock', { yPercent: 0 }); } });
    ScrollTrigger.create({ trigger: '#meter', start: 'bottom top', onEnter: () => gsap.fromTo('#dock', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'back.out(1.6)' }), onLeaveBack: () => gsap.to('#dock', { autoAlpha: 0, y: 24, duration: .25 }) });
    return () => gsap.set('#dock', { clearProps: 'all' });
  });

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // 첫 화면 등장
    const split = SplitText.create('.ht-line', { type: 'chars', mask: 'chars' });
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from(split.chars, { yPercent: 110, duration: 1.1, stagger: .035 })
      .from('.lede', { y: 24, opacity: 0, duration: .8 }, .45)
      .from('.planner-head', { y: 16, opacity: 0, duration: .6 }, .55)
      .from('.chip', { y: 18, opacity: 0, duration: .55, stagger: .04 }, .55)
      .from('#meter', { x: 60, opacity: 0, duration: 1 }, .4)
      .from('.bar > *', { y: -16, opacity: 0, duration: .6, stagger: .08 }, .2);

    // 첫 화면을 벗어날 때: 제목은 위로, 미터기는 천천히
    gsap.to('.hero-copy', { y: -80, opacity: .3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('#meter', { y: -80, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-media', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // 하단 미터기: 첫 화면을 지나면 나타난다

  });
  mm.add('(min-width: 721px) and (prefers-reduced-motion: no-preference)', () => {
    // 섹션 제목·문단 등장 (폰에서는 바로 보이게 둔다)
    $$('.sec-head, .stops-head').forEach((sec) => {
      gsap.from(sec.querySelectorAll('h2, :scope > p, .fare-lede'), { y: 32, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 82%' } });
    });
    gsap.fromTo('.fq-cars > button, .fq-calc, .fq-rules > div', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: .08, duration: .9, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.fq', start: 'top 85%' } });
    gsap.from('.cc', { y: 40, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '#courseList', start: 'top 85%' } });
    gsap.from('.how-list > li', { y: 24, opacity: 0, duration: .6, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '#howSteps', start: 'top 82%' } });
    gsap.from('.how-stage', { y: 40, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '#howSteps', start: 'top 82%' } });
    gsap.fromTo('.how-photo img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.how-photo', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.rv-lane', { x: (i) => (i ? -80 : 80), opacity: 0, duration: 1, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '#reviewList', start: 'top 85%' } });
    gsap.from('.faq-cats, .faq-panel', { y: 30, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });
    gsap.fromTo('.hb-bg', { yPercent: -18 }, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.help-band', start: 'top bottom', end: 'bottom top', scrub: .6 } });
    gsap.fromTo('.hb-top > *, .hb-inner > p, .hb-btn', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .09, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.help-band', start: 'top 80%' } });
    gsap.from('.foot-brand > *, .foot-cols > div', { y: 24, opacity: 0, duration: .6, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 85%' } });

  });
  mm.add('(prefers-reduced-motion: reduce)', () => { gsap.set('#dock', { autoAlpha: 1 }); });

  buildStopsScroll();
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
