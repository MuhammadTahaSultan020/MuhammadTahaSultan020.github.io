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

/* Three.js DNA double helix */
function initHelix(){
  var canvas = document.getElementById("helix-canvas");
  if (!canvas || !window.THREE) return;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: true}); }
  catch(e){ return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 13);

  scene.fog = new THREE.Fog(0xf3eee3, 11, 24);
  var group = new THREE.Group();
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xfff4e0, 0.75));
  var key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(5, 7, 8); scene.add(key);
  var rim = new THREE.PointLight(0xe4572e, 1.4, 30); rim.position.set(-7, -4, 5); scene.add(rim);
  var fill = new THREE.PointLight(0x0f766e, 1.1, 30); fill.position.set(7, -6, 4); scene.add(fill);
  var N = 90, turns = 3.2, height = 15, radius = 1.55;
  var colors = [0x0b5f56, 0xe4572e, 0x17150f, 0xd99a2b];
  var sphereGeo = new THREE.SphereGeometry(0.115, 20, 20);
  var mats = colors.map(function(c){
    return new THREE.MeshStandardMaterial({color: c, roughness: 0.32, metalness: 0.12});
  });
  var rungMat = new THREE.LineBasicMaterial({color: 0x17150f, transparent: true, opacity: 0.35});
  var strandPts = [[], []];
  for (var i = 0; i < N; i++){
    var t = i / (N - 1), ang = t * turns * Math.PI * 2, y = (t - 0.5) * height;
    for (var s = 0; s < 2; s++){
      var a = ang + s * Math.PI;
      var p = new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius);
      strandPts[s].push(p);
      var m = new THREE.Mesh(sphereGeo, mats[(i + s * 2) % 4]);
      m.position.copy(p);
      group.add(m);
    }
    if (i % 3 === 0){
      var g = new THREE.BufferGeometry().setFromPoints([strandPts[0][i], strandPts[1][i]]);
      group.add(new THREE.Line(g, rungMat));
    }
  }
  [0x0b5f56, 0xbc3f12].forEach(function(c, s){
    var curve = new THREE.CatmullRomCurve3(strandPts[s]);
    var tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 220, 0.045, 8, false),
      new THREE.MeshStandardMaterial({color: c, roughness: 0.4, metalness: 0.1}));
    group.add(tube);
  });
  /* ambient particles */
  var pGeo = new THREE.BufferGeometry(), pCount = 420, pos = new Float32Array(pCount * 3);
  for (var j = 0; j < pCount; j++){
    pos[j*3] = (Math.random() - 0.5) * 26;
    pos[j*3+1] = (Math.random() - 0.5) * 16;
    pos[j*3+2] = (Math.random() - 0.5) * 10 - 3;
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  var particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0x57503f, size: 0.05, transparent: true, opacity: 0.5}));
  scene.add(particles);

  var mouseX = 0, mouseY = 0;
  if (finePointer) window.addEventListener("pointermove", function(e){
    mouseX = (e.clientX / window.innerWidth - 0.5);
    mouseY = (e.clientY / window.innerHeight - 0.5);
  }, {passive: true});

  function resize(){
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    group.position.x = w > 900 ? 3.4 : 0;
    group.position.y = w > 900 ? 0 : 2.6;
    var sc = w > 900 ? 1 : 0.72;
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
      var sp = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
      group.rotation.y = t * 0.3 + sp * 2.4;
      group.rotation.z = Math.sin(t * 0.25) * 0.06 + sp * 0.35;
      group.position.y = (canvas.clientWidth > 900 ? 0 : 2.6) + sp * 2.2;
      particles.rotation.y = t * 0.02;
      camera.position.z = 13 - sp * 2.6;
      camera.position.x += ((mouseX * 1.9) - camera.position.x) * 0.04;
      camera.position.y += ((-mouseY * 1.3) - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      rim.position.x = Math.sin(t * 0.7) * 8;
      fill.position.y = Math.cos(t * 0.55) * 6;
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
      var letters = [], bases = "ATGC", cols = ["#5ec8b8", "#e4572e", "#f3eee3", "#d99a2b"];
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
