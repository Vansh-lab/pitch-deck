/* =====================================================================
   BLUESCORPION AI — TPIOS PITCH DECK — script.js
   =====================================================================
   NAV SYSTEM CHOICE: this is a presenter-driven investor pitch deck, not
   a scrolling landing page, so we use a click/arrow-key SLIDE STACK
   (GSAP-animated opacity/transform crossfades) rather than GSAP
   ScrollTrigger. ScrollTrigger is built for content that reveals as a
   reader scrolls through a long page; a pitch deck needs instant,
   reliable "next slide / previous slide" control that works identically
   on a clicker, a keyboard, or a touchscreen, with no risk of a
   half-scrolled state. GSAP is still used extensively (see below) for
   the actual motion — just driven by slide-index changes, not scroll
   position.

   AUDIO: intentionally omitted everywhere (no music, no click SFX) per
   the client's instruction that this may be presented in quiet offices.

   PERFORMANCE: both Three.js scenes (hero core + isometric pipeline)
   and the ambient particle canvas only render while their slide is the
   active one (or, for the particle canvas, always-but-cheap). Each
   Three.js loop is started on first visit and paused via a boolean flag
   whenever its slide is not active, so no WebGL work happens off-screen.
   ===================================================================== */

/* ----------------------------- CONFIG --------------------------------
   Central place to tweak timings / targets without hunting through the
   file. Colors mirror the CSS custom properties in style.css. */
const CONFIG = {
  colors: {
    bg: 0x0a0806,
    amber: 0xff9a3c,
    amber2: 0xffcf8a,
    copper: 0xc9712f,
    crimson: 0xff3b30,
    panel: 0x1a120c
  },
  splashMinMs: 1900,
  recalcTickMs: 2200,
  liveTickMs: 1000,
  predictTickMs: 180
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer:fine)').matches;

/* =====================================================================
   SPLASH / LOGO-REVEAL SEQUENCE
   ===================================================================== */
function runSplash(onDone){
  const splash = document.getElementById('splash');
  const sting = document.getElementById('splashSting');
  const word = splash.querySelector('.word');
  const sub = splash.querySelector('.sub');
  const loadfill = document.getElementById('loadfill');

  if(reduceMotion || !window.gsap){
    loadfill.style.width = '100%';
    setTimeout(function(){ splash.classList.add('hide'); onDone(); }, 400);
    return;
  }

  gsap.timeline()
    .to(sting, {strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut'})
    .to(word, {opacity: 1, duration: 0.5}, 0.3)
    .to(sub, {opacity: 1, duration: 0.5}, 0.55)
    .to(loadfill, {width: '100%', duration: 1.3, ease: 'power1.in'}, 0.3)
    .to(splash, {opacity: 0, duration: 0.6, onComplete: function(){
        splash.classList.add('hide');
        onDone();
      }}, 1.7);
}

/* =====================================================================
   THREE.JS — ROTATING ABSTRACT "AI CORE" (cover slide)
   Slow camera-orbit, pauses when the cover slide is not active.
   ===================================================================== */
const HeroCore = (function(){
  let renderer, scene, camera, core, raf;
  let active = false, built = false, t = 0;

  function build(){
    const wrap = document.querySelector('.hero-core-wrap');
    const canvas = document.getElementById('heroCoreCanvas');
    if(!wrap || !window.THREE) return;
    const w = wrap.clientWidth, h = wrap.clientHeight;

    renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0, 4.2);
    camera.lookAt(0, 0, 0);

    /* ONE calm, premium object per client feedback: a single smooth
       dodecahedron in the brand amber/copper, matte-metallic finish,
       with one very thin single-tone edge line — no wireframe shell,
       no second geometry, no second color, no orbiting camera. Small
       and quiet behind the headline, never competing with the text. */
    const coreGeo = new THREE.DodecahedronGeometry(0.78, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: CONFIG.colors.copper, emissive: CONFIG.colors.amber, emissiveIntensity: 0.22,
      metalness: 0.55, roughness: 0.4
    });
    core = new THREE.Mesh(coreGeo, coreMat);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(coreGeo),
      new THREE.LineBasicMaterial({color: CONFIG.colors.amber2, transparent: true, opacity: 0.22})
    );
    core.add(edges);
    scene.add(core);

    const ambient = new THREE.AmbientLight(0x2a1c10, 1.3);
    scene.add(ambient);
    const p1 = new THREE.PointLight(CONFIG.colors.amber, 1.5, 14);
    p1.position.set(3, 2.4, 3);
    scene.add(p1);
    const p2 = new THREE.PointLight(CONFIG.colors.amber2, 0.5, 14);
    p2.position.set(-3, -1.5, 2);
    scene.add(p2);

    window.addEventListener('resize', function(){
      if(!wrap.clientWidth) return;
      renderer.setSize(wrap.clientWidth, wrap.clientHeight);
      camera.aspect = wrap.clientWidth / wrap.clientHeight;
      camera.updateProjectionMatrix();
    });

    built = true;
  }

  function loop(){
    if(!active){ return; }
    t += 0.004;
    core.rotation.y += 0.0022;
    core.rotation.x = Math.sin(t * 0.4) * 0.08;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  return {
    start: function(){
      if(reduceMotion) return;
      if(!built) build();
      if(!built) return;
      if(active) return;
      active = true;
      loop();
    },
    stop: function(){
      active = false;
      if(raf) cancelAnimationFrame(raf);
    }
  };
})();

