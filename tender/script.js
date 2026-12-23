/* =========================================================================
   TENDER EPC — Pitch Deck Script
   -------------------------------------------------------------------------
   LIBRARY CHOICE NOTE: this deck uses a click/arrow-key driven slide system
   (reveal.js-style) rather than GSAP ScrollTrigger. A pitch deck is
   presenter-driven — one deliberate "next" per beat — not a long scroll;
   a fixed-slide system gives snappier, more controllable motion, lets each
   slide's heavy visuals (Three.js, particle canvases) mount/unmount cleanly
   between slides for 60fps, and matches how an investor deck is actually
   presented (arrow keys, clicker). GSAP still drives every timeline/tween.

   AUDIO: intentionally omitted everywhere in this build, per the brief —
   this stays a silent, professional, presenter-controlled deck.
   ========================================================================= */

/* ---------------------------------------------------------------------- *
 * 0. CONFIG — tweak copy/colors/timings from one place
 * ---------------------------------------------------------------------- */
const CONFIG = {
  colors: {
    emerald: '#00c389',
    gold: '#d4af6a',
    gunmetal: '#0c0f0d',
    panel: '#181d1a',
  },
  totalSlides: 11,
  tendersScannedTarget: 214,
  countUpDuration: 1.4,
  particleCount: 42,
  indiaPins: [
    { x: 150, y: 60, type: 'g' }, { x: 230, y: 90, type: 'p' }, { x: 90, y: 130, type: 'g' },
    { x: 180, y: 150, type: 'p' }, { x: 260, y: 150, type: 'g' }, { x: 120, y: 200, type: 'g' },
    { x: 200, y: 220, type: 'p' }, { x: 150, y: 260, type: 'g' }, { x: 230, y: 280, type: 'p' },
    { x: 170, y: 320, type: 'g' }, { x: 140, y: 360, type: 'p' }, { x: 190, y: 390, type: 'g' },
  ],
};

/* ---------------------------------------------------------------------- *
 * 1. SPLASH SCREEN
 * ---------------------------------------------------------------------- */
const splash = document.getElementById('splash');
const enterBtn = document.getElementById('enterBtn');
const splashPath = document.getElementById('splashPath');

function initSplash(){
  gsap.set(splashPath, { strokeDasharray: 200, strokeDashoffset: 200 });
  gsap.to(splashPath, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.out', delay: .3 });
  gsap.from('.splash-word', { opacity: 0, y: 16, duration: .8, delay: .6, ease: 'power3.out' });
  gsap.from('.splash-sub', { opacity: 0, y: 10, duration: .8, delay: .9, ease: 'power3.out' });
  gsap.from(enterBtn, { opacity: 0, y: 10, duration: .8, delay: 1.2, ease: 'power3.out' });
}
function enterDeck(){
  gsap.to(splash, { opacity: 0, duration: .6, ease: 'power2.in', onComplete: () => {
    splash.style.display = 'none';
    startDeck();
  }});
}
enterBtn.addEventListener('click', enterDeck);
window.addEventListener('keydown', (e) => {
  if (splash.style.display !== 'none' && (e.key === 'Enter' || e.key === ' ')) enterDeck();
});
initSplash();


/* ---------------------------------------------------------------------- *
 * 3. AMBIENT PARTICLE-NETWORK BACKGROUND (Canvas2D, mouse parallax)
 *    Kept to Canvas2D (not Three.js) for the always-on ambience layer so
 *    it stays cheap to run under every slide; Three.js is reserved for the
 *    two slides that need genuine 3D depth (cover + isometric pipeline).
 * ---------------------------------------------------------------------- */
const bgCanvas = document.getElementById('bgCanvas');
const bgCtx = bgCanvas.getContext('2d');
let particles = [];
let mouse = { x: innerWidth / 2, y: innerHeight / 2 };

function resizeBg(){
  bgCanvas.width = innerWidth; bgCanvas.height = innerHeight;
}
function initParticles(){
  particles = Array.from({ length: CONFIG.particleCount }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    vx: (Math.random() - .5) * .25,
    vy: (Math.random() - .5) * .25,
    r: Math.random() * 1.6 + .6,
  }));
}
function drawParticles(){
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  const accent = getComputedStyle(document.body).getPropertyValue('--tint-accent') || CONFIG.colors.emerald;
  const parX = (mouse.x / innerWidth - .5) * 18;
  const parY = (mouse.y / innerHeight - .5) * 18;

  particles.forEach((p) => {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0) p.x = innerWidth; if (p.x > innerWidth) p.x = 0;
    if (p.y < 0) p.y = innerHeight; if (p.y > innerHeight) p.y = 0;
  });
  bgCtx.strokeStyle = 'rgba(200,210,200,0.07)';
  bgCtx.lineWidth = 1;
  for (let i = 0; i < particles.length; i++){
    for (let j = i + 1; j < particles.length; j++){
      const a = particles[i], b = particles[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130){
        bgCtx.beginPath();
        bgCtx.moveTo(a.x + parX, a.y + parY);
        bgCtx.lineTo(b.x + parX, b.y + parY);
        bgCtx.stroke();
      }
    }
  }
  bgCtx.fillStyle = accent.trim();
  particles.forEach((p) => {
    bgCtx.globalAlpha = .4;
    bgCtx.beginPath();
    bgCtx.arc(p.x + parX, p.y + parY, p.r, 0, Math.PI * 2);
    bgCtx.fill();
  });
  bgCtx.globalAlpha = 1;
  requestAnimationFrame(drawParticles);
}
window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener('resize', resizeBg);
resizeBg(); initParticles(); drawParticles();

