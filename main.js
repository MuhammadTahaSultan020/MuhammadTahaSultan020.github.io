(function(){
"use strict";
var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var finePointer = window.matchMedia("(pointer: fine)").matches;

/* duplicate marquee track for seamless loop */
var track = document.getElementById("marquee-track");
if (track) track.innerHTML += track.innerHTML;

/* spotlight cards */
if (finePointer) {
  document.querySelectorAll(".card").forEach(function(card){
    card.addEventListener("pointermove", function(e){
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
      if (!reduced) {
        var rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
        var ry = ((e.clientX - r.left) / r.width - 0.5) * 9;
        card.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-4px)";
      }
    });
    card.addEventListener("pointerleave", function(){ card.style.transform = ""; });
  });
}

/* restrained cursor ring */
if (finePointer && !reduced) {
  var ring = document.createElement("div");
  ring.className = "cursor-ring"; ring.setAttribute("aria-hidden", "true");
  document.body.appendChild(ring);
  var ringX = -100, ringY = -100, curX = -100, curY = -100;
  window.addEventListener("pointermove", function(e){ curX = e.clientX; curY = e.clientY; }, {passive: true});
  (function ringLoop(){
    requestAnimationFrame(ringLoop);
    ringX += (curX - ringX) * 0.16; ringY += (curY - ringY) * 0.16;
    ring.style.left = ringX + "px"; ring.style.top = ringY + "px";
  })();
  document.querySelectorAll("a, button, input").forEach(function(el){
    el.addEventListener("pointerenter", function(){ ring.classList.add("grow"); });
    el.addEventListener("pointerleave", function(){ ring.classList.remove("grow"); });
  });
}

/* magnetic buttons (Motion One if present, else transform fallback) */
if (finePointer && !reduced) {
  document.querySelectorAll(".magnetic").forEach(function(btn){
    btn.addEventListener("pointermove", function(e){
      var r = btn.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.22;
      var y = (e.clientY - r.top - r.height / 2) * 0.32;
      if (window.Motion && Motion.animate) Motion.animate(btn, {x: x, y: y}, {duration: 0.35, easing: "ease-out"});
      else btn.style.transform = "translate(" + x + "px," + y + "px)";
    });
    btn.addEventListener("pointerleave", function(){
      if (window.Motion && Motion.animate) Motion.animate(btn, {x: 0, y: 0}, {duration: 0.5, easing: [0.22, 1.4, 0.36, 1]});
      else btn.style.transform = "";
    });
  });
}

/* GSAP entrance + scroll reveals + counters */
function initGsap(){
  if (!window.gsap) return;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (reduced) return;
  gsap.from(".hero-anim", {y: 44, opacity: 0, duration: 1.05, stagger: 0.13, ease: "power3.out", delay: 0.15});
  if (window.ScrollTrigger) {
    gsap.utils.toArray(".reveal").forEach(function(el){
      gsap.from(el, {y: 40, opacity: 0, duration: 0.9, ease: "power3.out",
        scrollTrigger: {trigger: el, start: "top 88%", once: true}});
    });
  }
  document.querySelectorAll(".count").forEach(function(el){
    var target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || "0", 10);
    var obj = {v: 0};
    gsap.to(obj, {v: target, duration: 2, ease: "power2.out",
      scrollTrigger: window.ScrollTrigger ? {trigger: el, start: "top 92%", once: true} : undefined,
      onUpdate: function(){
        el.textContent = dec ? obj.v.toFixed(dec)
          : Math.round(obj.v).toLocaleString("en-US");
      },
      onComplete: function(){
        el.textContent = dec ? target.toFixed(dec) : target.toLocaleString("en-US");
      }});
  });
}

/* Three.js DNA double helix — high-quality build:
   instanced clearcoat spheres, smooth tube backbones, base-pair colour-coded
   rung cylinders (A teal / T amber / G navy / C cyan), halo sprites,
   floating base letters, layered particles, orbiting rim/fill lights and a
   travelling pulse light. ACES tone mapping, sRGB output, antialiased. */