/* =====================================================================
   THREE.JS — 3D ISOMETRIC PIPELINE (slide 8 centerpiece)
   An isometric orthographic camera gives real depth to the "How It
   Works" pipeline: three input nodes, a raised engine core, three
   output nodes, glowing comet-trail packets travelling between them.
   ===================================================================== */
const IsoPipeline = (function(){
  let renderer, scene, camera, raf;
  let active = false, built = false;
  const lines = []; // {from, to, packets:[{t,speed}]}
  const nodeDefs = [
    {pos: [-5, 0, -2.2], title: 'Project & BOQ Data', tip: 'Site quantities & billing, matched line-by-line vs the BOQ — recalculates instantly, nothing re-typed.', kind: 'in'},
    {pos: [-5, 0, 0],    title: 'Payment Terms',      tip: 'Supply/service split, set once per stage.', kind: 'in'},
    {pos: [-5, 0, 2.2],  title: 'Milestones',          tip: 'Commissioning date sets every deadline.', kind: 'in'},
    {pos: [0, 1.3, 0],   title: 'BlueScorpion Engine', tip: 'Runs 24/7, automatically. Every upload triggers a full recalc — no cached numbers, nothing manually re-entered.', kind: 'core'},
    {pos: [5, 0, -2.2],  title: 'Collect Alerts',      tip: 'Flags the exact amount ready to collect — live sync.', kind: 'out'},
    {pos: [5, 0, 0],     title: 'Project Map',         tip: 'Every project, one national view.', kind: 'out'},
    {pos: [5, 0, 2.2],   title: 'Live Dashboard',      tip: 'True status, pulled live from the database on every view.', kind: 'out'}
  ];
  const nodeMeshes = [];

  function makeNode(def){
    const isCore = def.kind === 'core';
    const size = isCore ? 1.5 : 1.1;
    const geo = new THREE.BoxGeometry(size, isCore ? 1.0 : 0.65, size);
    const mat = new THREE.MeshStandardMaterial({
      color: CONFIG.colors.panel,
      emissive: CONFIG.colors.amber,
      emissiveIntensity: isCore ? 0.5 : 0.28,
      metalness: 0.35, roughness: 0.5
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({color: CONFIG.colors.amber2})
    );
    mesh.add(edges);
    if(isCore){
      const ringGeo = new THREE.TorusGeometry(1.25, 0.03, 8, 48);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({color: CONFIG.colors.amber}));
      ring.rotation.x = Math.PI / 2;
      mesh.add(ring);
      mesh.userData.ring = ring;
    }
    return mesh;
  }

  function build(){
    const wrap = document.getElementById('isoWrap');
    const canvas = document.getElementById('isoCanvas');
    if(!wrap || !window.THREE) return;
    const w = wrap.clientWidth, h = wrap.clientHeight;

    renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h);

    scene = new THREE.Scene();
    const frustum = 9;
    camera = new THREE.OrthographicCamera(-frustum, frustum, frustum * (h / w), -frustum * (h / w), 0.1, 100);
    camera.position.set(9, 7, 9);
    camera.lookAt(0, 0.4, 0);

    scene.add(new THREE.AmbientLight(0x332015, 1.3));
    const pl = new THREE.PointLight(CONFIG.colors.amber, 2.4, 20);
    pl.position.set(4, 6, 4);
    scene.add(pl);

    nodeDefs.forEach(function(def){
      const mesh = makeNode(def);
      scene.add(mesh);
      nodeMeshes.push({mesh: mesh, def: def});
    });

    // connect each input to the core, and the core to each output
    const core = nodeDefs[3];
    nodeDefs.forEach(function(def){
      if(def.kind === 'in'){
        lines.push({from: def.pos, to: core.pos, packets: [{t: Math.random(), speed: 0.09}, {t: Math.random(), speed: 0.09}]});
      } else if(def.kind === 'out'){
        lines.push({from: core.pos, to: def.pos, packets: [{t: Math.random(), speed: 0.1}, {t: Math.random(), speed: 0.1}]});
      }
    });

    lines.forEach(function(line){
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(line.from[0], line.from[1] + 0.2, line.from[2]),
        new THREE.Vector3(line.to[0], line.to[1] + 0.2, line.to[2])
      ]);
      const mat = new THREE.LineBasicMaterial({color: CONFIG.colors.amber, transparent: true, opacity: 0.35});
      scene.add(new THREE.Line(geo, mat));

      // packet head + 3-step comet trail per packet
      line.meshes = line.packets.map(function(){
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({color: CONFIG.colors.amber2}));
        const trail = [0, 1, 2].map(function(i){
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.09 - i * 0.02, 6, 6),
            new THREE.MeshBasicMaterial({color: CONFIG.colors.amber, transparent: true, opacity: 0.35 - i * 0.1}));
          scene.add(m);
          return m;
        });
        scene.add(head);
        return {head: head, trail: trail};
      });
    });

    positionOverlays(wrap);
    window.addEventListener('resize', function(){
      if(!wrap.clientWidth) return;
      const h2 = wrap.clientHeight, w2 = wrap.clientWidth;
      renderer.setSize(w2, h2);
      camera.left = -frustum; camera.right = frustum;
      camera.top = frustum * (h2 / w2); camera.bottom = -frustum * (h2 / w2);
      camera.updateProjectionMatrix();
      positionOverlays(wrap);
    });

    built = true;
  }

  // project each 3D node to 2D screen space and place a clickable DOM
  // hit-area + label over the (static) isometric camera view
  function positionOverlays(wrap){
    document.querySelectorAll('.iso-hit, .iso-tag').forEach(function(el){ el.remove(); });
    const rect = wrap.getBoundingClientRect();
    nodeMeshes.forEach(function(n){
      const v = n.mesh.position.clone();
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * rect.width;
      const y = (1 - (v.y * 0.5 + 0.5)) * rect.height;

      const hit = document.createElement('div');
      hit.className = 'iso-hit';
      hit.style.left = x + 'px';
      hit.style.top = y + 'px';
      hit.title = n.def.title;
      hit.addEventListener('click', function(e){
        e.stopPropagation();
        showNodeTooltip(wrap, x, y, n.def.title, n.def.tip);
      });
      wrap.appendChild(hit);

      const tag = document.createElement('div');
      tag.className = 'iso-tag';
      tag.style.left = x + 'px';
      tag.style.top = (y - 18) + 'px';
      tag.textContent = n.def.title;
      wrap.appendChild(tag);
    });
  }

  function showNodeTooltip(wrap, x, y, title, tip){
    let tt = wrap.querySelector('.node-tooltip');
    if(!tt){
      tt = document.createElement('div');
      tt.className = 'node-tooltip';
      tt.innerHTML = '<b></b><span></span>';
      wrap.appendChild(tt);
    }
    tt.querySelector('b').textContent = title;
    tt.querySelector('span').textContent = tip;
    tt.style.left = Math.min(x, wrap.clientWidth - 240) + 'px';
    tt.style.top = Math.max(0, y - 90) + 'px';
    tt.classList.add('show');
    clearTimeout(tt._hideTimer);
    tt._hideTimer = setTimeout(function(){ tt.classList.remove('show'); }, 3200);
  }

  function loop(){
    if(!active) return;
    nodeMeshes.forEach(function(n){
      if(n.mesh.userData.ring) n.mesh.userData.ring.rotation.z += 0.015;
    });
    lines.forEach(function(line){
      line.meshes.forEach(function(pk, i){
        const p = line.packets[i];
        p.t += p.speed * 0.016 * 4;
        if(p.t > 1) p.t -= 1;
        const pos = new THREE.Vector3().lerpVectors(
          new THREE.Vector3(line.from[0], line.from[1] + 0.2, line.from[2]),
          new THREE.Vector3(line.to[0], line.to[1] + 0.2, line.to[2]),
          p.t
        );
        pk.head.position.copy(pos);
        pk.trail.forEach(function(m, ti){
          const tt = Math.max(0, p.t - (ti + 1) * 0.04);
          m.position.lerpVectors(
            new THREE.Vector3(line.from[0], line.from[1] + 0.2, line.from[2]),
            new THREE.Vector3(line.to[0], line.to[1] + 0.2, line.to[2]),
            tt
          );
        });
      });
    });
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  return {
    start: function(){
      if(reduceMotion) return;
      if(!built) build();
      if(!built) return;
      if(active) return;
      active = true;
      loop();
    },
    stop: function(){
      active = false;
      if(raf) cancelAnimationFrame(raf);
    }
  };
})();