/* ---------------------------------------------------------------------- *
 * 4. SLIDE SYSTEM — nav, dots, footer progress, keyboard, per-slide tint
 * ---------------------------------------------------------------------- */
const slides = Array.from(document.querySelectorAll('.slide'));
const dotsWrap = document.getElementById('dots');
const slideCounter = document.getElementById('slideCounter');
const progressFill = document.getElementById('progressFill');
let current = 0;

slides.forEach((s, i) => {
  const dot = document.createElement('button');
  dot.className = 'dot';
  dot.setAttribute('role', 'tab');
  dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
  dot.addEventListener('click', () => goTo(i));
  dotsWrap.appendChild(dot);
});
const dots = Array.from(dotsWrap.children);

// per-slide "on enter" animation hooks, keyed by slide id
const slideEnterHandlers = {
  'slide-0': animateCover,
  'slide-1': animateProblem,
  'slide-2': animateCenterpiece,
  'slide-3': animateSynopsis,
  'slide-4': animateLocation,
  'slide-5': animateMoney,
  'slide-6': animateHood,
  'slide-7': animateIndiaMap,
  'slide-8': animateNumbers,
  'slide-9': animateRoadmap,
  'slide-10': animateClosing,
};
const slideFreshRun = {}; // track whether a slide's one-time build already ran

function goTo(index, instant){
  index = Math.max(0, Math.min(slides.length - 1, index));
  if (index === current && !instant) return;
  const prevSlide = slides[current];
  const nextSlide = slides[index];
  prevSlide.classList.remove('active');
  current = index;
  nextSlide.classList.add('active');

  document.body.setAttribute('data-tint', nextSlide.dataset.tint || 'neutral');
  dots.forEach((d, i) => d.classList.toggle('active', i === index));
  slideCounter.textContent = `${String(index + 1).padStart(2, '0')} / 24`;  // combined deck: 11 Tender EPC + 13 BlueScorpion
  progressFill.style.width = `${((index + 1) / 24) * 100}%`;

  runWordSplit(nextSlide);
  const handler = slideEnterHandlers[nextSlide.id];
  if (handler) handler(nextSlide);
}
function next(){ goTo(current + 1); }
function prev(){ goTo(current - 1); }

document.getElementById('nextBtn').addEventListener('click', next);
document.getElementById('prevBtn').addEventListener('click', prev);
window.addEventListener('keydown', (e) => {
  if (splash.style.display !== 'none') return;
  if (overview.classList.contains('visible')) return;
  if (e.key === 'ArrowRight' || e.key === ' ') next();
  if (e.key === 'ArrowLeft') prev();
  if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  if (e.key === 'Escape') closeOverview();
  if (e.key === 'o' || e.key === 'O') toggleOverview();
});