function initHelix(){
  var canvas = document.getElementById("helix-canvas");
  if (!canvas || !window.THREE) return;
  var mobile = window.innerWidth <= 860;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance"}); }
  catch(e){ return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 13);
  scene.fog = new THREE.Fog(0xf6f9fb, 15, 30);

  var group = new THREE.Group();
  scene.add(group);

  /* lighting: hemisphere ambient + key + orbiting amber rim / cyan fill */
  scene.add(new THREE.HemisphereLight(0xeaf6fb, 0x9db8c6, 0.85));
  var key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(5, 8, 9); scene.add(key);
  var rim = new THREE.PointLight(0xd97706, 1.5, 34); rim.position.set(-8, -4, 6); scene.add(rim);
  var fill = new THREE.PointLight(0x0891b2, 1.25, 34); fill.position.set(8, -6, 5); scene.add(fill);
  var pulse = new THREE.PointLight(0x22d3ee, 1.0, 10); scene.add(pulse);

  /* deterministic sequence so the molecule is identical on every load */
  var seed = 20261225;
  function rand(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  var BASES = ["A", "T", "G", "C"];
  var COMP = {A: "T", T: "A", G: "C", C: "G"};
  var BASE_COLOR = {A: 0x0e7490, T: 0xd97706, G: 0x1b4a73, C: 0x0891b2};

  var N = mobile ? 96 : 150, turns = 3.6, height = 16.5, radius = 1.72;
  var seq = [], strandPts = [[], []], rungPairs = [];
  for (var i = 0; i < N; i++){
    var t = i / (N - 1), ang = t * turns * Math.PI * 2, y = (t - 0.5) * height;
    var base = BASES[Math.floor(rand() * 4)];
    seq.push(base);
    for (var s = 0; s < 2; s++){
      var a = ang + s * Math.PI;
      strandPts[s].push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
    }
    if (i % 2 === 0) rungPairs.push(i);
  }

  function physical(color, rough){
    return new THREE.MeshPhysicalMaterial({
      color: color, roughness: rough, metalness: 0.05,
      clearcoat: 0.85, clearcoatRoughness: 0.28});
  }

  /* backbone spheres: one InstancedMesh per base, varied sizes */
  var sphereGeo = new THREE.SphereGeometry(0.135, mobile ? 20 : 30, mobile ? 14 : 22);
  var dummy = new THREE.Object3D();
  BASES.forEach(function(b){
    var spots = [];
    for (var i = 0; i < N; i++){
      if (seq[i] === b) spots.push([strandPts[0][i], i]);
      if (COMP[seq[i]] === b) spots.push([strandPts[1][i], i]);
    }
    var inst = new THREE.InstancedMesh(sphereGeo, physical(BASE_COLOR[b], 0.26), spots.length);
    spots.forEach(function(sp, k){
      dummy.position.copy(sp[0]);
      var sc = (sp[1] % 5 === 0 ? 1.38 : 0.88 + ((sp[1] * 37) % 10) / 10 * 0.34);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });

  /* rungs: two half-cylinders per pair, each coloured by its base,
     meeting at a small pale centre cap */
  var cylGeo = new THREE.CylinderGeometry(0.037, 0.037, 1, 12, 1);
  var up = new THREE.Vector3(0, 1, 0);
  BASES.forEach(function(b){
    var halves = [];
    rungPairs.forEach(function(i){
      if (seq[i] === b) halves.push([strandPts[0][i], i]);
      if (COMP[seq[i]] === b) halves.push([strandPts[1][i], i]);
    });
    var inst = new THREE.InstancedMesh(cylGeo, physical(BASE_COLOR[b], 0.38), halves.length);
    halves.forEach(function(h, k){
      var from = h[0], mid = new THREE.Vector3(0, from.y, 0);
      var dir = mid.clone().sub(from), len = dir.length();
      dummy.position.copy(from).add(mid).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(up, dir.normalize());
      dummy.scale.set(1, len, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });
  var capInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.062, 16, 12), physical(0xe8f4f8, 0.3), rungPairs.length);
  rungPairs.forEach(function(i, k){
    dummy.position.set(0, strandPts[0][i].y, 0);
    dummy.quaternion.identity();
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capInst.setMatrixAt(k, dummy.matrix);
  });
  capInst.instanceMatrix.needsUpdate = true;
  group.add(capInst);

  /* smooth backbone tubes through the strand points */
  [0x0b5f56, 0x0a2540].forEach(function(c, s){
    var curve = new THREE.CatmullRomCurve3(strandPts[s]);
    var tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, mobile ? 420 : 720, 0.052, 14, false),
      physical(c, 0.34));
    group.add(tube);
  });

  /* soft halo sprites along the helix (bloom feel without postprocessing) */
  function glowTexture(){
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.32)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  var glowTex = glowTexture();
  for (var hI = 0; hI < rungPairs.length; hI += 6){
    var hi = rungPairs[hI];
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: BASE_COLOR[seq[hi]], transparent: true,
      opacity: 0.16, depthWrite: false}));
    halo.position.set(0, strandPts[0][hi].y, -0.4);
    var hs = 3.4 + (hI % 3) * 0.7;
    halo.scale.set(hs, hs, 1);
    group.add(halo);
  }

  /* floating base letters drifting around the molecule */
  var letterSprites = [];
  if (!mobile){
    BASES.forEach(function(b){
      var c = document.createElement("canvas"); c.width = c.height = 96;
      var g = c.getContext("2d");
      g.font = "700 58px 'JetBrains Mono', monospace";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#" + BASE_COLOR[b].toString(16).padStart(6, "0");
      g.fillText(b, 48, 52);
      var tex = new THREE.CanvasTexture(c);
      for (var k = 0; k < 4; k++){
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: tex, transparent: true, opacity: 0.42, depthWrite: false}));
        var ang2 = rand() * Math.PI * 2, rr = 2.7 + rand() * 1.6;
        sp.position.set(Math.cos(ang2) * rr, (rand() - 0.5) * 15, Math.sin(ang2) * rr - 1);
        var ls = 0.42 + rand() * 0.3;
        sp.scale.set(ls, ls, 1);
        sp.userData = {y: sp.position.y, phase: rand() * Math.PI * 2, speed: 0.35 + rand() * 0.4};
        group.add(sp);
        letterSprites.push(sp);
      }
    });
  }

  /* layered ambient particles with round soft sprites */
  function particleLayer(count, size, opacity, spread, zBase){
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    var palette = [new THREE.Color(0x0e7490), new THREE.Color(0xd97706),
                   new THREE.Color(0x0891b2), new THREE.Color(0x3f556b)];
    for (var j = 0; j < count; j++){
      pos[j*3] = (rand() - 0.5) * spread;
      pos[j*3+1] = (rand() - 0.5) * 17;
      pos[j*3+2] = (rand() - 0.5) * 9 + zBase;
      var cc = palette[Math.floor(rand() * 4)];
      col[j*3] = cc.r; col[j*3+1] = cc.g; col[j*3+2] = cc.b;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({
      size: size, map: glowTex, vertexColors: true, transparent: true,
      opacity: opacity, depthWrite: false, sizeAttenuation: true}));
    scene.add(pts);
    return pts;
  }
  var particlesFar = particleLayer(mobile ? 160 : 380, 0.11, 0.4, 30, -4);
  var particlesNear = particleLayer(mobile ? 60 : 130, 0.2, 0.5, 22, -1);

  var mouseTX = 0, mouseTY = 0, mouseX = 0, mouseY = 0;
  if (finePointer) window.addEventListener("pointermove", function(e){
    mouseTX = (e.clientX / window.innerWidth - 0.5);
    mouseTY = (e.clientY / window.innerHeight - 0.5);
  }, {passive: true});

  function resize(){
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    /* helix frames the portrait on the left */
    group.position.x = w > 900 ? -3.55 : 0;
    group.position.y = w > 900 ? 0 : 2.9;
    var sc = w > 900 ? 1.04 : 0.7;
    group.scale.set(sc, sc, sc);
  }
  resize();
  window.addEventListener("resize", resize);

  var visible = true;
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(en){ visible = en[0].isIntersecting; })
      .observe(canvas);
  }
  var clock = new THREE.Clock();
  (function loop(){
    requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    var t = clock.getElapsedTime();
    if (!reduced){
      mouseX += (mouseTX - mouseX) * 0.045;
      mouseY += (mouseTY - mouseY) * 0.045;
      var sp = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
      group.rotation.y = t * 0.32 + sp * 2.6 + mouseX * 0.55;
      group.rotation.x = Math.sin(t * 0.22) * 0.05 + mouseY * 0.18;
      group.rotation.z = Math.sin(t * 0.25) * 0.055 + sp * 0.32;
      group.position.y = (canvas.clientWidth > 900 ? 0 : 2.9) + sp * 2.4 + Math.sin(t * 0.6) * 0.14;
      particlesFar.rotation.y = t * 0.016;
      particlesNear.rotation.y = -t * 0.024;
      letterSprites.forEach(function(sp2){
        sp2.position.y = sp2.userData.y + Math.sin(t * sp2.userData.speed + sp2.userData.phase) * 0.32;
      });
      var py = Math.sin(t * 0.45) * (height * 0.42);
      pulse.position.set(group.position.x + Math.cos(t * 1.15) * radius * 1.5,
                         group.position.y + py * 0.9, 2.2);
      camera.position.z = 13 - sp * 2.7;
      camera.position.x += ((mouseX * 1.8) - camera.position.x) * 0.04;
      camera.position.y += ((-mouseY * 1.25) - camera.position.y) * 0.04;
      camera.lookAt(group.position.x * 0.35, 0, 0);
      rim.position.x = Math.sin(t * 0.7) * 8.5;
      rim.position.y = Math.cos(t * 0.5) * 5 - 2;
      fill.position.y = Math.cos(t * 0.55) * 6.5;
      fill.position.x = Math.cos(t * 0.42) * 8;
    }
    renderer.render(scene, camera);
  })();
}