/* =====================================================================
   CONFETTI BURST (closing slide)
   ===================================================================== */
function burstConfetti(){
  if(reduceMotion) return;
  const canvas = document.getElementById('confettiCanvas');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const wrap = canvas.closest('.closing-wrap');
  canvas.width = wrap.clientWidth; canvas.height = wrap.clientHeight + window.innerHeight * 0.4;
  const colors = ['#ff9a3c', '#ffcf8a', '#c9712f'];
  const cx = canvas.width / 2, cy = canvas.height * 0.35;
  const parts = [];
  for(let i = 0; i < 90; i++){
    const ang = Math.random() * Math.PI * 2;
    const speed = Math.random() * 6 + 2;
    parts.push({
      x: cx, y: cy,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 2,
      size: Math.random() * 5 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    });
  }
  let frame = 0;
  function tick(){
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    parts.forEach(function(p){
      if(p.life <= 0) return;
      p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.life -= 0.012;
      if(p.life > 0){
        alive = true;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    });
    ctx.globalAlpha = 1;
    if(alive && frame < 260) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  tick();
}

/* =====================================================================
   TEXT EFFECTS: word-split headings, scramble/decode, typewriter
   ===================================================================== */
function splitHeadings(){
  document.querySelectorAll('h1.title[data-split]').forEach(function(h){
    const words = h.textContent.trim().split(/\s+/);
    h.innerHTML = words.map(function(w, i){
      return '<span class="word" style="animation-delay:' + (0.12 + i * 0.045).toFixed(2) + 's">' + w + '</span>';
    }).join(' ');
  });
}

function scrambleReveal(el){
  /* ROOT-CAUSE FIX ("Thank JWW" bug): the closing slide can be
     re-entered (dot click, prev/next, overview) before a prior
     scramble run's ~24 rAF frames finish. That started a SECOND,
     un-cancelled rAF loop on the same element. Both loops wrote to
     el.textContent every frame and both independently forced the
     correct final text at their own frame 24 — but if the slide was
     then left again, or another run queued on top, a stale loop's
     scrambled frame could still land AFTER the newer run had already
     painted (or was about to paint) its correct text, so a screenshot
     taken in that window could catch garbled trailing characters.
     Fix: (1) write the correct final text synchronously up front, so
     it is never wrong even if nothing else below ever runs; (2) give
     every call a monotonically increasing token stored on the element
     and have each queued frame bail out the instant it is no longer
     the latest token, so at most one loop is ever allowed to touch
     textContent and old loops can never overwrite a newer/finished
     run with garbage; (3) force the exact final string the moment the
     frame budget is reached, with no further random pass after that. */
  const final = el.getAttribute('data-scramble') || el.textContent;
  el.textContent = final;
  if(reduceMotion) return;

  const token = (el._scrambleToken = (el._scrambleToken || 0) + 1);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!#%&*';
  const totalFrames = 24;
  let frame = 0;

  function tick(){
    if(el._scrambleToken !== token) return; // superseded by a newer run — stop, don't paint
    frame++;
    if(frame >= totalFrames){ el.textContent = final; return; }
    const progress = frame / totalFrames;
    el.textContent = final.split('').map(function(ch, i){
      if(ch === ' ') return ' ';
      const revealAt = final.length <= 1 ? 0 : i / (final.length - 1);
      return progress > revealAt ? ch : chars[Math.floor(Math.random() * chars.length)];
    }).join('');
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* =====================================================================
   NODE TOOLTIPS for the 2D SVG Sense-Engine pipeline
   ===================================================================== */
function initSvgPipelineTooltips(){
  const wrap = document.getElementById('senseWrap');
  if(!wrap) return;
  const tooltip = document.getElementById('pipeTooltip');
  wrap.querySelectorAll('.pipe-node').forEach(function(node){
    node.addEventListener('click', function(e){
      e.stopPropagation();
      const svg = wrap.querySelector('svg');
      const svgRect = svg.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      const bbox = node.getBoundingClientRect();
      const x = bbox.left + bbox.width / 2 - wrapRect.left;
      const y = bbox.top - wrapRect.top;
      tooltip.querySelector('b').textContent = node.querySelector('.node-label').textContent;
      document.getElementById('pipeTooltipText').textContent = node.getAttribute('data-tip');
      tooltip.style.left = Math.max(0, Math.min(x - 100, wrap.clientWidth - 240)) + 'px';
      tooltip.style.top = Math.max(0, y - 95) + 'px';
      tooltip.classList.add('show');
      clearTimeout(tooltip._hideTimer);
      tooltip._hideTimer = setTimeout(function(){ tooltip.classList.remove('show'); }, 3200);
    });
  });
}

/* =====================================================================
   FLIP CARDS (What's Inside — module cards)
   ===================================================================== */
function initFlipCards(){
  document.querySelectorAll('.flip-card').forEach(function(card){
    card.addEventListener('click', function(){ card.classList.toggle('flipped'); });
  });
}

/* =====================================================================
   BEFORE / AFTER TOGGLES (problem + why-bluescorpion slides)
   ===================================================================== */
function initBeforeAfterToggles(){
  document.querySelectorAll('.ba-toggle').forEach(function(toggle){
    const targetId = toggle.getAttribute('data-toggle-target');
    const row = document.getElementById(targetId);
    toggle.querySelectorAll('button').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        toggle.querySelectorAll('button').forEach(function(b){ b.classList.remove('on'); });
        btn.classList.add('on');
        row.classList.remove('focus-before', 'focus-after');
        if(btn.getAttribute('data-mode') === 'before') row.classList.add('focus-before');
        else row.classList.add('focus-after');
      });
    });
  });
}