/* word-by-word fade-up headings + typewriter tagline, run once per visit */
function runWordSplit(slide){
  slide.querySelectorAll('[data-anim="words"]').forEach((el) => {
    if (el.dataset.split) {
      gsap.fromTo(el.querySelectorAll('span'), { y: '110%' }, { y: '0%', duration: .7, ease: 'power3.out', stagger: .035 });
      return;
    }
    const text = el.textContent;
    el.innerHTML = text.split(' ').map(w => `<span class="word-split"><span>${w}</span></span>`).join(' ');
    el.dataset.split = '1';
    gsap.fromTo(el.querySelectorAll('.word-split > span'), { y: '110%' }, { y: '0%', duration: .7, ease: 'power3.out', stagger: .035 });
  });
  slide.querySelectorAll('[data-anim="fade-up"]').forEach((el, i) => {
    gsap.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, delay: .1 + i * .04, ease: 'power3.out' });
  });
}

/* fullscreen + overview */
function toggleFullscreen(){
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}
document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);

const overview = document.getElementById('overview');
const overviewGrid = document.getElementById('overviewGrid');
slides.forEach((s, i) => {
  const t = document.createElement('div');
  t.className = 'ov-thumb';
  const title = s.querySelector('h1, h2')?.textContent || `Slide ${i + 1}`;
  t.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>${title}`;
  t.addEventListener('click', () => { goTo(i); closeOverview(); });
  overviewGrid.appendChild(t);
});
function toggleOverview(){ overview.classList.contains('visible') ? closeOverview() : openOverview(); }
function openOverview(){ overview.classList.add('visible'); overview.setAttribute('aria-hidden', 'false'); }
function closeOverview(){ overview.classList.remove('visible'); overview.setAttribute('aria-hidden', 'true'); }
document.getElementById('overviewBtn').addEventListener('click', toggleOverview);
overview.addEventListener('click', (e) => { if (e.target === overview) closeOverview(); });

/* ---------------------------------------------------------------------- *
 * 5. GENERIC HELPERS: count-up, tilt cards, scramble text
 * ---------------------------------------------------------------------- */
function runCountUps(scope){
  scope.querySelectorAll('.count-up').forEach((el) => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = parseFloat(el.dataset.target);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    gsap.fromTo(el, { innerText: 0 }, {
      innerText: target, duration: CONFIG.countUpDuration, ease: 'power2.out', snap: { innerText: decimals ? 0.1 : 1 },
      onUpdate(){ el.innerText = decimals ? parseFloat(el.innerText).toFixed(decimals) : Math.round(el.innerText); },
    });
  });
}
function initTiltCards(){
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      gsap.to(card, { rotateX: py * -8, rotateY: px * 8, duration: .3, ease: 'power1.out', transformPerspective: 600 });
    });
    card.addEventListener('mouseleave', () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: .4 }));
  });
}
initTiltCards();

/* split-text scramble/decode for the cover tagline-title */
function scrambleText(el, finalText, duration = 1.2){
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&$';
  let frame = 0;
  const totalFrames = Math.round(duration * 60);
  function tick(){
    let out = '';
    for (let i = 0; i < finalText.length; i++){
      if (finalText[i] === ' ') { out += ' '; continue; }
      const reveal = frame > (i / finalText.length) * totalFrames;
      out += reveal ? finalText[i] : chars[Math.floor(Math.random() * chars.length)];
    }
    el.textContent = out;
    frame++;
    if (frame <= totalFrames) requestAnimationFrame(tick);
    else el.textContent = finalText;
  }
  tick();
}

/* ========================================================================
 * SLIDE 0 — COVER: Three.js rotating abstract "core" + scramble + mesh
 * ====================================================================== */
let coverRenderer, coverScene, coverCamera, coverCore, coverRAF;
function initCoverThree(){
  const canvas = document.getElementById('coreCanvas');
  coverScene = new THREE.Scene();
  coverCamera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight || 1, .1, 100);
  coverCamera.position.set(0, 0, 9);
  coverRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  coverRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  // ONE clean, solid-shaded shape with soft lighting — kept small and pushed
  // to the edge of frame so it never sits behind/through the headline text.
  const amb = new THREE.AmbientLight(0xffffff, .55);
  const key = new THREE.DirectionalLight(0x00c389, .9);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(0xd4af6a, .35); // gold used only as a soft rim light, never a second shape/color block
  rim.position.set(-4, -2, -3);
  coverScene.add(amb, key, rim);

  const group = new THREE.Group();
  const icoGeo = new THREE.IcosahedronGeometry(1.5, 1);
  const icoMat = new THREE.MeshStandardMaterial({ color: 0x0f3a2c, metalness: .35, roughness: .4, emissive: 0x00c389, emissiveIntensity: .22 });
  const ico = new THREE.Mesh(icoGeo, icoMat);
  group.add(ico);
  group.position.set(3.1, 0.9, -1.5);
  group.scale.setScalar(.82);

  coverScene.add(group);
  coverCore = { group, ico };
  resizeCoverThree();

  function animate(){
    coverRAF = requestAnimationFrame(animate);
    group.rotation.y += .003;
    group.rotation.x += .0009;
    coverRenderer.render(coverScene, coverCamera);
  }
  animate();
}
function resizeCoverThree(){
  const canvas = document.getElementById('coreCanvas');
  if (!coverRenderer || !canvas.clientWidth) return;
  coverRenderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  coverCamera.aspect = canvas.clientWidth / canvas.clientHeight;
  coverCamera.updateProjectionMatrix();
}
function destroyCoverThree(){
  if (coverRAF) cancelAnimationFrame(coverRAF);
}
window.addEventListener('resize', resizeCoverThree);

let coverRan = false;
function animateCover(slide){
  if (!coverRan){
    coverRan = true;
    initCoverThree();
    // scramble animation removed — title stays static: TENDER EPC
  }
}

/* ========================================================================
 * SLIDE 1 — PROBLEM: before/after toggle + icon line-draw
 * ====================================================================== */
function animateProblem(){
  const btn = document.getElementById('baToggle');
  if (btn.dataset.wired) return;
  btn.dataset.wired = '1';
  const beforeView = document.querySelector('.ba-view-before');
  const afterView = document.querySelector('.ba-view-after');
  btn.addEventListener('click', () => {
    const pressed = btn.getAttribute('aria-pressed') === 'true';
    btn.setAttribute('aria-pressed', String(!pressed));
    beforeView.classList.toggle('active', pressed);
    afterView.classList.toggle('active', !pressed);
  });
}

/* ========================================================================
 * SLIDE 2 — CENTERPIECE: branching/merging pipeline (2D) + Three.js iso
 * ====================================================================== */
function animateCenterpiece(slide){
  initCenterpieceOnce();
  runPipelinePackets();
  if (!slide.dataset.counterStarted){
    slide.dataset.counterStarted = '1';
    animateTenderCounter();
  }
}

let centerpieceInited = false;
function initCenterpieceOnce(){
  if (centerpieceInited) return;
  centerpieceInited = true;

  // view toggle: flat <-> iso
  document.querySelectorAll('.vt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.vt-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view;
      document.getElementById('flowFlat').classList.toggle('active', view === 'flat');
      document.getElementById('flowIso').classList.toggle('active', view === 'iso');
      if (view === 'iso') initIsoThree();
    });
  });

  // node click -> detail popup
  const popup = document.getElementById('nodeDetailPopup');
  const details = {
    feed: ['Daily Tender Feed', 'Every single day the system automatically checks and refreshes government sources (CPPP/eProcure, GeM, state portals, PSU sites) and private/EPC-industry sources — new relevant tenders simply appear, with nobody searching manually.'],
    review: ['Review & Approve', 'The bid team reviews the day’s new tenders and clicks Approve or Reject — a one-click decision, not a chore.'],
    synopsis: ['Synopsis + Excel', 'The instant you approve, AI reads the full tender PDF and distills it into the company’s standard one-page Synopsis plus an editable Excel — 70+ fields, each with a page-number citation and a human-verification step.'],
    location: ['Location-Intelligence PPT', 'In parallel, a second document is generated automatically: a presentation on the site’s weather, elections, disaster history, festival calendar and soil type — a full risk briefing with zero manual research.'],
    money: ['Money Flow / Pipeline Tracking', 'Approved tenders flow into a live control-room view tracking EMD and bank-guarantee amounts, bid-to-award money flow, and 30/15/7-day deadline alerts.'],
  };
  document.querySelectorAll('.pnode').forEach((node) => {
    node.querySelector('.pnode-core')?.addEventListener('click', () => {
      const key = node.dataset.detail;
      const [title, body] = details[key];
      popup.querySelector('.np-title').textContent = title;
      popup.querySelector('.np-body').textContent = body;
      const r = node.getBoundingClientRect();
      const parentRect = node.closest('.pipeline-stage-wrap').getBoundingClientRect();
      popup.style.left = `${r.left - parentRect.left + r.width / 2 - 130}px`;
      popup.style.top = `${r.bottom - parentRect.top + 14}px`;
      popup.classList.add('visible');
      popup.setAttribute('aria-hidden', 'false');
    });
  });
  popup.querySelector('.np-close').addEventListener('click', () => {
    popup.classList.remove('visible'); popup.setAttribute('aria-hidden', 'true');
  });

  // typewriter labels on first view
  document.querySelectorAll('.pnode-label[data-type]').forEach((label, i) => {
    const text = label.dataset.type;
    label.textContent = '';
    gsap.delayedCall(.3 + i * .25, () => typeText(label, text, 35));
  });

  // progress rings on synopsis/location nodes loop
  gsap.utils.toArray('.pr-fill').forEach((ring, i) => {
    gsap.fromTo(ring, { strokeDashoffset: 125.6 }, {
      strokeDashoffset: 0, duration: 1.8, delay: .6 + i * .3, ease: 'power1.inOut',
      repeat: -1, repeatDelay: 1.4, yoyo: true,
    });
  });

  // idle "alive" pulse on main nodes
  gsap.to('.pnode-ring', { scale: 1.12, opacity: 0, duration: 2.2, repeat: -1, ease: 'power1.out', stagger: .4 });
}

function typeText(el, text, speed){
  let i = 0;
  (function step(){
    el.textContent = text.slice(0, i) + (i < text.length ? '▌' : '');
    i++;
    if (i <= text.length) setTimeout(step, speed);
  })();
}

function animateTenderCounter(){
  const el = document.getElementById('tendersScanned');
  gsap.fromTo(el, { innerText: 0 }, {
    innerText: CONFIG.tendersScannedTarget, duration: 2.2, ease: 'power1.out', snap: { innerText: 1 },
    onUpdate(){ el.textContent = Math.round(el.innerText); },
  });
}

/* traveling packets along the SVG paths, incl. genuine branch + merge */
let pipelineTl = null;
function runPipelinePackets(){
  if (pipelineTl) return; // build once; it loops forever (ambient alive state)
  const feedPath = document.getElementById('pathFeedReview');
  const splitPath = document.getElementById('pathReviewSplit');
  const topPath = document.getElementById('pathSplitTop');
  const botPath = document.getElementById('pathSplitBot');
  const mergeTop = document.getElementById('pathMergeTop');
  const mergeBot = document.getElementById('pathMergeBot');

  function moveAlong(target, path, duration){
    const len = path.getTotalLength();
    return gsap.to(target, {
      duration, ease: 'none',
      onUpdate: function(){
        const p = path.getPointAtLength(this.progress() * len);
        target.setAttribute('cx', p.x); target.setAttribute('cy', p.y);
      },
    });
  }

  const main = document.querySelector('.packet-main');
  const top = document.querySelector('.packet-top');
  const bot = document.querySelector('.packet-bot');
  const merge = document.querySelector('.packet-merge');
  const nodeReview = document.getElementById('node-review');
  const nodeSyn = document.getElementById('node-synopsis');
  const nodeLoc = document.getElementById('node-location');
  const nodeMoney = document.getElementById('node-money');

  function burst(nodeEl){
    const core = nodeEl.querySelector('.pnode-core');
    gsap.fromTo(core, { boxShadow: '0 0 0 0 rgba(0,195,137,.6)' }, { boxShadow: '0 0 28px 6px rgba(0,195,137,.0)', duration: .6, ease: 'power2.out' });
    gsap.fromTo(core, { scale: 1 }, { scale: 1.15, duration: .18, yoyo: true, repeat: 1, ease: 'power1.out' });
  }

  pipelineTl = gsap.timeline({ repeat: -1, repeatDelay: .4 });
  pipelineTl
    .add(moveAlong(main, feedPath, 1.1))
    .call(() => burst(nodeReview))
    .add(moveAlong(main, splitPath, .5))
    .set([top, bot], { attr: { cx: 560, cy: 230 } })
    .call(() => { /* BRANCH MOMENT: approve splits into two outputs */ })
    .to([top, bot], { duration: .01 }) // sync point
    .add(moveAlong(top, topPath, 1.2), '<')
    .add(moveAlong(bot, botPath, 1.2), '<')
    .call(() => { burst(nodeSyn); burst(nodeLoc); })
    .add(moveAlong(merge, mergeTop, .9))
    .call(() => {})
    .set(merge, { attr: { cx: 960, cy: 340 } })
    .add(moveAlong(merge, mergeBot, .9))
    .call(() => burst(nodeMoney))
    .to({}, { duration: .6 });
}

/* ---- Three.js isometric 3D pipeline (key differentiator) ---- */
let isoRenderer, isoScene, isoCamera, isoRAF, isoInited = false;
function initIsoThree(){
  if (isoInited) return;
  isoInited = true;
  const canvas = document.getElementById('isoCanvas');
  isoScene = new THREE.Scene();
  const w = canvas.clientWidth || 800, h = canvas.clientHeight || 400;
  isoCamera = new THREE.OrthographicCamera(-w / 60, w / 60, h / 60, -h / 60, .1, 100);
  isoCamera.position.set(8, 7, 8);
  isoCamera.lookAt(0, 0, 0);

  isoRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  isoRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  isoRenderer.setSize(w, h, false);

  const amb = new THREE.AmbientLight(0xffffff, .6);
  const dir = new THREE.DirectionalLight(0x00c389, .8);
  dir.position.set(5, 8, 5);
  isoScene.add(amb, dir);

  // color story matches the flat view exactly: emerald = feed/review, gold = the two branch outputs
  const stageColors = [0x00c389, 0x00c389, 0xd4af6a, 0xd4af6a];
  const stagePositions = [[-6, 0, 0], [-2, 0, 0], [2, -1.6, 0], [2, 1.6, 0]];
  const nodes = [];
  stagePositions.forEach((pos, i) => {
    const geo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
    const mat = new THREE.MeshStandardMaterial({ color: stageColors[i], metalness: .4, roughness: .35, emissive: stageColors[i], emissiveIntensity: .15 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    isoScene.add(mesh);
    nodes.push(mesh);
  });
  // final merge node for money-flow
  const finalGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);
  const finalMat = new THREE.MeshStandardMaterial({ color: 0x00c389, metalness: .5, roughness: .3, emissive: 0x00c389, emissiveIntensity: .25 });
  const finalMesh = new THREE.Mesh(finalGeo, finalMat);
  finalMesh.position.set(6, 0, 0);
  isoScene.add(finalMesh);
  nodes.push(finalMesh);

  // connecting beams
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25 });
  const connections = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4]];
  connections.forEach(([a, b]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([nodes[a].position, nodes[b].position]);
    isoScene.add(new THREE.Line(geo, lineMat));
  });

  // grid floor
  const grid = new THREE.GridHelper(20, 20, 0x1a241c, 0x1a241c);
  grid.position.y = -2;
  isoScene.add(grid);

  // orbit-ish drag
  let dragging = false, lastX = 0, theta = Math.atan2(8, 8);
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
  window.addEventListener('pointerup', () => dragging = false);
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    theta += (e.clientX - lastX) * .005;
    lastX = e.clientX;
  });

  // single motion focus: only the camera drifts gently; nodes stay put (no competing spin/bob)
  function animate(){
    isoRAF = requestAnimationFrame(animate);
    const r = 11.3;
    isoCamera.position.x = Math.sin(theta) * r;
    isoCamera.position.z = Math.cos(theta) * r;
    isoCamera.lookAt(0, 0, 0);
    isoRenderer.render(isoScene, isoCamera);
  }
  animate();
}
window.addEventListener('resize', () => {
  if (!isoRenderer) return;
  const canvas = document.getElementById('isoCanvas');
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  isoRenderer.setSize(w, h, false);
  isoCamera.left = -w / 60; isoCamera.right = w / 60; isoCamera.top = h / 60; isoCamera.bottom = -h / 60;
  isoCamera.updateProjectionMatrix();
});

/* ========================================================================
 * SLIDE 3 — SYNOPSIS: donut sweep + mock bar + count-up
 * ====================================================================== */
function animateSynopsis(slide){
  runCountUps(slide);
  const donut = slide.querySelector('.donut-fill');
  if (donut && !donut.dataset.done){
    donut.dataset.done = '1';
    gsap.to(donut, { strokeDashoffset: 314.16 * .05, duration: 1.6, ease: 'power2.out', delay: .3 });
  }
  const bar = slide.querySelector('.mock-bar-fill');
  if (bar && !bar.dataset.done){
    bar.dataset.done = '1';
    gsap.to(bar, { width: '92%', duration: 1.4, ease: 'power2.out', delay: .4 });
  }
}

/* ========================================================================
 * SLIDE 4 — LOCATION INTELLIGENCE: tile stagger
 * ====================================================================== */
function animateLocation(slide){
  if (slide.dataset.done) return;
  slide.dataset.done = '1';
  gsap.fromTo(slide.querySelectorAll('.mm-tile'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .08, ease: 'power2.out', delay: .3 });
}

/* ========================================================================
 * SLIDE 5 — MONEY FLOW: count-ups already via helper
 * ====================================================================== */
function animateMoney(slide){ runCountUps(slide); }

/* ========================================================================
 * SLIDE 6 — UNDER THE HOOD: packet travels + sequential node activation
 * ====================================================================== */
function animateHood(slide){
  if (slide.dataset.done) return;
  slide.dataset.done = '1';
  const path = document.getElementById('hoodPath');
  const packet = document.querySelector('.packet-hood');
  const nodes = Array.from(document.querySelectorAll('.hnode'));
  const len = path.getTotalLength();
  const tl = gsap.timeline({ repeat: -1, repeatDelay: .6 });
  nodes.forEach((n) => n.classList.remove('active'));
  tl.to(packet, {
    duration: 3.2, ease: 'none',
    onUpdate: function(){
      const p = path.getPointAtLength(this.progress() * len);
      packet.setAttribute('cx', p.x); packet.setAttribute('cy', p.y);
      const stage = Math.floor(this.progress() * nodes.length);
      nodes.forEach((n, i) => n.classList.toggle('active', i <= stage));
    },
    onStart: () => nodes.forEach((n) => n.classList.remove('active')),
  });
}

/* ========================================================================
 * SLIDE 7 — INDIA MAP: pins lighting up sequentially
 * ====================================================================== */
function animateIndiaMap(slide){
  const svg = document.getElementById('indiaMap');
  if (svg.dataset.built) return;
  svg.dataset.built = '1';
  // simplified India outline (stylised, not survey-accurate) as a soft backdrop shape
  const outline = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  outline.setAttribute('d', 'M150,20 C210,25 250,60 260,100 C290,120 300,160 270,180 C300,210 280,260 250,270 C260,310 220,340 210,380 C205,410 180,420 170,400 C150,420 120,400 130,370 C100,350 90,310 110,280 C80,260 70,210 100,190 C70,160 80,110 120,90 C110,60 120,30 150,20 Z');
  outline.setAttribute('fill', 'rgba(0,195,137,0.04)');
  outline.setAttribute('stroke', 'rgba(200,210,200,0.18)');
  outline.setAttribute('stroke-width', '1.2');
  svg.appendChild(outline);

  CONFIG.indiaPins.forEach((pin, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', pin.x); c.setAttribute('cy', pin.y); c.setAttribute('r', 0);
    c.setAttribute('fill', pin.type === 'g' ? '#00c389' : '#d4af6a');
    c.style.filter = `drop-shadow(0 0 4px ${pin.type === 'g' ? '#00c389' : '#d4af6a'})`;
    svg.appendChild(c);
    gsap.to(c, { attr: { r: 4.5 }, duration: .5, delay: .15 * i, ease: 'back.out(2)' });
    gsap.to(c, { opacity: .4, duration: 1, delay: .15 * i + .5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  });
}

/* ========================================================================
 * SLIDE 8 — NUMBERS: count-ups + growing bars
 * ====================================================================== */
function animateNumbers(slide){
  runCountUps(slide);
  slide.querySelectorAll('.bar-fill').forEach((bar) => {
    if (bar.dataset.done) return;
    bar.dataset.done = '1';
    const val = parseFloat(bar.dataset.value);
    const pct = Math.min(100, (val / 18) * 100);
    gsap.to(bar, { width: `${pct}%`, duration: 1.3, ease: 'power2.out', delay: .3 });
  });
}

/* ========================================================================
 * SLIDE 9 — ROADMAP: sequential marker light-up
 * ====================================================================== */
function animateRoadmap(slide){
  if (slide.dataset.done) return;
  slide.dataset.done = '1';
  const stages = Array.from(slide.querySelectorAll('.rm-stage'));
  stages.forEach((s, i) => {
    gsap.delayedCall(.3 + i * .35, () => s.classList.add('lit'));
  });
}

/* ========================================================================
 * SLIDE 10 — CLOSING: confetti burst on first arrival
 * ====================================================================== */
function animateClosing(){
  const canvas = document.getElementById('confettiCanvas');
  if (canvas.dataset.done) return;
  canvas.dataset.done = '1';
  const ctx = canvas.getContext('2d');
  function size(){ canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }
  size();
  const colors = ['#00c389', '#d4af6a', '#2fd27a', '#f1f3ee'];
  const pieces = Array.from({ length: 120 }, () => ({
    x: canvas.width / 2, y: canvas.height / 2,
    vx: (Math.random() - .5) * 9, vy: (Math.random() - 1.3) * 9,
    r: Math.random() * 4 + 2, color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));
  let frame = 0;
  function tick(){
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += .18; p.life -= .006;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    });
    ctx.globalAlpha = 1;
    if (frame < 220) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  tick();
}

/* ---------------------------------------------------------------------- *
 * 6. BOOT — fire slide 0 once deck starts
 * ---------------------------------------------------------------------- */
function startDeck(){
  slides.forEach((s) => s.classList.remove('active'));
  slides[0].classList.add('active');
  document.body.setAttribute('data-tint', slides[0].dataset.tint);
  dots[0].classList.add('active');
  runWordSplit(slides[0]);
  animateCover(slides[0]);
}

/* ---------------------------------------------------------------------- *
 * 7. CURSOR-FOLLOW GLOW DOT
 *    Purely decorative layer on top of the real OS pointer -- never
 *    hides it (no cursor:none anywhere). Tracks the live mouse position
 *    every frame with no lag/offset, grows + shifts emerald->gold over
 *    interactive elements, and is pointer-events:none so it never blocks
 *    clicks on cards, buttons, flow nodes or the Flow/Isometric toggle.
 * ---------------------------------------------------------------------- */
(function initCustomCursor(){
  const dot = document.getElementById('customCursor');
  if (!dot) return;

  // Skip on touch-only devices -- there is no real pointer to augment.
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

  // Keep the dot self-centered on its own x/y translation (GSAP owns the
  // transform once quickTo runs, so the centering offset has to live here
  // too, not only in CSS) -- this is what keeps it pinned exactly on the
  // live cursor with zero lag/offset drift.
  gsap.set(dot, { xPercent: -50, yPercent: -50 });

  const xTo = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3.out' });
  const yTo = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3.out' });

  let shown = false;

  window.addEventListener('mousemove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    if (!shown){ dot.classList.add('cc-visible'); shown = true; }
  }, { passive: true });

  // Hide whenever the real pointer leaves the document entirely (e.g. off
  // the window), so it never reads as a stray disconnected circle.
  document.addEventListener('mouseleave', () => {
    dot.classList.remove('cc-visible');
    shown = false;
  });
  document.addEventListener('mouseenter', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    dot.classList.add('cc-visible');
    shown = true;
  });

  // Delegated hover: grow + turn gold over any interactive element,
  // including dynamically-rendered flow nodes per slide.
  const HOVER_SELECTOR = 'a, button, .glass-card, .tilt-card, .pnode, .pnode-core, ' +
    '.vt-btn, .nav-arrow, .chrome-btn, .ba-toggle, .ov-thumb, .hnode, .dot, .enter-btn';

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(HOVER_SELECTOR)) dot.classList.add('cc-hover');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(HOVER_SELECTOR) && !e.relatedTarget?.closest(HOVER_SELECTOR)){
      dot.classList.remove('cc-hover');
    }
  });
})();