/* p5.js floating nucleotide letters */
function initP5(){
  var holder = document.getElementById("p5-holder");
  if (!holder || !window.p5) return;
  var started = false;
  function start(){
    if (started) return; started = true;
    new p5(function(p){
      var letters = [], bases = "ATGC", cols = ["#67e8f9", "#f59e0b", "#eef6fa", "#22d3ee"];
      function make(){
        letters = [];
        var n = Math.min(90, Math.floor(p.width / 16));
        for (var i = 0; i < n; i++) letters.push({
          x: p.random(p.width), y: p.random(p.height),
          vx: p.random(-0.25, 0.25), vy: p.random(-0.35, -0.08),
          ch: bases[Math.floor(p.random(4))],
          c: cols[Math.floor(p.random(4))],
          s: p.random(13, 30), a: p.random(50, 150)
        });
      }
      p.setup = function(){
        var c = p.createCanvas(holder.clientWidth, holder.clientHeight);
        c.parent(holder);
        p.textFont("JetBrains Mono, monospace");
        p.textAlign(p.CENTER, p.CENTER);
        make();
        if (reduced) { p.draw(); p.noLoop(); }
      };
      p.windowResized = function(){
        p.resizeCanvas(holder.clientWidth, holder.clientHeight); make();
      };
      p.draw = function(){
        p.clear();
        var mx = p.mouseX, my = p.mouseY;
        letters.forEach(function(L){
          var dx = L.x - mx, dy = L.y - my, d2 = dx*dx + dy*dy;
          if (d2 < 130*130 && d2 > 1){
            var d = Math.sqrt(d2), f = (130 - d) / 130 * 1.6;
            L.x += dx / d * f; L.y += dy / d * f;
          }
          L.x += L.vx; L.y += L.vy;
          if (L.y < -24) { L.y = p.height + 24; L.x = p.random(p.width); }
          if (L.x < -24) L.x = p.width + 24;
          if (L.x > p.width + 24) L.x = -24;
          var col = p.color(L.c); col.setAlpha(L.a);
          p.fill(col); p.noStroke(); p.textSize(L.s);
          p.text(L.ch, L.x, L.y);
        });
      };
    });
  }
  if ("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(en){
      if (en[0].isIntersecting){ start(); io.disconnect(); }
    }, {rootMargin: "240px"});
    io.observe(holder);
  } else start();
}