/* =====================================================================
   RIPPLE on "play with sound" buttons + MAGNETIC hover on icon buttons
   ===================================================================== */
function initRippleAndMagnetic(){
  document.querySelectorAll('.playbtn').forEach(function(btn){
    btn.addEventListener('click', function(e){
      const r = document.createElement('span');
      r.className = 'ripple';
      const rect = btn.getBoundingClientRect();
      r.style.left = (e.clientX - rect.left) + 'px';
      r.style.top = (e.clientY - rect.top) + 'px';
      r.style.width = r.style.height = '8px';
      btn.appendChild(r);
      setTimeout(function(){ r.remove(); }, 650);
    });
  });
  if(!finePointer || reduceMotion) return;
  document.querySelectorAll('.icon-btn, .playbtn').forEach(function(btn){
    btn.addEventListener('mousemove', function(e){
      const r = btn.getBoundingClientRect();
      const mx = (e.clientX - r.left - r.width / 2) * 0.25;
      const my = (e.clientY - r.top - r.height / 2) * 0.25;
      btn.style.transform = 'translate(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px)';
    });
    btn.addEventListener('mouseleave', function(){ btn.style.transform = ''; });
  });
}

/* =====================================================================
   3D TILT ON CARDS (fine-pointer only, respects reduced motion)
   ===================================================================== */
function initCardTilt(){
  if(reduceMotion || !finePointer) return;
  document.querySelectorAll('.card').forEach(function(card){
    card.addEventListener('mousemove', function(e){
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(700px) rotateX(' + (-py * 7).toFixed(2) + 'deg) rotateY(' + (px * 7).toFixed(2) + 'deg) translateZ(4px)';
    });
    card.addEventListener('mouseleave', function(){ card.style.transform = ''; });
  });
}

/* =====================================================================
   ANIMATED COUNT-UP STATS
   ===================================================================== */
function triggerCounters(slideEl){
  const nums = slideEl.querySelectorAll('.statnum[data-count]');
  nums.forEach(function(el){
    if(el.dataset.done) return;
    el.dataset.done = '1';
    const target = parseFloat(el.getAttribute('data-count'));
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    const isDecimal = String(target).indexOf('.') !== -1;
    const dur = 1400;
    let start = null;
    function step(ts){
      if(!start) start = ts;
      const p = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = target * eased;
      el.textContent = prefix + (isDecimal ? val.toFixed(2) : Math.round(val).toLocaleString()) + suffix;
      if(p < 1) requestAnimationFrame(step);
      else el.textContent = prefix + (isDecimal ? target.toFixed(2) : target.toLocaleString()) + suffix;
    }
    requestAnimationFrame(step);
  });
}