/* project filters */
document.querySelectorAll(".filters button").forEach(function(btn){
  btn.addEventListener("click", function(){
    document.querySelectorAll(".filters button").forEach(function(b){
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    var f = btn.dataset.filter;
    document.querySelectorAll("#project-grid .card").forEach(function(card){
      card.hidden = f !== "all" && (card.dataset.cat || "").split(" ").indexOf(f) === -1;
    });
  });
});

/* back to top */
var toTop = document.getElementById("to-top");
if (toTop) {
  window.addEventListener("scroll", function(){
    toTop.classList.toggle("show", window.scrollY > 700);
  }, {passive: true});
  toTop.addEventListener("click", function(){
    window.scrollTo({top: 0, behavior: reduced ? "auto" : "smooth"});
  });
}

window.addEventListener("load", function(){
  initGsap();
  initHelix();
  initP5();
});
})();

/* email reveal: address is assembled on click, not present in page source */
var revealBtn = document.getElementById("reveal-email");
if (revealBtn) {
  revealBtn.addEventListener("click", function(){
    var addr = ["mtaha", ".42413020", "@", "ncb.qau", ".edu.pk"].join("");
    var a = document.createElement("a");
    a.className = "btn btn-primary magnetic";
    a.href = "mailto:" + addr;
    a.textContent = addr;
    revealBtn.replaceWith(a);
  });
}