/* =====================================================================
   LIVE TICKING MICRO-STATS (pipeline diagrams + finance dashboard)
   ===================================================================== */
function initLiveTicks(){
  if(reduceMotion) return;

  const isoTick = document.getElementById('isoTick');
  if(isoTick){
    let val = 1284;
    setInterval(function(){
      val += Math.floor(Math.random() * 3) + 1;
      isoTick.textContent = '⟳ ' + val.toLocaleString() + ' recalcs today';
    }, CONFIG.recalcTickMs);
  }

  const mfTick = document.getElementById('mfTick');
  if(mfTick){
    let sec = 0;
    setInterval(function(){
      sec = (sec + 1) % 9;
      mfTick.textContent = 'LIVE — recalculated ' + sec + 's ago';
    }, CONFIG.liveTickMs);
  }

  const predEl = document.getElementById('tickPredict');
  if(predEl){
    let scn = 0;
    setInterval(function(){
      scn += 230;
      if(scn > 5000) scn = 0;
      predEl.textContent = scn.toLocaleString() + ' / 5,000 scenarios';
    }, CONFIG.predictTickMs);
  }
}

/* =====================================================================
   DECK NAVIGATION (slide stack, dots, progress, overview, fullscreen)
   ===================================================================== */
function initDeck(){
  const slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  const total = slides.length;
  let idx = 0;

  const dotsWrap = document.getElementById('dots');
  const progressFill = document.getElementById('progressFill');
  const slideCount = document.getElementById('slideCount');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const tintCrimson = document.getElementById('tintCrimson');
  const tintAmber = document.getElementById('tintAmber');

  slides.forEach(function(s, i){
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    b.addEventListener('click', function(){ go(i); });
    dotsWrap.appendChild(b);
  });
  const dotEls = Array.prototype.slice.call(dotsWrap.children);

  function pauseAllVideos(){
    document.querySelectorAll('video').forEach(function(v){ try{ v.pause(); }catch(e){} });
  }
  function playVisibleVideo(slideEl){
    const v = slideEl.querySelector('video');
    if(v){ v.currentTime = 0; v.play().catch(function(){}); }
  }

  function applyTint(slideEl){
    const tint = slideEl.getAttribute('data-tint');
    tintCrimson.classList.toggle('on', tint === 'crimson');
    tintAmber.classList.toggle('on', tint === 'amber');
  }

  function handleThreeScenes(slideEl){
    const title = slideEl.getAttribute('data-title');
    if(title === 'Mission') HeroCore.start(); else HeroCore.stop();
    if(title === 'How It Works') IsoPipeline.start(); else IsoPipeline.stop();
  }

  function handleScrambleAndConfetti(slideEl){
    if(slideEl.getAttribute('data-title') === 'Closing'){
      const sc = slideEl.querySelector('.scramble');
      if(sc) scrambleReveal(sc);
      setTimeout(burstConfetti, 250);
    }
  }

  function render(){
    slides.forEach(function(s, i){
      s.classList.remove('active', 'prev');
      if(i === idx) s.classList.add('active');
      else if(i < idx) s.classList.add('prev');
    });
    dotEls.forEach(function(d, i){ d.classList.toggle('active', i === idx); });
    progressFill.style.width = ((idx + 12) / 24 * 100) + '%';  // combined deck: continues after 11 Tender EPC slides
    slideCount.textContent = (String(idx + 12).padStart(2, '0')) + ' / 24  —  ' + slides[idx].getAttribute('data-title');
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === total - 1;
    pauseAllVideos();
    playVisibleVideo(slides[idx]);
    triggerCounters(slides[idx]);
    applyTint(slides[idx]);
    handleThreeScenes(slides[idx]);
    handleScrambleAndConfetti(slides[idx]);
  }

  function go(n){
    idx = Math.max(0, Math.min(total - 1, n));
    render();
  }

  prevBtn.addEventListener('click', function(){ go(idx - 1); });
  nextBtn.addEventListener('click', function(){ go(idx + 1); });

  /* ---- overview / thumbnail grid mode ---- */
  const overview = document.getElementById('overview');
  const overviewGrid = document.getElementById('overviewGrid');
  const overviewBtn = document.getElementById('overviewBtn');
  slides.forEach(function(s, i){
    const tile = document.createElement('div');
    tile.className = 'overview-tile';
    tile.innerHTML = '<div class="num">' + String(i + 1).padStart(2, '0') + '</div><h4>' + s.getAttribute('data-title') + '</h4>';
    tile.addEventListener('click', function(){
      go(i);
      toggleOverview(false);
    });
    overviewGrid.appendChild(tile);
  });
  function toggleOverview(force){
    const show = typeof force === 'boolean' ? force : !overview.classList.contains('show');
    overview.classList.toggle('show', show);
    if(show){
      Array.prototype.slice.call(overviewGrid.children).forEach(function(tile, i){
        tile.classList.toggle('current', i === idx);
      });
    }
  }
  overviewBtn.addEventListener('click', toggleOverview);

  /* ---- fullscreen toggle ---- */
  const fsBtn = document.getElementById('fsBtn');
  fsBtn.addEventListener('click', function(){
    if(!document.fullscreenElement){
      document.documentElement.requestFullscreen().catch(function(){});
    } else {
      document.exitFullscreen().catch(function(){});
    }
  });

  /* ---- keyboard ---- */
  window.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && overview.classList.contains('show')){ toggleOverview(false); return; }
    if(e.key === 'o' || e.key === 'O'){ toggleOverview(); return; }
    if(e.key === 'f' || e.key === 'F'){ fsBtn.click(); return; }
    if(overview.classList.contains('show')) return;
    if(e.key === 'ArrowRight' || e.key === ' '){ go(idx + 1); e.preventDefault(); }
    else if(e.key === 'ArrowLeft'){ go(idx - 1); e.preventDefault(); }
  });

  /* ---- swipe support ---- */
  let touchX = null;
  document.addEventListener('touchstart', function(e){ touchX = e.touches[0].clientX; });
  document.addEventListener('touchend', function(e){
    if(touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if(dx > 60) go(idx - 1); else if(dx < -60) go(idx + 1);
    touchX = null;
  });

  /* ---- click zones left/right half of screen ---- */
  document.getElementById('deck').addEventListener('click', function(e){
    if(e.target.closest('button,video,.device,a,.flip-card,.ba-toggle,.pipe-node,.iso-hit')) return;
    const w = window.innerWidth;
    if(e.clientX < w * 0.18) go(idx - 1);
    else if(e.clientX > w * 0.82) go(idx + 1);
  });

  /* ---- manual "play with sound" buttons ---- */
  document.querySelectorAll('.playbtn').forEach(function(btn){
    btn.addEventListener('click', function(ev){
      ev.stopPropagation();
      const v = document.getElementById(btn.getAttribute('data-play'));
      if(!v) return;
      v.muted = false;
      v.play().catch(function(){});
      const original = '▶ Play with sound';
      btn.textContent = '🔊 Playing…';
      setTimeout(function(){ btn.textContent = original; }, 2500);
    });
  });

  render();
}

/* =====================================================================
   CURSOR GLOW DOT
   -----------------------------------------------------------------------
   Supplementary mouse-follow indicator ONLY — the native OS cursor is
   left fully visible everywhere (no cursor:none). This dot is layered
   on top purely so interactive elements (cards, flip-cards, buttons,
   3D objects) are easy to spot against the dark theme. pointer-events
   is none on the dot, so it never intercepts clicks and can't break
   flip-card or button interaction.
   ===================================================================== */
function initCursorGlow(){
  const dot = document.getElementById('cursorGlow');
  if(!dot || !finePointer || reduceMotion) return;

  let rafId = null;
  let tx = 0, ty = 0;
  let shown = false;

  function render(){
    rafId = null;
    if(window.gsap){
      gsap.set(dot, { x: tx, y: ty });
    } else {
      dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
    }
  }
  function queueRender(){
    if(rafId === null) rafId = requestAnimationFrame(render);
  }

  window.addEventListener('mousemove', function(e){
    tx = e.clientX;
    ty = e.clientY;
    queueRender();
    if(!shown){
      shown = true;
      dot.classList.add('active');
    }
  }, { passive: true });

  document.addEventListener('mouseleave', function(){
    shown = false;
    dot.classList.remove('active');
  });
  window.addEventListener('blur', function(){
    shown = false;
    dot.classList.remove('active');
  });

  const hoverSelector = '.card, .flip-card, .icon-btn, .playbtn, .arrow-btn, .ba-toggle button, .overview-tile, button, a, [data-play], .node-box';
  document.addEventListener('mouseover', function(e){
    if(e.target.closest && e.target.closest(hoverSelector)){
      dot.classList.add('hover');
    }
  });
  document.addEventListener('mouseout', function(e){
    if(e.target.closest && e.target.closest(hoverSelector)){
      dot.classList.remove('hover');
    }
  });
}

/* =====================================================================
   BOOT
   ===================================================================== */
document.addEventListener('DOMContentLoaded', function(){
  splitHeadings();
  initFlipCards();
  initBeforeAfterToggles();
  initRippleAndMagnetic();
  initCardTilt();
  initSvgPipelineTooltips();
  initLiveTicks();
  initCursorGlow();

  runSplash(function(){
    initDeck();
  });
});
